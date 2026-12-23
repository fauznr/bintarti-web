import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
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

const ALLOWED_IMAGE_MIMES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

function isSafeSegment(segment: string): boolean {
  return /^[a-zA-Z0-9._-]{1,120}$/.test(segment) && !segment.includes("..");
}

function toWebpFileName(fileName: string): string {
  const cleaned = fileName.trim();
  if (/\.webp$/i.test(cleaned)) return cleaned;
  if (/\.[a-z0-9]{2,5}$/i.test(cleaned)) {
    return cleaned.replace(/\.[a-z0-9]{2,5}$/i, ".webp");
  }
  return `${cleaned}.webp`;
}

export function isWebpBuffer(buf: Buffer): boolean {
  return (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  );
}

/**
 * Converts any image buffer (JPEG/PNG/GIF/AVIF/WebP) into a genuine,
 * EXIF-oriented, optimized WebP buffer (max 1600px on longest side).
 */
export async function convertImageBufferToWebp(input: Buffer): Promise<Buffer> {
  return sharp(input)
    .rotate()
    .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82, effort: 4 })
    .toBuffer();
}

export async function uploadBase64ToStorage(
  base64Data: string,
  invitationId: string,
  fileName: string
): Promise<string> {
  const cleanId = (invitationId || "").trim();
  const rawCleanFile = (fileName || "").trim();

  if (!isSafeSegment(cleanId) || !isSafeSegment(rawCleanFile)) {
    throw new Error("Invalid storage path segment");
  }

  const cleanFile = toWebpFileName(rawCleanFile);

  const matches = base64Data.match(/^data:([a-zA-Z0-9.+/-]+);base64,(.+)$/);
  if (!matches || matches.length !== 3) {
    throw new Error("Invalid base64 format");
  }
  const mimeType = matches[1].toLowerCase();
  if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
    throw new Error("Unsupported image MIME type");
  }

  const rawBuffer = Buffer.from(matches[2], "base64");
  if (rawBuffer.byteLength === 0 || rawBuffer.byteLength > MAX_IMAGE_BYTES) {
    throw new Error("Image size exceeds allowed limit (10MB)");
  }

  // Always guarantee genuine WebP on the server (even if client browser sent JPEG/PNG)
  let finalBuffer: Buffer = rawBuffer;
  try {
    if (!isWebpBuffer(rawBuffer) || rawBuffer.byteLength > 250 * 1024) {
      const converted = await convertImageBufferToWebp(rawBuffer);
      // Keep original only if it was already valid WebP and smaller than re-encoded
      finalBuffer =
        isWebpBuffer(rawBuffer) && rawBuffer.byteLength <= converted.byteLength
          ? rawBuffer
          : converted;
    }
  } catch (convErr) {
    console.error("WebP conversion error:", convErr);
    throw new Error("Gagal mengonversi gambar ke format WebP");
  }

  const client = getStorageAdminClient();

  if (!bucketChecked) {
    try {
      const { data: buckets } = await client.storage.listBuckets();
      const hasBucket = buckets?.some((b) => b.name === "invitation-assets");
      if (!hasBucket) {
        await client.storage.createBucket("invitation-assets", {
          public: true,
        });
      }
      bucketChecked = true;
    } catch (err) {
      console.log("Bucket check/creation failed or skipped:", err);
    }
  }

  const path = `${cleanId}/${cleanFile}`;
  const { error } = await client.storage
    .from("invitation-assets")
    .upload(path, finalBuffer, {
      contentType: "image/webp",
      cacheControl: "31536000",
      upsert: true,
    });

  if (error) {
    console.error("Storage upload error:", error);
    throw new Error("Failed to upload asset");
  }

  const {
    data: { publicUrl },
  } = client.storage.from("invitation-assets").getPublicUrl(path);

  return publicUrl;
}

const WEDDING_NOTES_IMAGE_KEYS = [
  "groomPhotoUrl",
  "bridePhotoUrl",
  "heroPhotoUrl",
  "storyPhotoUrl",
  "closingPhotoUrl",
  "quoteBgUrl",
  "loveStoryBgUrl",
  "ourStoryPhotoUrl",
  "saveTheDateBgUrl",
  "eventBgUrl",
  "dresscodeBgUrl",
  "ourMomentBgUrl",
  "giftBgUrl",
  "rsvpBgUrl",
  "qrBgUrl",
] as const;

/**
 * Scans a Wedding `notes` JSON string for any inline base64 `data:image/...` photo fields,
 * uploads each to Supabase Storage as genuine WebP, and replaces them with clean public URLs.
 */
export async function uploadWeddingNotesImages(
  notesRaw: string | null | undefined,
  invitationId: string
): Promise<string | null> {
  if (notesRaw === null || notesRaw === undefined) return null;
  const trimmed = String(notesRaw).trim();
  if (!trimmed) return null;
  if (!trimmed.startsWith("{")) return trimmed;

  try {
    const parsed = JSON.parse(trimmed);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return trimmed;
    }

    let changed = false;
    const timestamp = Date.now();
    for (const key of WEDDING_NOTES_IMAGE_KEYS) {
      const val = parsed[key];
      if (typeof val === "string" && val.startsWith("data:")) {
        const cleanSlug = key.replace(/Url$/i, "").replace(/[^a-zA-Z0-9_-]/g, "_").toLowerCase();
        parsed[key] = await uploadBase64ToStorage(
          val,
          invitationId,
          `${cleanSlug}_${timestamp}.webp`
        );
        changed = true;
      }
    }

    return changed ? JSON.stringify(parsed) : trimmed;
  } catch {
    return trimmed;
  }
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
