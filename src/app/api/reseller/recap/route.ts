import { NextResponse } from "next/server";
import { validateResellerSession } from "../../../../utils/auth";
import { getSupabaseAdmin } from "../../../../utils/supabaseAdmin";
import { getResellerBaseOrigin, rewriteUrlToOrigin } from "../../../../utils/storefront";

export const dynamic = "force-dynamic";

function resolveJakartaMonthBounds(monthParam?: string | null) {
  const nowJakarta = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const defaultMonth = `${nowJakarta.getUTCFullYear()}-${String(
    nowJakarta.getUTCMonth() + 1
  ).padStart(2, "0")}`;
  const month =
    monthParam && /^\d{4}-\d{2}$/.test(monthParam) ? monthParam : defaultMonth;
  const [yStr, mStr] = month.split("-");
  const year = parseInt(yStr, 10);
  const mon = parseInt(mStr, 10);

  const startIso = `${year}-${String(mon).padStart(2, "0")}-01T00:00:00+07:00`;
  const nextYear = mon === 12 ? year + 1 : year;
  const nextMon = mon === 12 ? 1 : mon + 1;
  const endIso = `${nextYear}-${String(nextMon).padStart(2, "0")}-01T00:00:00+07:00`;

  return { month, startIso, endIso };
}

// GET /api/reseller/recap?month=YYYY-MM — Read-only monthly billing recap for this reseller
export async function GET(request: Request) {
  const auth = await validateResellerSession(request);
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error, code: auth.code },
      { status: auth.status }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const { month, startIso, endIso } = resolveJakartaMonthBounds(searchParams.get("month"));

    const supabase = getSupabaseAdmin();
    const { data: rows, error } = await supabase
      .from("invitations")
      .select(
        "id, full_name, type, theme, is_pro, link_undangan, reseller_unit_price, reseller_billing_status, reseller_billing_paid_at, created_at"
      )
      .eq("reseller_id", auth.reseller.id)
      .neq("status", "Menunggu Konfirmasi")
      .gte("created_at", startIso)
      .lt("created_at", endIso)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const summary = {
      totalOrders: 0,
      regularCount: 0,
      proCount: 0,
      totalAmount: 0,
      paidAmount: 0,
      unpaidAmount: 0,
      paidCount: 0,
      unpaidCount: 0,
    };

    const baseOrigin = getResellerBaseOrigin(auth.reseller);
    const items = (rows || []).map((row: any) => {
      const isPro = Boolean(row.is_pro);
      const unitPrice = Number(
        row.reseller_unit_price ||
          (isPro ? auth.reseller.price_pro : auth.reseller.price_regular) ||
          0
      );
      const billingStatus = row.reseller_billing_status === "paid" ? "paid" : "unpaid";

      summary.totalOrders += 1;
      if (isPro) summary.proCount += 1;
      else summary.regularCount += 1;
      summary.totalAmount += unitPrice;
      if (billingStatus === "paid") {
        summary.paidAmount += unitPrice;
        summary.paidCount += 1;
      } else {
        summary.unpaidAmount += unitPrice;
        summary.unpaidCount += 1;
      }

      return {
        id: row.id,
        fullName: row.full_name || row.id,
        type: row.type || "",
        theme: row.theme || "",
        isPro,
        linkUndangan: rewriteUrlToOrigin(row.link_undangan, baseOrigin, `/${row.id}`),
        unitPrice,
        billingStatus,
        billingPaidAt: row.reseller_billing_paid_at || null,
        createdAt: row.created_at,
      };
    });

    return NextResponse.json({
      month,
      summary,
      items,
      pricing: {
        priceRegular: Number(auth.reseller.price_regular ?? 25000),
        pricePro: Number(auth.reseller.price_pro ?? 45000),
      },
    });
  } catch (error: any) {
    console.error("Reseller GET recap error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
