import { cache } from "react";
import { getSupabaseAdmin } from "./supabaseAdmin";
import {
  type LandingPlan,
  type LandingTheme,
  type StorefrontConfig,
  PRIMARY_SITE_ORIGIN,
  RESERVED_LANDING_SLUGS,
  getResellerBaseOrigin,
  isLandingExpired,
  isPrimaryHostname,
  normalizeLandingPlan,
  normalizeLandingTheme,
  sanitizeStorefrontConfig,
} from "./storefront";

export interface TenantBranding {
  isWhiteLabel: boolean;
  resellerId: string | null;
  brandName: string;
  logoUrl: string;
  footerText: string;
  hideFooter: boolean;
  whatsapp: string;
  baseOrigin: string;
  landingSlug?: string;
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
  storefrontConfig: StorefrontConfig;
  customDomain: string;
  customDomainVerified: boolean;
}

export interface PublicResellerBrandingRow {
  id: string;
  status?: string | null;
  brand_name: string;
  logo_url?: string | null;
  footer_text?: string | null;
  hide_brand_footer?: boolean | null;
  whatsapp?: string | null;
  landing_plan?: string | null;
  landing_active?: boolean | null;
  landing_expires_at?: string | null;
  landing_slug?: string | null;
  custom_domain?: string | null;
  custom_domain_verified?: boolean | null;
}

export const DEFAULT_BINTARTI_BRANDING: TenantBranding = {
  isWhiteLabel: false,
  resellerId: null,
  brandName: "Bintarti",
  logoUrl: "/logo.png",
  footerText: "© 2026 Bintarti. All rights reserved.",
  hideFooter: false,
  whatsapp: "6285156585659",
  baseOrigin: PRIMARY_SITE_ORIGIN,
  landingSlug: "",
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
  const baseOrigin = getResellerBaseOrigin(row);
  const landingSlug = String(row.landing_slug || "").trim().toLowerCase();

  return {
    isWhiteLabel: true,
    resellerId: row.id,
    brandName,
    logoUrl,
    footerText: customFooter || `© 2026 ${brandName}. All rights reserved.`,
    hideFooter: Boolean(row.hide_brand_footer),
    whatsapp: row.whatsapp?.trim() || "",
    baseOrigin,
    landingSlug,
  };
}

const PUBLIC_BRANDING_COLUMNS =
  "id, status, brand_name, logo_url, footer_text, hide_brand_footer, whatsapp, landing_plan, landing_active, landing_expires_at, landing_slug, custom_domain, custom_domain_verified";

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
      .select(PUBLIC_BRANDING_COLUMNS)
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
      .select(PUBLIC_BRANDING_COLUMNS)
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

const PUBLIC_STOREFRONT_COLUMNS_BASE =
  "id, status, brand_name, owner_name, logo_url, footer_text, hide_brand_footer, whatsapp, landing_plan, landing_active, landing_expires_at, landing_slug, custom_domain, custom_domain_verified, landing_theme, landing_headline, landing_subheadline, landing_instagram, sell_price_regular, sell_price_pro";

const PUBLIC_STOREFRONT_COLUMNS = `${PUBLIC_STOREFRONT_COLUMNS_BASE}, storefront_config`;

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
    storefrontConfig: sanitizeStorefrontConfig(row.storefront_config),
    customDomain: String(row.custom_domain || "").trim().toLowerCase(),
    customDomainVerified: Boolean(row.custom_domain_verified),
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
  if (!cleanSlug || !process.env.NEXT_PUBLIC_SUPABASE_URL) return null;

  try {
    const supabase = getSupabaseAdmin();
    let { data, error } = await supabase
      .from("resellers")
      .select(PUBLIC_STOREFRONT_COLUMNS)
      .ilike("landing_slug", cleanSlug)
      .maybeSingle();

    if (error && String(error.message || "").toLowerCase().includes("storefront_config")) {
      const retry = await supabase
        .from("resellers")
        .select(PUBLIC_STOREFRONT_COLUMNS_BASE)
        .ilike("landing_slug", cleanSlug)
        .maybeSingle();
      data = retry.data as any;
      error = retry.error;
    }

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
  if (!cleanDomain || !process.env.NEXT_PUBLIC_SUPABASE_URL) return null;

  try {
    const supabase = getSupabaseAdmin();
    let { data, error } = await supabase
      .from("resellers")
      .select(PUBLIC_STOREFRONT_COLUMNS)
      .ilike("custom_domain", cleanDomain)
      .eq("landing_plan", "landing_domain")
      .maybeSingle();

    if (error && String(error.message || "").toLowerCase().includes("storefront_config")) {
      const retry = await supabase
        .from("resellers")
        .select(PUBLIC_STOREFRONT_COLUMNS_BASE)
        .ilike("custom_domain", cleanDomain)
        .eq("landing_plan", "landing_domain")
        .maybeSingle();
      data = retry.data as any;
      error = retry.error;
    }

    if (error || !data) return null;
    return mapRowToStorefront(data);
  } catch {
    return null;
  }
}

/**
 * Server-side lookup of public white-label branding from an HTTP Host header
 * (supports <slug>.bintarti.store and verified reseller custom domains).
 */
export async function getBrandingForHost(rawHost?: string | null): Promise<TenantBranding> {
  const host = String(rawHost || "")
    .trim()
    .toLowerCase()
    .split(":")[0];

  if (!host || isPrimaryHostname(host)) {
    return { ...DEFAULT_BINTARTI_BRANDING };
  }

  if (host.endsWith(".bintarti.store")) {
    const sub = host.slice(0, -".bintarti.store".length);
    if (!sub || sub.includes(".") || RESERVED_LANDING_SLUGS.has(sub)) {
      return { ...DEFAULT_BINTARTI_BRANDING };
    }
    return getBrandingForLandingSlug(sub);
  }

  // Custom domain lookup
  const cleanDomain = host.replace(/^www\./, "");
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("resellers")
      .select(PUBLIC_BRANDING_COLUMNS)
      .ilike("custom_domain", cleanDomain)
      .eq("landing_plan", "landing_domain")
      .maybeSingle();

    if (error || !data) {
      return { ...DEFAULT_BINTARTI_BRANDING };
    }

    if (
      data.status !== "active" ||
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
