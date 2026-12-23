import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../../utils/supabaseAdmin";
import { validateSession } from "../../../../utils/auth";

export const dynamic = "force-dynamic";

function isUnsafePath(p: string): boolean {
  return !p || p.includes("..") || p.startsWith("/") || p.startsWith("\\");
}

export async function GET(req: NextRequest) {
  if (!(await validateSession(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabaseAdmin = getSupabaseAdmin();
    const url = new URL(req.url);
    const folder = url.searchParams.get("folder");

    if (folder) {
      if (isUnsafePath(folder)) {
        return NextResponse.json({ error: "Invalid folder path" }, { status: 400 });
      }

      const { data, error } = await supabaseAdmin.storage
        .from("invitation-assets")
        .list(folder, {
          limit: 100,
          offset: 0,
          sortBy: { column: "created_at", order: "desc" },
        });

      if (error) throw error;

      const filesWithUrls = (data || [])
        .filter((file) => file.id && file.name !== ".emptyFolderPlaceholder")
        .map((file) => {
          const {
            data: { publicUrl },
          } = supabaseAdmin.storage
            .from("invitation-assets")
            .getPublicUrl(`${folder}/${file.name}`);

          const meta = (file.metadata || {}) as Record<string, any>;
          return {
            ...file,
            publicUrl,
            folderPath: folder,
            size: Number(meta.size || 0),
          };
        });

      return NextResponse.json(filesWithUrls);
    } else {
      const { data, error } = await supabaseAdmin.storage
        .from("invitation-assets")
        .list("", {
          limit: 1000,
          offset: 0,
          sortBy: { column: "name", order: "asc" },
        });

      if (error) throw error;

      const folders = (data || []).filter(
        (item) => !item.id && item.name !== ".emptyFolderPlaceholder"
      );

      // Compute file count & total size per folder in bounded parallel batches
      const CONCURRENCY = 10;
      const enrichedFolders: Array<any> = [];

      const computeFolderStats = async (
        prefix: string,
        depth = 0
      ): Promise<{ fileCount: number; totalBytes: number }> => {
        const { data: items, error: listErr } = await supabaseAdmin.storage
          .from("invitation-assets")
          .list(prefix, { limit: 1000 });
        if (listErr || !items || items.length === 0) {
          return { fileCount: 0, totalBytes: 0 };
        }
        let fileCount = 0;
        let totalBytes = 0;
        for (const entry of items) {
          if (!entry.name || entry.name === ".emptyFolderPlaceholder") continue;
          if (entry.id) {
            fileCount += 1;
            const meta = (entry.metadata || {}) as Record<string, any>;
            totalBytes += Number(meta.size || 0);
          } else if (depth < 1) {
            const sub = await computeFolderStats(`${prefix}/${entry.name}`, depth + 1);
            fileCount += sub.fileCount;
            totalBytes += sub.totalBytes;
          }
        }
        return { fileCount, totalBytes };
      };

      for (let i = 0; i < folders.length; i += CONCURRENCY) {
        const batch = folders.slice(i, i + CONCURRENCY);
        const statsList = await Promise.all(batch.map((f) => computeFolderStats(f.name)));
        batch.forEach((f, idx) => {
          enrichedFolders.push({
            ...f,
            fileCount: statsList[idx].fileCount,
            totalBytes: statsList[idx].totalBytes,
          });
        });
      }

      return NextResponse.json(enrichedFolders);
    }
  } catch (error: any) {
    console.error("Error fetching media:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await validateSession(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabaseAdmin = getSupabaseAdmin();
    const body = await req.json();
    const { path, folder, folderPath } = body;

    if (folder && folderPath) {
      if (isUnsafePath(folderPath)) {
        return NextResponse.json({ error: "Invalid folder path" }, { status: 400 });
      }
      if (folderPath.startsWith("templates/") || folderPath === "templates") {
        return NextResponse.json(
          { error: "Cannot delete local template assets from Media Manager." },
          { status: 403 }
        );
      }

      const { data, error } = await supabaseAdmin.storage
        .from("invitation-assets")
        .list(folderPath, { limit: 1000 });

      if (error) throw error;

      if (data && data.length > 0) {
        const filesToRemove = data.filter((f) => f.id).map((f) => `${folderPath}/${f.name}`);
        if (filesToRemove.length > 0) {
          const { error: removeError } = await supabaseAdmin.storage
            .from("invitation-assets")
            .remove(filesToRemove);
          if (removeError) throw removeError;
        }
      }
      return NextResponse.json({ success: true, message: "Folder deleted successfully" });
    }

    if (!path || isUnsafePath(path)) {
      return NextResponse.json({ error: "Valid file path is required" }, { status: 400 });
    }

    if (path.startsWith("templates/")) {
      return NextResponse.json(
        { error: "Cannot delete local template assets from Media Manager." },
        { status: 403 }
      );
    }

    const { error } = await supabaseAdmin.storage.from("invitation-assets").remove([path]);

    if (error) throw error;

    return NextResponse.json({ success: true, message: "File deleted successfully" });
  } catch (error: any) {
    console.error("Error deleting media:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
