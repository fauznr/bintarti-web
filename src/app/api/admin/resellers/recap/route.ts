import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../../../utils/supabaseAdmin";
import { getResellerBaseOrigin, rewriteUrlToOrigin } from "../../../../../utils/storefront";
import { validateAdminSession } from "../../../../../utils/auth";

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

// GET /api/admin/resellers/recap?month=YYYY-MM&resellerId=<optional>
export async function GET(request: Request) {
  if (!(await validateAdminSession(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const resellerIdFilter = searchParams.get("resellerId")?.trim() || "";
    const { month, startIso, endIso } = resolveJakartaMonthBounds(searchParams.get("month"));

    const supabase = getSupabaseAdmin();

    let invQuery = supabase
      .from("invitations")
      .select(
        "id, full_name, type, theme, is_pro, status, link_undangan, reseller_id, reseller_unit_price, reseller_billing_status, reseller_billing_paid_at, created_at"
      )
      .not("reseller_id", "is", null)
      .neq("status", "Menunggu Konfirmasi")
      .gte("created_at", startIso)
      .lt("created_at", endIso)
      .order("created_at", { ascending: false });

    if (resellerIdFilter) {
      invQuery = invQuery.eq("reseller_id", resellerIdFilter);
    }

    const [{ data: resellers, error: resErr }, { data: invRows, error: invErr }] =
      await Promise.all([
        supabase
          .from("resellers")
          .select(
            "id, owner_name, brand_name, email, whatsapp, status, price_regular, price_pro, landing_plan, landing_active, landing_expires_at, landing_slug, custom_domain, custom_domain_verified"
          )
          .order("brand_name", { ascending: true }),
        invQuery,
      ]);

    if (resErr) {
      return NextResponse.json({ error: resErr.message }, { status: 500 });
    }
    if (invErr) {
      return NextResponse.json({ error: invErr.message }, { status: 500 });
    }

    const resellerLookup = new Map<string, any>();
    (resellers || []).forEach((r: any) => resellerLookup.set(r.id, r));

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

    const groupedMap = new Map<
      string,
      {
        resellerId: string;
        brandName: string;
        ownerName: string;
        whatsapp: string;
        email: string;
        status: string;
        totalOrders: number;
        regularCount: number;
        proCount: number;
        totalAmount: number;
        paidAmount: number;
        unpaidAmount: number;
        paidCount: number;
        unpaidCount: number;
        invitations: any[];
      }
    >();

    const items = (invRows || []).map((row: any) => {
      const rid = row.reseller_id as string;
      const res = resellerLookup.get(rid);
      const isPro = Boolean(row.is_pro);
      const unitPrice = Number(
        row.reseller_unit_price || (isPro ? res?.price_pro : res?.price_regular) || 0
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

      const resOrigin = getResellerBaseOrigin(res);
      const item = {
        id: row.id,
        fullName: row.full_name || row.id,
        type: row.type || "",
        theme: row.theme || "",
        isPro,
        status: row.status || "Selesai",
        linkUndangan: rewriteUrlToOrigin(row.link_undangan, resOrigin, `/${row.id}`),
        resellerId: rid,
        resellerBrandName: res?.brand_name || "Reseller",
        unitPrice,
        billingStatus,
        billingPaidAt: row.reseller_billing_paid_at || null,
        createdAt: row.created_at,
      };

      let group = groupedMap.get(rid);
      if (!group) {
        group = {
          resellerId: rid,
          brandName: res?.brand_name || "Reseller",
          ownerName: res?.owner_name || "",
          whatsapp: res?.whatsapp || "",
          email: res?.email || "",
          status: res?.status || "active",
          totalOrders: 0,
          regularCount: 0,
          proCount: 0,
          totalAmount: 0,
          paidAmount: 0,
          unpaidAmount: 0,
          paidCount: 0,
          unpaidCount: 0,
          invitations: [],
        };
        groupedMap.set(rid, group);
      }

      group.totalOrders += 1;
      if (isPro) group.proCount += 1;
      else group.regularCount += 1;
      group.totalAmount += unitPrice;
      if (billingStatus === "paid") {
        group.paidAmount += unitPrice;
        group.paidCount += 1;
      } else {
        group.unpaidAmount += unitPrice;
        group.unpaidCount += 1;
      }
      group.invitations.push(item);

      return item;
    });

    const byReseller = Array.from(groupedMap.values()).sort(
      (a, b) => b.unpaidAmount - a.unpaidAmount || b.totalAmount - a.totalAmount
    );

    return NextResponse.json({
      month,
      summary,
      byReseller,
      items,
    });
  } catch (error: any) {
    console.error("Admin GET reseller recap error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PATCH /api/admin/resellers/recap — Mark single invitation OR entire reseller month as paid/unpaid
export async function PATCH(request: Request) {
  if (!(await validateAdminSession(request))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const billingStatus = body.billingStatus === "paid" ? "paid" : "unpaid";
    const paidAt = billingStatus === "paid" ? new Date().toISOString() : null;
    const supabase = getSupabaseAdmin();

    if (body.invitationId && typeof body.invitationId === "string") {
      const { error } = await supabase
        .from("invitations")
        .update({
          reseller_billing_status: billingStatus,
          reseller_billing_paid_at: paidAt,
        })
        .eq("id", body.invitationId.trim())
        .not("reseller_id", "is", null);

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ success: true, billingStatus, paidAt });
    }

    if (body.resellerId && typeof body.resellerId === "string" && body.month) {
      const { startIso, endIso } = resolveJakartaMonthBounds(body.month);
      const { error } = await supabase
        .from("invitations")
        .update({
          reseller_billing_status: billingStatus,
          reseller_billing_paid_at: paidAt,
        })
        .eq("reseller_id", body.resellerId.trim())
        .neq("status", "Menunggu Konfirmasi")
        .gte("created_at", startIso)
        .lt("created_at", endIso);

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      return NextResponse.json({ success: true, billingStatus, paidAt });
    }

    return NextResponse.json(
      { error: "Berikan invitationId atau pasangan resellerId + month." },
      { status: 400 }
    );
  } catch (error: any) {
    console.error("Admin PATCH reseller recap error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
