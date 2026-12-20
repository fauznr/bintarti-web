"use client";

import { useState, useEffect } from "react";
import {
  Loader2,
  Users,
  PieChart,
  BarChart3,
  Star,
  Target,
  Eye,
  MessageSquare,
  RefreshCw,
} from "lucide-react";
import { supabase } from "../../utils/supabase";

interface GuestComment {
  id: number;
  invitation_id: string;
  name: string;
  comment: string;
  rsvp_status: string;
  created_at: string;
}

interface Invitation {
  id: string;
  type: string;
  full_name: string;
  created_at: string;
  theme: string;
}

export default function AnalyticsDashboard() {
  const [comments, setComments] = useState<GuestComment[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [commentsRes, invRes] = await Promise.all([
        supabase.from("guest_comments").select("*"),
        supabase
          .from("invitations")
          .select("id, type, full_name, created_at, theme")
          .not("full_name", "ilike", "%Tema Template%"),
      ]);

      if (commentsRes.error) throw commentsRes.error;
      if (invRes.error) throw invRes.error;

      setComments((commentsRes.data as GuestComment[]) || []);
      setInvitations((invRes.data as Invitation[]) || []);
    } catch (err) {
      console.error("Error fetching analytics data:", err);
      alert("Gagal memuat data analitik.");
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[320px] gap-2.5 text-slate-400">
        <Loader2 className="w-7 h-7 text-primary animate-spin" />
        <span className="text-xs font-semibold">Memuat data analitik...</span>
      </div>
    );
  }

  let hadir = 0;
  let tidakHadir = 0;
  let ragu = 0;
  comments.forEach((c) => {
    const status = c.rsvp_status?.toLowerCase();
    if (status === "hadir") hadir++;
    else if (status === "tidak hadir") tidakHadir++;
    else ragu++;
  });
  const totalRsvp = hadir + tidakHadir + ragu || 1;
  const hadirPct = Math.round((hadir / totalRsvp) * 100);
  const tidakHadirPct = Math.round((tidakHadir / totalRsvp) * 100);
  const raguPct = Math.round((ragu / totalRsvp) * 100);

  const themeCounts: Record<string, number> = {};
  invitations.forEach((inv) => {
    const theme = inv.theme || "Custom";
    themeCounts[theme] = (themeCounts[theme] || 0) + 1;
  });

  const topThemes = Object.entries(themeCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const invCommentCounts: Record<string, number> = {};
  comments.forEach((c) => {
    invCommentCounts[c.invitation_id] = (invCommentCounts[c.invitation_id] || 0) + 1;
  });

  const topInvitations = Object.entries(invCommentCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([invId, count]) => {
      const inv = invitations.find((i) => i.id === invId);
      return { id: invId, name: inv?.full_name || invId, count };
    });

  const typeCounts = { wedding: 0, khitan: 0, birthday: 0, aqiqah: 0, custom: 0 };
  invitations.forEach((inv) => {
    const type = inv.type?.toLowerCase();
    if (type === "wedding") typeCounts.wedding++;
    else if (type === "khitan") typeCounts.khitan++;
    else if (type === "birthday") typeCounts.birthday++;
    else if (type === "aqiqah") typeCounts.aqiqah++;
    else typeCounts.custom++;
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white rounded-3xl shadow-xs border border-slate-200/80 p-4 sm:p-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-primary" />
            Analitik & Statistik
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Ringkasan performa undangan dan interaksi tamu secara langsung.
          </p>
        </div>
        <button
          type="button"
          onClick={fetchData}
          className="px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Segarkan</span>
        </button>
      </div>

      {/* Top Level Metrics (2-col on mobile, 4-col on desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-slate-900 rounded-2xl sm:rounded-3xl p-4 sm:p-5 text-white shadow-sm">
          <div className="w-9 h-9 bg-white/15 rounded-xl flex items-center justify-center mb-3">
            <Eye className="w-5 h-5 text-white" />
          </div>
          <h3 className="text-2xl sm:text-3xl font-black">
            {comments.length * 3 + invitations.length * 5}
          </h3>
          <p className="text-slate-300 font-semibold text-xs mt-0.5">Est. Kunjungan</p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs">
          <div className="flex justify-between items-start mb-3">
            <div className="w-9 h-9 bg-emerald-50 rounded-xl flex items-center justify-center border border-emerald-100">
              <Users className="w-5 h-5 text-emerald-600" />
            </div>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
              Live
            </span>
          </div>
          <h3 className="text-2xl sm:text-3xl font-black text-slate-900">{comments.length}</h3>
          <p className="text-slate-500 font-semibold text-xs mt-0.5">Total Ucapan Tamu</p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs">
          <div className="w-9 h-9 bg-amber-50 rounded-xl flex items-center justify-center border border-amber-100 mb-3">
            <Target className="w-5 h-5 text-amber-600" />
          </div>
          <h3 className="text-2xl sm:text-3xl font-black text-slate-900">{invitations.length}</h3>
          <p className="text-slate-500 font-semibold text-xs mt-0.5">Total Undangan</p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs">
          <div className="w-9 h-9 bg-indigo-50 rounded-xl flex items-center justify-center border border-indigo-100 mb-3">
            <Star className="w-5 h-5 text-indigo-600" />
          </div>
          <h3 className="text-2xl sm:text-3xl font-black text-slate-900">
            {topInvitations[0]?.count || 0}
          </h3>
          <p className="text-slate-500 font-semibold text-xs mt-0.5">Rekor Ucapan / Acara</p>
        </div>
      </div>

      {/* Distributions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-5">
            <PieChart className="w-4 h-4 text-slate-500" />
            <h3 className="text-sm font-black text-slate-900">Distribusi Kehadiran (RSVP)</h3>
          </div>

          <div className="space-y-4">
            {[
              { label: "Hadir", count: hadir, pct: hadirPct, text: "text-emerald-600", bar: "bg-emerald-500" },
              { label: "Tidak Hadir", count: tidakHadir, pct: tidakHadirPct, text: "text-red-600", bar: "bg-red-500" },
              { label: "Ragu-ragu", count: ragu, pct: raguPct, text: "text-amber-600", bar: "bg-amber-400" },
            ].map((row) => (
              <div key={row.label}>
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span className={row.text}>{row.label}</span>
                  <span className="text-slate-600">
                    {row.count} Tamu ({row.pct}%)
                  </span>
                </div>
                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                  <div
                    className={`${row.bar} h-full rounded-full transition-all duration-700`}
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-5">
            <BarChart3 className="w-4 h-4 text-slate-500" />
            <h3 className="text-sm font-black text-slate-900">Distribusi Kategori Acara</h3>
          </div>

          <div className="space-y-3.5">
            {[
              { label: "Wedding", count: typeCounts.wedding, color: "bg-slate-800" },
              { label: "Khitan", count: typeCounts.khitan, color: "bg-blue-500" },
              { label: "Birthday", count: typeCounts.birthday, color: "bg-pink-500" },
              { label: "Aqiqah", count: typeCounts.aqiqah, color: "bg-emerald-500" },
              { label: "Custom", count: typeCounts.custom, color: "bg-indigo-500" },
            ]
              .sort((a, b) => b.count - a.count)
              .map((item) => {
                const pct =
                  invitations.length > 0 ? Math.round((item.count / invitations.length) * 100) : 0;
                return (
                  <div key={item.label}>
                    <div className="flex justify-between text-xs font-bold mb-1">
                      <span className="text-slate-700">{item.label}</span>
                      <span className="text-slate-500">
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div
                        className={`${item.color} h-full rounded-full transition-all duration-700`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>

      {/* Rankings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-4">
            <Star className="w-4 h-4 text-slate-500" />
            <h3 className="text-sm font-black text-slate-900">Tema Terpopuler</h3>
          </div>

          <div className="space-y-2.5">
            {topThemes.map(([theme, count], idx) => (
              <div
                key={theme}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center font-black text-xs shrink-0 ${
                      idx === 0
                        ? "bg-amber-100 text-amber-700"
                        : idx === 1
                        ? "bg-slate-200 text-slate-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    #{idx + 1}
                  </div>
                  <span className="font-bold text-slate-800 text-xs truncate">{theme}</span>
                </div>
                <span className="font-bold text-primary text-xs bg-blue-50 px-2.5 py-1 rounded-lg shrink-0">
                  {count}x
                </span>
              </div>
            ))}
            {topThemes.length === 0 && (
              <p className="text-xs text-slate-500 text-center py-4">Belum ada data tema.</p>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-4">
            <Users className="w-4 h-4 text-slate-500" />
            <h3 className="text-sm font-black text-slate-900">Undangan Paling Ramai</h3>
          </div>

          <div className="space-y-2.5">
            {topInvitations.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 gap-3"
              >
                <div className="min-w-0">
                  <span className="font-bold text-slate-800 text-xs block truncate">
                    {inv.name}
                  </span>
                  <span className="text-[10px] font-medium text-slate-400 font-mono block truncate">
                    {inv.id}
                  </span>
                </div>
                <div className="font-bold text-emerald-700 text-xs bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100 inline-flex items-center gap-1 shrink-0">
                  <MessageSquare className="w-3 h-3" />
                  {inv.count}
                </div>
              </div>
            ))}
            {topInvitations.length === 0 && (
              <p className="text-xs text-slate-500 text-center py-4">Belum ada ucapan.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
