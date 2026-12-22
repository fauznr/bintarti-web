import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../../utils/supabaseAdmin";
import { validateResellerSession } from "../../../../utils/auth";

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

// POST /api/reseller/push-subscribe — Register this device for reseller push notifications
export async function POST(request: Request) {
  const auth = await validateResellerSession(request);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error, code: auth.code },
      { status: auth.status }
    );
  }

  try {
    const { subscription } = await request.json();

    if (
      !subscription ||
      typeof subscription.endpoint !== "string" ||
      !isSafePushEndpoint(subscription.endpoint) ||
      !subscription.keys?.p256dh ||
      !subscription.keys?.auth
    ) {
      return NextResponse.json({ error: "Objek langganan push tidak valid." }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from("push_subscriptions")
      .upsert(
        {
          endpoint: subscription.endpoint,
          reseller_id: auth.reseller.id,
          subscription: {
            endpoint: subscription.endpoint,
            expirationTime: subscription.expirationTime ?? null,
            keys: {
              p256dh: String(subscription.keys.p256dh),
              auth: String(subscription.keys.auth),
            },
          },
        },
        { onConflict: "endpoint" }
      );

    if (error) {
      console.error("Reseller push subscribe error:", error);
      const lower = String(error.message || "").toLowerCase();
      if (lower.includes("reseller_id") && lower.includes("column")) {
        return NextResponse.json(
          {
            error:
              "Kolom reseller_id belum ditambahkan di tabel push_subscriptions. Jalankan migrasi SQL push reseller terlebih dahulu.",
          },
          { status: 500 }
        );
      }
      return NextResponse.json(
        { error: "Gagal menyimpan langganan notifikasi." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Notifikasi push berhasil diaktifkan untuk perangkat ini.",
    });
  } catch (error) {
    console.error("POST /api/reseller/push-subscribe error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// DELETE /api/reseller/push-subscribe — Unsubscribe this device for the current reseller
export async function DELETE(request: Request) {
  const auth = await validateResellerSession(request);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error, code: auth.code },
      { status: auth.status }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const endpoint = String(body?.endpoint || "").trim();
    if (!endpoint) {
      return NextResponse.json({ error: "Endpoint tidak ditemukan." }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    await supabase
      .from("push_subscriptions")
      .delete()
      .eq("endpoint", endpoint)
      .eq("reseller_id", auth.reseller.id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/reseller/push-subscribe error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
