import { NextResponse } from "next/server";
import { validateResellerSession } from "../../../../utils/auth";
import { getSupabaseAdmin } from "../../../../utils/supabaseAdmin";

export const dynamic = "force-dynamic";

// GET /api/reseller/comments — Comments strictly scoped to this reseller's invitations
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
    const { data: invs, error: invErr } = await supabase
      .from("invitations")
      .select("id, full_name, type")
      .eq("reseller_id", auth.reseller.id)
      .order("created_at", { ascending: false });

    if (invErr) {
      return NextResponse.json({ error: invErr.message }, { status: 500 });
    }

    const invIds = (invs || []).map((i: any) => i.id);
    if (invIds.length === 0) {
      return NextResponse.json([]);
    }

    const { data: comments, error: comErr } = await supabase
      .from("guest_comments")
      .select("*, invitations(id, full_name, type, whatsapp)")
      .in("invitation_id", invIds)
      .order("created_at", { ascending: false })
      .limit(1000);

    if (comErr) {
      return NextResponse.json({ error: comErr.message }, { status: 500 });
    }

    return NextResponse.json(comments || []);
  } catch (error: any) {
    console.error("Reseller GET comments error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE /api/reseller/comments?id=<comment_id> — Delete spam comment ONLY on own invitation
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
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "ID ucapan wajib diisi." }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data: commentRow, error: findErr } = await supabase
      .from("guest_comments")
      .select("id, invitation_id")
      .eq("id", id)
      .maybeSingle();

    if (findErr || !commentRow) {
      return NextResponse.json({ error: "Ucapan tidak ditemukan." }, { status: 404 });
    }

    const { data: ownedInv } = await supabase
      .from("invitations")
      .select("id")
      .eq("id", commentRow.invitation_id)
      .eq("reseller_id", auth.reseller.id)
      .maybeSingle();

    if (!ownedInv) {
      return NextResponse.json(
        { error: "Anda tidak memiliki akses untuk menghapus ucapan ini." },
        { status: 403 }
      );
    }

    const { error: delErr } = await supabase.from("guest_comments").delete().eq("id", id);
    if (delErr) {
      return NextResponse.json({ error: delErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Reseller DELETE comment error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
