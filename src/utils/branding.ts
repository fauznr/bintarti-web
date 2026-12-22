import { cache } from "react";
import { getSupabaseAdmin } from "./supabaseAdmin";
import {
  type LandingPlan,
  type LandingTheme,
  isLandingExpired,
  normalizeLandingPlan,
  normalizeLandingTheme,
} from "./storefront";

export interface TenantBranding {
  isWhiteLabel: boolean;
  resellerId: string | null;
  brandName: string;
  logoUrl: string;
  footerText: string;
  hideFooter: boolean;
  whatsapp: string;
}

export interface ResellerStorefront {
  id: string;
  slug: string;
  brandName: string;
  ownerName: string;
  logoUrl: string;
  footerText: string;
  hideBrandFooter: boolean;
  whatsapp: string;
  instagram: string;
  landingPlan: LandingPlan;
  landingTheme: LandingTheme;
  headline: string;
  subheadline: string;
  sellPriceRegular: number;
  sellPricePro: number;
  customDomain: string;
}

export interface PublicResellerBrandingRow {
  id: string;
  brand_name: string;
  logo_url?: string | null;
  footer_text?: string | null;
  hide_brand_footer?: boolean | null;
  whatsapp?: string | null;
}

export const DEFAULT_BINTARTI_BRANDING: TenantBranding = {
  isWhiteLabel: false,
  resellerId: null,
  brandName: "Bintarti",
  logoUrl: "/logo.png",
  footerText: "© 2026 Bintarti. All rights reserved.",
  hideFooter: false,
  whatsapp: "6285156585659",
};

/**
 * Pure mapper from a public reseller row to TenantBranding.
 * Never exposes internal/billing fields (email, wholesale prices, admin_notes).
 */
export function buildBrandingFromReseller(
  row?: PublicResellerBrandingRow | null
): TenantBranding {
  if (!row || !row.brand_name?.trim()) {
    return { ...DEFAULT_BINTARTI_BRANDING };
  }

  const brandName = row.brand_name.trim();
  const customFooter = row.footer_text?.trim();
  const logoUrl = row.logo_url?.trim() || "";

  return {
    isWhiteLabel: true,
    resellerId: row.id,
    brandName,
    logoUrl,
    footerText: customFooter || `© 2026 ${brandName}. All rights reserved.`,
    hideFooter: Boolean(row.hide_brand_footer),
    whatsapp: row.whatsapp?.trim() || "",
  };
}

/**
 * Server-side lookup of public white-label branding for a given reseller_id.
 * Gracefully falls back to DEFAULT_BINTARTI_BRANDING if reseller_id is null or table is not yet migrated.
 */
export async function getBrandingForResellerId(
  resellerId?: string | null
): Promise<TenantBranding> {
  if (!resellerId || typeof resellerId !== "string" || !resellerId.trim()) {
    return { ...DEFAULT_BINTARTI_BRANDING };
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("resellers")
      .select("id, brand_name, logo_url, footer_text, hide_brand_footer, whatsapp")
      .eq("id", resellerId.trim())
      .maybeSingle();

    if (error || !data) {
      return { ...DEFAULT_BINTARTI_BRANDING };
    }

    return buildBrandingFromReseller(data as PublicResellerBrandingRow);
  } catch {
    return { ...DEFAULT_BINTARTI_BRANDING };
  }
}

/**
 * Server-side lookup of public white-label branding directly from an invitation ID.
 */
export async function getBrandingForInvitationId(
  invitationId?: string | null
): Promise<TenantBranding> {
  if (!invitationId || typeof invitationId !== "string" || !invitationId.trim()) {
    return { ...DEFAULT_BINTARTI_BRANDING };
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("invitations")
      .select("reseller_id")
      .eq("id", invitationId.trim())
      .maybeSingle();

    if (error || !data?.reseller_id) {
      return { ...DEFAULT_BINTARTI_BRANDING };
    }

    return getBrandingForResellerId(data.reseller_id as string);
  } catch {
    return { ...DEFAULT_BINTARTI_BRANDING };
  }
}

/**
 * Server-side lookup of public white-label branding by storefront landing_slug.
 * Used when a prospect opens a theme demo preview (?ref=<slug>) from a reseller's landing page.
 */
