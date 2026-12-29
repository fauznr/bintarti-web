import crypto from "crypto";
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../utils/supabaseAdmin";
import { uploadBase64ToStorage } from "../../../utils/storage";
import { generateInvitationSlug, calculateExpiryDate } from "../../../utils/invitation";
import { parseJsonObject } from "../../../utils/request";

const ALLOWED_TABS = new Set(["Khitan", "Birthday", "Wedding", "Aqiqah"]);
const MAX_GALLERY_PHOTOS = 15;

export async function POST(request: Request) {
  try {
    const body = await parseJsonObject(request);
    if (!body) {
      return NextResponse.json({ error: "Format body JSON tidak valid" }, { status: 400 });
    }
    const { activeTab, formData, profilePhoto, galleryPhotos, activitiesPhoto, emailConfirm, photoGroom, photoBride, photoStory, photoHero, photoClosing, ourStoryPhoto, saveTheDateBg, quoteBg, loveStoryBg, eventBg, dresscodeBg, ourMomentBg, giftBg, rsvpBg, qrBg, turnstileToken } = body;

    // Turnstile Validation
    if (!turnstileToken || typeof turnstileToken !== "string") {
      return NextResponse.json({ error: "CAPTCHA token is required" }, { status: 400 });
    }

    const secret =
      process.env.TURNSTILE_SECRET_KEY ||
      (process.env.NODE_ENV !== "production" ? "1x0000000000000000000000000000000AA" : "");

    if (!secret) {
      console.error("TURNSTILE_SECRET_KEY is not configured in production!");
      return NextResponse.json({ error: "Konfigurasi keamanan CAPTCHA belum lengkap" }, { status: 503 });
    }

    const verifyEndpoint = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

    const verifyRes = await fetch(verifyEndpoint, {
      method: "POST",
      body: `secret=${encodeURIComponent(secret)}&response=${encodeURIComponent(turnstileToken)}`,
      headers: {
        "content-type": "application/x-www-form-urlencoded",
      },
    });

    const verifyData = await verifyRes.json();

    if (!verifyData.success) {
      console.error("Turnstile verification failed in formulir:", verifyData);
      return NextResponse.json({ error: "CAPTCHA verification failed" }, { status: 403 });
    }

    // Honeypot spam check (silently reject bots)
    if (emailConfirm && String(emailConfirm).trim() !== "") {
      console.warn("Spam detected: Honeypot field filled. Rejecting silently.");
      return NextResponse.json({
        success: true,
        message: "Form submitted successfully",
      });
    }

    if (!activeTab || !ALLOWED_TABS.has(activeTab) || !formData || typeof formData !== "object") {
      return NextResponse.json({ error: "Missing or invalid required fields" }, { status: 400 });
    }

    // Compute full name for slug generation
    const computedFullName = (
      activeTab === "Wedding"
        ? `${formData.groomName || ""} & ${formData.brideName || ""}`
        : formData.fullName || ""
    )
      .trim()
      .slice(0, 150);

    if (!computedFullName || computedFullName === "&") {
      return NextResponse.json({ error: "Nama lengkap wajib diisi" }, { status: 400 });
    }

    // Generate a clean URL-friendly ID slug from full name with a cryptographically random suffix
    const generatedId = generateInvitationSlug(activeTab, computedFullName);

    const musicText =
      formData.music === "none"
        ? ""
        : formData.music === "Lainnya"
        ? formData.customMusic
        : formData.music;
    const receptionistPin = crypto.randomInt(1000, 10000).toString();

    // Expiry date: automatically 3 months after the event date
    const calculatedExpiry = calculateExpiryDate(formData.eventDate || formData.akadDate);

    // 1. Upload profile picture if provided
    let childPhotoUrl = "";
    if (profilePhoto) {
      try {
        console.log("Uploading profile photo to Supabase storage...");
        childPhotoUrl = await uploadBase64ToStorage(profilePhoto, generatedId, "profile.webp");
      } catch (err) {
        console.error("Profile photo upload failed:", err);
      }
    }

    // 2. Upload activities photo if provided
    let activitiesPhotoUrl = "";
    if (activitiesPhoto) {
      try {
        console.log("Uploading activities photo to Supabase storage...");
        activitiesPhotoUrl = await uploadBase64ToStorage(activitiesPhoto, generatedId, "activities.webp");
      } catch (err) {
        console.error("Activities photo upload failed:", err);
      }
    }

    // 3. Upload gallery pictures if provided (capped to MAX_GALLERY_PHOTOS)
    let galleryUrls: string[] = [];
    if (Array.isArray(galleryPhotos) && galleryPhotos.length > 0) {
      const cappedGallery = galleryPhotos.slice(0, MAX_GALLERY_PHOTOS);
      for (let i = 0; i < cappedGallery.length; i++) {
        try {
          console.log(`Uploading gallery photo ${i + 1} to Supabase storage...`);
          const url = await uploadBase64ToStorage(cappedGallery[i], generatedId, `gallery_${i + 1}.webp`);
          galleryUrls.push(url);
        } catch (err) {
          console.error(`Gallery photo ${i + 1} upload failed:`, err);
        }
      }
    }

    // 4. Upload Groom and Bride photos for Wedding
    let groomPhotoUrl = "";
    let bridePhotoUrl = "";
    let storyPhotoUrl = "";
    let heroPhotoUrl = "";
    let closingPhotoUrl = "";
    let ourStoryPhotoUrl = "";
    let saveTheDateBgUrl = "";
    let quoteBgUrl = "";
    let loveStoryBgUrl = "";
    let eventBgUrl = "";
    let dresscodeBgUrl = "";
    let ourMomentBgUrl = "";
    let giftBgUrl = "";
    let rsvpBgUrl = "";
    let qrBgUrl = "";
    if (activeTab === "Wedding") {
      if (photoHero) {
        try {
          console.log("Uploading hero photo to Supabase storage...");
          heroPhotoUrl = await uploadBase64ToStorage(photoHero, generatedId, "hero.webp");
        } catch (err) {
          console.error("Hero photo upload failed:", err);
        }
      }
      if (photoGroom) {
        try {
          console.log("Uploading groom photo to Supabase storage...");
          groomPhotoUrl = await uploadBase64ToStorage(photoGroom, generatedId, "groom.webp");
        } catch (err) {
          console.error("Groom photo upload failed:", err);
        }
      }
      if (photoBride) {
        try {
          console.log("Uploading bride photo to Supabase storage...");
          bridePhotoUrl = await uploadBase64ToStorage(photoBride, generatedId, "bride.webp");
        } catch (err) {
          console.error("Bride photo upload failed:", err);
        }
      }
      if (photoStory) {
        try {
          console.log("Uploading story photo to Supabase storage...");
          storyPhotoUrl = await uploadBase64ToStorage(photoStory, generatedId, "story.webp");
        } catch (err) {
          console.error("Story photo upload failed:", err);
        }
      }
      if (photoClosing) {
        try {
          console.log("Uploading closing photo to Supabase storage...");
          closingPhotoUrl = await uploadBase64ToStorage(photoClosing, generatedId, "closing.webp");
        } catch (err) {
          console.error("Closing photo upload failed:", err);
        }
      }
      
      
      const uploadExtra = async (base64: string, filename: string) => {
        if (!base64) return "";
        try {
          return await uploadBase64ToStorage(base64, generatedId, filename);
        } catch (err) {
          console.error(filename + " upload failed:", err);
          return "";
        }
      };

      ourStoryPhotoUrl = await uploadExtra(ourStoryPhoto, "our_story_photo.webp");
      saveTheDateBgUrl = await uploadExtra(saveTheDateBg, "save_the_date_bg.webp");
      quoteBgUrl = await uploadExtra(quoteBg, "quote_bg.webp");
      loveStoryBgUrl = await uploadExtra(loveStoryBg, "love_story_bg.webp");
      eventBgUrl = await uploadExtra(eventBg, "event_bg.webp");
      dresscodeBgUrl = await uploadExtra(dresscodeBg, "dresscode_bg.webp");
      ourMomentBgUrl = await uploadExtra(ourMomentBg, "our_moment_bg.webp");
      giftBgUrl = await uploadExtra(giftBg, "gift_bg.webp");
      rsvpBgUrl = await uploadExtra(rsvpBg, "rsvp_bg.webp");
      qrBgUrl = await uploadExtra(qrBg, "qr_bg.webp");

    }

    // For Wedding type: pack extended data into `notes` as JSON
    let notesJson: string | null = null;
    if (activeTab === "Wedding") {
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

      const weddingNotes = {
        groomName:          formData.groomName          || "",
        groomNickname:      formData.groomNickname      || "",
        groomInstagram:     formData.groomInstagram     || "",
        groomParents:       formData.groomParents       || "",
        brideName:          formData.brideName          || "",
        brideNickname:      formData.brideNickname      || "",
        brideInstagram:     formData.brideInstagram     || "",
        brideParents:       formData.brideParents       || "",
        akadTitle:          formData.akadTitle          || "",
        akadDate:           formData.akadDate           || formData.eventDate || "",
        akadTime:           formData.akadTime           || formData.eventTime || "",
        akadLocation:       formData.akadLocation       || formData.eventLocation || "",
        akadGmaps:          formData.akadGmaps          || "",
        resepsiTitle:       hasResepsi ? (formData.resepsiTitle || "") : "",
        resepsiDate:        hasResepsi ? (formData.resepsiDate || formData.eventDate || "") : "",
        resepsiTime:        hasResepsi ? (formData.resepsiTime || formData.eventTime || "") : "",
        resepsiLocation:    hasResepsi ? (formData.resepsiLocation || formData.eventLocation || "") : "",
        resepsiGmaps:       hasResepsi ? (formData.resepsiGmaps || "") : "",
        rundown:            rundownList,
        accentColor:        String(formData.accentColor || "").trim(),
        bgVideoUrl:         cleanBgVideoUrl,
        liveStreamingUrl:   String(formData.liveStreamingUrl || "").trim(),
        quote:              String(formData.openingQuote || formData.quote || "").trim(),
        quoteSource:        String(formData.openingQuoteSource || formData.quoteSource || "").trim(),
        closingQuote:       String(formData.closingQuote || "").trim(),
        closingQuoteSource: String(formData.closingQuoteSource || "").trim(),
        dresscodes:         validDresscodes,
        dresscodeNote:      enableDresscode ? String(formData.dresscodeNote || "").trim() : "",
        loveStory: Array.isArray(formData.loveStoryList)
          ? formData.loveStoryList.filter(
              (s: any) =>
                s &&
                (String(s.year || "").trim() ||
                  String(s.title || "").trim() ||
                  String(s.description || s.desc || "").trim())
            )
          : [],
        bankAccounts:    formData.bankAccounts     || [],
        giftAddress:     String(formData.giftAddress || "").trim(),
        youtubeVideo:    formData.youtubeVideo     || "",
        isPro:           false,
        groomPhotoUrl:   groomPhotoUrl,
        bridePhotoUrl:   bridePhotoUrl,
        storyPhotoUrl:   storyPhotoUrl,
        heroPhotoUrl:    heroPhotoUrl,
        closingPhotoUrl: closingPhotoUrl,
        ourStoryPhotoUrl: ourStoryPhotoUrl,
        saveTheDateBgUrl: saveTheDateBgUrl,
        quoteBgUrl: quoteBgUrl,
        loveStoryBgUrl: loveStoryBgUrl,
        eventBgUrl: eventBgUrl,
        dresscodeBgUrl: dresscodeBgUrl,
        ourMomentBgUrl: ourMomentBgUrl,
        giftBgUrl: giftBgUrl,
        rsvpBgUrl: rsvpBgUrl,
        qrBgUrl: qrBgUrl
      };
      notesJson = JSON.stringify(weddingNotes);
    }

    // Insert new row into Supabase invitations table
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("invitations")
      .insert({
        id: generatedId,
        type: activeTab,
        whatsapp: (formData.whatsapp || "").trim(),
        shopee_order: (formData.shopeeOrder || "").trim(),
        theme: formData.theme || "",
        music: musicText || "",
        birthday_age: formData.birthdayAge || null,
        full_name: computedFullName,
        nickname: (activeTab === "Wedding" ? `${formData.groomNickname} & ${formData.brideNickname}` : formData.nickname || "").trim(),
        parents_name: (activeTab === "Wedding" ? `${formData.groomParents} & ${formData.brideParents}` : formData.parentsName || "").trim(),
        child_order: formData.childOrder || null,
        event_date: formData.eventDate || formData.akadDate || "",
        event_time: formData.eventTime || formData.akadTime || "",
        event_location: formData.eventLocation || formData.akadLocation || "",
        schedule: formData.schedule || null,
        invited_guests: formData.invitedGuests || null,
        bank_account: formData.bankAccount || (formData.bankAccounts ? JSON.stringify(formData.bankAccounts) : null),
        gift_address: formData.giftAddress || null,
        maps_link: (formData.mapsLink || formData.akadGmaps || "").trim() || null,
        video_link: (formData.videoLink || formData.youtubeVideo || "").trim() || null,
        notes: notesJson,
        status: "Diproses",
        link_undangan: `https://bintarti.store/${generatedId}`,
        link_tamu: `https://bintarti.store/${generatedId}?to=`,
        receptionist_pin: receptionistPin,
        expiry_date: calculatedExpiry,
        child_photo_url: childPhotoUrl || null,
        gallery_images: galleryUrls.length > 0 ? galleryUrls : null,
        activities_photo_url: activitiesPhotoUrl || null
      })
      .select();

    if (error) {
      console.error("Supabase insert error:", error);
      return NextResponse.json({ error: "Gagal menyimpan data undangan" }, { status: 500 });
    }

    // --- Web Push Notification Trigger ---
    try {
      const webpush = require("web-push");
      
      const publicVapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      const privateVapidKey = process.env.VAPID_PRIVATE_KEY;
      const vapidSubject = process.env.VAPID_SUBJECT;

      if (publicVapidKey && privateVapidKey && vapidSubject) {
        webpush.setVapidDetails(vapidSubject, publicVapidKey, privateVapidKey);

        // Only notify Bintarti Admin devices (reseller_id IS NULL); graceful fallback if column not yet migrated
        let subsData: any[] | null = null;
        const adminSubQuery = await supabase
          .from("push_subscriptions")
          .select("endpoint, subscription")
          .is("reseller_id", null);
        if (adminSubQuery.error && String(adminSubQuery.error.message || "").includes("reseller_id")) {
          const fallback = await supabase.from("push_subscriptions").select("endpoint, subscription");
          subsData = fallback.data;
        } else {
          subsData = adminSubQuery.data;
        }

        if (subsData && subsData.length > 0) {
          const payload = JSON.stringify({
            title: "Pesanan Baru Masuk!",
            body: `Klien: ${computedFullName} • ${formData.theme || activeTab}`,
            icon: "/icon.png",
            tag: `bintarti-order-${generatedId}`,
            url: "/admin",
          });

          const deadEndpoints: string[] = [];

          await Promise.allSettled(
            subsData.map(async (subRow: any) => {
              try {
                await webpush.sendNotification(subRow.subscription, payload);
              } catch (err: any) {
                if (err?.statusCode === 404 || err?.statusCode === 410) {
                  deadEndpoints.push(subRow.endpoint);
                }
                console.error("Failed to send push to a subscription:", err?.statusCode || err?.message);
              }
            })
          );

          if (deadEndpoints.length > 0) {
            await supabase.from("push_subscriptions").delete().in("endpoint", deadEndpoints);
          }
        }
      }
    } catch (pushErr) {
      console.error("Error triggering push notifications:", pushErr);
    }
    // --- End Web Push ---

    return NextResponse.json({ success: true, invitation: data?.[0] });
  } catch (error) {
    console.error("Error in submit-form API route:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
