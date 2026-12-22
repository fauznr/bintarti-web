import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../../../utils/supabaseAdmin";
import { validateSession } from "../../../../../utils/auth";
import { convertImageBufferToWebp, isWebpBuffer } from "../../../../../utils/storage";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const BUCKET = "invitation-assets";
const IMAGE_EXT_REGEX = /\.(jpe?g|png|webp|gif|avif|bmp|tiff?)$/i;

interface ListedStorageFile {
  path: string;
  mimetype: string;
  size: number;
}

async function listAllBucketImages(
  supabase: ReturnType<typeof getSupabaseAdmin>
): Promise<ListedStorageFile[]> {
  const results: ListedStorageFile[] = [];

  const walk = async (prefix: string, depth: number) => {
    let offset = 0;
    const limit = 500;
    while (true) {
      const { data, error } = await supabase.storage.from(BUCKET).list(prefix, {
        limit,
        offset,
        sortBy: { column: "name", order: "asc" },
      });

      if (error || !data || data.length === 0) break;

      for (const item of data) {
        if (!item.name || item.name === ".emptyFolderPlaceholder") continue;
        const fullPath = prefix ? `${prefix}/${item.name}` : item.name;
        if (item.id) {
          if (IMAGE_EXT_REGEX.test(item.name)) {
            const meta = (item.metadata || {}) as Record<string, any>;
            results.push({
              path: fullPath,
              mimetype: String(meta.mimetype || "").toLowerCase(),
              size: Number(meta.size || 0),
            });
          }
        } else if (depth < 3) {
          await walk(fullPath, depth + 1);
        }
      }

      if (data.length < limit) break;
      offset += limit;
    }
  };

  await walk("", 0);
  results.sort((a, b) => a.path.localeCompare(b.path));
  return results;
}

function needsConversion(file: ListedStorageFile): boolean {
  const isWebpExt = /\.webp$/i.test(file.path);
  if (!isWebpExt) return true;
  // Also catch older uploads saved with .webp extension but image/jpeg or image/png MIME
  if (file.mimetype && file.mimetype !== "image/webp") return true;
  return false;
}

function replaceUrlsInString(input: string, replacements: Map<string, string>): string {
  let out = input;
  replacements.forEach((nextUrl, oldUrl) => {
    if (out.includes(oldUrl)) {
      out = out.split(oldUrl).join(nextUrl);
    }
  });
  return out;
}

function replaceUrlsDeep(value: any, replacements: Map<string, string>): { value: any; changed: boolean } {
  if (typeof value === "string") {
    const next = replaceUrlsInString(value, replacements);
    return { value: next, changed: next !== value };
  }
  if (Array.isArray(value)) {
    let changed = false;
    const nextArr = value.map((item) => {
      const res = replaceUrlsDeep(item, replacements);
      if (res.changed) changed = true;
      return res.value;
    });
    return { value: nextArr, changed };
  }
  if (value && typeof value === "object") {
    let changed = false;
    const nextObj: Record<string, any> = {};
    for (const [k, v] of Object.entries(value)) {
      const res = replaceUrlsDeep(v, replacements);
      if (res.changed) changed = true;
      nextObj[k] = res.value;
    }
    return { value: nextObj, changed };
  }
  return { value, changed: false };
}

