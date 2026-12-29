import crypto from "crypto";
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../utils/supabaseAdmin";
import { resolveInvitationId, resolveInvitationRow } from "../../../utils/invitation";
import { validateSession } from "../../../utils/auth";
import { parseJsonObject } from "../../../utils/request";

export const dynamic = "force-dynamic";

// Lightweight per-IP sliding-window rate limiter for public comment posts
const COMMENT_WINDOW_MS = 5 * 60 * 1000;
const COMMENT_MAX_PER_WINDOW = 15;
const commentRateMap = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (commentRateMap.get(ip) || []).filter((t) => now - t < COMMENT_WINDOW_MS);
  if (timestamps.length >= COMMENT_MAX_PER_WINDOW) {
    commentRateMap.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  commentRateMap.set(ip, timestamps);
  if (commentRateMap.size > 2000) {
    for (const [k, arr] of commentRateMap.entries()) {
      if (arr.every((t) => now - t >= COMMENT_WINDOW_MS)) commentRateMap.delete(k);
    }
  }
  return false;
}

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "unknown";
}

function timingSafePinMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// GET /api/comments?invitationId=...
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawInvitationId = (searchParams.get("invitationId") || "").trim();

    if (!rawInvitationId || rawInvitationId.length > 150) {
      return NextResponse.json({ error: "invitationId is invalid" }, { status: 400 });
    }

    const invitationId = await resolveInvitationId(rawInvitationId);
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from("guest_comments")
      .select("*")
      .eq("invitation_id", invitationId)
      .order("created_at", { ascending: false })
      .limit(200);

    if (error) {
      console.error("Error fetching comments:", error);
      return NextResponse.json({ error: "Gagal memuat ucapan" }, { status: 500 });
    }

    const bypassCache = searchParams.has("_t");
    return NextResponse.json(data || [], {
      headers: {
        "Cache-Control": bypassCache
          ? "no-store"
          : "public, max-age=10, s-maxage=15, stale-while-revalidate=60",
      },
    });
  } catch (error) {
    console.error("Comments GET error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// DELETE /api/comments?id=...&invitationId=...
// Protected: requires valid admin Bearer session OR matching x-owner-pin header for the invitation
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const commentId = searchParams.get("id");
    const rawInvitationId = searchParams.get("invitationId");

    if (!commentId || !rawInvitationId) {
      return NextResponse.json({ error: "id and invitationId are required" }, { status: 400 });
    }

    const isAdmin = await validateSession(request);
    const invitationRow = await resolveInvitationRow(rawInvitationId);
    const invitationId = invitationRow?.id || (await resolveInvitationId(rawInvitationId));

    if (!isAdmin) {
      const providedPin = (request.headers.get("x-owner-pin") || "").trim();
      const expectedPin = (invitationRow?.receptionist_pin || "").trim();
      if (!providedPin || !expectedPin || !timingSafePinMatch(providedPin, expectedPin)) {
        return NextResponse.json(
          { error: "Otorisasi diperlukan. PIN pemilik undangan tidak valid." },
          { status: 401 }
        );
      }
    }

    const supabaseAdmin = getSupabaseAdmin();

    // 1. Verify the comment belongs to this invitation before deleting
    const { data: comment, error: fetchError } = await supabaseAdmin
      .from("guest_comments")
      .select("invitation_id")
      .eq("id", commentId)
      .single();

    if (fetchError || !comment) {
      return NextResponse.json({ error: "Comment not found" }, { status: 404 });
    }

    if (comment.invitation_id !== invitationId) {
      return NextResponse.json({ error: "Unauthorized access to this comment" }, { status: 403 });
    }

    // 2. Perform deletion
    const { error: deleteError } = await supabaseAdmin
      .from("guest_comments")
      .delete()
      .eq("id", commentId);

    if (deleteError) {
      console.error("Error deleting comment:", deleteError);
      return NextResponse.json({ error: "Gagal menghapus ucapan" }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: "Comment deleted successfully" });
  } catch (error) {
    console.error("Comments DELETE error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// POST /api/comments
export async function POST(request: Request) {
  try {
    const clientIp = getClientIp(request);
    if (isRateLimited(clientIp)) {
      return NextResponse.json(
        { error: "Terlalu banyak pengiriman ucapan. Silakan coba lagi beberapa menit lagi." },
        { status: 429 }
      );
    }

    const body = await parseJsonObject(request);
    if (!body) {
      return NextResponse.json({ error: "Format body JSON tidak valid" }, { status: 400 });
    }
    const rawInvitationId = body.invitationId ?? body.invitation_id;
    const rawName = body.name;
    const rawComment = body.comment ?? body.message;
    const rawRsvpStatus = body.rsvpStatus ?? body.rsvp_status;

    if (
      typeof rawInvitationId !== "string" ||
      typeof rawName !== "string" ||
      typeof rawComment !== "string" ||
      !rawInvitationId.trim() ||
      rawInvitationId.trim().length > 150 ||
      !rawName.trim() ||
      !rawComment.trim()
    ) {
      return NextResponse.json({ error: "invitationId, name, and comment are required" }, { status: 400 });
    }

    const cleanName = rawName.trim().slice(0, 100);
    const cleanComment = rawComment.trim().slice(0, 1000);
    const cleanRsvp =
      typeof rawRsvpStatus === "string" && rawRsvpStatus.trim()
        ? rawRsvpStatus.trim().slice(0, 60)
        : null;

    const resolvedId = await resolveInvitationId(rawInvitationId);
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from("guest_comments")
      .insert({
        invitation_id: resolvedId,
        name: cleanName,
        comment: cleanComment,
        rsvp_status: cleanRsvp,
      })
      .select();

    if (error) {
      console.error("Error inserting comment:", error);
      return NextResponse.json({ error: "Gagal menyimpan ucapan" }, { status: 500 });
    }

    return NextResponse.json({ success: true, comment: data?.[0] });
  } catch (error) {
    console.error("Comments POST error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
