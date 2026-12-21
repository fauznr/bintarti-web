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
} from "lucide-react";
import { supabase } from "../../utils/supabase";
import { isInvitationExpired } from "./types";

interface AnalyticsDashboardProps {
  onNotify?: (message: string, type?: "success" | "error") => void;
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
}

interface GuestRow {
  id: string;
  invitation_id: string;
  sent: boolean | null;
  present: boolean | null;
  created_at?: string | null;
}

type PeriodFilter = "all" | "30d" | "7d";

const PERIOD_OPTIONS: { id: PeriodFilter; label: string }[] = [
  { id: "all", label: "Semua Waktu" },
  { id: "30d", label: "30 Hari" },
  { id: "7d", label: "7 Hari" },
];

export default function AnalyticsDashboard({ onNotify }: AnalyticsDashboardProps) {
  const [comments, setComments] = useState<GuestCommentRow[]>([]);
  const [invitations, setInvitations] = useState<InvitationRow[]>([]);
  const [guests, setGuests] = useState<GuestRow[]>([]);
  const [hasGuestData, setHasGuestData] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [period, setPeriod] = useState<PeriodFilter>("all");

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [commentsRes, invRes, guestsRes] = await Promise.all([
        supabase
          .from("guest_comments")
          .select("id, invitation_id, rsvp_status, created_at"),
        supabase
          .from("invitations")
          .select("id, type, full_name, created_at, theme, status, is_pro, expiry_date")
          .not("full_name", "ilike", "%Tema Template%")
          .not("full_name", "ilike", "%Default Theme%"),
        supabase
          .from("guests")
          .select("id, invitation_id, sent, present, created_at"),
      ]);

      if (commentsRes.error) throw commentsRes.error;
      if (invRes.error) throw invRes.error;

      setComments((commentsRes.data as GuestCommentRow[]) || []);
      setInvitations((invRes.data as InvitationRow[]) || []);

      if (guestsRes.error) {
        console.warn("Guest table analytics unavailable:", guestsRes.error.message);
        setGuests([]);
        setHasGuestData(false);
      } else {
        setGuests((guestsRes.data as GuestRow[]) || []);
        setHasGuestData(true);
      }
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
    const totalInv = filteredInvitations.length;
    const proCount = filteredInvitations.filter((i) => !!i.is_pro).length;
    const activeCount = filteredInvitations.filter((i) => !isInvitationExpired(i.expiry_date)).length;
    const expiredCount = totalInv - activeCount;

    let completed = 0;
    let processing = 0;
    let revised = 0;
    filteredInvitations.forEach((inv) => {
      const s = (inv.status || "diproses").toLowerCase().trim();
      if (s === "selesai") completed++;
      else if (s === "revisi") revised++;
      else processing++;
    });

    let hadir = 0;
    let tidakHadir = 0;
    let ragu = 0;
    let tanpaStatus = 0;

    filteredComments.forEach((c) => {
      const status = (c.rsvp_status || "").toLowerCase().trim();
      if (!status) {
        tanpaStatus++;
      } else if (status.includes("tidak") || status.includes("berhalangan") || status.includes("absen")) {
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

    // Monthly trend (last 6 months based on all invitations so trend is always clear)
    const now = new Date();
    const months: { key: string; label: string; count: number }[] = [];
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      months.push({ key, label: monthNames[d.getMonth()], count: 0 });
    }
    const monthLookup = new Map(months.map((m) => [m.key, m]));
    invitations.forEach((inv) => {
      const d = new Date(inv.created_at);
      if (isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const bucket = monthLookup.get(key);
      if (bucket) bucket.count++;
    });
    const maxMonthly = Math.max(1, ...months.map((m) => m.count));

    return {
      totalInv,
      proCount,
      regularCount: totalInv - proCount,
      activeCount,
      expiredCount,
      completed,
      processing,
      revised,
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
      maxMonthly,
    };
  }, [filteredInvitations, filteredComments, filteredGuests, invitations]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[320px] gap-2.5 text-slate-400">
        <Loader2 className="w-7 h-7 text-primary animate-spin" />
        <span className="text-xs font-semibold">Memuat data analitik...</span>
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
    metrics.totalComments > 0
      ? Math.round((metrics.hadir / metrics.totalComments) * 100)
      : 0;
  const completionRate =
    metrics.totalInv > 0 ? Math.round((metrics.completed / metrics.totalInv) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Control Bar: Period Filter + Refresh */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-xs p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
          <span className="text-[11px] font-medium text-slate-500">
            Menampilkan {metrics.totalInv} undangan • {metrics.totalComments} ucapan
          </span>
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

      {/* Primary KPI Grid (2 cols on HP, 4 cols on Laptop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-slate-900 text-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="w-9 h-9 bg-white/10 rounded-xl flex items-center justify-center">
              <Layers className="w-4 h-4 text-white" />
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/15 text-slate-200">
              {metrics.proCount} PRO
            </span>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-black tracking-tight">{metrics.totalInv}</p>
            <p className="text-xs font-semibold text-slate-300 mt-0.5">Total Undangan</p>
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
            <p className="text-xs font-semibold text-slate-600 mt-0.5">Ucapan & RSVP</p>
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

      {/* 6-Month Order Trend */}
      <div className="bg-white border border-slate-200/80 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-slate-500" />
            <h3 className="text-sm font-black text-slate-900">Tren Pembuatan Undangan (6 Bulan)</h3>
          </div>
          <span className="text-[11px] font-semibold text-slate-400">Semua Kategori</span>
        </div>

        <div className="grid grid-cols-6 gap-2 sm:gap-4 items-end h-32 pt-4">
          {metrics.months.map((m) => {
            const pct = Math.max(8, Math.round((m.count / metrics.maxMonthly) * 100));
            return (
              <div key={m.key} className="flex flex-col items-center gap-1.5 h-full justify-end">
                <span className="text-[11px] font-extrabold text-slate-700">{m.count}</span>
                <div className="w-full max-w-[44px] bg-slate-100 rounded-t-xl h-20 flex items-end overflow-hidden">
                  <div
                    className="w-full bg-slate-900 rounded-t-xl transition-all duration-500"
                    style={{ height: `${m.count === 0 ? 4 : pct}%`, opacity: m.count === 0 ? 0.2 : 1 }}
                  />
                </div>
                <span className="text-[11px] font-semibold text-slate-500">{m.label}</span>
              </div>
            );
          })}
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