// GET /api/admin/media/convert-webp — Quick scan of how many uploaded images still need WebP conversion
export async function GET(req: NextRequest) {
  if (!(await validateSession(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const allImages = await listAllBucketImages(supabase);
    const pending = allImages.filter(needsConversion);

    return NextResponse.json({
      totalImages: allImages.length,
      pendingCount: pending.length,
      alreadyWebpCount: allImages.length - pending.length,
      pendingBytes: pending.reduce((sum, f) => sum + f.size, 0),
    });
  } catch (error: any) {
    console.error("GET convert-webp scan error:", error);
    return NextResponse.json(
      { error: error?.message || "Gagal memindai media." },
      { status: 500 }
    );
  }
}

// POST /api/admin/media/convert-webp — Batch-convert existing Storage images to genuine WebP & update DB URLs
export async function POST(req: NextRequest) {
  if (!(await validateSession(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const batchSize = Math.min(20, Math.max(1, Number(body?.batchSize) || 12));
    const skipSet = new Set<string>(
      Array.isArray(body?.skipPaths) ? body.skipPaths.map(String) : []
    );

    const supabase = getSupabaseAdmin();
    const allImages = await listAllBucketImages(supabase);
    const pendingAll = allImages.filter((f) => needsConversion(f) && !skipSet.has(f.path));
    const batch = pendingAll.slice(0, batchSize);

    let converted = 0;
    let alreadyWebp = allImages.length - allImages.filter(needsConversion).length;
    let failed = 0;
    let bytesBefore = 0;
    let bytesAfter = 0;
    const failedPaths: string[] = [];
    const errors: string[] = [];
    const urlReplacements = new Map<string, string>();
    const oldPathsToDelete: string[] = [];

    for (const file of batch) {
      try {
        const { data: blob, error: dlError } = await supabase.storage
          .from(BUCKET)
          .download(file.path);

        if (dlError || !blob) {
          throw new Error(dlError?.message || "Gagal mengunduh file");
        }

        const rawBuffer = Buffer.from(await blob.arrayBuffer());
        bytesBefore += rawBuffer.byteLength;

        const isSameExt = /\.webp$/i.test(file.path);
        const targetPath = isSameExt
          ? file.path
          : file.path.replace(/\.[a-z0-9]{2,5}$/i, ".webp");

        let finalBuffer: Buffer;
        if (isWebpBuffer(rawBuffer)) {
          // Already WebP bytes (just fixing MIME metadata or re-compressing if large)
          if (rawBuffer.byteLength > 250 * 1024) {
            const recompressed = await convertImageBufferToWebp(rawBuffer);
            finalBuffer =
              recompressed.byteLength < rawBuffer.byteLength ? recompressed : rawBuffer;
          } else {
            finalBuffer = rawBuffer;
          }
        } else {
          finalBuffer = await convertImageBufferToWebp(rawBuffer);
        }

        bytesAfter += finalBuffer.byteLength;

        const { error: upError } = await supabase.storage
          .from(BUCKET)
          .upload(targetPath, finalBuffer, {
            contentType: "image/webp",
            cacheControl: "31536000",
            upsert: true,
          });

        if (upError) {
          throw new Error(upError.message);
        }

        if (targetPath !== file.path) {
          const oldUrl = supabase.storage.from(BUCKET).getPublicUrl(file.path).data.publicUrl;
          const newUrl = supabase.storage.from(BUCKET).getPublicUrl(targetPath).data.publicUrl;
          if (oldUrl && newUrl && oldUrl !== newUrl) {
            urlReplacements.set(oldUrl, newUrl);
          }
          oldPathsToDelete.push(file.path);
        }

        converted += 1;
      } catch (err: any) {
        failed += 1;
        failedPaths.push(file.path);
        errors.push(`${file.path}: ${err?.message || "Gagal konversi"}`);
      }
    }

    // Update all DB URL references if any file extension changed (.jpg/.png -> .webp)
    let dbRowsUpdated = 0;
    let dbUpdateError = false;

    if (urlReplacements.size > 0) {
      // 1. Update public.invitations
      const { data: invRows, error: invFetchErr } = await supabase
        .from("invitations")
        .select("id, child_photo_url, activities_photo_url, gallery_images, notes, layout_config");

      if (invFetchErr) {
        dbUpdateError = true;
        errors.push(`DB invitations fetch: ${invFetchErr.message}`);
      } else if (invRows && invRows.length > 0) {
        for (const row of invRows as any[]) {
          const updates: Record<string, any> = {};

          if (typeof row.child_photo_url === "string") {
            const next = replaceUrlsInString(row.child_photo_url, urlReplacements);
            if (next !== row.child_photo_url) updates.child_photo_url = next;
          }
          if (typeof row.activities_photo_url === "string") {
            const next = replaceUrlsInString(row.activities_photo_url, urlReplacements);
            if (next !== row.activities_photo_url) updates.activities_photo_url = next;
          }
          if (row.gallery_images) {
            const res = replaceUrlsDeep(row.gallery_images, urlReplacements);
            if (res.changed) updates.gallery_images = res.value;
          }
          if (typeof row.notes === "string") {
            const next = replaceUrlsInString(row.notes, urlReplacements);
            if (next !== row.notes) updates.notes = next;
          }
          if (row.layout_config) {
            const res = replaceUrlsDeep(row.layout_config, urlReplacements);
            if (res.changed) updates.layout_config = res.value;
          }

          if (Object.keys(updates).length > 0) {
            const { error: updErr } = await supabase
              .from("invitations")
              .update(updates)
              .eq("id", row.id);
            if (updErr) {
              dbUpdateError = true;
              errors.push(`DB invitation ${row.id}: ${updErr.message}`);
            } else {
              dbRowsUpdated += 1;
            }
          }
        }
      }

      // 2. Update public.resellers (logo_url)
      const { data: resRows, error: resFetchErr } = await supabase
        .from("resellers")
        .select("id, logo_url")
        .not("logo_url", "is", null);

      if (!resFetchErr && resRows && resRows.length > 0) {
        for (const row of resRows as any[]) {
          if (typeof row.logo_url === "string") {
            const next = replaceUrlsInString(row.logo_url, urlReplacements);
            if (next !== row.logo_url) {
              const { error: updErr } = await supabase
                .from("resellers")
                .update({ logo_url: next })
                .eq("id", row.id);
              if (updErr) {
                dbUpdateError = true;
                errors.push(`DB reseller ${row.id}: ${updErr.message}`);
              } else {
                dbRowsUpdated += 1;
              }
            }
          }
        }
      }

      // Delete legacy .jpg/.png files ONLY if DB URL migration succeeded without error
      if (!dbUpdateError && oldPathsToDelete.length > 0) {
        for (let i = 0; i < oldPathsToDelete.length; i += 100) {
          await supabase.storage
            .from(BUCKET)
            .remove(oldPathsToDelete.slice(i, i + 100));
        }
      }
    }

    const remaining = Math.max(0, pendingAll.length - batch.length);

    return NextResponse.json({
      ok: true,
      totalImages: allImages.length,
      processedInBatch: batch.length,
      converted,
      alreadyWebp,
      failed,
      remaining,
      bytesBefore,
      bytesAfter,
      savedBytes: Math.max(0, bytesBefore - bytesAfter),
      dbRowsUpdated,
      failedPaths,
      errors: errors.slice(0, 10),
    });
  } catch (error: any) {
    console.error("POST convert-webp error:", error);
    return NextResponse.json(
      { error: error?.message || "Gagal mengonversi media ke WebP." },
      { status: 500 }
    );
  }
}