export async function getBrandingForLandingSlug(
  slug?: string | null
): Promise<TenantBranding> {
  const cleanSlug = String(slug || "")
    .trim()
    .toLowerCase();
  if (!cleanSlug) {
    return { ...DEFAULT_BINTARTI_BRANDING };
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("resellers")
      .select(
        "id, status, brand_name, logo_url, footer_text, hide_brand_footer, whatsapp, landing_plan, landing_active, landing_expires_at"
      )
      .ilike("landing_slug", cleanSlug)
      .maybeSingle();

    if (error || !data) {
      return { ...DEFAULT_BINTARTI_BRANDING };
    }

    if (
      data.status !== "active" ||
      normalizeLandingPlan(data.landing_plan) === "standard" ||
      !data.landing_active ||
      isLandingExpired(data.landing_expires_at)
    ) {
      return { ...DEFAULT_BINTARTI_BRANDING };
    }

    return buildBrandingFromReseller(data as PublicResellerBrandingRow);
  } catch {
    return { ...DEFAULT_BINTARTI_BRANDING };
  }
}

const PUBLIC_STOREFRONT_COLUMNS =
  "id, status, brand_name, owner_name, logo_url, footer_text, hide_brand_footer, whatsapp, landing_plan, landing_active, landing_expires_at, landing_slug, custom_domain, landing_theme, landing_headline, landing_subheadline, landing_instagram, sell_price_regular, sell_price_pro";

function mapRowToStorefront(row: any): ResellerStorefront | null {
  if (!row || row.status !== "active") return null;
  const plan = normalizeLandingPlan(row.landing_plan);
  if (plan === "standard") return null;
  if (!row.landing_active) return null;
  if (isLandingExpired(row.landing_expires_at)) return null;
  const slug = String(row.landing_slug || "").trim().toLowerCase();
  if (!slug) return null;

  const brandName = String(row.brand_name || "").trim();
  if (!brandName) return null;

  return {
    id: row.id,
    slug,
    brandName,
    ownerName: String(row.owner_name || "").trim(),
    logoUrl: String(row.logo_url || "").trim(),
    footerText:
      String(row.footer_text || "").trim() ||
      `© 2026 ${brandName}. All rights reserved.`,
    hideBrandFooter: Boolean(row.hide_brand_footer),
    whatsapp: String(row.whatsapp || "").trim(),
    instagram: String(row.landing_instagram || "").trim(),
    landingPlan: plan,
    landingTheme: normalizeLandingTheme(row.landing_theme),
    headline: String(row.landing_headline || "").trim(),
    subheadline: String(row.landing_subheadline || "").trim(),
    sellPriceRegular: Math.max(0, Number(row.sell_price_regular ?? 50000)),
    sellPricePro: Math.max(0, Number(row.sell_price_pro ?? 99000)),
    customDomain: String(row.custom_domain || "").trim().toLowerCase(),
  };
}

/**
 * Server-side lookup of an active public reseller storefront by slug (/toko/[slug] or <slug>.bintarti.store).
 * Deduplicated per-request via React cache() so generateMetadata + Page only query Supabase once.
 * Never exposes private/billing fields (email, wholesale prices, admin_notes).
 */
export const getStorefrontBySlug = cache(async function getStorefrontBySlug(
  slug?: string | null
): Promise<ResellerStorefront | null> {
  const cleanSlug = String(slug || "")
    .trim()
    .toLowerCase();
  if (!cleanSlug) return null;

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("resellers")
      .select(PUBLIC_STOREFRONT_COLUMNS)
      .ilike("landing_slug", cleanSlug)
      .maybeSingle();

    if (error || !data) return null;
    return mapRowToStorefront(data);
  } catch {
    return null;
  }
});

/**
 * Server-side lookup of an active public reseller storefront by verified custom domain.
 */
export async function getStorefrontByCustomDomain(
  domain?: string | null
): Promise<ResellerStorefront | null> {
  const cleanDomain = String(domain || "")
    .trim()
    .toLowerCase()
    .replace(/^www\./, "");
  if (!cleanDomain) return null;

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("resellers")
      .select(PUBLIC_STOREFRONT_COLUMNS)
      .ilike("custom_domain", cleanDomain)
      .eq("landing_plan", "landing_domain")
      .maybeSingle();

    if (error || !data) return null;
    return mapRowToStorefront(data);
  } catch {
    return null;
  }
}
