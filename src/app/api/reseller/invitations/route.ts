import crypto from "crypto";
import { NextResponse } from "next/server";
import { validateResellerSession } from "../../../../utils/auth";
import { getSupabaseAdmin } from "../../../../utils/supabaseAdmin";
import { uploadBase64ToStorage } from "../../../../utils/storage";
import { generateInvitationSlug, calculateExpiryDate } from "../../../../utils/invitation";

export const dynamic = "force-dynamic";

function formatInvitationRow(item: any) {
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
    linkUndangan: item.link_undangan || `https://bintarti.store/${item.id}`,
    linkTamu: item.link_tamu || `https://bintarti.store/${item.id}?to=`,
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

    return NextResponse.json((data || []).map(formatInvitationRow));
  } catch (error: any) {
    console.error("Reseller GET invitations error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST /api/reseller/invitations — Create a new immediately active ("Selesai") client invitation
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
    const {
      type,
      fullName,
      nickname,
      parentsName,
      childOrder,
      birthdayAge,
      whatsapp,
      shopeeOrder,
      theme,
      music,
      eventDate,
      eventTime,
      eventLocation,
      schedule,
      invitedGuests,
      bankAccount,
      giftAddress,
      mapsLink,
      videoLink,
      isPro,
    } = body;

    if (!type || !fullName?.trim() || !whatsapp?.trim()) {
      return NextResponse.json(
        { error: "Tipe Acara, Nama Lengkap, dan No. WhatsApp wajib diisi." },
        { status: 400 }
      );
    }

    const generatedId = generateInvitationSlug(type, fullName);
    const pinCode = crypto.randomInt(1000, 10000).toString();
    const calculatedExpiry = calculateExpiryDate(eventDate);
    const proFlag = Boolean(isPro);
    const unitPrice = proFlag
      ? Number(auth.reseller.price_pro ?? 45000)
      : Number(auth.reseller.price_regular ?? 25000);

    let initialNotes: string | null = null;
    if (String(type).toLowerCase().includes("wedding")) {
      const coupleParts = String(fullName)
        .split(/\s*(?:&|dan)\s*/i)
        .map((s) => s.trim())
        .filter(Boolean);
      const groomName = coupleParts[0] || fullName.trim();
      const brideName = coupleParts[1] || "";

      let parsedBanks: any[] = [];
      if (bankAccount && typeof bankAccount === "string") {
        try {
          const parsed = JSON.parse(bankAccount);
          if (Array.isArray(parsed)) {
            parsedBanks = parsed.filter(
              (b: any) =>
                String(b?.bankName || "").trim() !== "" ||
                String(b?.accountNumber || "").trim() !== "" ||
                String(b?.recipientName || "").trim() !== ""
            );
          }
        } catch {
          // ignore
        }
      }

      initialNotes = JSON.stringify({
        groomName,
        groomNickname: groomName.split(" ")[0] || groomName,
        brideName,
        brideNickname: brideName ? brideName.split(" ")[0] : "",
        akadDate: eventDate ? String(eventDate).trim() : "",
        akadTime: eventTime ? String(eventTime).trim() : "",
        akadLocation: eventLocation ? String(eventLocation).trim() : "",
        akadGmaps: mapsLink ? String(mapsLink).trim() : "",
        bankAccounts: parsedBanks,
        adminNoteText: "",
      });
    }

    const insertData = {
      id: generatedId,
      type: String(type).trim(),
      full_name: String(fullName).trim(),
      nickname: nickname ? String(nickname).trim() : "",
      parents_name: parentsName ? String(parentsName).trim() : "",
      child_order: childOrder ? String(childOrder).trim() : null,
      birthday_age: birthdayAge ? String(birthdayAge).trim() : null,
      whatsapp: String(whatsapp).trim(),
      shopee_order: shopeeOrder ? String(shopeeOrder).trim() : "",
      theme: theme ? String(theme).trim() : "",
      music: music ? String(music).trim() : "",
      event_date: eventDate ? String(eventDate).trim() : "",
      event_time: eventTime ? String(eventTime).trim() : "",
      event_location: eventLocation ? String(eventLocation).trim() : "",
      schedule: schedule ? String(schedule).trim() : null,
      invited_guests: invitedGuests ? String(invitedGuests).trim() : null,
      bank_account: bankAccount ? String(bankAccount).trim() : null,
      gift_address: giftAddress ? String(giftAddress).trim() : null,
      maps_link: mapsLink ? String(mapsLink).trim() : "",
      video_link: videoLink ? String(videoLink).trim() : "",
      is_pro: proFlag,
      status: "Selesai",
      receptionist_pin: pinCode,
      expiry_date: calculatedExpiry,
      notes: initialNotes,
      link_undangan: `https://bintarti.store/${generatedId}`,
      link_tamu: `https://bintarti.store/${generatedId}?to=`,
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
      formatted: formatInvitationRow(data),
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
      .select("id, reseller_id, is_pro, reseller_unit_price, reseller_billing_status")
      .eq("id", id)
      .eq("reseller_id", auth.reseller.id)
      .maybeSingle();

    if (existingErr || !existing) {
      return NextResponse.json(
        { error: "Undangan tidak ditemukan atau bukan milik akun Anda." },
        { status: 404 }
      );
    }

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
    if (body.notes !== undefined) updates.notes = body.notes === null ? null : String(body.notes).trim();
    if (body.expiryDate !== undefined) {
      updates.expiry_date = body.expiryDate ? new Date(body.expiryDate).toISOString() : null;
    }

    // Allow upgrading Reguler -> PRO (updates unit price for billing recap); block self-downgrade to protect recap integrity
    if (body.isPro !== undefined) {
      const nextIsPro = Boolean(body.isPro);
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
      formatted: formatInvitationRow(saved),
    });
  } catch (error: any) {
    console.error("Reseller PATCH invitation error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
