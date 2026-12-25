import crypto from "crypto";
import { NextResponse } from "next/server";
import { validateResellerSession } from "../../../../utils/auth";
import { getSupabaseAdmin } from "../../../../utils/supabaseAdmin";
import { uploadBase64ToStorage, uploadWeddingNotesImages } from "../../../../utils/storage";
import { generateInvitationSlug, calculateExpiryDate } from "../../../../utils/invitation";
import { getResellerBaseOrigin, rewriteUrlToOrigin } from "../../../../utils/storefront";

export const dynamic = "force-dynamic";

function formatInvitationRow(item: any, baseOrigin?: string) {
  let weddingData: any = {};
  let cleanNotes = item.notes || "";
  if (item.type?.toLowerCase().includes("wedding") && item.notes) {
    try {
      const parsed = JSON.parse(item.notes);
      if (parsed && typeof parsed === "object") {
        const { adminNoteText, ...rest } = parsed;
        weddingData = rest;
        cleanNotes = adminNoteText || "";
      }
    } catch {
      // plain text notes
    }
  }

  return {
    id: item.id,
    type: item.type,
    whatsapp: item.whatsapp,
    shopeeOrder: item.shopee_order || "",
    theme: item.theme || "",
    music: item.music || "",
    birthdayAge: item.birthday_age || "",
    fullName: item.full_name,
    nickname: item.nickname || "",
    parentsName: item.parents_name || "",
    childOrder: item.child_order || "",
    eventDate: item.event_date || "",
    eventTime: item.event_time || "",
    eventLocation: item.event_location || "",
    schedule: item.schedule || "",
    invitedGuests: item.invited_guests || "",
    bankAccount: item.bank_account || "",
    giftAddress: item.gift_address || "",
    mapsLink: item.maps_link || "",
    videoLink: item.video_link || "",
    status: item.status || "Selesai",
    linkUndangan: rewriteUrlToOrigin(item.link_undangan, baseOrigin, `/${item.id}`),
    linkTamu: rewriteUrlToOrigin(item.link_tamu, baseOrigin, `/${item.id}?to=`),
    notes: cleanNotes,
    receptionistPin: item.receptionist_pin || "",
    isPro: !!item.is_pro,
    expiryDate: item.expiry_date || null,
    childPhotoUrl: item.child_photo_url || "",
    galleryImages: item.gallery_images || [],
    activitiesPhotoUrl: item.activities_photo_url || "",
    layoutConfig: item.layout_config || null,
    weddingData,
    resellerId: item.reseller_id || null,
    resellerUnitPrice: Number(item.reseller_unit_price || 0),
    resellerBillingStatus: item.reseller_billing_status === "paid" ? "paid" : "unpaid",
    createdAt: item.created_at,
  };
}

