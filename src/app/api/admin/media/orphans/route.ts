import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../../../utils/supabaseAdmin";
import { validateSession } from "../../../../../utils/auth";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const BUCKET = "invitation-assets";
const BASE_THEME_REGEX = /^(khitan|birthday|aqiqah|wedding)-\d+$/i;
const STORAGE_URL_FOLDER_REGEX = /\/storage\/v1\/object\/public\/invitation-assets\/([^/?#"'\\]+)\//gi;

function isUnsafeFolderName(name: string): boolean {
  return !name || name.includes("..") || name.includes("/") || name.includes("\\");
}

function isProtectedSystemFolder(name: string): boolean {
  const lower = name.toLowerCase();
  if (lower === "templates" || lower.startsWith("theme-")) return true;
  if (BASE_THEME_REGEX.test(name)) return true;
  return false;
}

function extractReferencedFoldersFromValue(value: unknown, out: Set<string>) {
  if (!value) return;
  const serialized = typeof value === "string" ? value : JSON.stringify(value);
  if (!serialized || !serialized.includes(BUCKET)) return;

  STORAGE_URL_FOLDER_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = STORAGE_URL_FOLDER_REGEX.exec(serialized)) !== null) {
    const folder = decodeURIComponent(match[1] || "").trim();
    if (folder) out.add(folder);
  }
}

async function computeProtectedFolderSet(
  supabase: ReturnType<typeof getSupabaseAdmin>
): Promise<Set<string>> {
  const protectedSet = new Set<string>();

  const [{ data: invRows, error: invErr }, { data: resRows, error: resErr }] = await Promise.all([
    supabase
      .from("invitations")
      .select("id, child_photo_url, activities_photo_url, gallery_images, notes, layout_config"),
    supabase.from("resellers").select("id, auth_user_id, logo_url"),
  ]);

  if (invErr) {
    throw new Error(`Gagal membaca tabel invitations: ${invErr.message}`);
  }

  for (const inv of invRows || []) {
    if (inv?.id) protectedSet.add(String(inv.id).trim());
    extractReferencedFoldersFromValue(inv?.child_photo_url, protectedSet);
    extractReferencedFoldersFromValue(inv?.activities_photo_url, protectedSet);
    extractReferencedFoldersFromValue(inv?.gallery_images, protectedSet);
    extractReferencedFoldersFromValue(inv?.notes, protectedSet);
    extractReferencedFoldersFromValue(inv?.layout_config, protectedSet);
  }

  // Resellers table might not exist in older setups; fail-safe if missing
  if (!resErr && Array.isArray(resRows)) {
    for (const r of resRows) {
      if (r?.auth_user_id) protectedSet.add(`reseller_${String(r.auth_user_id).trim()}`);
      if (r?.id) protectedSet.add(`reseller_${String(r.id).trim()}`);
      extractReferencedFoldersFromValue(r?.logo_url, protectedSet);
    }
  }

  return protectedSet;
}

async function listRootFolders(supabase: ReturnType<typeof getSupabaseAdmin>): Promise<string[]> {
  const folders: string[] = [];
  let offset = 0;
  const limit = 1000;

  while (true) {
    const { data, error } = await supabase.storage.from(BUCKET).list("", {
      limit,
      offset,
      sortBy: { column: "name", order: "asc" },
    });
    if (error) throw new Error(`Gagal membaca root storage: ${error.message}`);
    if (!data || data.length === 0) break;

    for (const item of data) {
      if (!item.id && item.name && item.name !== ".emptyFolderPlaceholder") {
        folders.push(item.name);
      }
    }

    if (data.length < limit) break;
    offset += limit;
  }

  return folders;
}

async function inspectFolderContents(
  supabase: ReturnType<typeof getSupabaseAdmin>,
  folderName: string
): Promise<{
  filePaths: string[];
  fileCount: number;
  totalBytes: number;
  sampleUrls: string[];
  lastModified: string | null;
}> {
  const filePaths: string[] = [];
  const sampleUrls: string[] = [];
  let totalBytes = 0;
  let lastModifiedTs = 0;
  let lastModified: string | null = null;

  const walk = async (prefix: string, depth: number) => {
    let offset = 0;
    const limit = 1000;
    while (true) {
      const { data, error } = await supabase.storage.from(BUCKET).list(prefix, {
        limit,
        offset,
        sortBy: { column: "created_at", order: "desc" },
      });
      if (error || !data || data.length === 0) break;

      for (const entry of data) {
        if (!entry.name) continue;
        const fullPath = `${prefix}/${entry.name}`;
        if (entry.id) {
          filePaths.push(fullPath);
          if (entry.name !== ".emptyFolderPlaceholder") {
            const meta = (entry.metadata || {}) as Record<string, any>;
            totalBytes += Number(meta.size || 0);
            const rawDate = entry.updated_at || entry.created_at;
            if (rawDate) {
              const ts = new Date(rawDate).getTime();
              if (!isNaN(ts) && ts > lastModifiedTs) {
                lastModifiedTs = ts;
                lastModified = rawDate;
              }
            }
            if (sampleUrls.length < 3 && /\.(webp|jpe?g|png|gif|avif)$/i.test(entry.name)) {
              const {
                data: { publicUrl },
              } = supabase.storage.from(BUCKET).getPublicUrl(fullPath);
              sampleUrls.push(publicUrl);
            }
          }
        } else if (depth < 2) {
          await walk(fullPath, depth + 1);
        }
      }

      if (data.length < limit) break;
      offset += limit;
    }
  };

  await walk(folderName, 0);

  const visibleFilesCount = filePaths.filter(
    (p) => !p.endsWith("/.emptyFolderPlaceholder")
  ).length;

  return {
    filePaths,
    fileCount: visibleFilesCount,
    totalBytes,
    sampleUrls,
    lastModified,
  };
}

