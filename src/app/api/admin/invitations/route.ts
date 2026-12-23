import crypto from "crypto";
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../../utils/supabaseAdmin";
import { uploadBase64ToStorage, deleteInvitationStorageFolder, uploadWeddingNotesImages } from "../../../../utils/storage";
import { generateInvitationSlug, calculateExpiryDate } from "../../../../utils/invitation";
import { validateSession } from "../../../../utils/auth";

export const dynamic = "force-dynamic";


// GET /api/admin/invitations
// Fetch all invitations ordered by creation date
export async function GET(request: Request) {
  if (!(await validateSession(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const [{ data, error }, { data: resellerRows }] = await Promise.all([
      supabase
        .from("invitations")
        .select("*")
        .not("full_name", "ilike", "%Tema Template%")
        .order("created_at", { ascending: false }),
      supabase.from("resellers").select("id, brand_name"),
    ]);

    if (error) {
      console.error("Supabase fetch invitations error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const resellerBrandMap = new Map<string, string>();
    (resellerRows || []).forEach((r: any) => {
      if (r?.id && r?.brand_name) {
        resellerBrandMap.set(r.id, r.brand_name);
      }
    });

    // Format fields for frontend consistency
    const formatted = (data || []).map((item) => {
      // Parse weddingData from notes JSON for Wedding type entries
      let weddingData: any = {};
      if (item.type?.toLowerCase() === "wedding" && item.notes) {
        try {
          const parsed = JSON.parse(item.notes);
          // Exclude adminNoteText from weddingData
          const { adminNoteText, ...rest } = parsed;
          weddingData = rest;
        } catch (e) {
          // notes is not JSON, leave weddingData empty
        }
      }

      return {
        id: item.id,
        type: item.type,
        whatsapp: item.whatsapp,
        shopeeOrder: item.shopee_order,
        theme: item.theme,
        music: item.music,
        birthdayAge: item.birthday_age || "",
        fullName: item.full_name,
        nickname: item.nickname,
        parentsName: item.parents_name,
        childOrder: item.child_order || "",
        eventDate: item.event_date,
        eventTime: item.event_time,
        eventLocation: item.event_location,
        schedule: item.schedule || "",
        invitedGuests: item.invited_guests || "",
        bankAccount: item.bank_account || "",
        giftAddress: item.gift_address || "",
        mapsLink: item.maps_link || "",
        videoLink: item.video_link || "",
        status: item.status || "Diproses",
        linkUndangan: item.link_undangan || "",
        linkTamu: item.link_tamu || "",
        notes: item.notes || "",
        receptionistPin: item.receptionist_pin || "",
        isPro: !!item.is_pro,
        expiryDate: item.expiry_date || null,
        childPhotoUrl: item.child_photo_url || "",
        galleryImages: item.gallery_images || [],
        activitiesPhotoUrl: item.activities_photo_url || "",
        layoutConfig: item.layout_config || null,
        weddingData,
        resellerId: item.reseller_id || null,
        resellerBrandName: item.reseller_id ? resellerBrandMap.get(item.reseller_id) || "Reseller" : null,
        createdByRole: item.created_by_role || "customer",
        resellerUnitPrice: Number(item.reseller_unit_price || 0),
        resellerBillingStatus: item.reseller_billing_status || "unpaid",
        createdAt: item.created_at
      };
    });

    return NextResponse.json(formatted);
  } catch (error: any) {
    console.error("Admin fetch error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PATCH /api/admin/invitations
// Update invitation status, linkUndangan, linkTamu, notes, or details
export async function PATCH(request: Request) {
  if (!(await validateSession(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { 
      id, 
      status, 
      linkUndangan, 
      linkTamu, 
      notes, 
      isPro, 
      expiryDate,
      fullName,
      nickname,
      parentsName,
      childOrder,
      birthdayAge,
      eventDate,
      eventTime,
      eventLocation,
      theme,
      music,
      schedule,
      invitedGuests,
      bankAccount,
      giftAddress,
      mapsLink,
      videoLink,
      whatsapp,
      shopeeOrder,
      receptionistPin,
      childPhotoUrl,
      galleryImages,
      activitiesPhotoUrl,
      layoutConfig
    } = body;

    if (!id || typeof id !== "string" || !/^[a-zA-Z0-9_-]{1,120}$/.test(id.trim())) {
      return NextResponse.json({ error: "Valid invitation ID is required" }, { status: 400 });
    }

    const safeStr = (v: unknown) => (v === null ? "" : String(v).trim());
    const safeNullableStr = (v: unknown) => (v === null ? null : String(v).trim() || null);

    const updates: any = {};
    if (status !== undefined) updates.status = status;
    if (linkUndangan !== undefined) updates.link_undangan = safeStr(linkUndangan);
    if (linkTamu !== undefined) updates.link_tamu = safeStr(linkTamu);
    if (notes !== undefined) {
      updates.notes = notes === null ? null : await uploadWeddingNotesImages(String(notes), id);
    }
    if (isPro !== undefined) updates.is_pro = !!isPro;
    if (expiryDate !== undefined) updates.expiry_date = expiryDate ? new Date(expiryDate).toISOString() : null;

    // Event detail updates (null-safe so Sandbox saves never crash on optional null columns)
    if (fullName !== undefined) updates.full_name = safeStr(fullName);
    if (nickname !== undefined) updates.nickname = safeStr(nickname);
    if (parentsName !== undefined) updates.parents_name = safeStr(parentsName);
    if (childOrder !== undefined) updates.child_order = safeNullableStr(childOrder);
    if (birthdayAge !== undefined) updates.birthday_age = safeNullableStr(birthdayAge);
    if (eventDate !== undefined) updates.event_date = safeStr(eventDate);
    if (eventTime !== undefined) updates.event_time = safeStr(eventTime);
    if (eventLocation !== undefined) updates.event_location = safeStr(eventLocation);
    if (theme !== undefined) updates.theme = safeStr(theme);
    if (music !== undefined) updates.music = safeStr(music);
    if (schedule !== undefined) updates.schedule = safeNullableStr(schedule);
    if (invitedGuests !== undefined) updates.invited_guests = safeNullableStr(invitedGuests);
    if (bankAccount !== undefined) updates.bank_account = safeNullableStr(bankAccount);
    if (giftAddress !== undefined) updates.gift_address = safeNullableStr(giftAddress);
    if (mapsLink !== undefined) updates.maps_link = safeStr(mapsLink);
    if (videoLink !== undefined) updates.video_link = safeStr(videoLink);
    if (whatsapp !== undefined) updates.whatsapp = safeStr(whatsapp);
    if (shopeeOrder !== undefined) updates.shopee_order = safeStr(shopeeOrder);
    if (receptionistPin !== undefined) updates.receptionist_pin = safeStr(receptionistPin);
    if (childPhotoUrl !== undefined) {
      if (childPhotoUrl && childPhotoUrl.startsWith("data:")) {
        console.log("Admin uploading new child photo...");
        const newUrl = await uploadBase64ToStorage(
          childPhotoUrl,
          id,
          `profile_${Date.now()}.webp`
        );
        updates.child_photo_url = newUrl;
      } else {
        updates.child_photo_url = childPhotoUrl ? childPhotoUrl.trim() : null;
      }
    }

    if (galleryImages !== undefined) {
      const parsedImages = Array.isArray(galleryImages) ? galleryImages : [];
      const finalImages: string[] = [];
      for (let i = 0; i < parsedImages.length; i++) {
        const img = parsedImages[i];
        if (img && img.startsWith("data:")) {
          console.log(`Admin uploading new gallery photo ${i + 1}...`);
          const timestamp = Date.now();
          const newUrl = await uploadBase64ToStorage(img, id, `gallery_${timestamp}_${i}.webp`);
          finalImages.push(newUrl);
        } else if (img) {
          finalImages.push(img.trim());
        }
      }
      updates.gallery_images = finalImages;
    }

    if (activitiesPhotoUrl !== undefined) {
      if (activitiesPhotoUrl && activitiesPhotoUrl.startsWith("data:")) {
        console.log("Admin uploading new activities photo...");
        const newUrl = await uploadBase64ToStorage(
          activitiesPhotoUrl,
          id,
          `activities_${Date.now()}.webp`
        );
        updates.activities_photo_url = newUrl;
      } else {
        updates.activities_photo_url = activitiesPhotoUrl ? activitiesPhotoUrl.trim() : null;
      }
    }

    if (layoutConfig !== undefined) {
      if (typeof layoutConfig === "string") {
        try {
          updates.layout_config = JSON.parse(layoutConfig);
        } catch (e) {
          updates.layout_config = null;
        }
      } else {
        updates.layout_config = layoutConfig;
      }
    }

    // Check if the record exists in the database
    const supabase = getSupabaseAdmin();
    const { data: existing, error: checkError } = await supabase
      .from("invitations")
      .select("id")
      .eq("id", id)
      .maybeSingle();

    if (checkError) {
      console.error("Supabase check invitation error:", checkError);
      return NextResponse.json({ error: checkError.message }, { status: 500 });
    }

    let resData;
    let resError;

    if (!existing) {
      // If it doesn't exist, it's a theme template config. Insert a default template row for it!
      const inferredType =
        body.type && typeof body.type === "string"
          ? body.type
          : id.startsWith("khitan-")
          ? "Khitan"
          : id.startsWith("aqiqah-")
          ? "Aqiqah"
          : "Birthday";
      const inferredThemeName = id.startsWith("birthday-")
        ? `Birthday ${id.split("-")[1]}`
        : id.startsWith("khitan-")
        ? `Khitan ${id.split("-")[1]}`
        : id.startsWith("aqiqah-")
        ? `Aqiqah ${id.split("-")[1]}`
        : id;

      const insertData = {
        id,
        type: inferredType,
        full_name: `Tema Template ${id}`,
        nickname: "",
        parents_name: "",
        whatsapp: "0000000000",
        shopee_order: "",
        theme: inferredThemeName,
        music: music ? safeStr(music) : "",
        event_date: "",
        event_time: "",
        event_location: "",
        maps_link: "",
        video_link: "",
        is_pro: false,
        status: "Selesai",
        receptionist_pin: "0000",
        link_undangan: `https://bintarti.store/sandbox-tema/${id}`,
        link_tamu: `https://bintarti.store/sandbox-tema/${id}#`,
        layout_config: updates.layout_config || null
      };

      const { data, error } = await supabase
        .from("invitations")
        .insert([insertData])
        .select();

      resData = data;
      resError = error;
    } else {
      const { data, error } = await supabase
        .from("invitations")
        .update(updates)
        .eq("id", id)
        .select();

      resData = data;
      resError = error;
    }

    if (resError) {
      console.error("Supabase update invitation error:", resError);
      return NextResponse.json({ error: resError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, invitation: resData?.[0] });
  } catch (error: any) {
    console.error("Admin update error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE /api/admin/invitations?id=...
// Delete an invitation
export async function DELETE(request: Request) {
  if (!(await validateSession(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id || typeof id !== "string" || !/^[a-zA-Z0-9_-]{1,120}$/.test(id.trim())) {
      return NextResponse.json({ error: "Valid invitation ID is required" }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from("invitations")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Supabase delete invitation error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Clean up orphaned uploaded photos in Supabase Storage for this invitation
    const deletedStorageFiles = await deleteInvitationStorageFolder(id);

    return NextResponse.json({ success: true, deletedStorageFiles });
  } catch (error: any) {
    console.error("Admin delete error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST /api/admin/invitations
// Create a new invitation from admin panel
export async function POST(request: Request) {
  if (!(await validateSession(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const {
      type, // "Khitan" | "Aqiqah" | "Birthday"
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
      status
    } = body;

    if (!type || !fullName || !whatsapp) {
      return NextResponse.json({ error: "Tipe Acara, Nama Lengkap, dan WhatsApp wajib diisi" }, { status: 400 });
    }

    // Generate slug id
    const generatedId = generateInvitationSlug(type, fullName);

    const pinCode = crypto.randomInt(1000, 10000).toString();

    const calculatedExpiry = calculateExpiryDate(eventDate);

    // Initialize structured Wedding JSON in notes so Wedding 1–8 views & Detail Modal work immediately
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
          // ignore non-JSON bankAccount
        }
      }

      initialNotes = JSON.stringify({
        groomName,
        groomNickname: groomName.split(" ")[0] || groomName,
        brideName,
        brideNickname: brideName ? brideName.split(" ")[0] : "",
        akadDate: eventDate ? eventDate.trim() : "",
        akadTime: eventTime ? eventTime.trim() : "",
        akadLocation: eventLocation ? eventLocation.trim() : "",
        akadGmaps: mapsLink ? mapsLink.trim() : "",
        bankAccounts: parsedBanks,
        adminNoteText: "",
      });
    }

    const insertData = {
      id: generatedId,
      type,
      full_name: fullName.trim(),
      nickname: nickname ? nickname.trim() : "",
      parents_name: parentsName ? parentsName.trim() : "",
      child_order: childOrder ? childOrder.trim() : null,
      birthday_age: birthdayAge ? birthdayAge.trim() : null,
      whatsapp: whatsapp.trim(),
      shopee_order: shopeeOrder ? shopeeOrder.trim() : "",
      theme: theme ? theme.trim() : "",
      music: music ? music.trim() : "",
      event_date: eventDate ? eventDate.trim() : "",
      event_time: eventTime ? eventTime.trim() : "",
      event_location: eventLocation ? eventLocation.trim() : "",
      schedule: schedule ? schedule.trim() : null,
      invited_guests: invitedGuests ? invitedGuests.trim() : null,
      bank_account: bankAccount ? bankAccount.trim() : null,
      gift_address: giftAddress ? giftAddress.trim() : null,
      maps_link: mapsLink ? mapsLink.trim() : "",
      video_link: videoLink ? videoLink.trim() : "",
      is_pro: !!isPro,
      status: status || "Diproses",
      receptionist_pin: pinCode,
      expiry_date: calculatedExpiry,
      notes: initialNotes,
      link_undangan: `https://bintarti.store/${generatedId}`,
      link_tamu: `https://bintarti.store/${generatedId}?to=`
    };

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("invitations")
      .insert([insertData])
      .select();

    if (error) {
      console.error("Supabase insert error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, invitation: data?.[0] });
  } catch (error: any) {
    console.error("Admin insert error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
