import { NextResponse } from "next/server";
import { supabase } from "../../../../utils/supabase";

export const dynamic = "force-dynamic";

// GET /api/invitations/search?query=...&type=...
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawQuery = searchParams.get("query");
    const type = searchParams.get("type"); // "whatsapp" | "shopee" | "slug"

    const query = (rawQuery || "").trim();
    if (!query || query.length < 2 || query.length > 120) {
      return NextResponse.json({ error: "Query parameter is invalid" }, { status: 400 });
    }

    const t = type || "whatsapp";
    const selectCols =
      t === "slug"
        ? "id, type, full_name, theme, status, link_undangan, link_tamu, event_date, event_time, event_location, birthday_age, child_order, is_pro, expiry_date"
        : "id, type, full_name, theme, status, link_undangan, link_tamu, event_date, event_time, event_location, birthday_age, child_order, receptionist_pin, is_pro, expiry_date";

    let supabaseQuery = supabase.from("invitations").select(selectCols);

    if (t === "whatsapp") {
      supabaseQuery = supabaseQuery.eq("whatsapp", query);
    } else if (t === "shopee") {
      supabaseQuery = supabaseQuery.eq("shopee_order", query);
    } else if (t === "slug") {
      supabaseQuery = supabaseQuery.eq("id", query);
    } else {
      return NextResponse.json({ error: "Invalid search type" }, { status: 400 });
    }

    const { data, error } = await supabaseQuery.limit(20);

    if (error) {
      console.error("Supabase search error:", error);
      return NextResponse.json({ error: "Gagal mencari data undangan" }, { status: 500 });
    }

    if (!data || data.length === 0) {
      return NextResponse.json({ found: false });
    }

    const formattedResults = (data as any[]).map((item) => ({
      found: true,
      id: item.id,
      source: item.type,
      namaAnak: item.full_name || "",
      tema: item.theme || "",
      status: item.status || "Diproses",
      linkUndangan: item.link_undangan || "",
      linkTamu: item.link_tamu || "",
      tanggalAcara: item.event_date || "",
      waktuAcara: item.event_time || "",
      tempatAcara: item.event_location || "",
      birthdayAge: item.birthday_age || "",
      childOrder: item.child_order || "",
      // Only expose receptionistPin for owner-verified lookups (whatsapp / shopee), never on public slug lookups
      ...(t !== "slug" ? { receptionistPin: item.receptionist_pin || "" } : {}),
      isPro: !!item.is_pro,
      expiryDate: item.expiry_date || null,
      originalSearchQuery: query,
      originalSearchType: t,
    }));

    if (t === "slug") {
      return NextResponse.json(formattedResults[0]);
    }

    return NextResponse.json(formattedResults);
  } catch (error) {
    console.error("Search API error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
