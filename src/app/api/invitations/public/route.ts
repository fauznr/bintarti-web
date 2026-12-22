import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../../utils/supabaseAdmin";
import {
  DEFAULT_BINTARTI_BRANDING,
  getBrandingForResellerId,
} from "../../../../utils/branding";
import { rewriteUrlToOrigin } from "../../../../utils/storefront";

export const dynamic = "force-dynamic";

// Strictly public display columns only — NEVER expose receptionist_pin, whatsapp, shopee_order,
// reseller_unit_price, reseller_billing_status, or reseller_billing_paid_at.
const PUBLIC_INVITATION_COLUMNS =
  "id, type, theme, music, birthday_age, full_name, nickname, parents_name, child_order, event_date, event_time, event_location, schedule, invited_guests, bank_account, gift_address, maps_link, video_link, status, link_undangan, link_tamu, notes, is_pro, expiry_date, child_photo_url, gallery_images, activities_photo_url, layout_config, reseller_id, created_at";

// GET /api/invitations/public?id=<invitation_id>[&layoutOnly=1]
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = (searchParams.get("id") || "").trim();
    const layoutOnly = searchParams.get("layoutOnly") === "1";

    if (!id || !/^[a-zA-Z0-9_-]{1,120}$/.test(id)) {
      return NextResponse.json({ error: "Invalid invitation id" }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();

    if (layoutOnly) {
      const { data, error } = await supabase
        .from("invitations")
        .select("id, layout_config")
        .eq("id", id)
        .maybeSingle();

      if (error || !data) {
        return NextResponse.json({ found: false, layout_config: null }, { status: 404 });
      }

      return NextResponse.json(
        { found: true, id: data.id, layout_config: data.layout_config || null },
        {
          headers: {
            "Cache-Control": "public, max-age=60, s-maxage=120, stale-while-revalidate=600",
          },
        }
      );
    }

    const { data, error } = await supabase
      .from("invitations")
      .select(PUBLIC_INVITATION_COLUMNS)
      .eq("id", id)
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json({ error: "Undangan tidak ditemukan" }, { status: 404 });
    }

    // Strip internal adminNoteText from wedding JSON notes if present
    let safeNotes = data.notes;
    if (typeof safeNotes === "string" && safeNotes.trim().startsWith("{")) {
      try {
        const parsed = JSON.parse(safeNotes);
        if (parsed && typeof parsed === "object" && "adminNoteText" in parsed) {
          const { adminNoteText: _omit, ...rest } = parsed;
          safeNotes = JSON.stringify(rest);
        }
      } catch {
        // leave plain text notes as-is
      }
    }

    const branding = data.reseller_id
      ? await getBrandingForResellerId(data.reseller_id as string)
      : DEFAULT_BINTARTI_BRANDING;

    const normalizedLinkUndangan = data.link_undangan
      ? rewriteUrlToOrigin(data.link_undangan, branding.baseOrigin, `/${data.id}`)
      : data.link_undangan;
    const normalizedLinkTamu = data.link_tamu
      ? rewriteUrlToOrigin(data.link_tamu, branding.baseOrigin, `/${data.id}?to=`)
      : data.link_tamu;

    return NextResponse.json(
      {
        ...data,
        link_undangan: normalizedLinkUndangan,
        link_tamu: normalizedLinkTamu,
        notes: safeNotes,
        branding,
      },
      {
        headers: {
          "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (error: any) {
    console.error("GET /api/invitations/public error:", error);
    return NextResponse.json({ error: "Gagal memuat data undangan." }, { status: 500 });
  }
}
