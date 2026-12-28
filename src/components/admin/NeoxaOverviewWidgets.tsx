"use client";

import { useMemo, useState } from "react";
import { Phone } from "lucide-react";
import {
  type AdminInvitation,
  formatFriendlyDate,
  getWhatsAppLink,
  type UpcomingEventInfo,
} from "./types";
import { useAdminTheme } from "./AdminThemeContext";

interface NeoxaOverviewWidgetsProps {
  invitations: AdminInvitation[];
  upcomingWeekInvitations: { item: AdminInvitation; upcoming: UpcomingEventInfo }[];
  onSelectInvitation: (inv: AdminInvitation) => void;
  onFilterUpcoming: () => void;
  isFilteringUpcoming: boolean;
}

const MONTH_SHORT = [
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

function formatRelativeShort(iso?: string | null): string {
  if (!iso) return "Baru";
  const ts = new Date(iso).getTime();
  if (isNaN(ts)) return "";
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 1) return "Baru saja";
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay} hari lalu`;
}

function getInitials(name: string): string {
  const clean = (name || "B").trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

export default function NeoxaOverviewWidgets({
  invitations,
  upcomingWeekInvitations,
  onSelectInvitation,
  onFilterUpcoming,
  isFilteringUpcoming,
}: NeoxaOverviewWidgetsProps) {
  const { isDark } = useAdminTheme();
  const [rangeMode, setRangeMode] = useState<"monthly" | "weekly" | "category">("monthly");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const chartColors = isDark
    ? {
        line: "#A5A0FF",
        gradTop: "#8B84F5",
        gradMid: "#8B84F5",
        gradBottom: "#14161D",
        grid: "rgba(255, 255, 255, 0.07)",
        axis: "#7E879D",
        axisActive: "#F4F5F8",
        crosshair: "rgba(255, 255, 255, 0.22)",
        dotFill: "#C7C3FF",
        dotStroke: "#14161D",
        tooltipBg: "#252A3A",
        tooltipText: "#F4F5F8",
        gaugeTrack: "rgba(255, 255, 255, 0.08)",
        gaugeStart: "#A5A0FF",
        gaugeEnd: "#6EE7B7",
      }
    : {
        line: "#171717",
        gradTop: "#171717",
        gradMid: "#EBEBFC",
        gradBottom: "#FFFFFF",
        grid: "#F3F4F6",
        axis: "#9CA3AF",
        axisActive: "#171717",
        crosshair: "#D4D4D4",
        dotFill: "#171717",
        dotStroke: "#FFFFFF",
        tooltipBg: "#1F2937",
        tooltipText: "#FFFFFF",
        gaugeTrack: "#F5F5F5",
        gaugeStart: "#171717",
        gaugeEnd: "#737373",
      };

  // Build chart data points live from invitations
  const chartPoints = useMemo(() => {
    const now = new Date();

    if (rangeMode === "monthly") {
      const buckets: { label: string; value: number; key: string }[] = [];
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        buckets.push({ label: MONTH_SHORT[d.getMonth()], value: 0, key });
      }
      const map = new Map(buckets.map((b) => [b.key, b]));
      invitations.forEach((inv) => {
        if (!inv.createdAt) return;
        const d = new Date(inv.createdAt);
        if (isNaN(d.getTime())) return;
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        const bucket = map.get(key);
        if (bucket) bucket.value += 1;
      });
      return buckets;
    }

    if (rangeMode === "weekly") {
      const buckets: { label: string; value: number; key: string }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
          d.getDate()
        ).padStart(2, "0")}`;
        buckets.push({ label: `${d.getDate()}/${d.getMonth() + 1}`, value: 0, key });
      }
      const map = new Map(buckets.map((b) => [b.key, b]));
      invitations.forEach((inv) => {
        if (!inv.createdAt) return;
        const d = new Date(inv.createdAt);
        if (isNaN(d.getTime())) return;
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
          d.getDate()
        ).padStart(2, "0")}`;
        const bucket = map.get(key);
        if (bucket) bucket.value += 1;
      });
      return buckets;
    }

    // Category distribution
    const counts = { Wedding: 0, Khitan: 0, Birthday: 0, Aqiqah: 0 };
    invitations.forEach((inv) => {
      const t = (inv.type || "").toLowerCase();
      if (t.includes("wedding")) counts.Wedding += 1;
      else if (t.includes("khitan")) counts.Khitan += 1;
      else if (t.includes("birthday")) counts.Birthday += 1;
      else counts.Aqiqah += 1;
    });
    return [
      { label: "Wedding", value: counts.Wedding, key: "wedding" },
      { label: "Khitan", value: counts.Khitan, key: "khitan" },
      { label: "Birthday", value: counts.Birthday, key: "birthday" },
      { label: "Aqiqah", value: counts.Aqiqah, key: "aqiqah" },
    ];
  }, [invitations, rangeMode]);

  // SVG Area Chart geometry (Neoxa style: smooth indigo line + translucent fill)
  const svgW = 680;
  const svgH = 220;
  const padL = 34;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const maxVal = Math.max(4, ...chartPoints.map((p) => p.value));
  const yTicks = [0, Math.round(maxVal * 0.25), Math.round(maxVal * 0.5), Math.round(maxVal * 0.75), maxVal];

  const coords = chartPoints.map((p, i) => {
    const x =
      chartPoints.length > 1 ? padL + (i / (chartPoints.length - 1)) * plotW : padL + plotW / 2;
    const y = padT + plotH - (p.value / maxVal) * plotH;
    return { ...p, x, y };
  });

  // Smooth cubic bezier path
  const linePath = useMemo(() => {
    if (coords.length === 0) return "";
    if (coords.length === 1) return `M ${coords[0].x} ${coords[0].y}`;
    let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
    for (let i = 0; i < coords.length - 1; i++) {
      const curr = coords[i];
      const next = coords[i + 1];
      const cpX = (curr.x + next.x) / 2;
      d += ` C ${cpX.toFixed(1)} ${curr.y.toFixed(1)}, ${cpX.toFixed(1)} ${next.y.toFixed(1)}, ${next.x.toFixed(1)} ${next.y.toFixed(1)}`;
    }
    return d;
  }, [coords]);

  const areaPath = useMemo(() => {
    if (!linePath || coords.length === 0) return "";
    const first = coords[0];
    const last = coords[coords.length - 1];
    return `${linePath} L ${last.x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${first.x.toFixed(
      1
    )} ${(padT + plotH).toFixed(1)} Z`;
  }, [linePath, coords, padT, plotH]);

  const activePoint = hoveredIdx !== null && coords[hoveredIdx] ? coords[hoveredIdx] : null;

  // Radial Gauge Stats (Neoxa Semi-Circle Snapshot)
  const gaugeStats = useMemo(() => {
    const total = invitations.length;
    const completed = invitations.filter((i) => (i.status || "").toLowerCase() === "selesai").length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    const now = new Date();
    const thisMonthCount = invitations.filter((i) => {
      if (!i.createdAt) return false;
      const d = new Date(i.createdAt);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length;
    const monthLabel = now.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
    return { total, completed, pct, thisMonthCount, monthLabel };
  }, [invitations]);

  // Semi-circle gauge SVG math
  const radius = 84;
  const halfCirc = Math.PI * radius;
  const dashOffset = halfCirc * (1 - Math.min(100, Math.max(4, gaugeStats.pct)) / 100);

  // Recent Activity / Upcoming Feed (exact Neoxa "Recent Updates" right column)
  const feedItems = useMemo(() => {
    if (upcomingWeekInvitations.length > 0) {
      return {
        mode: "upcoming" as const,
        items: upcomingWeekInvitations.slice(0, 4),
      };
    }
    return {
      mode: "recent" as const,
      items: invitations.slice(0, 4),
    };
  }, [upcomingWeekInvitations, invitations]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-1.5">
      {/* LEFT 8 COLS: Neoxa Smooth Area Chart */}
      <section className="lg:col-span-8 neoxa-card p-5 flex flex-col justify-between">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-medium text-gray-800 leading-snug">Tren Pesanan</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Perkembangan undangan masuk berdasarkan waktu pembuatan
            </p>
          </div>

          <div className="inline-flex items-center gap-1 bg-gray-50/90 p-1 rounded-xl">
            {(
              [
                { id: "monthly", label: "Bulanan" },
                { id: "weekly", label: "7 Hari" },
                { id: "category", label: "Kategori" },
              ] as const
            ).map((tab) => {
              const active = rangeMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setRangeMode(tab.id);
                    setHoveredIdx(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-[#171717] text-white"
                      : "bg-transparent text-[#737373] hover:text-[#171717]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative w-full">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full h-[210px] sm:h-[235px] overflow-visible"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <defs>
              <linearGradient id="neoxaAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={chartColors.gradTop} stopOpacity={isDark ? "0.34" : "0.18"} />
                <stop offset="65%" stopColor={chartColors.gradMid} stopOpacity={isDark ? "0.1" : "0.35"} />
                <stop offset="100%" stopColor={chartColors.gradBottom} stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines + Y labels */}
            {yTicks.map((val, idx) => {
              const y = padT + plotH - (val / maxVal) * plotH;
              return (
                <g key={`y-${idx}`}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={svgW - padR}
                    y2={y}
                    stroke={chartColors.grid}
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="11"
                    fill={chartColors.axis}
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {/* Area & Line */}
            {areaPath && <path d={areaPath} fill="url(#neoxaAreaGrad)" />}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke={chartColors.line}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Vertical hover crosshair */}
            {activePoint && (
              <line
                x1={activePoint.x}
                y1={padT}
                x2={activePoint.x}
                y2={padT + plotH}
                stroke={chartColors.crosshair}
                strokeDasharray="3 3"
                strokeWidth="1.2"
              />
            )}

            {/* Interactive Points + X labels */}
            {coords.map((pt, idx) => {
              const isHovered = hoveredIdx === idx;
              return (
                <g key={pt.key}>
                  <text
                    x={pt.x}
                    y={svgH - 6}
                    textAnchor="middle"
                    fontSize="11"
                    fill={isHovered ? chartColors.axisActive : chartColors.axis}
                    fontWeight={isHovered ? "600" : "400"}
                  >
                    {pt.label}
                  </text>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isHovered ? 5 : 3}
                    fill={chartColors.dotFill}
                    stroke={chartColors.dotStroke}
                    strokeWidth="2"
                    className="transition-all"
                  />
                  <rect
                    x={pt.x - 22}
                    y={padT}
                    width="44"
                    height={plotH + 22}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(idx)}
                  />
                </g>
              );
            })}

            {/* Floating dark Neoxa tooltip */}
            {activePoint && (
              <g
                transform={`translate(${Math.min(
                  svgW - 110,
                  Math.max(padL, activePoint.x - 46)
                )}, ${Math.max(4, activePoint.y - 40)})`}
              >
                <rect width="92" height="28" rx="8" fill={chartColors.tooltipBg} />
                <text
                  x="46"
                  y="18"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="500"
                  fill={chartColors.tooltipText}
                >
                  {activePoint.value} pesanan
                </text>
              </g>
            )}
          </svg>
        </div>
      </section>

      {/* RIGHT 4 COLS: Radial Gauge + Recent / Upcoming Updates */}
      <div className="lg:col-span-4 flex flex-col gap-1.5">
        {/* Top Card: Neoxa Semi-Circle Radial Gauge */}
        <section className="bg-white border-2 border-white rounded-xl p-5 flex flex-col items-center justify-between">
          <div className="relative w-full max-w-[230px] flex flex-col items-center">
            <svg viewBox="0 0 210 118" className="w-full h-auto">
              <defs>
                <linearGradient id="neoxaGaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor={chartColors.gaugeStart} />
                  <stop offset="100%" stopColor={chartColors.gaugeEnd} />
                </linearGradient>
              </defs>
              {/* Track */}
              <path
                d="M 21 105 A 84 84 0 0 1 189 105"
                fill="none"
                stroke={chartColors.gaugeTrack}
                strokeWidth="16"
                strokeLinecap="round"
              />
              {/* Progress */}
              <path
                d="M 21 105 A 84 84 0 0 1 189 105"
                fill="none"
                stroke="url(#neoxaGaugeGrad)"
                strokeWidth="16"
                strokeLinecap="round"
                strokeDasharray={halfCirc}
                strokeDashoffset={dashOffset}
                className="transition-all duration-700"
              />
            </svg>
            <div className="absolute bottom-2 inset-x-0 text-center">
              <p className="text-3xl font-medium text-gray-800 leading-none">
                {gaugeStats.pct}%
              </p>
              <p className="text-xs text-gray-400 mt-1">{gaugeStats.monthLabel}</p>
            </div>
          </div>

          <div className="w-full pt-3 mt-2 border-t border-gray-100 flex items-center justify-between text-xs">
            <span className="font-medium text-gray-700">Ringkasan Penyelesaian</span>
            <span className="text-gray-400">
              {gaugeStats.thisMonthCount} masuk bln ini
            </span>
          </div>
        </section>

        {/* Bottom Card: Upcoming 7 Days / Recent Orders (Neoxa "Recent Updates") */}
        <section className="neoxa-card p-5 flex-1 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <h2 className="text-base font-medium text-gray-800">
              {feedItems.mode === "upcoming" ? "Acara 7 Hari Ke Depan" : "Pesanan Terbaru"}
            </h2>
            {upcomingWeekInvitations.length > 0 && (
              <button
                type="button"
                onClick={onFilterUpcoming}
                className={`text-xs font-medium px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  isFilteringUpcoming
                    ? "bg-[#171717] text-white"
                    : "text-[#171717] hover:bg-[#EBEBFC]"
                }`}
              >
                {isFilteringUpcoming ? "Semua" : `Lihat (${upcomingWeekInvitations.length})`}
              </button>
            )}
          </div>

          <div className="space-y-3 flex-1">
            {feedItems.mode === "upcoming" ? (
              feedItems.items.map(({ item, upcoming }) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2.5 group"
                >
                  <button
                    type="button"
                    onClick={() => onSelectInvitation(item)}
                    className="flex items-center gap-3 min-w-0 text-left flex-1 cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-full bg-[#EBEBFC] text-[#171717] text-xs font-semibold flex items-center justify-center shrink-0">
                      {getInitials(item.fullName)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#171717] group-hover:opacity-75 truncate transition-opacity">
                        {item.fullName}
                      </p>
                      <p className="text-xs text-[#737373] truncate">
                        {upcoming.label} · {formatFriendlyDate(upcoming.dateStr)}
                      </p>
                    </div>
                  </button>
                  {item.whatsapp && (
                    <a
                      href={getWhatsAppLink(item.whatsapp)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-8 h-8 rounded-lg hover:bg-[#F5F5F5] text-[#737373] hover:text-emerald-600 flex items-center justify-center shrink-0 transition-colors"
                      title="Hubungi klien via WA"
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              ))
            ) : feedItems.items.length === 0 ? (
              <p className="text-xs text-[#737373] py-4 text-center">Belum ada pesanan masuk.</p>
            ) : (
              feedItems.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectInvitation(item)}
                  className="w-full flex items-center gap-3 text-left group cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-full bg-[#F5F5F5] text-[#171717] group-hover:bg-[#EBEBFC] text-xs font-semibold flex items-center justify-center shrink-0 transition-colors">
                    {getInitials(item.fullName)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#171717] group-hover:opacity-75 truncate transition-opacity">
                      {item.fullName}
                    </p>
                    <p className="text-xs text-[#737373] truncate">
                      {item.theme || item.type} · {formatRelativeShort(item.createdAt)}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
