import { getSupabaseAdmin } from "./supabaseAdmin";

export interface TenantBranding {
  isWhiteLabel: boolean;
  resellerId: string | null;
  brandName: string;
  logoUrl: string;
  footerText: string;
  hideFooter: boolean;
  whatsapp: string;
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
