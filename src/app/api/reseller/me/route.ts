import { NextResponse } from "next/server";
import { validateResellerSession, type ResellerRecord } from "../../../../utils/auth";
import { getSupabaseAdmin } from "../../../../utils/supabaseAdmin";
import { uploadBase64ToStorage } from "../../../../utils/storage";

export const dynamic = "force-dynamic";

function formatResellerProfile(r: ResellerRecord) {
  return {
    id: r.id,
    email: r.email,
    ownerName: r.owner_name,
    whatsapp: r.whatsapp || "",
    status: r.status,
    priceRegular: Number(r.price_regular ?? 25000),
    pricePro: Number(r.price_pro ?? 45000),
    brandName: r.brand_name,
    logoUrl: r.logo_url || "",
    footerText: r.footer_text || "",
    hideBrandFooter: Boolean(r.hide_brand_footer),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

// GET /api/reseller/me
export async function GET(request: Request) {
  const auth = await validateResellerSession(request);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error, code: auth.code },
      { status: auth.status }
    );
  }

  return NextResponse.json({ reseller: formatResellerProfile(auth.reseller) });
}

// PATCH /api/reseller/me — Update own profile & white-label branding (never status/prices)
export async function PATCH(request: Request) {
  const auth = await validateResellerSession(request);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error, code: auth.code },
      { status: auth.status }
    );
  }

  try {
    const body = await request.json();
    const updates: Record<string, any> = {};

    if (body.ownerName !== undefined) {
      const val = String(body.ownerName).trim();
      if (!val) {
        return NextResponse.json({ error: "Nama pemilik tidak boleh kosong." }, { status: 400 });
      }
      updates.owner_name = val;
    }

    if (body.brandName !== undefined) {
      const val = String(body.brandName).trim();
      if (!val) {
        return NextResponse.json({ error: "Nama brand tidak boleh kosong." }, { status: 400 });
      }
      updates.brand_name = val;
    }

    if (body.whatsapp !== undefined) {
      updates.whatsapp = String(body.whatsapp || "").trim();
    }

    if (body.footerText !== undefined) {
      updates.footer_text = String(body.footerText || "").trim() || null;
    }

    if (body.hideBrandFooter !== undefined) {
      updates.hide_brand_footer = Boolean(body.hideBrandFooter);
    }

    if (body.logoUrl !== undefined) {
      const rawLogo = String(body.logoUrl || "").trim();
      if (rawLogo.startsWith("data:")) {
        updates.logo_url = await uploadBase64ToStorage(
          rawLogo,
          `reseller_${auth.reseller.auth_user_id}`,
          `logo_${Date.now()}.webp`
        );
      } else {
        updates.logo_url = rawLogo || null;
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ success: true, reseller: formatResellerProfile(auth.reseller) });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("resellers")
      .update(updates)
      .eq("id", auth.reseller.id)
      .select()
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Gagal memperbarui profil brand." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      reseller: formatResellerProfile(data as ResellerRecord),
    });
  } catch (error: any) {
    console.error("Reseller PATCH /me error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
