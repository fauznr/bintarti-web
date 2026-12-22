import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getSupabaseAdmin } from "../../../../utils/supabaseAdmin";
import { validateAdminSession } from "../../../../utils/auth";
import { uploadBase64ToStorage } from "../../../../utils/storage";
import {
  normalizeLandingPlan,
  normalizeLandingTheme,
  sanitizeCustomDomain,
  sanitizeLandingSlug,
  slugifyBrandName,
} from "../../../../utils/storefront";

export const dynamic = "force-dynamic";

function formatAdminReseller(r: any, stats?: any) {
  return {
    id: r.id,
    authUserId: r.auth_user_id,
    email: r.email,
    ownerName: r.owner_name,
    whatsapp: r.whatsapp || "",
    status: r.status || "active",
    priceRegular: Number(r.price_regular ?? 25000),
    pricePro: Number(r.price_pro ?? 45000),
    brandName: r.brand_name,
    logoUrl: r.logo_url || "",
    footerText: r.footer_text || "",
    hideBrandFooter: Boolean(r.hide_brand_footer),
    adminNotes: r.admin_notes || "",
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
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    ...(stats ? { stats } : {}),
  };
}

function mapDbConstraintError(msg?: string | null): string {
  const lower = String(msg || "").toLowerCase();
  if (lower.includes("idx_resellers_landing_slug_unique") || lower.includes("landing_slug")) {
    if (lower.includes("does not exist")) {
      return "Kolom Landing Page belum tersedia di database. Jalankan file SQL migrasi 20261222_reseller_landing_pages.sql di Supabase terlebih dahulu.";
    }
    if (lower.includes("duplicate") || lower.includes("unique")) {
      return "Slug toko tersebut sudah dipakai reseller lain. Silakan pilih slug lain.";
    }
  }
  if (lower.includes("idx_resellers_custom_domain_unique") || lower.includes("custom_domain")) {
    if (lower.includes("does not exist")) {
      return "Kolom Landing Page belum tersedia di database. Jalankan file SQL migrasi 20261222_reseller_landing_pages.sql di Supabase terlebih dahulu.";
    }
    if (lower.includes("duplicate") || lower.includes("unique")) {
      return "Custom domain tersebut sudah terdaftar di akun reseller lain.";
    }
  }
  if (lower.includes("does not exist") && lower.includes("column")) {
    return "Kolom Landing Page belum tersedia di database. Jalankan file SQL migrasi 20261222_reseller_landing_pages.sql di Supabase terlebih dahulu.";
  }
  return msg || "Gagal menyimpan data reseller.";
}

function getJakartaMonthRange(monthParam?: string | null) {
  const nowJakarta = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const defaultMonth = `${nowJakarta.getUTCFullYear()}-${String(
    nowJakarta.getUTCMonth() + 1
  ).padStart(2, "0")}`;
  const month =
    monthParam && /^\d{4}-\d{2}$/.test(monthParam) ? monthParam : defaultMonth;
  const [yStr, mStr] = month.split("-");
  const year = parseInt(yStr, 10);
  const mon = parseInt(mStr, 10);

  const startIso = `${year}-${String(mon).padStart(2, "0")}-01T00:00:00+07:00`;
  const nextYear = mon === 12 ? year + 1 : year;
  const nextMon = mon === 12 ? 1 : mon + 1;
  const endIso = `${nextYear}-${String(nextMon).padStart(2, "0")}-01T00:00:00+07:00`;
  return { month, startIso, endIso };
}

function parsePrice(val: unknown, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.round(n);
}

