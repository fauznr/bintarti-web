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

export async function POST(request: Request) {
  if (!(await validateSession(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
      return NextResponse.json({ error: "Invalid push subscription object" }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from("push_subscriptions")
      .upsert(
        {
          endpoint: subscription.endpoint,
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
      )
      .select();

    if (error) {
      console.error("Supabase insert error for push subscription:", error);
      return NextResponse.json({ error: "Gagal menyimpan langganan notifikasi" }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: "Subscription saved successfully." });
  } catch (error) {
    console.error("Error in push-subscribe API route:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
