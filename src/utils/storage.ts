import { createClient } from "@supabase/supabase-js";
import { supabase } from "./supabase";

let bucketChecked = false;

function getStorageAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && serviceKey) {
    return createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }
  return supabase;
}

export async function uploadBase64ToStorage(
  base64Data: string,
  invitationId: string,
  fileName: string
): Promise<string> {
  const matches = base64Data.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
  if (!matches || matches.length !== 3) {
    throw new Error("Invalid base64 format");
  }
  const mimeType = matches[1];
  const buffer = Buffer.from(matches[2], "base64");

  if (!bucketChecked) {
    try {
      const { data: buckets } = await supabase.storage.listBuckets();
      const hasBucket = buckets?.some((b) => b.name === "invitation-assets");
      if (!hasBucket) {
        await supabase.storage.createBucket("invitation-assets", {
          public: true,
        });
      }
      bucketChecked = true;
    } catch (err) {
      console.log("Bucket check/creation failed or skipped:", err);
    }
  }

  const path = `${invitationId}/${fileName}`;
  const { error } = await supabase.storage
    .from("invitation-assets")
    .upload(path, buffer, {
      contentType: mimeType,
      upsert: true,
    });

  if (error) {
    console.error("Storage upload error:", error);
    throw new Error(error.message);
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from("invitation-assets").getPublicUrl(path);

  return publicUrl;
}

function isProtectedTemplateFolder(folderId: string): boolean {
  if (!folderId || folderId.includes("..") || folderId.includes("/") || folderId.includes("\\")) {
    return true;
  }
  if (folderId === "templates" || folderId.startsWith("theme-")) {
    return true;
  }
  if (/^(khitan|birthday|aqiqah|wedding)-\d+$/i.test(folderId)) {
    return true;
  }
  return false;
}

/**
 * Removes all uploaded media inside `invitation-assets/<invitationId>`
 * when an invitation is permanently deleted from the database.
 */
export async function deleteInvitationStorageFolder(invitationId: string): Promise<number> {
  const trimmedId = (invitationId || "").trim();
  if (isProtectedTemplateFolder(trimmedId)) {
    return 0;
  }

  const client = getStorageAdminClient();
  const filesToDelete: string[] = [];

  const collectFiles = async (prefix: string, depth: number) => {
    const { data, error } = await client.storage
      .from("invitation-assets")
      .list(prefix, { limit: 1000 });

    if (error || !data || data.length === 0) return;

    for (const item of data) {
      if (!item.name || item.name === ".emptyFolderPlaceholder") continue;
      const fullPath = `${prefix}/${item.name}`;
      if (item.id) {
        filesToDelete.push(fullPath);
      } else if (depth < 2) {
        await collectFiles(fullPath, depth + 1);
      }
    }
  };

  try {
    await collectFiles(trimmedId, 0);

    if (filesToDelete.length === 0) {
      return 0;
    }

    // Delete in batches of 100
    for (let i = 0; i < filesToDelete.length; i += 100) {
      const batch = filesToDelete.slice(i, i + 100);
      const { error: removeError } = await client.storage
        .from("invitation-assets")
        .remove(batch);
      if (removeError) {
        console.error(`Failed removing storage batch for ${trimmedId}:`, removeError);
      }
    }

    return filesToDelete.length;
  } catch (err) {
    console.error(`Error cleaning up storage folder for ${trimmedId}:`, err);
    return 0;
  }
}
