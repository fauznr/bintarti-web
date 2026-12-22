import { NextResponse } from "next/server";
import {
  getPublicInvitationById,
  getPublicTemplateLayoutById,
} from "../../../../utils/publicInvitation";

export const dynamic = "force-dynamic";

// GET /api/invitations/public?id=<invitation_id>[&layoutOnly=1]
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = (searchParams.get("id") || "").trim();
    const layoutOnly = searchParams.get("layoutOnly") === "1";

    if (!id || !/^[a-zA-Z0-9_-]{1,120}$/.test(id)) {
      return NextResponse.json({ error: "Invalid invitation id" }, { status: 400 });
    }

    if (layoutOnly) {
      const layoutConfig = await getPublicTemplateLayoutById(id);
      if (layoutConfig === null) {
        return NextResponse.json({ found: false, layout_config: null }, { status: 404 });
      }

      return NextResponse.json(
        { found: true, id, layout_config: layoutConfig },
        {
          headers: {
            "Cache-Control": "public, max-age=60, s-maxage=120, stale-while-revalidate=600",
          },
        }
      );
    }

    const payload = await getPublicInvitationById(id);
    if (!payload) {
      return NextResponse.json({ error: "Undangan tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (error: any) {
    console.error("GET /api/invitations/public error:", error);
    return NextResponse.json({ error: "Gagal memuat data undangan." }, { status: 500 });
  }
}
