"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import {
  Loader2,
  Users,
  PieChart,
  BarChart3,
  Award,
  MessageSquare,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  Clock,
  Layers,
  UserCheck,
  TrendingUp,
  Wallet,
  AlertTriangle,
  Store,
  Send,
  Globe,
  Trophy,
  ArrowRight,
  SlidersHorizontal,
  ShieldCheck,
} from "lucide-react";
import {
  type AdminTab,
  formatRupiah,
  getAuthHeaders,
  getWhatsAppLink,
  isInvitationExpired,
} from "./types";
import {
  getLandingPlanBadge,
  isLandingExpired,
  normalizeLandingPlan,
} from "../../utils/storefront";

interface AnalyticsDashboardProps {
  onNotify?: (message: string, type?: "success" | "error") => void;
  onNavigateTab?: (tab: AdminTab) => void;
}

interface GuestCommentRow {
  id: number;
  invitation_id: string;
  rsvp_status: string | null;
  created_at: string;
}

interface InvitationRow {
  id: string;
  type: string | null;
  full_name: string | null;
  created_at: string;
  theme: string | null;
  status: string | null;
  is_pro: boolean | null;
  expiry_date: string | null;
  reseller_id?: string | null;
  reseller_unit_price?: number | null;
  reseller_billing_status?: string | null;
  reseller_billing_paid_at?: string | null;
}

interface ResellerRow {
  id: string;
  owner_name: string | null;
  brand_name: string | null;
  email: string | null;
  whatsapp: string | null;
  status: string | null;
  price_regular: number | null;
  price_pro: number | null;
  landing_plan: string | null;
  landing_active: boolean | null;
  landing_expires_at: string | null;
  landing_slug: string | null;
  custom_domain: string | null;
  custom_domain_verified: boolean | null;
  created_at: string | null;
}

interface GuestRow {
  id: string;
  invitation_id: string;
  sent: boolean | null;
  present: boolean | null;
  created_at?: string | null;
}

type PeriodFilter = "all" | "month" | "30d" | "7d";
type TrendMetric = "orders" | "revenue";

const PERIOD_OPTIONS: { id: PeriodFilter; label: string }[] = [
  { id: "all", label: "Semua Waktu" },
  { id: "month", label: "Bulan Ini" },
  { id: "30d", label: "30 Hari" },
  { id: "7d", label: "7 Hari" },
];

const DIRECT_PRICE_STORAGE_KEY = "bintarti_direct_price_settings_v1";

function loadDirectPrices(): { regular: number; pro: number } {
  if (typeof window === "undefined") return { regular: 50000, pro: 99000 };
  try {
    const raw = localStorage.getItem(DIRECT_PRICE_STORAGE_KEY);
    if (!raw) return { regular: 50000, pro: 99000 };
    const parsed = JSON.parse(raw);
    const regular = Number(parsed?.regular);
    const pro = Number(parsed?.pro);
    return {
      regular: Number.isFinite(regular) && regular >= 0 ? Math.round(regular) : 50000,
      pro: Number.isFinite(pro) && pro >= 0 ? Math.round(pro) : 99000,
    };
  } catch {
    return { regular: 50000, pro: 99000 };
  }
}

function formatCompactRp(amount: number): string {
  if (amount >= 1_000_000) {
    const jt = amount / 1_000_000;
    return `${jt >= 10 ? jt.toFixed(0) : jt.toFixed(1)}jt`;
  }
  if (amount >= 1_000) {
    return `${Math.round(amount / 1_000)}rb`;
  }
  return String(amount);
}

function getJakartaMonthStartMs(): number {
  const nowJakarta = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const y = nowJakarta.getUTCFullYear();
  const m = String(nowJakarta.getUTCMonth() + 1).padStart(2, "0");
  return new Date(`${y}-${m}-01T00:00:00+07:00`).getTime();
}

