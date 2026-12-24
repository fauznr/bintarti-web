import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../../utils/supabaseAdmin";
import { validateSession } from "../../../../utils/auth";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 1000;
const MAX_PAGES = 50; // Safety ceiling: up to 50,000 rows per table

async function fetchAllPaginated<T>(
  fetchPage: (
    from: number,
    to: number
  ) => Promise<{ data: T[] | null; error: { message: string } | null }>
): Promise<{ rows: T[]; error: string | null }> {
  const rows: T[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const from = page * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    const { data, error } = await fetchPage(from, to);
    if (error) {
      return { rows, error: error.message };
    }
    const batch = data || [];
    rows.push(...batch);
    if (batch.length < PAGE_SIZE) {
      break;
    }
  }
  return { rows, error: null };
}

export async function GET(request: Request) {
  if (!(await validateSession(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = getSupabaseAdmin();

    const [commentsResult, invitationsResult, guestsResult, resellersResult] =
      await Promise.all([
        fetchAllPaginated(async (from, to) =>
          supabase
            .from("guest_comments")
            .select("id, invitation_id, rsvp_status, created_at")
            .order("id", { ascending: true })
            .range(from, to)
        ),
        fetchAllPaginated(async (from, to) =>
          supabase
            .from("invitations")
            .select(
              "id, type, full_name, created_at, theme, status, is_pro, expiry_date, reseller_id, reseller_unit_price, reseller_billing_status, reseller_billing_paid_at"
            )
            .not("full_name", "ilike", "%Tema Template%")
            .not("full_name", "ilike", "%Default Theme%")
            .order("created_at", { ascending: false })
            .range(from, to)
        ),
        fetchAllPaginated(async (from, to) =>
          supabase
            .from("guests")
            .select("id, invitation_id, sent, present, created_at")
            .order("id", { ascending: true })
            .range(from, to)
        ),
        supabase
          .from("resellers")
          .select(
            "id, owner_name, brand_name, email, whatsapp, status, price_regular, price_pro, landing_plan, landing_active, landing_expires_at, landing_slug, custom_domain, custom_domain_verified, created_at"
          )
          .order("created_at", { ascending: false }),
      ]);

    if (commentsResult.error) {
      console.error("Analytics comments error:", commentsResult.error);
      return NextResponse.json({ error: commentsResult.error }, { status: 500 });
    }
    if (invitationsResult.error) {
      console.error("Analytics invitations error:", invitationsResult.error);
      return NextResponse.json({ error: invitationsResult.error }, { status: 500 });
    }

    const hasGuestData = !guestsResult.error;
    if (guestsResult.error) {
      console.warn("Analytics guests unavailable:", guestsResult.error);
    }

    const hasResellerData = !resellersResult.error;
    if (resellersResult.error) {
      console.warn("Analytics resellers unavailable:", resellersResult.error);
    }

    return NextResponse.json({
      comments: commentsResult.rows,
      invitations: invitationsResult.rows,
      guests: hasGuestData ? guestsResult.rows : [],
      resellers: hasResellerData ? resellersResult.data || [] : [],
      hasGuestData,
      hasResellerData,
    });
  } catch (error: any) {
    console.error("Admin analytics error:", error);
    return NextResponse.json(
      { error: error?.message || "Gagal memuat data analitik." },
      { status: 500 }
    );
  }
}
