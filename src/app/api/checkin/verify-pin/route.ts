import crypto from "crypto";
import { NextResponse } from "next/server";
import { resolveInvitationRow } from "../../../../utils/invitation";
import { parseJsonObject } from "../../../../utils/request";

export const dynamic = "force-dynamic";

// Sliding-window brute-force limiter per (IP + invitationId)
const PIN_WINDOW_MS = 5 * 60 * 1000;
const PIN_MAX_FAILURES = 10;
const pinFailureMap = new Map<string, number[]>();

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "unknown";
}

function isPinBlocked(key: string): boolean {
  const now = Date.now();
  const recent = (pinFailureMap.get(key) || []).filter((t) => now - t < PIN_WINDOW_MS);
  pinFailureMap.set(key, recent);
  return recent.length >= PIN_MAX_FAILURES;
}

function recordPinFailure(key: string) {
  const now = Date.now();
  const recent = (pinFailureMap.get(key) || []).filter((t) => now - t < PIN_WINDOW_MS);
  recent.push(now);
  pinFailureMap.set(key, recent);
  if (pinFailureMap.size > 2000) {
    for (const [k, arr] of pinFailureMap.entries()) {
      if (arr.every((t) => now - t >= PIN_WINDOW_MS)) pinFailureMap.delete(k);
    }
  }
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(request: Request) {
  try {
    const body = await parseJsonObject(request);
    if (!body) {
      return NextResponse.json({ error: "Format body JSON tidak valid" }, { status: 400 });
    }

    const { invitationId, pin } = body;

    if (
      typeof invitationId !== "string" ||
      !invitationId.trim() ||
      invitationId.trim().length > 150 ||
      (typeof pin !== "string" && typeof pin !== "number") ||
      !String(pin).trim() ||
      String(pin).trim().length > 12
    ) {
      return NextResponse.json(
        { error: "invitationId dan pin tidak valid" },
        { status: 400 }
      );
    }

    const cleanInvitationId = invitationId.trim();
    const submittedPin = String(pin).trim();

    const rateKey = `${getClientIp(request)}:${cleanInvitationId}`;
    if (isPinBlocked(rateKey)) {
      return NextResponse.json(
        { success: false, error: "Terlalu banyak percobaan PIN salah. Coba lagi dalam 5 menit." },
        { status: 429 }
      );
    }

    const invitation = await resolveInvitationRow(cleanInvitationId);

    if (!invitation) {
      recordPinFailure(rateKey);
      return NextResponse.json({ error: "Undangan tidak ditemukan" }, { status: 404 });
    }

    // STRICT PREMIUM/PRO PACKAGE CHECK: Block scanner login if not PRO package
    if (!invitation.is_pro) {
      return NextResponse.json(
        {
          success: false,
          error: "Fitur Scanner hanya tersedia untuk paket PRO. Harap hubungi admin untuk upgrade.",
        },
        { status: 403 }
      );
    }

    const validPin = (invitation.receptionist_pin || "2104").toString().trim();

    if (timingSafeEqualStr(submittedPin, validPin)) {
      pinFailureMap.delete(rateKey);
      return NextResponse.json({ success: true, invitationId: invitation.id });
    } else {
      recordPinFailure(rateKey);
      return NextResponse.json({ success: false, error: "PIN Otorisasi Salah!" }, { status: 401 });
    }
  } catch (e) {
    console.error("verify-pin endpoint error:", e);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