// GET /api/admin/media/orphans — Scan storage folders that are no longer referenced by any invitation or reseller
export async function GET(req: NextRequest) {
  if (!(await validateSession(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const [rootFolders, protectedSet] = await Promise.all([
      listRootFolders(supabase),
      computeProtectedFolderSet(supabase),
    ]);

    const candidateOrphans = rootFolders.filter(
      (folder) => !isProtectedSystemFolder(folder) && !protectedSet.has(folder)
    );

    const CONCURRENCY = 8;
    const orphans: Array<{
      folder: string;
      fileCount: number;
      totalBytes: number;
      reason: string;
      sampleUrls: string[];
      lastModified: string | null;
    }> = [];

    for (let i = 0; i < candidateOrphans.length; i += CONCURRENCY) {
      const batch = candidateOrphans.slice(i, i + CONCURRENCY);
      const inspected = await Promise.all(
        batch.map((folder) => inspectFolderContents(supabase, folder))
      );

      batch.forEach((folder, idx) => {
        const info = inspected[idx];
        // Include empty folders too so dead placeholders can be cleaned up
        orphans.push({
          folder,
          fileCount: info.fileCount,
          totalBytes: info.totalBytes,
          reason: folder.startsWith("reseller_")
            ? "Akun reseller sudah dihapus"
            : "Undangan sudah dihapus dari database",
          sampleUrls: info.sampleUrls,
          lastModified: info.lastModified,
        });
      });
    }

    orphans.sort((a, b) => b.totalBytes - a.totalBytes || b.fileCount - a.fileCount);

    const totalOrphanFiles = orphans.reduce((sum, o) => sum + o.fileCount, 0);
    const totalOrphanBytes = orphans.reduce((sum, o) => sum + o.totalBytes, 0);

    return NextResponse.json({
      scannedFolders: rootFolders.length,
      protectedFolders: rootFolders.length - orphans.length,
      orphanCount: orphans.length,
      totalOrphanFiles,
      totalOrphanBytes,
      orphans,
    });
  } catch (error: any) {
    console.error("GET /api/admin/media/orphans error:", error);
    return NextResponse.json(
      { error: error?.message || "Gagal memindai orphan media." },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/media/orphans — Safely bulk-delete verified orphan folders after re-checking DB protection
export async function DELETE(req: NextRequest) {
  if (!(await validateSession(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const requestedFolders: string[] = Array.isArray(body?.folders)
      ? body.folders.map((x: unknown) => String(x || "").trim()).filter(Boolean)
      : [];

    if (requestedFolders.length === 0) {
      return NextResponse.json(
        { error: "Pilih minimal satu folder orphan untuk dihapus." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    // Freshly re-verify against DB right before deletion to guarantee zero accidental loss
    const protectedSet = await computeProtectedFolderSet(supabase);

    let deletedFolders = 0;
    let deletedFiles = 0;
    let freedBytes = 0;
    const skippedFolders: string[] = [];

    for (const folder of requestedFolders) {
      if (isUnsafeFolderName(folder) || isProtectedSystemFolder(folder) || protectedSet.has(folder)) {
        skippedFolders.push(folder);
        continue;
      }

      const info = await inspectFolderContents(supabase, folder);
      if (info.filePaths.length > 0) {
        const CHUNK = 100;
        for (let i = 0; i < info.filePaths.length; i += CHUNK) {
          const chunk = info.filePaths.slice(i, i + CHUNK);
          const { error: removeErr } = await supabase.storage.from(BUCKET).remove(chunk);
          if (removeErr) {
            console.error(`Failed deleting chunk in ${folder}:`, removeErr);
            throw new Error(`Gagal menghapus file di folder ${folder}: ${removeErr.message}`);
          }
        }
      }

      deletedFolders += 1;
      deletedFiles += info.fileCount;
      freedBytes += info.totalBytes;
    }

    return NextResponse.json({
      success: true,
      deletedFolders,
      deletedFiles,
      freedBytes,
      skippedFolders,
    });
  } catch (error: any) {
    console.error("DELETE /api/admin/media/orphans error:", error);
    return NextResponse.json(
      { error: error?.message || "Gagal membersihkan orphan media." },
      { status: 500 }
    );
  }
}