// GET /api/reseller/invitations — Only invitations owned by this reseller
export async function GET(request: Request) {
  const auth = await validateResellerSession(request);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error, code: auth.code },
      { status: auth.status }
    );
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("invitations")
      .select("*")
      .eq("reseller_id", auth.reseller.id)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const baseOrigin = getResellerBaseOrigin(auth.reseller);
    return NextResponse.json((data || []).map((row) => formatInvitationRow(row, baseOrigin)));
  } catch (error: any) {
    console.error("Reseller GET invitations error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

const ALLOWED_TABS = new Set(["Khitan", "Birthday", "Wedding", "Aqiqah"]);
const MAX_GALLERY_PHOTOS = 15;

// POST /api/reseller/invitations — Full official /formulir payload, immediately active ("Selesai")
export async function POST(request: Request) {
  const auth = await validateResellerSession(request);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error, code: auth.code },
      { status: auth.status }
    );
  }

  try {
    const body = await request.json();

    // Support both official /formulir structured payload ({ activeTab, formData, ...photos }) and flat fallback
    const activeTab = String(body.activeTab || body.type || "").trim();
    const formData = (body.formData && typeof body.formData === "object" ? body.formData : body) as Record<string, any>;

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
      return NextResponse.json({ error: "Nomor WhatsApp klien wajib diisi." }, { status: 400 });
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
    const unitPrice = proFlag
      ? Number(auth.reseller.price_pro ?? 45000)
      : Number(auth.reseller.price_regular ?? 25000);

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
        console.error(`Reseller upload ${filename} failed:`, err);
        return "";
      }
    };

    // 1. Upload profile / cover, activities, and gallery photos
    const profileSource = body.profilePhoto || body.photoCover || body.photoHero || formData.childPhotoUrl;
    const [childPhotoUrl, activitiesPhotoUrl] = await Promise.all([
      uploadSafe(profileSource, `profile_${Date.now()}.webp`),
      uploadSafe(body.activitiesPhoto || formData.activitiesPhotoUrl, `activities_${Date.now()}.webp`),
    ]);

    const galleryUrls: string[] = [];
    const rawGallery = Array.isArray(body.galleryPhotos)
      ? body.galleryPhotos
      : Array.isArray(formData.galleryImages)
      ? formData.galleryImages
      : [];
    const cappedGallery = rawGallery.slice(0, MAX_GALLERY_PHOTOS);
    for (let i = 0; i < cappedGallery.length; i++) {
      const uploaded = await uploadSafe(cappedGallery[i], `gallery_${Date.now()}_${i + 1}.webp`);
      if (uploaded) galleryUrls.push(uploaded);
    }

    // 2. Upload Wedding-specific photos & pack structured `notes` JSON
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

    const baseOrigin = getResellerBaseOrigin(auth.reseller);
    const insertData = {
      id: generatedId,
      type: activeTab,
      full_name: computedFullName,
      nickname: isWedding
        ? `${String(formData.groomNickname || "").trim()} & ${String(formData.brideNickname || "").trim()}`.replace(/^&\s*|\s*&$/g, "")
        : String(formData.nickname || "").trim(),
      parents_name: isWedding
        ? `${String(formData.groomParents || "").trim()} / ${String(formData.brideParents || "").trim()}`.replace(/^\/\s*|\s*\/$/g, "")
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
      status: "Selesai",
      receptionist_pin: pinCode,
      expiry_date: calculatedExpiry,
      notes: notesJson,
      link_undangan: `${baseOrigin}/${generatedId}`,
      link_tamu: `${baseOrigin}/${generatedId}?to=`,
      reseller_id: auth.reseller.id,
      created_by_role: "reseller",
      reseller_unit_price: unitPrice,
      reseller_billing_status: "unpaid",
    };

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("invitations")
      .insert([insertData])
      .select()
      .single();

    if (error || !data) {
      console.error("Reseller insert invitation error:", error);
      return NextResponse.json(
        { error: error?.message || "Gagal membuat undangan." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      invitation: data,
      formatted: formatInvitationRow(data, baseOrigin),
    });
  } catch (error: any) {
    console.error("Reseller POST invitation error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PATCH /api/reseller/invitations — Edit ONLY invitations owned by this reseller (never DELETE)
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
    const id = String(body.id || "").trim();
    if (!id || !/^[a-zA-Z0-9_-]{1,120}$/.test(id)) {
      return NextResponse.json({ error: "ID undangan tidak valid." }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data: existing, error: existingErr } = await supabase
      .from("invitations")
      .select("id, reseller_id, status, is_pro, reseller_unit_price, reseller_billing_status")
      .eq("id", id)
      .eq("reseller_id", auth.reseller.id)
      .maybeSingle();

    if (existingErr || !existing) {
      return NextResponse.json(
        { error: "Undangan tidak ditemukan atau bukan milik akun Anda." },
        { status: 404 }
      );
    }

    const isPending = existing.status === "Menunggu Konfirmasi";

    const safeStr = (v: unknown) => (v === null ? "" : String(v).trim());
    const safeNullableStr = (v: unknown) => (v === null ? null : String(v).trim() || null);

    const updates: Record<string, any> = {};
    if (body.fullName !== undefined) updates.full_name = safeStr(body.fullName);
    if (body.nickname !== undefined) updates.nickname = safeStr(body.nickname);
    if (body.parentsName !== undefined) updates.parents_name = safeStr(body.parentsName);
    if (body.childOrder !== undefined) updates.child_order = safeNullableStr(body.childOrder);
    if (body.birthdayAge !== undefined) updates.birthday_age = safeNullableStr(body.birthdayAge);
    if (body.eventDate !== undefined) updates.event_date = safeStr(body.eventDate);
    if (body.eventTime !== undefined) updates.event_time = safeStr(body.eventTime);
    if (body.eventLocation !== undefined) updates.event_location = safeStr(body.eventLocation);
    if (body.theme !== undefined) updates.theme = safeStr(body.theme);
    if (body.music !== undefined) updates.music = safeStr(body.music);
    if (body.schedule !== undefined) updates.schedule = safeNullableStr(body.schedule);
    if (body.invitedGuests !== undefined)
      updates.invited_guests = safeNullableStr(body.invitedGuests);
    if (body.bankAccount !== undefined) updates.bank_account = safeNullableStr(body.bankAccount);
    if (body.giftAddress !== undefined) updates.gift_address = safeNullableStr(body.giftAddress);
    if (body.mapsLink !== undefined) updates.maps_link = safeStr(body.mapsLink);
    if (body.videoLink !== undefined) updates.video_link = safeStr(body.videoLink);
    if (body.whatsapp !== undefined) updates.whatsapp = safeStr(body.whatsapp);
    if (body.shopeeOrder !== undefined) updates.shopee_order = safeStr(body.shopeeOrder);
    if (body.receptionistPin !== undefined) updates.receptionist_pin = safeStr(body.receptionistPin);
    if (body.notes !== undefined) {
      updates.notes =
        body.notes === null ? null : await uploadWeddingNotesImages(String(body.notes), id);
    }
    if (body.expiryDate !== undefined) {
      updates.expiry_date = body.expiryDate ? new Date(body.expiryDate).toISOString() : null;
    }

    const baseOrigin = getResellerBaseOrigin(auth.reseller);

    // Approve a pending client self-order -> activates invitation & locks wholesale billing price
    if (body.action === "approve") {
      if (!isPending) {
        return NextResponse.json(
          { error: "Undangan ini sudah berstatus aktif." },
          { status: 400 }
        );
      }
      const effectiveIsPro =
        body.isPro !== undefined ? Boolean(body.isPro) : Boolean(existing.is_pro);
      updates.status = "Selesai";
      updates.is_pro = effectiveIsPro;
      updates.reseller_unit_price = effectiveIsPro
        ? Number(auth.reseller.price_pro ?? 45000)
        : Number(auth.reseller.price_regular ?? 25000);
      updates.reseller_billing_status = "unpaid";
      updates.created_at = new Date().toISOString();
      updates.link_undangan = `${baseOrigin}/${id}`;
      updates.link_tamu = `${baseOrigin}/${id}?to=`;
    } else if (body.isPro !== undefined) {
      const nextIsPro = Boolean(body.isPro);
      if (isPending) {
        // Pending drafts can freely switch Reguler <-> PRO before activation (unit price remains 0 until approved)
        updates.is_pro = nextIsPro;
      } else {
        // Allow upgrading Reguler -> PRO on active invitations; block self-downgrade to protect recap integrity
        if (existing.is_pro && !nextIsPro) {
          return NextResponse.json(
            { error: "Downgrade dari paket PRO ke Reguler hanya dapat dilakukan oleh Admin." },
            { status: 400 }
          );
        }
        if (!existing.is_pro && nextIsPro) {
          updates.is_pro = true;
          updates.reseller_unit_price = Number(auth.reseller.price_pro ?? 45000);
        }
      }
    }

    if (body.childPhotoUrl !== undefined) {
      const raw = body.childPhotoUrl;
      if (raw && typeof raw === "string" && raw.startsWith("data:")) {
        updates.child_photo_url = await uploadBase64ToStorage(
          raw,
          id,
          `profile_${Date.now()}.webp`
        );
      } else {
        updates.child_photo_url = raw ? String(raw).trim() : null;
      }
    }

    if (body.galleryImages !== undefined) {
      const parsedImages = Array.isArray(body.galleryImages) ? body.galleryImages : [];
      const finalImages: string[] = [];
      for (let i = 0; i < parsedImages.length; i++) {
        const img = parsedImages[i];
        if (img && typeof img === "string" && img.startsWith("data:")) {
          const newUrl = await uploadBase64ToStorage(
            img,
            id,
            `gallery_${Date.now()}_${i}.webp`
          );
          finalImages.push(newUrl);
        } else if (img) {
          finalImages.push(String(img).trim());
        }
      }
      updates.gallery_images = finalImages;
    }

    if (body.activitiesPhotoUrl !== undefined) {
      const raw = body.activitiesPhotoUrl;
      if (raw && typeof raw === "string" && raw.startsWith("data:")) {
        updates.activities_photo_url = await uploadBase64ToStorage(
          raw,
          id,
          `activities_${Date.now()}.webp`
        );
      } else {
        updates.activities_photo_url = raw ? String(raw).trim() : null;
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ success: true });
    }

    const { data: saved, error: updateErr } = await supabase
      .from("invitations")
      .update(updates)
      .eq("id", id)
      .eq("reseller_id", auth.reseller.id)
      .select()
      .single();

    if (updateErr || !saved) {
      return NextResponse.json(
        { error: updateErr?.message || "Gagal menyimpan perubahan undangan." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      invitation: saved,
      formatted: formatInvitationRow(saved, baseOrigin),
    });
  } catch (error: any) {
    console.error("Reseller PATCH invitation error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE /api/reseller/invitations?id=<id>
// STRICTLY ONLY allows rejecting/deleting UNAPPROVED pending client drafts ("Menunggu Konfirmasi").
// Approved ("Selesai") invitations can NEVER be deleted by resellers to protect monthly billing integrity.
export async function DELETE(request: Request) {
  const auth = await validateResellerSession(request);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error, code: auth.code },
      { status: auth.status }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = String(searchParams.get("id") || "").trim();
    if (!id || !/^[a-zA-Z0-9_-]{1,120}$/.test(id)) {
      return NextResponse.json({ error: "ID pesanan tidak valid." }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data: existing, error: fetchErr } = await supabase
      .from("invitations")
      .select("id, status, reseller_id")
      .eq("id", id)
      .eq("reseller_id", auth.reseller.id)
      .maybeSingle();

    if (fetchErr || !existing) {
      return NextResponse.json(
        { error: "Pesanan tidak ditemukan atau bukan milik akun Anda." },
        { status: 404 }
      );
    }

    if (existing.status !== "Menunggu Konfirmasi") {
      return NextResponse.json(
        {
          error:
            "Undangan yang sudah aktif tidak dapat dihapus oleh reseller. Hubungi Admin jika butuh bantuan.",
        },
        { status: 403 }
      );
    }

    const { error: delErr } = await supabase
      .from("invitations")
      .delete()
      .eq("id", id)
      .eq("reseller_id", auth.reseller.id)
      .eq("status", "Menunggu Konfirmasi");

    if (delErr) {
      return NextResponse.json({ error: delErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Reseller DELETE pending order error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
