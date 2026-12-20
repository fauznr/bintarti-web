import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { validateSession } from "../../../../utils/auth";

export const dynamic = "force-dynamic";

function getSupabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder-project.supabase.co",
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      "placeholder-anon-key",
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );
}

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
        .filter((file) => file.id)
        .map((file) => {
          const {
            data: { publicUrl },
          } = supabaseAdmin.storage
            .from("invitation-assets")
            .getPublicUrl(`${folder}/${file.name}`);

          return {
            ...file,
            publicUrl,
            folderPath: folder,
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

      return NextResponse.json(folders);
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
