import { NextResponse } from "next/server";
import { uploadBase64ToStorage } from "../../../../utils/storage";
import { validateSession } from "../../../../utils/auth";

export const dynamic = "force-dynamic";

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

export async function POST(request: Request) {
  if (!(await validateSession(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { base64Data, invitationId, section } = body;

    if (
      typeof base64Data !== "string" ||
      typeof invitationId !== "string" ||
      typeof section !== "string"
    ) {
      return NextResponse.json(
        { error: "Missing required fields: base64Data, invitationId, and section are required" },
        { status: 400 }
      );
    }

    const cleanId = invitationId.trim();
    const cleanSection = section.trim();

    if (!/^[a-zA-Z0-9_-]{1,100}$/.test(cleanId) || !/^[a-zA-Z0-9_-]{1,50}$/.test(cleanSection)) {
      return NextResponse.json({ error: "Invalid invitationId or section format" }, { status: 400 });
    }

    const matches = base64Data.match(/^data:([a-zA-Z0-9.+/-]+);base64,(.+)$/);
    if (!matches || matches.length !== 3) {
      return NextResponse.json({ error: "Invalid base64 image payload" }, { status: 400 });
    }

    const ext = MIME_TO_EXT[matches[1].toLowerCase()];
    if (!ext) {
      return NextResponse.json({ error: "Unsupported image format" }, { status: 400 });
    }

    const timestamp = Date.now();
    const fileName = `bg_${cleanSection}_${timestamp}.${ext}`;

    const publicUrl = await uploadBase64ToStorage(base64Data, cleanId, fileName);

    return NextResponse.json({ success: true, url: publicUrl });
  } catch (error) {
    console.error("Error uploading background image:", error);
    return NextResponse.json({ error: "Gagal mengunggah gambar latar" }, { status: 500 });
  }
}
