import { cache } from "react";
import { getSupabaseAdmin } from "./supabaseAdmin";
import {
  DEFAULT_BINTARTI_BRANDING,
  getBrandingForResellerId,
  type TenantBranding,
} from "./branding";
import { rewriteUrlToOrigin } from "./storefront";

// Strictly public display columns only — NEVER expose receptionist_pin, whatsapp, shopee_order,
// reseller_unit_price, reseller_billing_status, or reseller_billing_paid_at.
export const PUBLIC_INVITATION_COLUMNS =
  "id, type, theme, music, birthday_age, full_name, nickname, parents_name, child_order, event_date, event_time, event_location, schedule, invited_guests, bank_account, gift_address, maps_link, video_link, status, link_undangan, link_tamu, notes, is_pro, expiry_date, child_photo_url, gallery_images, activities_photo_url, layout_config, reseller_id, created_at";

export interface PublicInvitationPayload {
  id: string;
  type: string;
  theme: string | null;
  music: string | null;
  birthday_age: string | null;
  full_name: string | null;
  nickname: string | null;
  parents_name: string | null;
  child_order: string | null;
  event_date: string | null;
  event_time: string | null;
  event_location: string | null;
  schedule: string | null;
  invited_guests: string | null;
  bank_account: string | null;
  gift_address: string | null;
  maps_link: string | null;
  video_link: string | null;
  status: string | null;
  link_undangan: string | null;
  link_tamu: string | null;
  notes: string | null;
  is_pro: boolean | null;
  expiry_date: string | null;
  child_photo_url: string | null;
  gallery_images: string[] | null;
  activities_photo_url: string | null;
  layout_config: any;
  reseller_id: string | null;
  created_at: string | null;
  branding: TenantBranding;
}

export const getPublicInvitationById = cache(async function getPublicInvitationById(
  rawId?: string | null
): Promise<PublicInvitationPayload | null> {
  const id = String(rawId || "").trim();
  if (!id || !/^[a-zA-Z0-9_-]{1,120}$/.test(id)) {
    return null;
  }
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return null;
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("invitations")
      .select(PUBLIC_INVITATION_COLUMNS)
      .eq("id", id)
      .maybeSingle();

    if (error || !data) {
      return null;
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

    return {
      ...(data as any),
      link_undangan: normalizedLinkUndangan,
      link_tamu: normalizedLinkTamu,
      notes: safeNotes,
      branding,
    } as PublicInvitationPayload;
  } catch {
    return null;
  }
});

export interface PublicTemplateDefaults {
  music: string | null;
  layoutConfig: any | null;
}

export const getPublicTemplateDefaultsById = cache(async function getPublicTemplateDefaultsById(
  rawId?: string | null
): Promise<PublicTemplateDefaults> {
  const id = String(rawId || "").trim();
  if (!id || !/^[a-zA-Z0-9_-]{1,120}$/.test(id)) {
    return { music: null, layoutConfig: null };
  }
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return { music: null, layoutConfig: null };
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("invitations")
      .select("id, music, layout_config")
      .eq("id", id)
      .maybeSingle();

    if (error || !data) return { music: null, layoutConfig: null };

    const colMusic = typeof data.music === "string" && data.music.trim() ? data.music.trim() : null;
    let layoutMusic: string | null = null;
    if (data.layout_config) {
      try {
        const parsed =
          typeof data.layout_config === "string"
            ? JSON.parse(data.layout_config)
            : data.layout_config;
        const m = parsed?.global?.musicUrl;
        if (typeof m === "string" && m.trim()) layoutMusic = m.trim();
      } catch {
        // ignore
      }
    }

    return {
      music: colMusic || layoutMusic,
      layoutConfig: data.layout_config || null,
    };
  } catch {
    return { music: null, layoutConfig: null };
  }
});

export const getPublicTemplateLayoutById = cache(async function getPublicTemplateLayoutById(
  rawId?: string | null
): Promise<any | null> {
  const defaults = await getPublicTemplateDefaultsById(rawId);
  return defaults.layoutConfig;
});
