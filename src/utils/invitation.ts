import crypto from "crypto";
import { getSupabaseAdmin } from "./supabaseAdmin";

/**
 * Strips any PostgREST filter control characters before interpolating into `.or(...)`.
 */
function sanitizeSlugForOrFilter(raw: string): string {
  return raw.trim().replace(/[^a-zA-Z0-9_-]/g, "");
}

export async function resolveInvitationId(
  idOrSlug: string,
  typeHint?: string
): Promise<string> {
  const trimmed = (idOrSlug || "").trim();
  if (!trimmed) return trimmed;

  const supabase = getSupabaseAdmin();

  // 1. Check if it's already a valid invitation ID (parameterized equality)
  const { data: direct } = await supabase
    .from("invitations")
    .select("id")
    .eq("id", trimmed)
    .limit(1);

  if (direct && direct.length > 0) {
    return direct[0].id;
  }

  // 2. Look up by link_tamu or link_undangan containing the sanitized slug segment
  const safeSlug = sanitizeSlugForOrFilter(trimmed);
  if (!safeSlug) return trimmed;

  let matchedQuery = supabase
    .from("invitations")
    .select("id")
    .or(
      `link_tamu.ilike.%/${safeSlug},link_tamu.ilike.%/${safeSlug}/,link_undangan.ilike.%/${safeSlug},link_undangan.ilike.%/${safeSlug}/`
    )
    .limit(1);

  if (typeHint) {
    matchedQuery = matchedQuery.ilike("type", typeHint.trim());
  }

  const { data: matched } = await matchedQuery;

  if (matched && matched.length > 0) {
    return matched[0].id;
  }

  return trimmed;
}

export async function resolveInvitationRow(idOrSlug: string) {
  const trimmed = (idOrSlug || "").trim();
  if (!trimmed) return null;

  const supabase = getSupabaseAdmin();

  // 1. Direct match on ID
  const { data: direct } = await supabase
    .from("invitations")
    .select("id, receptionist_pin, is_pro")
    .eq("id", trimmed)
    .limit(1);

  if (direct && direct.length > 0) {
    return direct[0];
  }

  // 2. Slug match in links (sanitized against PostgREST filter injection)
  const safeSlug = sanitizeSlugForOrFilter(trimmed);
  if (!safeSlug) return null;

  const { data: matched } = await supabase
    .from("invitations")
    .select("id, receptionist_pin, is_pro")
    .or(
      `link_tamu.ilike.%/${safeSlug},link_tamu.ilike.%/${safeSlug}/,link_undangan.ilike.%/${safeSlug},link_undangan.ilike.%/${safeSlug}/`
    )
    .limit(1);

  if (matched && matched.length > 0) {
    return matched[0];
  }

  return null;
}

export function generateInvitationSlug(type: string, fullName: string): string {
  const cleanType = (type || "event")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "") || "event";
  const cleanName = (fullName || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const randomSuffix = crypto.randomBytes(4).toString("hex");
  return `${cleanType}_${cleanName || "tamu"}-${randomSuffix}`;
}

export function calculateExpiryDate(eventDate?: string): string {
  let baseDate = new Date();
  if (eventDate) {
    const parsed = Date.parse(eventDate);
    if (!isNaN(parsed)) {
      baseDate = new Date(parsed);
    }
  }
  baseDate.setMonth(baseDate.getMonth() + 3);
  return baseDate.toISOString();
}
