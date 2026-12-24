import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { getSupabaseAdmin } from "./supabaseAdmin";

const DEFAULT_ADMIN_EMAILS = ["fauzanr644@gmail.com"];

export interface ResellerRecord {
  id: string;
  auth_user_id: string;
  email: string;
  owner_name: string;
  whatsapp: string;
  status: "active" | "suspended";
  price_regular: number;
  price_pro: number;
  brand_name: string;
  logo_url: string | null;
  footer_text: string | null;
  hide_brand_footer: boolean;
  admin_notes: string | null;
  landing_plan?: "standard" | "landing_subdomain" | "landing_domain" | null;
  landing_active?: boolean | null;
  landing_expires_at?: string | null;
  landing_slug?: string | null;
  custom_domain?: string | null;
  custom_domain_verified?: boolean | null;
  landing_theme?: "minimalist" | "luxury" | "friendly" | null;
  landing_headline?: string | null;
  landing_subheadline?: string | null;
  landing_instagram?: string | null;
  sell_price_regular?: number | null;
  sell_price_pro?: number | null;
  storefront_config?: Record<string, any> | null;
  created_at: string;
  updated_at: string;
}

export interface AdminAuthContext {
  user: User;
}

export type ResellerAuthResult =
  | { ok: true; user: User; reseller: ResellerRecord }
  | {
      ok: false;
      status: 401 | 403;
      code: "UNAUTHORIZED" | "FORBIDDEN" | "SUSPENDED";
      error: string;
    };

function getAllowedAdminEmails(): Set<string> {
  const emails = new Set<string>(DEFAULT_ADMIN_EMAILS.map((e) => e.toLowerCase()));
  const envRaw = process.env.ADMIN_EMAILS;
  if (envRaw && envRaw.trim() !== "") {
    envRaw
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)
      .forEach((e) => emails.add(e));
  }
  return emails;
}

export function extractBearerToken(request: Request): string | null {
  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (!token || token.length < 10) {
    return null;
  }
  return token;
}

export async function getAuthenticatedUser(request: Request): Promise<User | null> {
  const token = extractBearerToken(request);
  if (!token) return null;

  try {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser(token);
    if (error || !user) return null;
    return user;
  } catch {
    return null;
  }
}

/**
 * Strict Admin check:
 * - Always rejects accounts with app_metadata.role === "reseller".
 * - Allows accounts with app_metadata.role === "admin" OR email in ADMIN_EMAILS / DEFAULT_ADMIN_EMAILS.
 * - Fails closed for all other users.
 */
export function isAdminUser(user: User | null | undefined): boolean {
  if (!user) return false;

  const role = String(user.app_metadata?.role || "").toLowerCase();
  if (role === "reseller") {
    return false;
  }
  if (role === "admin") {
    return true;
  }

  const userEmail = (user.email || "").toLowerCase();
  if (!userEmail) return false;

  return getAllowedAdminEmails().has(userEmail);
}

export async function validateAdminSession(
  request: Request
): Promise<AdminAuthContext | null> {
  const user = await getAuthenticatedUser(request);
  if (!user || !isAdminUser(user)) {
    return null;
  }
  return { user };
}

/**
 * Backward-compatible Admin session validator used by all /api/admin/* routes.
 */
export async function validateSession(request: Request): Promise<boolean> {
  const ctx = await validateAdminSession(request);
  return ctx !== null;
}

/**
 * Strict Reseller session validator for /api/reseller/* routes.
 * Requires app_metadata.role === "reseller" AND an active row in public.resellers.
 */
export async function validateResellerSession(
  request: Request
): Promise<ResellerAuthResult> {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return {
      ok: false,
      status: 401,
      code: "UNAUTHORIZED",
      error: "Sesi tidak valid atau telah berakhir. Silakan login kembali.",
    };
  }

  const role = String(user.app_metadata?.role || "").toLowerCase();
  if (role !== "reseller") {
    return {
      ok: false,
      status: 403,
      code: "FORBIDDEN",
      error: "Akun ini tidak memiliki akses portal reseller.",
    };
  }

  try {
    const adminClient = getSupabaseAdmin();
    const { data, error } = await adminClient
      .from("resellers")
      .select("*")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (error || !data) {
      return {
        ok: false,
        status: 403,
        code: "FORBIDDEN",
        error: "Profil reseller tidak ditemukan. Hubungi admin Bintarti.",
      };
    }

    const reseller = data as ResellerRecord;
    if (reseller.status !== "active") {
      return {
        ok: false,
        status: 403,
        code: "SUSPENDED",
        error:
          "Akun reseller Anda sedang dinonaktifkan sementara. Silakan hubungi admin Bintarti.",
      };
    }

    return { ok: true, user, reseller };
  } catch (err) {
    console.error("Reseller session validation error:", err);
    return {
      ok: false,
      status: 403,
      code: "FORBIDDEN",
      error: "Gagal memverifikasi akun reseller.",
    };
  }
}
