import crypto from "crypto";
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../../utils/supabaseAdmin";
import { getStorefrontBySlug } from "../../../../utils/branding";
import { getResellerBaseOrigin } from "../../../../utils/storefront";
import { uploadBase64ToStorage } from "../../../../utils/storage";
import { generateInvitationSlug, calculateExpiryDate } from "../../../../utils/invitation";
import { parseJsonObject } from "../../../../utils/request";

export const dynamic = "force-dynamic";

const ALLOWED_TABS = new Set(["Khitan", "Birthday", "Wedding", "Aqiqah"]);
const MAX_GALLERY_PHOTOS = 15;

// Lightweight per-IP rate limiter (max 6 pending orders / 10 minutes)
const rateBucket = new Map<string, { count: number; resetAt: number }>();
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 6;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  if (rateBucket.size > 2000) {
    for (const [k, v] of rateBucket.entries()) {
      if (v.resetAt <= now) rateBucket.delete(k);
    }
  }
  const entry = rateBucket.get(ip);
  if (!entry || entry.resetAt <= now) {
    rateBucket.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_MAX) {
    return false;
  }
  entry.count += 1;
  return true;
}

// POST /api/storefront/order
// Public white-label client order submission strictly for active Paket 2 & Paket 3 resellers.
// Creates invitation with status "Menunggu Konfirmasi" & reseller_unit_price = 0 (not billed until reseller approves).
export async function POST(request: Request) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip")?.trim() ||
      "unknown";

    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: "Terlalu banyak pengiriman dalam waktu singkat. Coba lagi beberapa menit lagi." },
        { status: 429 }
      );
    }

    const body = await parseJsonObject(request);
    if (!body) {
      return NextResponse.json({ error: "Format body JSON tidak valid." }, { status: 400 });
    }

    // Honeypot anti-bot check (silently accept)
    if (body.websiteUrl && String(body.websiteUrl).trim() !== "") {
      return NextResponse.json({
        success: true,
        orderId: "ok",
      });
    }

    const slug = String(body.slug || "").trim().toLowerCase();
    if (!slug) {
      return NextResponse.json({ error: "Identitas toko tidak ditemukan." }, { status: 400 });
    }

    // Strictly verify active Paket 2 (landing_subdomain) or Paket 3 (landing_domain) storefront
    const storefront = await getStorefrontBySlug(slug);
    if (!storefront) {
      return NextResponse.json(
        { error: "Formulir pemesanan untuk toko ini sedang tidak tersedia." },
        { status: 403 }
      );
    }

    // Verify Turnstile when hosted on bintarti.store / *.bintarti.store (or when a token is provided)
    const reqHost = (request.headers.get("host") || "").toLowerCase().split(":")[0];
    const isBintartiHost =
      reqHost === "bintarti.store" ||
      reqHost === "www.bintarti.store" ||
      reqHost.endsWith(".bintarti.store");

    const turnstileToken =
      typeof body.turnstileToken === "string" ? body.turnstileToken.trim() : "";

    if (isBintartiHost || turnstileToken) {
      const secret =
        process.env.TURNSTILE_SECRET_KEY ||
        (process.env.NODE_ENV !== "production" ? "1x0000000000000000000000000000000AA" : "");

      if (secret) {
        if (!turnstileToken) {
          return NextResponse.json(
            { error: "Harap selesaikan verifikasi keamanan terlebih dahulu." },
            { status: 400 }
          );
        }

        const verifyRes = await fetch(
          "https://challenges.cloudflare.com/turnstile/v0/siteverify",
          {
            method: "POST",
            body: `secret=${encodeURIComponent(secret)}&response=${encodeURIComponent(
              turnstileToken
            )}`,
            headers: { "content-type": "application/x-www-form-urlencoded" },
          }
        );
        const verifyData = await verifyRes.json().catch(() => ({}));
        if (!verifyData?.success) {
          return NextResponse.json(
            { error: "Verifikasi keamanan gagal. Silakan muat ulang dan coba lagi." },
            { status: 403 }
          );
        }
      }
    }

    const activeTab = String(body.activeTab || "").trim();
    const formData = (
      body.formData && typeof body.formData === "object" ? body.formData : {}
    ) as Record<string, any>;

    if (!activeTab || !ALLOWED_TABS.has(activeTab)) {
      return NextResponse.json(
        { error: "Kategori acara tidak valid (Wedding, Khitan, Aqiqah, atau Birthday)." },
        { status: 400 }
      );
    }

    const isWedding = activeTab === "Wedding";
    const computedFullName = (
      isWedding
        ? formData.fullName ||
          `${formData.groomNickname || formData.groomName || ""} & ${
            formData.brideNickname || formData.brideName || ""
          }`
        : formData.fullName || ""
    )
      .trim()
      .slice(0, 150);

    const whatsapp = String(formData.whatsapp || "").trim();

    if (!computedFullName || computedFullName === "&") {
      return NextResponse.json({ error: "Nama lengkap wajib diisi." }, { status: 400 });
    }
    if (!whatsapp) {
      return NextResponse.json({ error: "Nomor WhatsApp aktif wajib diisi." }, { status: 400 });
    }

    const generatedId = generateInvitationSlug(activeTab, computedFullName);
    const pinCode = crypto.randomInt(1000, 10000).toString();
    const primaryEventDate = String(
      isWedding
        ? formData.akadDate || formData.resepsiDate || formData.eventDate || ""
        : formData.eventDate || ""
    ).trim();
    const calculatedExpiry = calculateExpiryDate(primaryEventDate);
    const proFlag = Boolean(body.isPro ?? formData.isPro);

    const musicText =
      formData.music === "none"
        ? ""
        : formData.music === "Lainnya"
        ? String(formData.customMusic || "").trim()
        : String(formData.music || "").trim();

    const uploadSafe = async (raw: unknown, filename: string): Promise<string> => {
      if (!raw || typeof raw !== "string") return "";
      const trimmed = raw.trim();
      if (!trimmed) return "";
      if (!trimmed.startsWith("data:")) return trimmed;
      try {
        return await uploadBase64ToStorage(trimmed, generatedId, filename);
      } catch (err) {
        console.error(`Storefront order upload ${filename} failed:`, err);
        return "";
      }
    };

    const profileSource = body.profilePhoto || body.photoCover || body.photoHero;
    const [childPhotoUrl, activitiesPhotoUrl] = await Promise.all([
      uploadSafe(profileSource, `profile_${Date.now()}.webp`),
      uploadSafe(body.activitiesPhoto, `activities_${Date.now()}.webp`),
    ]);

    const galleryUrls: string[] = [];
    const rawGallery = Array.isArray(body.galleryPhotos) ? body.galleryPhotos : [];
    const cappedGallery = rawGallery.slice(0, MAX_GALLERY_PHOTOS);
    for (let i = 0; i < cappedGallery.length; i++) {
      const uploaded = await uploadSafe(cappedGallery[i], `gallery_${Date.now()}_${i + 1}.webp`);
      if (uploaded) galleryUrls.push(uploaded);
    }

    let notesJson: string | null = null;
    if (isWedding) {
      const [
        heroPhotoUrl,
        groomPhotoUrl,
        bridePhotoUrl,
        storyPhotoUrl,
        closingPhotoUrl,
        ourStoryPhotoUrl,
        saveTheDateBgUrl,
        quoteBgUrl,
        loveStoryBgUrl,
        eventBgUrl,
        dresscodeBgUrl,
        ourMomentBgUrl,
        giftBgUrl,
        rsvpBgUrl,
        qrBgUrl,
      ] = await Promise.all([
        uploadSafe(body.photoHero, "hero.webp"),
        uploadSafe(body.photoGroom, "groom.webp"),
        uploadSafe(body.photoBride, "bride.webp"),
        uploadSafe(body.photoStory, "story.webp"),
        uploadSafe(body.photoClosing, "closing.webp"),
        uploadSafe(body.ourStoryPhoto, "our_story_photo.webp"),
        uploadSafe(body.saveTheDateBg, "save_the_date_bg.webp"),
        uploadSafe(body.quoteBg, "quote_bg.webp"),
        uploadSafe(body.loveStoryBg, "love_story_bg.webp"),
        uploadSafe(body.eventBg, "event_bg.webp"),
        uploadSafe(body.dresscodeBg, "dresscode_bg.webp"),
        uploadSafe(body.ourMomentBg, "our_moment_bg.webp"),
        uploadSafe(body.giftBg, "gift_bg.webp"),
        uploadSafe(body.rsvpBg, "rsvp_bg.webp"),
        uploadSafe(body.qrBg, "qr_bg.webp"),
      ]);

      let bankAccountsList: any[] = [];
      if (Array.isArray(formData.bankAccounts)) {
        bankAccountsList = formData.bankAccounts;
      } else if (typeof formData.bankAccount === "string" && formData.bankAccount.trim()) {
        try {
          const parsed = JSON.parse(formData.bankAccount);
          if (Array.isArray(parsed)) bankAccountsList = parsed;
        } catch {
          // ignore
        }
      }
      bankAccountsList = bankAccountsList.filter(
        (b: any) =>
          String(b?.bankName || "").trim() !== "" ||
          String(b?.accountNumber || "").trim() !== "" ||
          String(b?.recipientName || "").trim() !== ""
      );

      const hasResepsi = formData.hasResepsi !== false;
      const enableDresscode = Boolean(formData.enableDresscode);
      const validDresscodes =
        enableDresscode && Array.isArray(formData.dresscodes)
          ? formData.dresscodes
              .map((d: any) => ({
                name: String(d?.name || "").trim(),
                hex: String(d?.hex || "").trim(),
              }))
              .filter((d: any) => d.name || d.hex)
          : [];

      const rawBgVid = String(formData.bgVideoUrl || "").trim();
      const cleanBgVideoUrl =
        rawBgVid && rawBgVid !== "https://" && rawBgVid !== "http://" ? rawBgVid : "";
      const rundownList = Array.isArray(formData.scheduleList)
        ? formData.scheduleList
            .map((s: any) => ({
              time: String(s?.time || "").trim(),
              title: String(s?.description || s?.title || "").trim(),
            }))
            .filter((s: any) => s.time || s.title)
        : [];

      notesJson = JSON.stringify({
        groomName: String(formData.groomName || "").trim(),
        groomNickname: String(formData.groomNickname || "").trim(),
        groomInstagram: String(formData.groomInstagram || "").trim(),
        groomParents: String(formData.groomParents || "").trim(),
        brideName: String(formData.brideName || "").trim(),
        brideNickname: String(formData.brideNickname || "").trim(),
        brideInstagram: String(formData.brideInstagram || "").trim(),
        brideParents: String(formData.brideParents || "").trim(),
        akadTitle: String(formData.akadTitle || "").trim(),
        akadDate: String(formData.akadDate || formData.eventDate || "").trim(),
        akadTime: String(formData.akadTime || formData.eventTime || "").trim(),
        akadLocation: String(formData.akadLocation || formData.eventLocation || "").trim(),
        akadGmaps: String(formData.akadGmaps || formData.mapsLink || "").trim(),
        resepsiTitle: hasResepsi ? String(formData.resepsiTitle || "").trim() : "",
        resepsiDate: hasResepsi ? String(formData.resepsiDate || formData.eventDate || "").trim() : "",
        resepsiTime: hasResepsi ? String(formData.resepsiTime || formData.eventTime || "").trim() : "",
        resepsiLocation: hasResepsi ? String(formData.resepsiLocation || formData.eventLocation || "").trim() : "",
        resepsiGmaps: hasResepsi ? String(formData.resepsiGmaps || "").trim() : "",
        rundown: rundownList,
        accentColor: String(formData.accentColor || "").trim(),
        bgVideoUrl: cleanBgVideoUrl,
        liveStreamingUrl: String(formData.liveStreamingUrl || "").trim(),
        quote: String(formData.openingQuote || formData.quote || "").trim(),
        quoteSource: String(formData.openingQuoteSource || formData.quoteSource || "").trim(),
        closingQuote: String(formData.closingQuote || "").trim(),
        closingQuoteSource: String(formData.closingQuoteSource || "").trim(),
        dresscodes: validDresscodes,
        dresscodeNote: enableDresscode ? String(formData.dresscodeNote || "").trim() : "",
        loveStory: Array.isArray(formData.loveStoryList)
          ? formData.loveStoryList.filter(
              (s: any) =>
                s &&
                (String(s.year || "").trim() ||
                  String(s.title || "").trim() ||
                  String(s.description || s.desc || "").trim())
            )
          : [],
        bankAccounts: bankAccountsList,
        giftAddress: String(formData.giftAddress || "").trim(),
        youtubeVideo: String(formData.youtubeVideo || formData.videoLink || "").trim(),
        isPro: proFlag,
        groomPhotoUrl,
        bridePhotoUrl,
        storyPhotoUrl,
        heroPhotoUrl,
        closingPhotoUrl,
        ourStoryPhotoUrl,
        saveTheDateBgUrl,
        quoteBgUrl,
        loveStoryBgUrl,
        eventBgUrl,
        dresscodeBgUrl,
        ourMomentBgUrl,
        giftBgUrl,
        rsvpBgUrl,
        qrBgUrl,
        adminNoteText: "",
      });
    }

    const bankAccountStr =
      typeof formData.bankAccount === "string"
        ? formData.bankAccount.trim() || null
        : Array.isArray(formData.bankAccounts)
        ? JSON.stringify(formData.bankAccounts)
        : null;

    const baseOrigin = getResellerBaseOrigin({
      status: "active",
      landingPlan: storefront.landingPlan,
      landingActive: true,
      landingSlug: storefront.slug,
      customDomain: storefront.customDomain,
      customDomainVerified: storefront.customDomainVerified,
    });

    const insertData = {
      id: generatedId,
      type: activeTab,
      full_name: computedFullName,
      nickname: isWedding
        ? `${String(formData.groomNickname || "").trim()} & ${String(
            formData.brideNickname || ""
          ).trim()}`.replace(/^&\s*|\s*&$/g, "")
        : String(formData.nickname || "").trim(),
      parents_name: isWedding
        ? `${String(formData.groomParents || "").trim()} / ${String(
            formData.brideParents || ""
          ).trim()}`.replace(/^\/\s*|\s*\/$/g, "")
        : String(formData.parentsName || "").trim(),
      child_order: formData.childOrder ? String(formData.childOrder).trim() : null,
      birthday_age: formData.birthdayAge ? String(formData.birthdayAge).trim() : null,
      whatsapp,
      shopee_order: formData.shopeeOrder ? String(formData.shopeeOrder).trim() : "",
      theme: formData.theme ? String(formData.theme).trim() : "",
      music: musicText,
      event_date: primaryEventDate,
      event_time: String(
        isWedding
          ? formData.akadTime || formData.resepsiTime || formData.eventTime || ""
          : formData.eventTime || ""
      ).trim(),
      event_location: String(
        isWedding
          ? formData.akadLocation || formData.resepsiLocation || formData.eventLocation || ""
          : formData.eventLocation || ""
      ).trim(),
      schedule: formData.schedule ? String(formData.schedule).trim() : null,
      invited_guests: formData.invitedGuests ? String(formData.invitedGuests).trim() : null,
      bank_account: bankAccountStr,
      gift_address: formData.giftAddress ? String(formData.giftAddress).trim() : null,
      maps_link: String(
        isWedding ? formData.akadGmaps || formData.mapsLink || "" : formData.mapsLink || ""
      ).trim(),
      video_link: String(
        isWedding ? formData.youtubeVideo || formData.videoLink || "" : formData.videoLink || ""
      ).trim(),
      child_photo_url: childPhotoUrl || null,
      activities_photo_url: activitiesPhotoUrl || null,
      gallery_images: galleryUrls,
      is_pro: proFlag,
      status: "Menunggu Konfirmasi",
      receptionist_pin: pinCode,
      expiry_date: calculatedExpiry,
      notes: notesJson,
      link_undangan: `${baseOrigin}/${generatedId}`,
      link_tamu: `${baseOrigin}/${generatedId}?to=`,
      reseller_id: storefront.id,
      created_by_role: "customer",
      reseller_unit_price: 0,
      reseller_billing_status: "unpaid",
    };

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("invitations")
      .insert([insertData])
      .select("id, full_name, type, theme, is_pro")
      .single();

    if (error || !data) {
      console.error("Storefront client order insert error:", error);
      return NextResponse.json(
        { error: "Gagal mengirim pesanan. Silakan coba lagi." },
        { status: 500 }
      );
    }

    const retailPrice = proFlag ? storefront.sellPricePro : storefront.sellPriceRegular;

    // Trigger Web Push Notification strictly to the owning reseller's subscribed devices
    try {
      const publicVapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      const privateVapidKey = process.env.VAPID_PRIVATE_KEY;
      const vapidSubject = process.env.VAPID_SUBJECT;

      if (publicVapidKey && privateVapidKey && vapidSubject) {
        const webpush = require("web-push");
        webpush.setVapidDetails(vapidSubject, publicVapidKey, privateVapidKey);

        const { data: subsData, error: subsErr } = await supabase
          .from("push_subscriptions")
          .select("endpoint, subscription")
          .eq("reseller_id", storefront.id);

        if (!subsErr && subsData && subsData.length > 0) {
          const payload = JSON.stringify({
            title: `Pesanan Baru — ${storefront.brandName}`,
            body: `${data.full_name} (${data.theme || data.type}${proFlag ? " • PRO" : ""}) menunggu konfirmasi Anda.`,
            icon: storefront.logoUrl || "/icon.png",
            url: "/reseller",
          });

          await Promise.all(
            subsData.map((subRow: any) =>
              webpush.sendNotification(subRow.subscription, payload).catch((err: any) => {
                if (err?.statusCode === 404 || err?.statusCode === 410) {
                  supabase
                    .from("push_subscriptions")
                    .delete()
                    .eq("endpoint", subRow.endpoint)
                    .then(() => {});
                }
              })
            )
          );
        }
      }
    } catch (pushErr) {
      console.error("Reseller storefront push error:", pushErr);
    }

    return NextResponse.json({
      success: true,
      orderId: data.id,
      summary: {
        fullName: data.full_name,
        type: data.type,
        theme: data.theme,
        isPro: Boolean(data.is_pro),
        retailPrice,
      },
    });
  } catch (error: any) {
    console.error("POST /api/storefront/order error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat memproses formulir." },
      { status: 500 }
    );
  }
}
