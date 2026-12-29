import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../utils/supabaseAdmin";

export const dynamic = "force-dynamic";

import { resolveInvitationId } from "../../../utils/invitation";
import { parseJsonObject } from "../../../utils/request";


// GET /api/guests?invitationId=...
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawInvitationId = (searchParams.get("invitationId") || "").trim();
    const typeHint = searchParams.get("type") || undefined;

    if (!rawInvitationId || rawInvitationId.length > 150) {
      return NextResponse.json({ error: "invitationId tidak valid" }, { status: 400 });
    }

    const invitationId = await resolveInvitationId(rawInvitationId, typeHint);
    const supabase = getSupabaseAdmin();

    // Get guests from Supabase
    const { data, error } = await supabase
      .from("guests")
      .select("*")
      .eq("invitation_id", invitationId)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Supabase GET guests error:", error);
      return NextResponse.json({ error: "Gagal memuat daftar tamu" }, { status: 500 });
    }

    // Convert snake_case properties to expected camelCase for client compatibility
    const formattedGuests = (data || []).map((g) => ({
      id: g.id,
      invitationId: g.invitation_id,
      name: g.name,
      code: g.code,
      sent: g.sent,
      present: g.present,
      checkinTime: g.checkin_time
    }));

    return NextResponse.json(formattedGuests);
  } catch (e) {
    console.error("Guests GET error:", e);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

const MAX_GUESTS_BATCH = 500;

function decodeBase64GuestName(code: string): string {
  try {
    const normalized = code.trim().replace(/-/g, "+").replace(/_/g, "/");
    const decoded = Buffer.from(normalized, "base64").toString("utf8").trim();
    if (decoded && !/[\uFFFD\u0000-\u001F\u007F-\u009F]/.test(decoded)) {
      return decoded.slice(0, 120);
    }
  } catch {
    // fallback below
  }
  return "Tamu Undangan";
}

// POST /api/guests
// Body: { invitationId, guests: [{ name, code }] }
export async function POST(request: Request) {
  try {
    const body = await parseJsonObject(request);
    if (!body) {
      return NextResponse.json({ error: "Format body JSON tidak valid" }, { status: 400 });
    }
    const { invitationId: rawInvitationId, guests, type: typeHint } = body;

    if (
      typeof rawInvitationId !== "string" ||
      !rawInvitationId.trim() ||
      rawInvitationId.trim().length > 150 ||
      !Array.isArray(guests) ||
      guests.length === 0
    ) {
      return NextResponse.json({ error: "invitationId and non-empty guests array are required" }, { status: 400 });
    }

    if (guests.length > MAX_GUESTS_BATCH) {
      return NextResponse.json(
        { error: `Maksimal ${MAX_GUESTS_BATCH} tamu dalam sekali tambah.` },
        { status: 400 }
      );
    }

    const invitationId = await resolveInvitationId(rawInvitationId, typeHint);
    const supabase = getSupabaseAdmin();

    // Ensure target invitation exists
    const { data: invCheck } = await supabase
      .from("invitations")
      .select("id")
      .eq("id", invitationId)
      .maybeSingle();

    if (!invCheck) {
      return NextResponse.json({ error: "Undangan tidak ditemukan" }, { status: 404 });
    }

    // Build validated insert rows
    const rows = guests
      .filter((g: any) => g && typeof g.name === "string" && g.name.trim() && typeof g.code === "string" && g.code.trim())
      .map((g: any) => ({
        invitation_id: invitationId,
        name: g.name.trim().slice(0, 120),
        code: g.code.trim().slice(0, 240),
        sent: false,
        present: false,
        checkin_time: null,
      }));

    if (rows.length === 0) {
      return NextResponse.json({ error: "Data tamu tidak valid" }, { status: 400 });
    }

    // Upsert guests to prevent duplicate guest names on the same invitation ID
    const { data, error } = await supabase
      .from("guests")
      .upsert(rows, { onConflict: "invitation_id,name" })
      .select();

    if (error) {
      console.error("Supabase POST guests error:", error);
      return NextResponse.json({ error: "Gagal menyimpan data tamu" }, { status: 500 });
    }

    return NextResponse.json({ status: "success", data });
  } catch (e) {
    console.error("Guests POST error:", e);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// DELETE /api/guests?invitationId=...&code=...
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawInvitationId = (searchParams.get("invitationId") || "").trim();
    const code = (searchParams.get("code") || "").trim();
    const typeHint = searchParams.get("type") || undefined;

    if (!rawInvitationId || rawInvitationId.length > 150 || !code || code.length > 240) {
      return NextResponse.json({ error: "invitationId and code are invalid" }, { status: 400 });
    }

    const invitationId = await resolveInvitationId(rawInvitationId, typeHint);
    const supabase = getSupabaseAdmin();

    const { error } = await supabase
      .from("guests")
      .delete()
      .eq("invitation_id", invitationId)
      .eq("code", code);

    if (error) {
      console.error("Supabase DELETE guest error:", error);
      return NextResponse.json({ error: "Gagal menghapus data tamu" }, { status: 500 });
    }

    return NextResponse.json({ status: "success" });
  } catch (e) {
    console.error("Guests DELETE error:", e);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// PATCH /api/guests
// Body: { invitationId, code, sent, present }
export async function PATCH(request: Request) {
  try {
    const body = await parseJsonObject(request);
    if (!body) {
      return NextResponse.json({ error: "Format body JSON tidak valid" }, { status: 400 });
    }
    const { invitationId: rawInvitationId, code, sent, present, type: typeHint } = body;

    if (
      typeof rawInvitationId !== "string" ||
      !rawInvitationId.trim() ||
      rawInvitationId.trim().length > 150 ||
      typeof code !== "string" ||
      !code.trim() ||
      code.trim().length > 240
    ) {
      return NextResponse.json({ error: "invitationId and code are required" }, { status: 400 });
    }

    const invitationId = await resolveInvitationId(rawInvitationId, typeHint);
    const supabase = getSupabaseAdmin();

    // Check if invitation exists and whether it is expired
    const { data: invData, error: invError } = await supabase
      .from("invitations")
      .select("id, expiry_date")
      .eq("id", invitationId)
      .maybeSingle();

    if (invError) {
      console.error("Supabase invitation lookup error:", invError);
      return NextResponse.json({ error: "Gagal memverifikasi undangan" }, { status: 500 });
    }

    if (!invData) {
      return NextResponse.json({ error: "Undangan tidak ditemukan" }, { status: 404 });
    }

    if (invData.expiry_date) {
      const expiry = new Date(invData.expiry_date);
      if (!isNaN(expiry.getTime()) && expiry < new Date()) {
        return NextResponse.json(
          { error: "Undangan telah kedaluwarsa. Check-in dinonaktifkan." },
          { status: 403 }
        );
      }
    }

    // Check if guest exists
    const { data: existing, error: fetchError } = await supabase
      .from("guests")
      .select("*")
      .eq("invitation_id", invitationId)
      .eq("code", code);

    if (fetchError) {
      console.error("Supabase PATCH check error:", fetchError);
      return NextResponse.json({ error: "Gagal memeriksa data tamu" }, { status: 500 });
    }

    let guestRow = existing?.[0];

    if (!guestRow) {
      const name = decodeBase64GuestName(String(code));

      // Insert new guest Row
      const { data: inserted, error: insertError } = await supabase
        .from("guests")
        .insert({
          invitation_id: invitationId,
          name: name.trim(),
          code: String(code).trim().slice(0, 240),
          sent: false,
          present: false,
          checkin_time: null
        })
        .select();

      if (insertError) {
        console.error("Supabase PATCH auto-register error:", insertError);
        return NextResponse.json({ error: "Gagal mendaftarkan tamu otomatis" }, { status: 500 });
      }

      guestRow = inserted?.[0];
    }

    // Prepare updates
    const updates: any = {};
    if (sent !== undefined) updates.sent = !!sent;
    if (present !== undefined) {
      // ── Duplicate check-in guard ──────────────────────────────────────────
      // If the guest is ALREADY checked in and we're trying to mark them
      // present again, reject the request with 409 Conflict.
      if (present === true && guestRow.present === true) {
        return NextResponse.json(
          {
            error: "Tamu sudah melakukan check-in sebelumnya.",
            alreadyCheckedIn: true,
            checkinTime: guestRow.checkin_time,
            guestName: guestRow.name
          },
          { status: 409 }
        );
      }
      // ─────────────────────────────────────────────────────────────────────
      updates.present = !!present;
      updates.checkin_time = present ? new Date().toISOString() : null;
    }

    // Perform update
    const { data: updated, error: updateError } = await supabase
      .from("guests")
      .update(updates)
      .eq("id", guestRow.id)
      .select();

    if (updateError) {
      console.error("Supabase PATCH update error:", updateError);
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    const formattedUpdated = {
      id: updated?.[0].id,
      invitationId: updated?.[0].invitation_id,
      name: updated?.[0].name,
      code: updated?.[0].code,
      sent: updated?.[0].sent,
      present: updated?.[0].present,
      checkinTime: updated?.[0].checkin_time
    };

    return NextResponse.json({ status: "success", guest: formattedUpdated });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
