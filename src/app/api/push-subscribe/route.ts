import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../utils/supabaseAdmin";
import { validateSession } from "../../../utils/auth";

export const dynamic = "force-dynamic";

function isSafePushEndpoint(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host.endsWith(".local") ||
      host.endsWith(".internal")
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function fetchAdminSubscriptions(supabase: ReturnType<typeof getSupabaseAdmin>) {
  const adminQuery = await supabase
    .from("push_subscriptions")
    .select("endpoint, subscription")
    .is("reseller_id", null);

  if (adminQuery.error && String(adminQuery.error.message || "").includes("reseller_id")) {
    const fallback = await supabase.from("push_subscriptions").select("endpoint, subscription");
    return { data: fallback.data || [], error: fallback.error };
  }
  return { data: adminQuery.data || [], error: adminQuery.error };
}

// GET /api/push-subscribe — Check VAPID readiness and admin subscribed device count
export async function GET(request: Request) {
  if (!(await validateSession(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const configured = Boolean(
      process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY &&
        process.env.VAPID_PRIVATE_KEY &&
        process.env.VAPID_SUBJECT
    );
    const supabase = getSupabaseAdmin();
    const { data } = await fetchAdminSubscriptions(supabase);
    return NextResponse.json({
      configured,
      count: data.length,
    });
  } catch (error) {
    console.error("GET /api/push-subscribe error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// POST /api/push-subscribe — Register/re-sync admin device OR send a test push
export async function POST(request: Request) {
  if (!(await validateSession(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const supabase = getSupabaseAdmin();

    // 1. Test Push Notification action
    if (body?.action === "test") {
      const publicVapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      const privateVapidKey = process.env.VAPID_PRIVATE_KEY;
      const vapidSubject = process.env.VAPID_SUBJECT;

      if (!publicVapidKey || !privateVapidKey || !vapidSubject) {
        return NextResponse.json(
          {
            error:
              "Konfigurasi VAPID di server belum lengkap (NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT).",
          },
          { status: 503 }
        );
      }

      const { data: subsData, error: subsErr } = await fetchAdminSubscriptions(supabase);
      if (subsErr) {
        console.error("Test push query error:", subsErr);
        return NextResponse.json({ error: "Gagal membaca daftar perangkat admin." }, { status: 500 });
      }
      if (!subsData.length) {
        return NextResponse.json(
          { error: "Belum ada perangkat admin yang terdaftar. Klik Aktifkan Push terlebih dahulu." },
          { status: 400 }
        );
      }

      const webpush = require("web-push");
      webpush.setVapidDetails(vapidSubject, publicVapidKey, privateVapidKey);

      const payload = JSON.stringify({
        title: "Tes Notifikasi Admin Bintarti",
        body: "Notifikasi push admin aktif! Pesanan baru akan langsung muncul di perangkat ini.",
        icon: "/icon.png",
        tag: `bintarti-admin-test-${Date.now()}`,
        url: "/admin",
      });

      let sent = 0;
      let failed = 0;
      const deadEndpoints: string[] = [];

      await Promise.allSettled(
        subsData.map(async (subRow: any) => {
          try {
            await webpush.sendNotification(subRow.subscription, payload);
            sent += 1;
          } catch (err: any) {
            failed += 1;
            const status = err?.statusCode;
            if (status === 404 || status === 410) {
              deadEndpoints.push(subRow.endpoint);
            }
            console.error("Admin test push failed for endpoint:", status || err?.message);
          }
        })
      );

      if (deadEndpoints.length > 0) {
        await supabase.from("push_subscriptions").delete().in("endpoint", deadEndpoints);
      }

      if (sent === 0) {
        return NextResponse.json(
          {
            error:
              "Pengiriman tes gagal ke semua perangkat (langganan lama sudah kedaluwarsa). Silakan klik Sinkronkan / Aktifkan ulang notifikasi.",
            sent,
            failed,
          },
          { status: 502 }
        );
      }

      return NextResponse.json({
        success: true,
        sent,
        failed,
        message: `Tes notifikasi terkirim ke ${sent} perangkat admin.`,
      });
    }

    // 2. Register or re-sync Admin push subscription (explicitly setting reseller_id = null!)
    const { subscription } = body;

    if (
      !subscription ||
      typeof subscription.endpoint !== "string" ||
      !isSafePushEndpoint(subscription.endpoint) ||
      !subscription.keys?.p256dh ||
      !subscription.keys?.auth
    ) {
      return NextResponse.json({ error: "Invalid push subscription object" }, { status: 400 });
    }

    const normalizedSub = {
      endpoint: subscription.endpoint,
      expirationTime: subscription.expirationTime ?? null,
      keys: {
        p256dh: String(subscription.keys.p256dh),
        auth: String(subscription.keys.auth),
      },
    };

    // Always force reseller_id: null so an admin device previously used in /reseller receives Admin pushes again
    let { error } = await supabase
      .from("push_subscriptions")
      .upsert(
        {
          endpoint: subscription.endpoint,
          reseller_id: null,
          subscription: normalizedSub,
        },
        { onConflict: "endpoint" }
      );

    if (error && String(error.message || "").includes("reseller_id")) {
      const retry = await supabase
        .from("push_subscriptions")
        .upsert(
          {
            endpoint: subscription.endpoint,
            subscription: normalizedSub,
          },
          { onConflict: "endpoint" }
        );
      error = retry.error;
    }

    if (error) {
      console.error("Supabase upsert error for admin push subscription:", error);
      return NextResponse.json({ error: "Gagal menyimpan langganan notifikasi" }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: "Subscription saved successfully." });
  } catch (error) {
    console.error("Error in push-subscribe API route:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// DELETE /api/push-subscribe — Unsubscribe current admin device
export async function DELETE(request: Request) {
  if (!(await validateSession(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const endpoint = String(body?.endpoint || "").trim();
    if (!endpoint) {
      return NextResponse.json({ error: "Endpoint tidak ditemukan." }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/push-subscribe error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
