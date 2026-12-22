import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../../utils/supabaseAdmin";
import {
  DEFAULT_BINTARTI_BRANDING,
  getBrandingForHost,
  getBrandingForResellerId,
  type TenantBranding,
} from "../../../../utils/branding";
import { rewriteUrlToOrigin } from "../../../../utils/storefront";
import {
  extractBearerToken,
  validateAdminSession,
  validateResellerSession,
} from "../../../../utils/auth";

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

    // Optional privileged check for logged-in Admin or owning Reseller on slug lookup
    let isAuthorizedAdmin = false;
    let authorizedResellerId: string | null = null;
    if (t === "slug" && extractBearerToken(request)) {
      const adminCtx = await validateAdminSession(request);
      if (adminCtx) {
        isAuthorizedAdmin = true;
      } else {
        const resAuth = await validateResellerSession(request);
        if (resAuth.ok) {
          authorizedResellerId = resAuth.reseller.id;
        }
      }
    }

    const canSelectPin = t !== "slug" || isAuthorizedAdmin || Boolean(authorizedResellerId);
    const selectCols = canSelectPin
      ? "id, type, full_name, theme, status, link_undangan, link_tamu, event_date, event_time, event_location, birthday_age, child_order, receptionist_pin, is_pro, expiry_date, reseller_id"
      : "id, type, full_name, theme, status, link_undangan, link_tamu, event_date, event_time, event_location, birthday_age, child_order, is_pro, expiry_date, reseller_id";

    const supabase = getSupabaseAdmin();
    let supabaseQuery = supabase.from("invitations").select(selectCols);

    // If searched on a reseller subdomain/custom domain via WA/Shopee, scope results to that reseller
    if (t === "whatsapp" || t === "shopee") {
      const hostBranding = await getBrandingForHost(request.headers.get("host"));
      if (hostBranding.isWhiteLabel && hostBranding.resellerId) {
        supabaseQuery = supabaseQuery.eq("reseller_id", hostBranding.resellerId);
      }
    }

    if (t === "whatsapp") {
      // Match all common Indonesian WhatsApp formats (08..., 628..., +628..., with/without dashes/spaces)
      const digits = query.replace(/\D/g, "");
      const variants = new Set<string>([query]);
      if (digits.length >= 8) {
        variants.add(digits);
        if (digits.startsWith("0")) {
          variants.add("62" + digits.slice(1));
          variants.add("+62" + digits.slice(1));
        } else if (digits.startsWith("62")) {
          variants.add("0" + digits.slice(2));
          variants.add("+" + digits);
        } else if (digits.startsWith("8")) {
          variants.add("0" + digits);
          variants.add("62" + digits);
          variants.add("+62" + digits);
        }
      }
      supabaseQuery = supabaseQuery.in("whatsapp", Array.from(variants));
    } else if (t === "shopee") {
      // Case-insensitive exact match for Shopee order ID / username
      const escaped = query.replace(/[%_\\]/g, "\\$&");
      supabaseQuery = supabaseQuery.ilike("shopee_order", escaped);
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

    const uniqueResellerIds = Array.from(
      new Set(
        (data as any[])
          .map((item) => item.reseller_id)
          .filter((rid): rid is string => typeof rid === "string" && rid.trim().length > 0)
      )
    );
    const brandingMap = new Map<string, TenantBranding>();
    await Promise.all(
      uniqueResellerIds.map(async (rid) => {
        brandingMap.set(rid, await getBrandingForResellerId(rid));
      })
    );

    const formattedResults = (data as any[]).map((item) => {
      const canExposePin =
        t !== "slug" ||
        isAuthorizedAdmin ||
        (Boolean(authorizedResellerId) && item.reseller_id === authorizedResellerId);

      const itemBranding = item.reseller_id
        ? brandingMap.get(item.reseller_id) || DEFAULT_BINTARTI_BRANDING
        : DEFAULT_BINTARTI_BRANDING;

      return {
        found: true,
        id: item.id,
        source: item.type,
        namaAnak: item.full_name || "",
        tema: item.theme || "",
        status: item.status || "Diproses",
        linkUndangan: item.link_undangan
          ? rewriteUrlToOrigin(item.link_undangan, itemBranding.baseOrigin, `/${item.id}`)
          : "",
        linkTamu: item.link_tamu
          ? rewriteUrlToOrigin(item.link_tamu, itemBranding.baseOrigin, `/${item.id}?to=`)
          : "",
        tanggalAcara: item.event_date || "",
        waktuAcara: item.event_time || "",
        tempatAcara: item.event_location || "",
        birthdayAge: item.birthday_age || "",
        childOrder: item.child_order || "",
        // Expose receptionistPin for owner-verified lookups (whatsapp / shopee) OR logged-in Admin / owning Reseller
        ...(canExposePin ? { receptionistPin: item.receptionist_pin || "" } : {}),
        isPro: !!item.is_pro,
        expiryDate: item.expiry_date || null,
        branding: itemBranding,
        originalSearchQuery: query,
        originalSearchType: t,
      };
    });

    if (t === "slug") {
      return NextResponse.json(formattedResults[0]);
    }

    return NextResponse.json(formattedResults);
  } catch (error) {
    console.error("Search API error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
