import { NextResponse } from "next/server";
import { validateSession } from "../../../../utils/auth";
import { getSupabaseAdmin } from "../../../../utils/supabaseAdmin";

export const dynamic = "force-dynamic";

// GET /api/admin/comments — Fetch all guest comments with linked invitation metadata (admin only)
export async function GET(request: Request) {
  if (!(await validateSession(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabaseAdmin = getSupabaseAdmin();
    const { data, error } = await supabaseAdmin
      .from("guest_comments")
      .select("*, invitations(id, full_name, type, whatsapp)")
      .order("created_at", { ascending: false })
      .limit(1000);

    if (error) {
      console.error("Admin fetch comments error:", error);
      return NextResponse.json({ error: "Gagal memuat ucapan tamu" }, { status: 500 });
    }

    return NextResponse.json(data || []);
  } catch (error) {
    console.error("Admin GET comments error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// DELETE /api/admin/comments?id=... — Permanently delete a guest comment (admin only)
export async function DELETE(request: Request) {
  if (!(await validateSession(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = (searchParams.get("id") || "").trim();

    if (!id) {
      return NextResponse.json({ error: "Comment ID is required" }, { status: 400 });
    }

    const supabaseAdmin = getSupabaseAdmin();
    const { error } = await supabaseAdmin
      .from("guest_comments")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Admin delete comment error:", error);
      return NextResponse.json({ error: "Gagal menghapus ucapan" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin DELETE comment error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