// GET /api/admin/resellers
export async function GET(request: Request) {
  if (!(await validateAdminSession(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { month, startIso, endIso } = getJakartaMonthRange();

    const [{ data: resellers, error: resError }, { data: invRows }] = await Promise.all([
      supabase.from("resellers").select("*").order("created_at", { ascending: false }),
      supabase
        .from("invitations")
        .select("id, status, reseller_id, reseller_unit_price, reseller_billing_status, created_at")
        .not("reseller_id", "is", null),
    ]);

    if (resError) {
      console.error("Fetch resellers error:", resError);
      return NextResponse.json({ error: resError.message }, { status: 500 });
    }

    const startMs = new Date(startIso).getTime();
    const endMs = new Date(endIso).getTime();

    const statsMap = new Map<
      string,
      {
        totalOrders: number;
        monthOrders: number;
        monthAmount: number;
        unpaidOrders: number;
        unpaidAmount: number;
      }
    >();

    (invRows || []).forEach((row: any) => {
      const rid = row.reseller_id as string;
      if (!rid) return;
      if (row.status === "Menunggu Konfirmasi") return;
      const cur = statsMap.get(rid) || {
        totalOrders: 0,
        monthOrders: 0,
        monthAmount: 0,
        unpaidOrders: 0,
        unpaidAmount: 0,
      };

      const price = Number(row.reseller_unit_price || 0);
      const isPaid = row.reseller_billing_status === "paid";
      cur.totalOrders += 1;
      if (!isPaid) {
        cur.unpaidOrders += 1;
        cur.unpaidAmount += price;
      }

      const createdMs = new Date(row.created_at).getTime();
      if (!isNaN(createdMs) && createdMs >= startMs && createdMs < endMs) {
        cur.monthOrders += 1;
        cur.monthAmount += price;
      }

      statsMap.set(rid, cur);
    });

    const formatted = (resellers || []).map((r: any) => {
      const st = statsMap.get(r.id) || {
        totalOrders: 0,
        monthOrders: 0,
        monthAmount: 0,
        unpaidOrders: 0,
        unpaidAmount: 0,
      };
      return formatAdminReseller(r, st);
    });

    return NextResponse.json({ month, resellers: formatted });
  } catch (error: any) {
    console.error("Admin GET resellers error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST /api/admin/resellers — Admin manually creates a reseller account + Supabase Auth login
export async function POST(request: Request) {
  if (!(await validateAdminSession(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      {
        error:
          "SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi di server. Tambahkan Secret key Supabase di Vercel terlebih dahulu.",
      },
      { status: 500 }
    );
  }

  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const ownerName = String(body.ownerName || "").trim();
    const brandName = String(body.brandName || "").trim();
    const whatsapp = String(body.whatsapp || "").trim();
    const priceRegular = parsePrice(body.priceRegular, 25000);
    const pricePro = parsePrice(body.pricePro, 45000);
    const footerText = String(body.footerText || "").trim() || null;
    const hideBrandFooter = Boolean(body.hideBrandFooter);
    const adminNotes = String(body.adminNotes || "").trim() || null;
    const rawLogoUrl = String(body.logoUrl || "").trim();

    // Landing Page Add-On fields (optional on create)
    const landingPlan = normalizeLandingPlan(body.landingPlan);
    const landingActive =
      landingPlan === "standard" ? false : Boolean(body.landingActive);
    const landingExpiresAt =
      body.landingExpiresAt && String(body.landingExpiresAt).trim()
        ? new Date(String(body.landingExpiresAt).trim()).toISOString()
        : null;
    const landingTheme = normalizeLandingTheme(body.landingTheme);
    const sellPriceRegular = parsePrice(body.sellPriceRegular, 50000);
    const sellPricePro = parsePrice(body.sellPricePro, 99000);
    const landingHeadline = String(body.landingHeadline || "").trim() || null;
    const landingSubheadline = String(body.landingSubheadline || "").trim() || null;
    const landingInstagram = String(body.landingInstagram || "").trim() || null;

    const rawSlugInput =
      body.landingSlug !== undefined && String(body.landingSlug).trim() !== ""
        ? body.landingSlug
        : landingPlan !== "standard"
        ? slugifyBrandName(brandName)
        : "";
    const slugCheck = sanitizeLandingSlug(rawSlugInput);
    if (!slugCheck.valid) {
      return NextResponse.json({ error: slugCheck.error }, { status: 400 });
    }
    if (landingPlan !== "standard" && landingActive && !slugCheck.value) {
      return NextResponse.json(
        { error: "Slug toko wajib diisi saat mengaktifkan Add-On Landing Page." },
        { status: 400 }
      );
    }

    const domainCheck = sanitizeCustomDomain(body.customDomain);
    if (!domainCheck.valid) {
      return NextResponse.json({ error: domainCheck.error }, { status: 400 });
    }
    const customDomainVerified =
      landingPlan === "landing_domain" && Boolean(domainCheck.value)
        ? Boolean(body.customDomainVerified)
        : false;

    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Email reseller tidak valid." }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Kata sandi awal minimal 6 karakter." },
        { status: 400 }
      );
    }
    if (!ownerName || !brandName) {
      return NextResponse.json(
        { error: "Nama Pemilik dan Nama Brand wajib diisi." },
        { status: 400 }
      );
    }

    const supabaseAdmin = getSupabaseAdmin();

    // 1. Create Supabase Auth user with explicit role: "reseller" in app_metadata
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      app_metadata: { role: "reseller" },
      user_metadata: { owner_name: ownerName, brand_name: brandName },
    });

    if (authError || !authData.user) {
      console.error("Supabase auth.admin.createUser error:", authError);
      const msg =
        authError?.message?.toLowerCase().includes("already")
          ? "Email ini sudah terdaftar di sistem autentikasi."
          : authError?.message || "Gagal membuat akun login reseller.";
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const authUserId = authData.user.id;

    // 2. Upload logo if base64 data URI
    let finalLogoUrl: string | null = rawLogoUrl || null;
    if (rawLogoUrl.startsWith("data:")) {
      try {
        finalLogoUrl = await uploadBase64ToStorage(
          rawLogoUrl,
          `reseller_${authUserId}`,
          `logo_${Date.now()}.webp`
        );
      } catch (uploadErr: any) {
        await supabaseAdmin.auth.admin.deleteUser(authUserId);
        return NextResponse.json(
          { error: `Gagal mengunggah logo: ${uploadErr.message}` },
          { status: 400 }
        );
      }
    }

    // 3. Insert reseller record into public.resellers
    const insertPayload: Record<string, any> = {
      auth_user_id: authUserId,
      email,
      owner_name: ownerName,
      whatsapp,
      status: "active",
      price_regular: priceRegular,
      price_pro: pricePro,
      brand_name: brandName,
      logo_url: finalLogoUrl,
      footer_text: footerText,
      hide_brand_footer: hideBrandFooter,
      admin_notes: adminNotes,
    };

    // Only include landing columns when explicitly configured or non-default
    // (keeps account creation working even if user hasn't run landing SQL migration yet)
    const hasLandingConfig =
      landingPlan !== "standard" ||
      Boolean(slugCheck.value) ||
      Boolean(domainCheck.value) ||
      landingTheme !== "minimalist" ||
      body.landingPlan !== undefined;

    if (hasLandingConfig) {
      insertPayload.landing_plan = landingPlan;
      insertPayload.landing_active = landingActive;
      insertPayload.landing_expires_at = landingExpiresAt;
      insertPayload.landing_slug = slugCheck.value || null;
      insertPayload.custom_domain =
        landingPlan === "landing_domain" ? domainCheck.value || null : null;
      insertPayload.custom_domain_verified = customDomainVerified;
      insertPayload.landing_theme = landingTheme;
      insertPayload.landing_headline = landingHeadline;
      insertPayload.landing_subheadline = landingSubheadline;
      insertPayload.landing_instagram = landingInstagram;
      insertPayload.sell_price_regular = sellPriceRegular;
      insertPayload.sell_price_pro = sellPricePro;
    }

    let { data: inserted, error: insertError } = await supabaseAdmin
      .from("resellers")
      .insert([insertPayload])
      .select()
      .single();

    // Fallback if DB hasn't been migrated yet AND admin only selected standard plan
    if (
      insertError &&
      insertError.message?.toLowerCase().includes("column") &&
      landingPlan === "standard"
    ) {
      const basePayload = {
        auth_user_id: authUserId,
        email,
        owner_name: ownerName,
        whatsapp,
        status: "active",
        price_regular: priceRegular,
        price_pro: pricePro,
        brand_name: brandName,
        logo_url: finalLogoUrl,
        footer_text: footerText,
        hide_brand_footer: hideBrandFooter,
        admin_notes: adminNotes,
      };
      const retry = await supabaseAdmin
        .from("resellers")
        .insert([basePayload])
        .select()
        .single();
      inserted = retry.data;
      insertError = retry.error;
    }

    if (insertError || !inserted) {
      console.error("Insert reseller error:", insertError);
      // Rollback auth user so no orphan account remains
      await supabaseAdmin.auth.admin.deleteUser(authUserId);
      return NextResponse.json(
        { error: mapDbConstraintError(insertError?.message) },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      reseller: formatAdminReseller(inserted, {
        totalOrders: 0,
        monthOrders: 0,
        monthAmount: 0,
        unpaidOrders: 0,
        unpaidAmount: 0,
      }),
    });
  } catch (error: any) {
    console.error("Admin POST reseller error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PATCH /api/admin/resellers — Update reseller profile, pricing, status, or reset password
export async function PATCH(request: Request) {
  if (!(await validateAdminSession(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const id = String(body.id || "").trim();
    if (!id) {
      return NextResponse.json({ error: "ID reseller wajib diisi." }, { status: 400 });
    }

    const supabaseAdmin = getSupabaseAdmin();
    const { data: existing, error: fetchErr } = await supabaseAdmin
      .from("resellers")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr || !existing) {
      return NextResponse.json({ error: "Reseller tidak ditemukan." }, { status: 404 });
    }

    // Optional password reset
    if (body.newPassword !== undefined && String(body.newPassword).length > 0) {
      const newPassword = String(body.newPassword);
      if (newPassword.length < 6) {
        return NextResponse.json(
          { error: "Kata sandi baru minimal 6 karakter." },
          { status: 400 }
        );
      }
      const { error: pwErr } = await supabaseAdmin.auth.admin.updateUserById(
        existing.auth_user_id,
        { password: newPassword }
      );
      if (pwErr) {
        return NextResponse.json(
          { error: `Gagal mereset kata sandi: ${pwErr.message}` },
          { status: 500 }
        );
      }
    }

    const updates: Record<string, any> = {};
    if (body.ownerName !== undefined) updates.owner_name = String(body.ownerName).trim();
    if (body.brandName !== undefined) updates.brand_name = String(body.brandName).trim();
    if (body.whatsapp !== undefined) updates.whatsapp = String(body.whatsapp).trim();
    if (body.status !== undefined) {
      const s = String(body.status);
      if (s === "active" || s === "suspended") updates.status = s;
    }
    if (body.priceRegular !== undefined) {
      updates.price_regular = parsePrice(body.priceRegular, existing.price_regular);
    }
    if (body.pricePro !== undefined) {
      updates.price_pro = parsePrice(body.pricePro, existing.price_pro);
    }
    if (body.footerText !== undefined) {
      updates.footer_text = String(body.footerText || "").trim() || null;
    }
    if (body.hideBrandFooter !== undefined) {
      updates.hide_brand_footer = Boolean(body.hideBrandFooter);
    }
    if (body.adminNotes !== undefined) {
      updates.admin_notes = String(body.adminNotes || "").trim() || null;
    }
    if (body.logoUrl !== undefined) {
      const rawLogo = String(body.logoUrl || "").trim();
      if (rawLogo.startsWith("data:")) {
        updates.logo_url = await uploadBase64ToStorage(
          rawLogo,
          `reseller_${existing.auth_user_id}`,
          `logo_${Date.now()}.webp`
        );
      } else {
        updates.logo_url = rawLogo || null;
      }
    }

    // Landing Page Add-On Updates (Admin controlled)
    const nextPlan =
      body.landingPlan !== undefined
        ? normalizeLandingPlan(body.landingPlan)
        : normalizeLandingPlan(existing.landing_plan);

    if (body.landingPlan !== undefined) {
      updates.landing_plan = nextPlan;
      if (nextPlan === "standard") {
        updates.landing_active = false;
        updates.custom_domain_verified = false;
      }
    }
    if (body.landingActive !== undefined) {
      updates.landing_active = nextPlan === "standard" ? false : Boolean(body.landingActive);
    }
    if (body.landingExpiresAt !== undefined) {
      const rawExp = String(body.landingExpiresAt || "").trim();
      updates.landing_expires_at = rawExp ? new Date(rawExp).toISOString() : null;
    }
    if (body.landingSlug !== undefined) {
      const slugCheck = sanitizeLandingSlug(body.landingSlug);
      if (!slugCheck.valid) {
        return NextResponse.json({ error: slugCheck.error }, { status: 400 });
      }
      updates.landing_slug = slugCheck.value || null;
    } else if (
      nextPlan !== "standard" &&
      !existing.landing_slug &&
      (updates.landing_active || existing.landing_active)
    ) {
      const autoSlug = slugifyBrandName(String(body.brandName || existing.brand_name || ""));
      if (autoSlug) updates.landing_slug = autoSlug;
    }

    const effectiveActive =
      updates.landing_active !== undefined
        ? updates.landing_active
        : Boolean(existing.landing_active);
    const effectiveSlug =
      updates.landing_slug !== undefined ? updates.landing_slug : existing.landing_slug;

    if (nextPlan !== "standard" && effectiveActive && !effectiveSlug) {
      return NextResponse.json(
        { error: "Slug toko wajib diisi saat mengaktifkan Add-On Landing Page." },
        { status: 400 }
      );
    }

    if (body.customDomain !== undefined) {
      const domainCheck = sanitizeCustomDomain(body.customDomain);
      if (!domainCheck.valid) {
        return NextResponse.json({ error: domainCheck.error }, { status: 400 });
      }
      updates.custom_domain =
        nextPlan === "landing_domain" ? domainCheck.value || null : null;
    } else if (nextPlan !== "landing_domain" && body.landingPlan !== undefined) {
      updates.custom_domain_verified = false;
    }

    if (body.customDomainVerified !== undefined) {
      const effectiveDomain =
        updates.custom_domain !== undefined ? updates.custom_domain : existing.custom_domain;
      updates.custom_domain_verified =
        nextPlan === "landing_domain" && Boolean(effectiveDomain)
          ? Boolean(body.customDomainVerified)
          : false;
    }

    if (body.landingTheme !== undefined) {
      updates.landing_theme = normalizeLandingTheme(body.landingTheme);
    }
    if (body.landingHeadline !== undefined) {
      updates.landing_headline = String(body.landingHeadline || "").trim().slice(0, 140) || null;
    }
    if (body.landingSubheadline !== undefined) {
      updates.landing_subheadline =
        String(body.landingSubheadline || "").trim().slice(0, 280) || null;
    }
    if (body.landingInstagram !== undefined) {
      updates.landing_instagram = String(body.landingInstagram || "").trim().slice(0, 80) || null;
    }
    if (body.sellPriceRegular !== undefined) {
      updates.sell_price_regular = parsePrice(
        body.sellPriceRegular,
        Number(existing.sell_price_regular ?? 50000)
      );
    }
    if (body.sellPricePro !== undefined) {
      updates.sell_price_pro = parsePrice(
        body.sellPricePro,
        Number(existing.sell_price_pro ?? 99000)
      );
    }

    let updatedRow = existing;
    if (Object.keys(updates).length > 0) {
      const { data: saved, error: updateErr } = await supabaseAdmin
        .from("resellers")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (updateErr || !saved) {
        return NextResponse.json(
          { error: mapDbConstraintError(updateErr?.message) },
          { status: 400 }
        );
      }
      updatedRow = saved;
    }

    const nextSlug = String(updatedRow.landing_slug || "").trim().toLowerCase();
    const prevSlug = String(existing.landing_slug || "").trim().toLowerCase();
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
      reseller: formatAdminReseller(updatedRow),
    });
  } catch (error: any) {
    console.error("Admin PATCH reseller error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE /api/admin/resellers?id=<uuid>
export async function DELETE(request: Request) {
  if (!(await validateAdminSession(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = String(searchParams.get("id") || "").trim();
    if (!id) {
      return NextResponse.json({ error: "ID reseller wajib diisi." }, { status: 400 });
    }

    const supabaseAdmin = getSupabaseAdmin();
    const { data: existing, error: fetchErr } = await supabaseAdmin
      .from("resellers")
      .select("id, auth_user_id")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr || !existing) {
      return NextResponse.json({ error: "Reseller tidak ditemukan." }, { status: 404 });
    }

    // Delete reseller record first (client invitations remain intact via ON DELETE SET NULL)
    const { error: delErr } = await supabaseAdmin.from("resellers").delete().eq("id", id);
    if (delErr) {
      return NextResponse.json({ error: delErr.message }, { status: 500 });
    }

    // Remove Supabase Auth user so they can no longer log in
    if (existing.auth_user_id) {
      await supabaseAdmin.auth.admin.deleteUser(existing.auth_user_id);
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Admin DELETE reseller error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
