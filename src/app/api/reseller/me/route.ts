import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { validateResellerSession, type ResellerRecord } from "../../../../utils/auth";
import { getSupabaseAdmin } from "../../../../utils/supabaseAdmin";
import { uploadBase64ToStorage } from "../../../../utils/storage";
import {
  normalizeLandingPlan,
  normalizeLandingTheme,
  sanitizeLandingSlug,
  sanitizeStorefrontConfig,
} from "../../../../utils/storefront";

export const dynamic = "force-dynamic";

function parseRetailPrice(val: unknown, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.round(n);
}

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
    landingPlan: normalizeLandingPlan(r.landing_plan),
    landingActive: Boolean(r.landing_active),
    landingExpiresAt: r.landing_expires_at || null,
    landingSlug: r.landing_slug || "",
    customDomain: r.custom_domain || "",
    customDomainVerified: Boolean(r.custom_domain_verified),
    landingTheme: normalizeLandingTheme(r.landing_theme),
    landingHeadline: r.landing_headline || "",
    landingSubheadline: r.landing_subheadline || "",
    landingInstagram: r.landing_instagram || "",
    sellPriceRegular: Number(r.sell_price_regular ?? 50000),
    sellPricePro: Number(r.sell_price_pro ?? 99000),
    storefrontConfig: sanitizeStorefrontConfig(r.storefront_config),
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

// PATCH /api/reseller/me — Update own profile, white-label branding & storefront customization
// NEVER allows self-modifying status, wholesale prices, landing_plan, landing_active, landing_expires_at, or custom_domain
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

    // Storefront customization fields (allowed only when reseller has a paid landing plan)
    const currentPlan = normalizeLandingPlan(auth.reseller.landing_plan);
    const hasLandingAddon = currentPlan !== "standard";

    if (hasLandingAddon) {
      if (body.landingTheme !== undefined) {
        updates.landing_theme = normalizeLandingTheme(body.landingTheme);
      }
      if (body.landingHeadline !== undefined) {
        updates.landing_headline =
          String(body.landingHeadline || "").trim().slice(0, 140) || null;
      }
      if (body.landingSubheadline !== undefined) {
        updates.landing_subheadline =
          String(body.landingSubheadline || "").trim().slice(0, 280) || null;
      }
      if (body.landingInstagram !== undefined) {
        updates.landing_instagram =
          String(body.landingInstagram || "").trim().slice(0, 80) || null;
      }
      if (body.sellPriceRegular !== undefined) {
        updates.sell_price_regular = parseRetailPrice(
          body.sellPriceRegular,
          Number(auth.reseller.sell_price_regular ?? 50000)
        );
      }
      if (body.sellPricePro !== undefined) {
        updates.sell_price_pro = parseRetailPrice(
          body.sellPricePro,
          Number(auth.reseller.sell_price_pro ?? 99000)
        );
      }
      if (body.landingSlug !== undefined) {
        const slugCheck = sanitizeLandingSlug(body.landingSlug);
        if (!slugCheck.valid) {
          return NextResponse.json({ error: slugCheck.error }, { status: 400 });
        }
        if (!slugCheck.value) {
          return NextResponse.json(
            { error: "Slug toko tidak boleh kosong saat paket Landing Page aktif." },
            { status: 400 }
          );
        }
        updates.landing_slug = slugCheck.value;
      }
      if (body.storefrontConfig !== undefined) {
        updates.storefront_config = sanitizeStorefrontConfig(body.storefrontConfig);
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ success: true, reseller: formatResellerProfile(auth.reseller) });
    }

    const supabase = getSupabaseAdmin();
    let { data, error } = await supabase
      .from("resellers")
      .update(updates)
      .eq("id", auth.reseller.id)
      .select()
      .single();

    // If storefront_config column hasn't been migrated yet, retry core fields cleanly
    if (
      error &&
      String(error.message || "").toLowerCase().includes("storefront_config") &&
      updates.storefront_config !== undefined
    ) {
      const { storefront_config: _dropped, ...fallbackUpdates } = updates;
      if (Object.keys(fallbackUpdates).length > 0) {
        const retry = await supabase
          .from("resellers")
          .update(fallbackUpdates)
          .eq("id", auth.reseller.id)
          .select()
          .single();
        data = retry.data;
        error = retry.error;
        if (!error && data) {
          return NextResponse.json({
            success: true,
            warning:
              "Pengaturan dasar tersimpan, namun kustom Paket/Testimoni/FAQ memerlukan migrasi SQL storefront_config di Supabase.",
            reseller: formatResellerProfile(data as ResellerRecord),
          });
        }
      } else {
        return NextResponse.json(
          {
            error:
              "Kolom storefront_config belum tersedia di database. Jalankan SQL migrasi 20261224_reseller_storefront_config.sql di Supabase terlebih dahulu.",
          },
          { status: 500 }
        );
      }
    }

    if (error || !data) {
      const lower = String(error?.message || "").toLowerCase();
      if (lower.includes("duplicate") || lower.includes("unique")) {
        return NextResponse.json(
          { error: "Slug toko tersebut sudah dipakai. Silakan pilih nama slug lain." },
          { status: 400 }
        );
      }
      if (lower.includes("does not exist") && lower.includes("column")) {
        return NextResponse.json(
          {
            error:
              "Fitur Landing Page sedang disiapkan oleh admin (migrasi database belum dijalankan).",
          },
          { status: 500 }
        );
      }
      return NextResponse.json(
        { error: error?.message || "Gagal memperbarui profil brand." },
        { status: 500 }
      );
    }

    const nextSlug = String(data.landing_slug || "").trim().toLowerCase();
    const prevSlug = String(auth.reseller.landing_slug || "").trim().toLowerCase();
    if (nextSlug) {
      try {
        revalidatePath(`/toko/${nextSlug}`);
      } catch {}
    }
    if (prevSlug && prevSlug !== nextSlug) {
      try {
        revalidatePath(`/toko/${prevSlug}`);
      } catch {}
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