export default function AnalyticsDashboard({
  onNotify,
  onNavigateTab,
}: AnalyticsDashboardProps) {
  const [comments, setComments] = useState<GuestCommentRow[]>([]);
  const [invitations, setInvitations] = useState<InvitationRow[]>([]);
  const [guests, setGuests] = useState<GuestRow[]>([]);
  const [resellers, setResellers] = useState<ResellerRow[]>([]);
  const [hasGuestData, setHasGuestData] = useState(true);
  const [hasResellerData, setHasResellerData] = useState(true);
  const [isLoading, setIsLoading] = useState(true);

  const [period, setPeriod] = useState<PeriodFilter>("all");
  const [trendMetric, setTrendMetric] = useState<TrendMetric>("revenue");
  const [showPriceConfig, setShowPriceConfig] = useState(false);
  const [directPrices, setDirectPrices] = useState<{ regular: number; pro: number }>({
    regular: 50000,
    pro: 99000,
  });

  useEffect(() => {
    setDirectPrices(loadDirectPrices());
  }, []);

  const saveDirectPrices = (next: { regular: number; pro: number }) => {
    setDirectPrices(next);
    try {
      localStorage.setItem(DIRECT_PRICE_STORAGE_KEY, JSON.stringify(next));
    } catch {}
    setShowPriceConfig(false);
    onNotify?.("Asumsi harga order langsung diperbarui.", "success");
  };

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/analytics?_t=${Date.now()}`, {
        headers: await getAuthHeaders(),
        cache: "no-store",
      });

      if (res.status === 401) {
        onNotify?.("Sesi admin telah berakhir. Silakan login ulang.", "error");
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Gagal memuat data analitik.");
      }

      setComments(Array.isArray(data.comments) ? (data.comments as GuestCommentRow[]) : []);
      setInvitations(Array.isArray(data.invitations) ? (data.invitations as InvitationRow[]) : []);
      setGuests(Array.isArray(data.guests) ? (data.guests as GuestRow[]) : []);
      setResellers(Array.isArray(data.resellers) ? (data.resellers as ResellerRow[]) : []);
      setHasGuestData(Boolean(data.hasGuestData));
      setHasResellerData(data.hasResellerData !== false);
    } catch (err) {
      console.error("Error fetching analytics data:", err);
      onNotify?.("Gagal memuat data analitik. Silakan coba lagi.", "error");
    } finally {
      setIsLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const cutoffTime = useMemo(() => {
    if (period === "all") return 0;
    if (period === "month") return getJakartaMonthStartMs();
    const days = period === "7d" ? 7 : 30;
    return Date.now() - days * 24 * 60 * 60 * 1000;
  }, [period]);

  const filteredInvitations = useMemo(() => {
    if (cutoffTime === 0) return invitations;
    return invitations.filter((inv) => {
      const t = new Date(inv.created_at).getTime();
      return !isNaN(t) && t >= cutoffTime;
    });
  }, [invitations, cutoffTime]);

  const filteredComments = useMemo(() => {
    if (cutoffTime === 0) return comments;
    return comments.filter((c) => {
      const t = new Date(c.created_at).getTime();
      return !isNaN(t) && t >= cutoffTime;
    });
  }, [comments, cutoffTime]);

  const filteredGuests = useMemo(() => {
    if (cutoffTime === 0) return guests;
    const invIds = new Set(filteredInvitations.map((i) => i.id));
    return guests.filter((g) => {
      if (g.created_at) {
        const t = new Date(g.created_at).getTime();
        if (!isNaN(t)) return t >= cutoffTime;
      }
      return invIds.has(g.invitation_id);
    });
  }, [guests, filteredInvitations, cutoffTime]);

  const metrics = useMemo(() => {
    const resellerMap = new Map<string, ResellerRow>();
    resellers.forEach((r) => resellerMap.set(r.id, r));

    const getResellerUnitPrice = (inv: InvitationRow): number => {
      const stored = Number(inv.reseller_unit_price || 0);
      if (stored > 0) return stored;
      const r = inv.reseller_id ? resellerMap.get(inv.reseller_id) : undefined;
      if (inv.is_pro) return Number(r?.price_pro ?? 45000);
      return Number(r?.price_regular ?? 25000);
    };

    const getDirectUnitPrice = (inv: InvitationRow): number =>
      inv.is_pro ? directPrices.pro : directPrices.regular;

    // ─── OPERATIONAL METRICS (PERIOD FILTERED) ───
    const totalInv = filteredInvitations.length;
    const proCount = filteredInvitations.filter((i) => !!i.is_pro).length;
    const activeCount = filteredInvitations.filter((i) => !isInvitationExpired(i.expiry_date)).length;
    const expiredCount = totalInv - activeCount;

    let completed = 0;
    let processing = 0;
    let revised = 0;
    let pendingConfirm = 0;

    // ─── FINANCIAL METRICS (PERIOD FILTERED, EXCLUDES PENDING STOREFRONT DRAFTS) ───
    let directOrders = 0;
    let directRegular = 0;
    let directPro = 0;
    let directRevenue = 0;

    let resellerOrders = 0;
    let resellerRegular = 0;
    let resellerPro = 0;
    let resellerTotalAmount = 0;
    let resellerPaidAmount = 0;
    let resellerUnpaidAmount = 0;
    let resellerPaidCount = 0;
    let resellerUnpaidCount = 0;

    // Reseller leaderboard aggregation (period filtered)
    const leaderboardMap = new Map<
      string,
      {
        resellerId: string;
        brandName: string;
        ownerName: string;
        whatsapp: string;
        status: string;
        landingPlan: string;
        totalOrders: number;
        regularCount: number;
        proCount: number;
        totalAmount: number;
        paidAmount: number;
        unpaidAmount: number;
      }
    >();

    filteredInvitations.forEach((inv) => {
      const s = (inv.status || "diproses").toLowerCase().trim();
      const isPending = s === "menunggu konfirmasi";
      if (s === "selesai") completed++;
      else if (s === "revisi") revised++;
      else if (isPending) pendingConfirm++;
      else processing++;

      if (isPending) return; // Draft storefront orders are Rp 0 until activated

      if (inv.reseller_id) {
        const unit = getResellerUnitPrice(inv);
        const isPaid = inv.reseller_billing_status === "paid";
        resellerOrders += 1;
        if (inv.is_pro) resellerPro += 1;
        else resellerRegular += 1;
        resellerTotalAmount += unit;
        if (isPaid) {
          resellerPaidAmount += unit;
          resellerPaidCount += 1;
        } else {
          resellerUnpaidAmount += unit;
          resellerUnpaidCount += 1;
        }

        const r = resellerMap.get(inv.reseller_id);
        const existing = leaderboardMap.get(inv.reseller_id) || {
          resellerId: inv.reseller_id,
          brandName: r?.brand_name || "Reseller",
          ownerName: r?.owner_name || "",
          whatsapp: r?.whatsapp || "",
          status: r?.status || "active",
          landingPlan: normalizeLandingPlan(r?.landing_plan),
          totalOrders: 0,
          regularCount: 0,
          proCount: 0,
          totalAmount: 0,
          paidAmount: 0,
          unpaidAmount: 0,
        };
        existing.totalOrders += 1;
        if (inv.is_pro) existing.proCount += 1;
        else existing.regularCount += 1;
        existing.totalAmount += unit;
        if (isPaid) existing.paidAmount += unit;
        else existing.unpaidAmount += unit;
        leaderboardMap.set(inv.reseller_id, existing);
      } else {
        const unit = getDirectUnitPrice(inv);
        directOrders += 1;
        if (inv.is_pro) directPro += 1;
        else directRegular += 1;
        directRevenue += unit;
      }
    });

    const resellerLeaderboard = Array.from(leaderboardMap.values())
      .sort((a, b) => b.totalAmount - a.totalAmount || b.totalOrders - a.totalOrders)
      .slice(0, 8);

    const totalRevenue = directRevenue + resellerTotalAmount;
    const totalBilledOrders = directOrders + resellerOrders;

    // ─── ALL-TIME ALERTS (NEVER HIDDEN BY PERIOD FILTER) ───
    const monthStartMs = getJakartaMonthStartMs();
    const unpaidByResellerMap = new Map<
      string,
      {
        resellerId: string;
        brandName: string;
        ownerName: string;
        whatsapp: string;
        status: string;
        unpaidCount: number;
        unpaidAmount: number;
        overdueCount: number;
        overdueAmount: number;
      }
    >();

    let allTimeUnpaidAmount = 0;
    let allTimeUnpaidCount = 0;
    let expiringSoonInvCount = 0;
    const nowMs = Date.now();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const fourteenDaysMs = 14 * 24 * 60 * 60 * 1000;

    invitations.forEach((inv) => {
      const s = (inv.status || "").toLowerCase().trim();
      if (inv.expiry_date && !isInvitationExpired(inv.expiry_date)) {
        const expMs = new Date(inv.expiry_date).getTime();
        if (!isNaN(expMs) && expMs - nowMs <= sevenDaysMs && expMs >= nowMs) {
          expiringSoonInvCount += 1;
        }
      }

      if (!inv.reseller_id || s === "menunggu konfirmasi") return;
      if (inv.reseller_billing_status === "paid") return;

      const unit = getResellerUnitPrice(inv);
      const createdMs = new Date(inv.created_at).getTime();
      const isOverdue = !isNaN(createdMs) && createdMs < monthStartMs;

      allTimeUnpaidAmount += unit;
      allTimeUnpaidCount += 1;

      const r = resellerMap.get(inv.reseller_id);
      const cur = unpaidByResellerMap.get(inv.reseller_id) || {
        resellerId: inv.reseller_id,
        brandName: r?.brand_name || "Reseller",
        ownerName: r?.owner_name || "",
        whatsapp: r?.whatsapp || "",
        status: r?.status || "active",
        unpaidCount: 0,
        unpaidAmount: 0,
        overdueCount: 0,
        overdueAmount: 0,
      };
      cur.unpaidCount += 1;
      cur.unpaidAmount += unit;
      if (isOverdue) {
        cur.overdueCount += 1;
        cur.overdueAmount += unit;
      }
      unpaidByResellerMap.set(inv.reseller_id, cur);
    });

    const unpaidResellerAlerts = Array.from(unpaidByResellerMap.values()).sort(
      (a, b) => b.overdueAmount - a.overdueAmount || b.unpaidAmount - a.unpaidAmount
    );

    const landingExpiryAlerts = resellers
      .filter((r) => {
        const plan = normalizeLandingPlan(r.landing_plan);
        if (plan === "standard" || !r.landing_expires_at) return false;
        const expMs = new Date(r.landing_expires_at).getTime();
        if (isNaN(expMs)) return false;
        return expMs - nowMs <= fourteenDaysMs;
      })
      .map((r) => {
        const expMs = new Date(r.landing_expires_at!).getTime();
        const daysLeft = Math.ceil((expMs - nowMs) / (24 * 60 * 60 * 1000));
        return {
          resellerId: r.id,
          brandName: r.brand_name || "Reseller",
          ownerName: r.owner_name || "",
          whatsapp: r.whatsapp || "",
          landingPlan: normalizeLandingPlan(r.landing_plan),
          landingActive: Boolean(r.landing_active),
          expiresAt: r.landing_expires_at!,
          expired: isLandingExpired(r.landing_expires_at),
          daysLeft,
        };
      })
      .sort((a, b) => a.daysLeft - b.daysLeft);

    // ─── RSVP METRICS ───
    let hadir = 0;
    let tidakHadir = 0;
    let ragu = 0;
    let tanpaStatus = 0;

    filteredComments.forEach((c) => {
      const status = (c.rsvp_status || "").toLowerCase().trim();
      if (!status) {
        tanpaStatus++;
      } else if (
        status.includes("tidak") ||
        status.includes("berhalangan") ||
        status.includes("absen")
      ) {
        tidakHadir++;
      } else if (status.includes("ragu") || status.includes("belum")) {
        ragu++;
      } else if (status.includes("hadir") || status.includes("rawuh")) {
        hadir++;
      } else {
        tanpaStatus++;
      }
    });

    const totalComments = filteredComments.length;
    const totalGuests = filteredGuests.length;
    const checkedInGuests = filteredGuests.filter((g) => !!g.present).length;
    const sentGuests = filteredGuests.filter((g) => !!g.sent).length;

    const themeCounts: Record<string, number> = {};
    filteredInvitations.forEach((inv) => {
      const theme = (inv.theme || "Custom").trim() || "Custom";
      themeCounts[theme] = (themeCounts[theme] || 0) + 1;
    });
    const topThemes = Object.entries(themeCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    const invMap = new Map<string, InvitationRow>();
    invitations.forEach((inv) => invMap.set(inv.id, inv));

    const invCommentCounts: Record<string, number> = {};
    filteredComments.forEach((c) => {
      invCommentCounts[c.invitation_id] = (invCommentCounts[c.invitation_id] || 0) + 1;
    });

    const topInvitations = Object.entries(invCommentCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([invId, count]) => {
        const inv = invMap.get(invId);
        return {
          id: invId,
          name: inv?.full_name || invId,
          type: inv?.type || "Lainnya",
          count,
        };
      });

    const typeCounts = {
      wedding: 0,
      khitan: 0,
      birthday: 0,
      aqiqah: 0,
      custom: 0,
    };
    filteredInvitations.forEach((inv) => {
      const t = (inv.type || "").toLowerCase();
      if (t.includes("wedding") || t.includes("pernikahan")) typeCounts.wedding++;
      else if (t.includes("khitan")) typeCounts.khitan++;
      else if (t.includes("birthday") || t.includes("ulang tahun")) typeCounts.birthday++;
      else if (t.includes("aqiqah")) typeCounts.aqiqah++;
      else typeCounts.custom++;
    });

    // ─── 6-MONTH TREND (BOTH ORDERS & REVENUE, SPLIT DIRECT VS RESELLER) ───
    const now = new Date();
    const months: {
      key: string;
      label: string;
      directCount: number;
      resellerCount: number;
      totalCount: number;
      directRev: number;
      resellerRev: number;
      totalRev: number;
    }[] = [];
    const monthNames = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "Mei",
      "Jun",
      "Jul",
      "Agu",
      "Sep",
      "Okt",
      "Nov",
      "Des",
    ];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      months.push({
        key,
        label: monthNames[d.getMonth()],
        directCount: 0,
        resellerCount: 0,
        totalCount: 0,
        directRev: 0,
        resellerRev: 0,
        totalRev: 0,
      });
    }
    const monthLookup = new Map(months.map((m) => [m.key, m]));
    invitations.forEach((inv) => {
      const s = (inv.status || "").toLowerCase().trim();
      if (s === "menunggu konfirmasi") return;
      const d = new Date(inv.created_at);
      if (isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const bucket = monthLookup.get(key);
      if (!bucket) return;

      bucket.totalCount += 1;
      if (inv.reseller_id) {
        const unit = getResellerUnitPrice(inv);
        bucket.resellerCount += 1;
        bucket.resellerRev += unit;
        bucket.totalRev += unit;
      } else {
        const unit = getDirectUnitPrice(inv);
        bucket.directCount += 1;
        bucket.directRev += unit;
        bucket.totalRev += unit;
      }
    });

    const maxMonthlyOrders = Math.max(1, ...months.map((m) => m.totalCount));
    const maxMonthlyRev = Math.max(1, ...months.map((m) => m.totalRev));

    return {
      totalInv,
      proCount,
      regularCount: totalInv - proCount,
      activeCount,
      expiredCount,
      completed,
      processing,
      revised,
      pendingConfirm,
      directOrders,
      directRegular,
      directPro,
      directRevenue,
      resellerOrders,
      resellerRegular,
      resellerPro,
      resellerTotalAmount,
      resellerPaidAmount,
      resellerUnpaidAmount,
      resellerPaidCount,
      resellerUnpaidCount,
      totalRevenue,
      totalBilledOrders,
      resellerLeaderboard,
      allTimeUnpaidAmount,
      allTimeUnpaidCount,
      unpaidResellerAlerts,
      landingExpiryAlerts,
      expiringSoonInvCount,
      activeResellersCount: resellers.filter((r) => r.status === "active").length,
      totalResellersCount: resellers.length,
      hadir,
      tidakHadir,
      ragu,
      tanpaStatus,
      totalComments,
      totalGuests,
      checkedInGuests,
      sentGuests,
      topThemes,
      topInvitations,
      typeCounts,
      months,
      maxMonthlyOrders,
      maxMonthlyRev,
    };
  }, [filteredInvitations, filteredComments, filteredGuests, invitations, resellers, directPrices]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[320px] gap-2.5 text-slate-400">
        <Loader2 className="w-7 h-7 text-primary animate-spin" />
        <span className="text-xs font-semibold">Memuat data analitik bisnis...</span>
      </div>
    );
  }

  const rsvpDenom = metrics.totalComments || 1;
  const rsvpRows = [
    {
      label: "Hadir",
      count: metrics.hadir,
      pct: Math.round((metrics.hadir / rsvpDenom) * 100),
      text: "text-emerald-700",
      bar: "bg-emerald-500",
    },
    {
      label: "Tidak Hadir",
      count: metrics.tidakHadir,
      pct: Math.round((metrics.tidakHadir / rsvpDenom) * 100),
      text: "text-red-600",
      bar: "bg-red-500",
    },
    {
      label: "Ragu-ragu",
      count: metrics.ragu,
      pct: Math.round((metrics.ragu / rsvpDenom) * 100),
      text: "text-amber-700",
      bar: "bg-amber-400",
    },
    ...(metrics.tanpaStatus > 0
      ? [
          {
            label: "Tanpa Status RSVP",
            count: metrics.tanpaStatus,
            pct: Math.round((metrics.tanpaStatus / rsvpDenom) * 100),
            text: "text-slate-600",
            bar: "bg-slate-400",
          },
        ]
      : []),
  ];

  const categoryRows = [
    { label: "Pernikahan (Wedding)", count: metrics.typeCounts.wedding, color: "bg-slate-900" },
    { label: "Khitanan", count: metrics.typeCounts.khitan, color: "bg-blue-600" },
    { label: "Ulang Tahun", count: metrics.typeCounts.birthday, color: "bg-pink-500" },
    { label: "Aqiqah", count: metrics.typeCounts.aqiqah, color: "bg-emerald-500" },
    { label: "Custom / Lainnya", count: metrics.typeCounts.custom, color: "bg-indigo-500" },
  ].sort((a, b) => b.count - a.count);

  const hadirRate =
    metrics.totalComments > 0 ? Math.round((metrics.hadir / metrics.totalComments) * 100) : 0;
  const completionRate =
    metrics.totalInv > 0 ? Math.round((metrics.completed / metrics.totalInv) * 100) : 0;
  const resellerPaidPct =
    metrics.resellerTotalAmount > 0
      ? Math.round((metrics.resellerPaidAmount / metrics.resellerTotalAmount) * 100)
      : 100;
  const directSharePct =
    metrics.totalBilledOrders > 0
      ? Math.round((metrics.directOrders / metrics.totalBilledOrders) * 100)
      : 0;
  const resellerSharePct =
    metrics.totalBilledOrders > 0 ? 100 - directSharePct : 0;

  const hasUrgentAlerts =
    metrics.unpaidResellerAlerts.length > 0 || metrics.landingExpiryAlerts.length > 0;

  return (
    <div className="space-y-5">
      {/* Control Bar: Period Filter + Direct Price Config + Refresh */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-xs p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPeriod(opt.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  period === opt.id
                    ? "bg-slate-900 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowPriceConfig((v) => !v)}
              className={`px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
                showPriceConfig
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700"
              }`}
              title="Atur asumsi harga jual order langsung untuk kalkulasi omzet"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Harga Langsung</span>
            </button>
            <button
              type="button"
              onClick={fetchData}
              className="px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Segarkan</span>
            </button>
          </div>
        </div>

        {/* Inline Direct Price Settings Drawer */}
        {showPriceConfig && (
          <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-end gap-3 text-xs">
            <div className="flex-1 grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                  Harga Order Langsung Reguler (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={directPrices.regular}
                  onChange={(e) =>
                    setDirectPrices((p) => ({ ...p, regular: Number(e.target.value || 0) }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                  Harga Order Langsung PRO (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={directPrices.pro}
                  onChange={(e) =>
                    setDirectPrices((p) => ({ ...p, pro: Number(e.target.value || 0) }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold text-slate-900"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => saveDirectPrices(directPrices)}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer shrink-0"
            >
              Simpan Asumsi Harga
            </button>
          </div>
        )}
      </div>

      {/* ════════════════════════════════════════════════════════════════
          SECTION 1: ALERT CENTER (TAGIHAN RESELLER & MASA AKTIF EXPIRED)
          ════════════════════════════════════════════════════════════════ */}
      {hasResellerData && (
        hasUrgentAlerts ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Alert: Tagihan Reseller Belum Lunas */}
            <div className="bg-amber-50/70 border border-amber-200 rounded-2xl sm:rounded-3xl p-4 sm:p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-amber-950">
                      Alert Tagihan Reseller ({metrics.unpaidResellerAlerts.length})
                    </h3>
                    <p className="text-[11px] text-amber-800/80">
                      Total piutang aktif:{" "}
                      <strong>{formatRupiah(metrics.allTimeUnpaidAmount)}</strong> (
                      {metrics.allTimeUnpaidCount} order belum bayar)
                    </p>
                  </div>
                </div>
                {onNavigateTab && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab("resellers")}
                    className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-amber-100 border border-amber-200 text-amber-900 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    Kelola <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>

              {metrics.unpaidResellerAlerts.length === 0 ? (
                <p className="text-xs font-semibold text-emerald-700 bg-white/80 rounded-xl px-3.5 py-2.5 border border-emerald-200">
                  Semua tagihan reseller sudah lunas!
                </p>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5">
                  {metrics.unpaidResellerAlerts.map((item) => {
                    const waMsg = `Halo *${item.ownerName || item.brandName}*! 👋\n\nMengingatkan tagihan order undangan *${item.brandName}* yang belum diselesaikan sebanyak *${item.unpaidCount} order* sebesar *${formatRupiah(item.unpaidAmount)}*${
                      item.overdueAmount > 0
                        ? ` (termasuk ${formatRupiah(item.overdueAmount)} dari periode bulan sebelumnya)`
                        : ""
                    }.\n\nMohon konfirmasi jika sudah melakukan transfer ya. Terima kasih! 🙏`;
                    return (
                      <div
                        key={item.resellerId}
                        className="bg-white rounded-xl border border-amber-200/80 px-3.5 py-2.5 flex items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-extrabold text-slate-900 truncate">
                              {item.brandName}
                            </span>
                            {item.overdueAmount > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[9px] font-extrabold uppercase">
                                Lewat Bulan
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500">
                            {item.unpaidCount} order •{" "}
                            <strong className="text-amber-700">
                              {formatRupiah(item.unpaidAmount)}
                            </strong>
                          </p>
                        </div>
                        {item.whatsapp && (
                          <a
                            href={getWhatsAppLink(item.whatsapp, waMsg)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0"
                          >
                            <Send className="w-3 h-3" /> Tagih WA
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Alert: Masa Aktif Landing Page & Domain */}
            <div className="bg-rose-50/70 border border-rose-200 rounded-2xl sm:rounded-3xl p-4 sm:p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-rose-950">
                      Alert Landing Page &amp; Domain ({metrics.landingExpiryAlerts.length})
                    </h3>
                    <p className="text-[11px] text-rose-800/80">
                      Masa aktif sudah kedaluwarsa atau tersisa ≤ 14 hari lagi
                    </p>
                  </div>
                </div>
                {onNavigateTab && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab("resellers")}
                    className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-rose-100 border border-rose-200 text-rose-900 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    Perpanjang <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>

              {metrics.landingExpiryAlerts.length === 0 ? (
                <p className="text-xs font-semibold text-emerald-700 bg-white/80 rounded-xl px-3.5 py-2.5 border border-emerald-200">
                  Tidak ada Landing Page reseller yang kedaluwarsa dalam 14 hari ke depan.
                </p>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5">
                  {metrics.landingExpiryAlerts.map((item) => {
                    const badge = getLandingPlanBadge(item.landingPlan);
                    const expStr = new Date(item.expiresAt).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    });
                    const waMsg = `Halo *${item.ownerName || item.brandName}*! 👋\n\nMenginformasikan bahwa masa aktif Add-On *${badge.label}* untuk toko *${item.brandName}* ${
                      item.expired
                        ? `telah berakhir pada *${expStr}*`
                        : `akan segera berakhir pada *${expStr}* (${item.daysLeft} hari lagi)`
                    }.\n\nBalas pesan ini jika ingin langsung diperpanjang agar website katalog Anda tetap aktif ya! 🙏`;
                    return (
                      <div
                        key={item.resellerId}
                        className="bg-white rounded-xl border border-rose-200/80 px-3.5 py-2.5 flex items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-extrabold text-slate-900 truncate">
                              {item.brandName}
                            </span>
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase ${badge.className}`}>
                              {badge.label}
                            </span>
                          </div>
                          <p className="text-[11px] font-bold mt-0.5">
                            {item.expired ? (
                              <span className="text-red-600">
                                Expired ({expStr})
                              </span>
                            ) : (
                              <span className="text-amber-700">
                                Sisa {item.daysLeft} hari ({expStr})
                              </span>
                            )}
                          </p>
                        </div>
                        {item.whatsapp && (
                          <a
                            href={getWhatsAppLink(item.whatsapp, waMsg)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0"
                          >
                            <Send className="w-3 h-3" /> Ingatkan WA
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
            <div className="flex items-center gap-2 font-bold">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Semua tagihan reseller lunas &amp; tidak ada Landing Page yang segera kedaluwarsa.
              </span>
            </div>
            {metrics.expiringSoonInvCount > 0 && (
              <span className="px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-amber-700 font-bold text-[11px]">
                {metrics.expiringSoonInvCount} undangan klien expired ≤ 7 hari
              </span>
            )}
          </div>
        )
      )}

      {/* ════════════════════════════════════════════════════════════════
          SECTION 2: FINANCIAL OVERVIEW (KEUANGAN TERPADU)
          ════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Revenue */}
        <div className="bg-slate-950 text-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="w-9 h-9 bg-white/10 rounded-xl flex items-center justify-center">
              <Wallet className="w-4 h-4 text-amber-300" />
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/15 text-slate-200">
              {metrics.totalBilledOrders} Order Aktif
            </span>
          </div>
          <div>
            <p className="text-xl sm:text-2xl font-black tracking-tight">
              {formatRupiah(metrics.totalRevenue)}
            </p>
            <p className="text-xs font-semibold text-slate-300 mt-0.5">Total Estimasi Omzet</p>
            <p className="text-[10px] text-slate-400 mt-1.5 leading-snug">
              Langsung {formatRupiah(metrics.directRevenue)} • Reseller{" "}
              {formatRupiah(metrics.resellerTotalAmount)}
            </p>
          </div>
        </div>

        {/* Reseller Paid Revenue */}
        <div className="bg-white border border-emerald-200/80 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="w-9 h-9 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
              {resellerPaidPct}% Lunas
            </span>
          </div>
          <div>
            <p className="text-xl sm:text-2xl font-black text-emerald-700 tracking-tight">
              {formatRupiah(metrics.resellerPaidAmount)}
            </p>
            <p className="text-xs font-semibold text-slate-600 mt-0.5">Tagihan Reseller Lunas</p>
            <p className="text-[10px] text-slate-400 mt-1">
              {metrics.resellerPaidCount} dari {metrics.resellerOrders} order reseller
            </p>
          </div>
        </div>

        {/* Reseller Unpaid / Piutang */}
        <div className="bg-white border border-amber-200/80 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="w-9 h-9 bg-amber-50 border border-amber-100 rounded-xl flex items-center justify-center">
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800">
              {metrics.resellerUnpaidCount} Order
            </span>
          </div>
          <div>
            <p className="text-xl sm:text-2xl font-black text-amber-600 tracking-tight">
              {formatRupiah(metrics.resellerUnpaidAmount)}
            </p>
            <p className="text-xs font-semibold text-slate-600 mt-0.5">Piutang Reseller (Periode)</p>
            <p className="text-[10px] text-slate-400 mt-1">
              Total semua periode: <strong className="text-amber-700">{formatRupiah(metrics.allTimeUnpaidAmount)}</strong>
            </p>
          </div>
        </div>

        {/* Channel Split: Direct vs Reseller */}
        <div className="bg-white border border-slate-200/80 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="w-9 h-9 bg-sky-50 border border-sky-100 rounded-xl flex items-center justify-center">
              <Store className="w-4 h-4 text-sky-600" />
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
              {metrics.activeResellersCount}/{metrics.totalResellersCount} Reseller Aktif
            </span>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-black text-slate-800">Kanal Penjualan</p>
            <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden flex">
              <div
                className="bg-slate-900 h-full transition-all"
                style={{ width: `${directSharePct}%` }}
                title={`Langsung: ${directSharePct}%`}
              />
              <div
                className="bg-sky-500 h-full transition-all"
                style={{ width: `${resellerSharePct}%` }}
                title={`Reseller: ${resellerSharePct}%`}
              />
            </div>
            <div className="flex items-center justify-between text-[10.5px] font-bold">
              <span className="text-slate-700 inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-slate-900" />
                Langsung {metrics.directOrders} ({directSharePct}%)
              </span>
              <span className="text-sky-700 inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-sky-500" />
                Reseller {metrics.resellerOrders} ({resellerSharePct}%)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════════
          SECTION 3: 6-MONTH TREND (ORDER & PENDAPATAN) + RESELLER LEADERBOARD
          ════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* 6-Month Stacked Trend */}
        <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-slate-500" />
              <h3 className="text-sm font-black text-slate-900">
                Tren 6 Bulan ({trendMetric === "revenue" ? "Estimasi Omzet" : "Jumlah Order"})
              </h3>
            </div>

            <div className="inline-flex p-0.5 rounded-xl bg-slate-100 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setTrendMetric("revenue")}
                className={`px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                  trendMetric === "revenue"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Omzet (Rp)
              </button>
              <button
                type="button"
                onClick={() => setTrendMetric("orders")}
                className={`px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                  trendMetric === "orders"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Order
              </button>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-2 sm:gap-3 items-end h-40 pt-4">
            {metrics.months.map((m) => {
              const totalVal = trendMetric === "revenue" ? m.totalRev : m.totalCount;
              const directVal = trendMetric === "revenue" ? m.directRev : m.directCount;
              const resellerVal = trendMetric === "revenue" ? m.resellerRev : m.resellerCount;
              const maxVal =
                trendMetric === "revenue" ? metrics.maxMonthlyRev : metrics.maxMonthlyOrders;
              const totalHeightPct =
                totalVal === 0 ? 4 : Math.max(10, Math.round((totalVal / maxVal) * 100));
              const resellerInnerPct =
                totalVal > 0 ? Math.round((resellerVal / totalVal) * 100) : 0;

              return (
                <div
                  key={m.key}
                  className="flex flex-col items-center gap-1.5 h-full justify-end"
                  title={`${m.label}: Langsung ${
                    trendMetric === "revenue" ? formatRupiah(directVal) : directVal
                  } • Reseller ${
                    trendMetric === "revenue" ? formatRupiah(resellerVal) : resellerVal
                  }`}
                >
                  <span className="text-[10.5px] font-extrabold text-slate-700 whitespace-nowrap">
                    {trendMetric === "revenue" ? formatCompactRp(totalVal) : totalVal}
                  </span>
                  <div className="w-full max-w-[44px] bg-slate-100 rounded-t-xl h-24 flex items-end overflow-hidden">
                    <div
                      className="w-full flex flex-col justify-end rounded-t-xl overflow-hidden transition-all duration-500"
                      style={{
                        height: `${totalHeightPct}%`,
                        opacity: totalVal === 0 ? 0.2 : 1,
                      }}
                    >
                      {resellerVal > 0 && (
                        <div
                          className="w-full bg-sky-500"
                          style={{ height: `${resellerInnerPct}%` }}
                        />
                      )}
                      <div
                        className="w-full bg-slate-900 flex-1"
                        style={{
                          minHeight: directVal > 0 ? "2px" : 0,
                        }}
                      />
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">{m.label}</span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 flex-wrap gap-2">
            <div className="flex items-center gap-3 font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-slate-900" /> Order Langsung
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-sky-500" /> Order Reseller
              </span>
            </div>
            <span>Tidak termasuk draft pending</span>
          </div>
        </div>

        {/* Leaderboard Reseller */}
        <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-black text-slate-900">Leaderboard Reseller</h3>
            </div>
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab("resellers")}
                className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
              >
                Lihat Semua →
              </button>
            )}
          </div>

          {metrics.resellerLeaderboard.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
              <Store className="w-7 h-7 text-slate-300 mb-2" />
              <p className="text-xs font-bold text-slate-700">
                Belum ada order reseller pada periode ini
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Peringkat otomatis muncul setelah reseller membuat undangan.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-0.5">
              {metrics.resellerLeaderboard.map((r, idx) => {
                const paidPct =
                  r.totalAmount > 0 ? Math.round((r.paidAmount / r.totalAmount) * 100) : 100;
                const planBadge = getLandingPlanBadge(r.landingPlan);
                return (
                  <div
                    key={r.resellerId}
                    className="p-3 rounded-2xl bg-slate-50/80 border border-slate-100 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-lg flex items-center justify-center font-black text-xs shrink-0 ${
                            idx === 0
                              ? "bg-amber-400 text-slate-950"
                              : idx === 1
                              ? "bg-slate-800 text-white"
                              : idx === 2
                              ? "bg-slate-300 text-slate-900"
                              : "bg-white border border-slate-200 text-slate-500"
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-extrabold text-slate-900 truncate">
                              {r.brandName}
                            </span>
                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase ${planBadge.className}`}>
                              {planBadge.label}
                            </span>
                          </div>
                          <p className="text-[10.5px] text-slate-500 truncate">
                            {r.totalOrders} order ({r.regularCount} Reg • {r.proCount} PRO)
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-xs font-black text-slate-900">
                          {formatRupiah(r.totalAmount)}
                        </p>
                        <p
                          className={`text-[10px] font-bold ${
                            r.unpaidAmount > 0 ? "text-amber-600" : "text-emerald-600"
                          }`}
                        >
                          {r.unpaidAmount > 0
                            ? `Belum: ${formatRupiah(r.unpaidAmount)}`
                            : "Lunas 100%"}
                        </p>
                      </div>
                    </div>

                    <div className="w-full h-1.5 rounded-full bg-slate-200/80 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          paidPct === 100 ? "bg-emerald-500" : "bg-amber-500"
                        }`}
                        style={{ width: `${paidPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════════
          SECTION 4: OPERATIONAL KPIs (UNDANGAN, RSVP, TAMU)
          ════════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200/80 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="w-9 h-9 bg-slate-100 rounded-xl flex items-center justify-center">
              <Layers className="w-4 h-4 text-slate-700" />
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
              {metrics.proCount} PRO
            </span>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {metrics.totalInv}
            </p>
            <p className="text-xs font-semibold text-slate-600 mt-0.5">Total Undangan</p>
            <p className="text-[10px] text-slate-400 mt-1">
              {metrics.activeCount} Aktif • {metrics.expiredCount} Expired
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="w-9 h-9 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
              {completionRate}%
            </span>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {metrics.completed}
            </p>
            <p className="text-xs font-semibold text-slate-600 mt-0.5">Undangan Selesai</p>
            <p className="text-[10px] text-slate-400 mt-1">
              {metrics.processing} Diproses • {metrics.revised} Revisi
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="w-9 h-9 bg-blue-50 border border-blue-100 rounded-xl flex items-center justify-center">
              <MessageSquare className="w-4 h-4 text-blue-600" />
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700">
              {hadirRate}% Hadir
            </span>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {metrics.totalComments}
            </p>
            <p className="text-xs font-semibold text-slate-600 mt-0.5">Ucapan &amp; RSVP</p>
            <p className="text-[10px] text-slate-400 mt-1">
              {metrics.hadir} Hadir • {metrics.tidakHadir} Tidak Hadir
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="w-9 h-9 bg-indigo-50 border border-indigo-100 rounded-xl flex items-center justify-center">
              <UserCheck className="w-4 h-4 text-indigo-600" />
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
              {hasGuestData ? `${metrics.checkedInGuests} Hadir` : "Tamu"}
            </span>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {hasGuestData ? metrics.totalGuests : metrics.topInvitations[0]?.count || 0}
            </p>
            <p className="text-xs font-semibold text-slate-600 mt-0.5">
              {hasGuestData ? "Total Daftar Tamu" : "Rekor Ucapan / Acara"}
            </p>
            <p className="text-[10px] text-slate-400 mt-1">
              {hasGuestData
                ? `${metrics.sentGuests} Terkirim • ${metrics.checkedInGuests} Check-in`
                : "Ucapan terbanyak di 1 acara"}
            </p>
          </div>
        </div>
      </div>

      {/* Distributions Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {/* RSVP Breakdown */}
        <div className="bg-white border border-slate-200/80 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <PieChart className="w-4 h-4 text-slate-500" />
              <h3 className="text-sm font-black text-slate-900">Distribusi Kehadiran (RSVP)</h3>
            </div>
            <span className="text-[11px] font-bold text-slate-400">
              {metrics.totalComments} total
            </span>
          </div>

          {metrics.totalComments === 0 ? (
            <p className="text-xs text-slate-500 text-center py-6">
              Belum ada data RSVP pada rentang waktu ini.
            </p>
          ) : (
            <div className="space-y-3.5">
              {rsvpRows.map((row) => (
                <div key={row.label}>
                  <div className="flex justify-between text-xs font-bold mb-1.5">
                    <span className={row.text}>{row.label}</span>
                    <span className="text-slate-600">
                      {row.count} ({row.pct}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div
                      className={`${row.bar} h-full rounded-full transition-all duration-500`}
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Category Breakdown */}
        <div className="bg-white border border-slate-200/80 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-slate-500" />
              <h3 className="text-sm font-black text-slate-900">Kategori Acara</h3>
            </div>
            <span className="text-[11px] font-bold text-slate-400">
              {metrics.proCount} PRO • {metrics.regularCount} Reguler
            </span>
          </div>

          {metrics.totalInv === 0 ? (
            <p className="text-xs text-slate-500 text-center py-6">
              Belum ada undangan pada rentang waktu ini.
            </p>
          ) : (
            <div className="space-y-3.5">
              {categoryRows.map((item) => {
                const pct =
                  metrics.totalInv > 0 ? Math.round((item.count / metrics.totalInv) * 100) : 0;
                return (
                  <div key={item.label}>
                    <div className="flex justify-between text-xs font-bold mb-1.5">
                      <span className="text-slate-700">{item.label}</span>
                      <span className="text-slate-500">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div
                        className={`${item.color} h-full rounded-full transition-all duration-500`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Rankings Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {/* Top Themes */}
        <div className="bg-white border border-slate-200/80 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-4">
            <Award className="w-4 h-4 text-slate-500" />
            <h3 className="text-sm font-black text-slate-900">Tema Paling Diminati</h3>
          </div>

          <div className="space-y-2">
            {metrics.topThemes.map(([theme, count], idx) => (
              <div
                key={theme}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50/80 border border-slate-100 gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center font-black text-xs shrink-0 ${
                      idx === 0
                        ? "bg-slate-900 text-white"
                        : idx === 1
                        ? "bg-slate-200 text-slate-800"
                        : "bg-white border border-slate-200 text-slate-500"
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <span className="font-bold text-slate-800 text-xs truncate">{theme}</span>
                </div>
                <span className="font-bold text-slate-700 text-xs bg-white border border-slate-200 px-2.5 py-1 rounded-lg shrink-0">
                  {count}x dipakai
                </span>
              </div>
            ))}
            {metrics.topThemes.length === 0 && (
              <p className="text-xs text-slate-500 text-center py-6">Belum ada data tema.</p>
            )}
          </div>
        </div>

        {/* Most Active Invitations */}
        <div className="bg-white border border-slate-200/80 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-slate-500" />
              <h3 className="text-sm font-black text-slate-900">Undangan Paling Ramai</h3>
            </div>
            <span className="text-[11px] font-semibold text-slate-400">Berdasarkan ucapan</span>
          </div>

          <div className="space-y-2">
            {metrics.topInvitations.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50/80 border border-slate-100 gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-slate-900 text-xs truncate">{inv.name}</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200/70 text-slate-600 shrink-0">
                      {inv.type}
                    </span>
                  </div>
                  <span className="text-[10px] font-medium text-slate-400 font-mono block truncate mt-0.5">
                    {inv.id}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-bold text-emerald-700 text-xs bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100 inline-flex items-center gap-1">
                    <MessageSquare className="w-3 h-3" />
                    {inv.count}
                  </span>
                  <a
                    href={`/cek-undangan/${encodeURIComponent(inv.id)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-slate-900 hover:border-slate-300 transition-colors"
                    title="Buka panel kelola undangan"
                    aria-label={`Buka panel ${inv.name}`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
            {metrics.topInvitations.length === 0 && (
              <p className="text-xs text-slate-500 text-center py-6">
                Belum ada ucapan tamu pada rentang waktu ini.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Status Summary Strip */}
      <div className="bg-white border border-slate-200/80 rounded-2xl sm:rounded-3xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-600 font-semibold">
          <Clock className="w-4 h-4 text-slate-400" />
          <span>Ringkasan Antrean:</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {metrics.pendingConfirm > 0 && (
            <span className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 font-bold border border-purple-100">
              Menunggu Konfirmasi: {metrics.pendingConfirm}
            </span>
          )}
          <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold border border-blue-100">
            Diproses: {metrics.processing}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 font-bold border border-amber-100">
            Revisi: {metrics.revised}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold border border-emerald-100">
            Selesai: {metrics.completed}
          </span>
        </div>
      </div>
    </div>
  );
}
