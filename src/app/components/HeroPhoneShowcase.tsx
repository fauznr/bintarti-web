"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  QrCode,
  Send,
  Sparkles,
  Wifi,
  BatteryFull,
  Signal,
  Music2,
  ChevronLeft,
} from "lucide-react";

interface HeroThemeSlide {
  id: string;
  badge: string;
  eyebrow: string;
  couple: string;
  subtitle: string;
  date: string;
  href: string;
  image: string;
  accentPill: string;
}

const HERO_THEMES: HeroThemeSlide[] = [
  {
    id: "wedding-12",
    badge: "Wedding 12",
    eyebrow: "THE WEDDING CELEBRATION",
    couple: "Arga & Sienna",
    subtitle: "Velvet Mono Cinema",
    date: "24 Desember 2027",
    href: "/wedding-12",
    image: "/templates/wedding-12/cover.webp",
    accentPill: "bg-white/95 text-[#171717]",
  },
  {
    id: "wedding-11",
    badge: "Wedding 11",
    eyebrow: "THE WEDDING OF",
    couple: "Nadine & Bagas",
    subtitle: "Azure Mist Botanical",
    date: "21 November 2027",
    href: "/wedding-11",
    image: "/templates/wedding-11/cover.webp",
    accentPill: "bg-[#EBEBFC] text-[#171717]",
  },
  {
    id: "wedding-10",
    badge: "Wedding 10",
    eyebrow: "THE WEDDING OF",
    couple: "Alvaro & Nadira",
    subtitle: "Zen Royal Video Parallax",
    date: "14 Agustus 2027",
    href: "/wedding-10",
    image: "/templates/wedding-10/cover.webp",
    accentPill: "bg-[#EDF4EA] text-[#171717]",
  },
];

const RECENT_GUESTS = [
  { name: "Raka & Sinta", time: "Baru saja", status: "Hadir", tone: "text-emerald-400" },
  { name: "Nadia Putri", time: "2 mnt lalu", status: "QR Scan", tone: "text-indigo-300" },
  { name: "Dimas Pratama", time: "5 mnt lalu", status: "Hadir", tone: "text-emerald-400" },
];

export default function HeroPhoneShowcase() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [scrollShift, setScrollShift] = useState(0);

  // Gentle auto-cycle between flagship themes (pauses while hovering/interacting)
  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_THEMES.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  // Smooth scroll parallax on both mobile & desktop
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let rafId = 0;

    const updateScroll = () => {
      rafId = 0;
      const y = window.scrollY || 0;
      const clamped = Math.min(260, Math.max(0, y));
      setScrollShift(clamped);
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateScroll);
    };

    updateScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      x: Number((nx * 9).toFixed(2)),
      y: Number((-ny * 7).toFixed(2)),
    });
  };

  const handleMouseLeave = () => {
    setTilt({ x: 0, y: 0 });
    setIsPaused(false);
  };

  const activeTheme = HERO_THEMES[activeIndex];
  const frontParallaxY = -(scrollShift * 0.09);
  const backParallaxY = scrollShift * 0.06;

  return (
    <div
      ref={stageRef}
      onMouseEnter={() => setIsPaused(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative flex flex-col items-center select-none"
    >
      {/* 3D Dual-Phone Stage */}
      <div className="relative w-full max-w-[540px] h-[420px] sm:h-[510px] flex items-center justify-center">
        {/* Ambient Soft Glow Aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-6 rounded-full bg-[radial-gradient(circle_at_55%_45%,rgba(111,101,232,0.16),rgba(237,244,234,0.28)_45%,transparent_72%)] blur-2xl"
        />

        {/* Orbital Arc Rings (Signature Depth from Reference) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 560 480"
          fill="none"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-75"
        >
          <ellipse
            cx="280"
            cy="245"
            rx="248"
            ry="152"
            transform="rotate(-14 280 245)"
            stroke="rgba(23,23,23,0.09)"
            strokeWidth="1.2"
          />
          <ellipse
            cx="280"
            cy="245"
            rx="195"
            ry="118"
            transform="rotate(12 280 245)"
            stroke="rgba(111,101,232,0.16)"
            strokeWidth="1.1"
            strokeDasharray="5 7"
            className="synthai-orbit-slow"
          />
          <circle cx="92" cy="170" r="4" fill="#6F65E8" opacity="0.45" />
          <circle cx="478" cy="300" r="3.5" fill="#171717" opacity="0.3" />
        </svg>

        {/* ============================================================
            BACK LEFT PHONE — Bintarti Panel Tamu & E-Pass QR Check-In
            ============================================================ */}
        <div
          className="absolute left-1 sm:left-5 bottom-4 sm:bottom-6 z-10 transition-transform duration-300 ease-out will-change-transform"
          style={{
            transform: `perspective(1200px) translate3d(${-tilt.x * 0.7}px, ${
              backParallaxY - tilt.y * 0.6
            }px, 0) rotateY(${8 + tilt.x * 0.35}deg) rotateX(${2 + tilt.y * 0.25}deg)`,
          }}
        >
          <div className="synthai-phone-float-back relative w-[184px] sm:w-[232px] h-[350px] sm:h-[430px] rounded-[32px] sm:rounded-[38px] p-[5px] sm:p-[6px] bg-gradient-to-br from-[#4b4d52] via-[#222327] to-[#111113] shadow-[0_28px_60px_-18px_rgba(15,23,42,0.42)]">
            {/* Inner Dark Obsidian Screen */}
            <div className="relative w-full h-full rounded-[27px] sm:rounded-[32px] bg-[#0B0C0E] text-white overflow-hidden border border-white/10 flex flex-col justify-between p-3 sm:p-4">
              {/* Status Bar + Dynamic Island */}
              <div className="flex items-center justify-between text-[9px] font-medium text-white/80 px-1 pt-0.5">
                <span>9:41</span>
                <div className="w-14 sm:w-16 h-3.5 sm:h-4 rounded-full bg-black border border-white/10" />
                <div className="flex items-center gap-1 opacity-85">
                  <Signal className="w-2.5 h-2.5" />
                  <Wifi className="w-2.5 h-2.5" />
                  <BatteryFull className="w-3 h-3" />
                </div>
              </div>

              {/* Header */}
              <div className="flex items-center justify-between mt-2">
                <span className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-white/80">
                  <ChevronLeft className="w-3.5 h-3.5" />
                </span>
                <span className="text-[11px] sm:text-xs font-medium tracking-tight text-white">
                  Panel Tamu &amp; QR
                </span>
                <span className="w-6 h-6 rounded-full bg-[#6F65E8]/25 text-[#BDB8F4] flex items-center justify-center">
                  <QrCode className="w-3 h-3" />
                </span>
              </div>

              {/* Stacked Pass Card Deck (Inspired by Reference Back Phone) */}
              <div className="relative mt-2.5 pt-5">
                {/* Back White Card Peek */}
                <div className="absolute inset-x-2 top-0 h-10 rounded-t-2xl bg-white text-[#171717] px-3 pt-1.5 flex items-start justify-between shadow-sm">
                  <span className="text-[9px] font-semibold tracking-tight">+ Tambah Tamu</span>
                  <span className="text-[8px] px-1.5 py-0.5 rounded-full bg-[#EDF4EA] text-[#171717] font-medium">
                    PRO
                  </span>
                </div>
                {/* Mid Lavender Card Peek */}
                <div className="absolute inset-x-1 top-3 h-9 rounded-t-2xl bg-[#D8D4FA] px-3 pt-1 flex items-start justify-between">
                  <span className="text-[8.5px] font-mono font-semibold text-[#171717]">
                    #BT-2027-VIP
                  </span>
                </div>
                {/* Front Obsidian VIP E-Pass Card */}
                <div className="relative z-10 rounded-2xl bg-gradient-to-br from-[#23252A] via-[#17181C] to-[#101114] border border-white/12 p-3 space-y-2.5 shadow-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] uppercase tracking-wider text-white/60">
                      E-Pass Tamu
                    </span>
                    <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[8.5px] font-medium">
                      Terkirim
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-white truncate">Budi Setiawan</p>
                      <p className="text-[9px] text-white/50 truncate">Meja VIP 04 • 2 Tamu</p>
                    </div>
                    <div className="w-9 h-9 rounded-lg bg-white p-1 flex items-center justify-center shrink-0">
                      <QrCode className="w-7 h-7 text-[#171717]" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Pills */}
              <div className="grid grid-cols-2 gap-1.5 mt-2">
                <span className="py-1.5 rounded-full bg-[#D9F99D] text-[#171717] text-[9.5px] font-semibold inline-flex items-center justify-center gap-1">
                  <Send className="w-2.5 h-2.5" /> Kirim WA
                </span>
                <span className="py-1.5 rounded-full bg-white/10 text-white text-[9.5px] font-medium inline-flex items-center justify-center gap-1">
                  <QrCode className="w-2.5 h-2.5" /> Scan QR
                </span>
              </div>

              {/* Live Check-in Activity List */}
              <div className="mt-2 pt-2 border-t border-white/10 space-y-1.5">
                <div className="flex items-center justify-between text-[9px] text-white/50">
                  <span>Kehadiran Live</span>
                  <span className="text-[#D9F99D] font-medium">148 Hadir</span>
                </div>
                {RECENT_GUESTS.map((g) => (
                  <div
                    key={g.name}
                    className="flex items-center justify-between gap-1.5 text-[9.5px]"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="w-4 h-4 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5 text-emerald-400" />
                      </span>
                      <span className="text-white/90 truncate">{g.name}</span>
                    </div>
                    <span className={`text-[8.5px] font-medium shrink-0 ${g.tone}`}>
                      {g.status}
                    </span>
                  </div>
                ))}
              </div>

              {/* Bottom Home Indicator */}
              <div className="w-16 h-1 rounded-full bg-white/25 mx-auto mt-1" />
            </div>
          </div>
        </div>

        {/* ============================================================
            FRONT HERO PHONE — 3D Titanium Extruded Bezel + Live Invitation
            ============================================================ */}
        <div
          className="relative z-20 translate-x-10 sm:translate-x-16 -translate-y-2 transition-transform duration-300 ease-out will-change-transform"
          style={{
            transform: `perspective(1200px) translate3d(${tilt.x}px, ${
              frontParallaxY + tilt.y
            }px, 0) rotateY(${-11 + tilt.x * 0.55}deg) rotateX(${2.5 + tilt.y * 0.4}deg)`,
          }}
        >
          <div className="synthai-phone-float-front relative flex items-center">
            {/* 3D Extruded Titanium Left Side Edge + Hardware Buttons (Matches Reference!) */}
            <div
              aria-hidden="true"
              className="relative -mr-[6px] z-10 w-[10px] sm:w-[12px] h-[358px] sm:h-[446px] rounded-l-[18px] bg-gradient-to-b from-[#9ca0a8] via-[#4a4d54] to-[#232529] shadow-inner flex flex-col items-start pt-16 sm:pt-20 gap-2.5"
            >
              {/* Action / Mute Button */}
              <span className="w-[3px] h-5 sm:h-6 -ml-[2px] rounded-l-full bg-gradient-to-b from-[#cfd3da] to-[#52565e]" />
              {/* Volume Up */}
              <span className="w-[3px] h-9 sm:h-11 -ml-[2px] rounded-l-full bg-gradient-to-b from-[#cfd3da] to-[#52565e]" />
              {/* Volume Down */}
              <span className="w-[3px] h-9 sm:h-11 -ml-[2px] rounded-l-full bg-gradient-to-b from-[#cfd3da] to-[#52565e]" />
              {/* SIM Tray Accent */}
              <span className="w-[3px] h-8 sm:h-10 mt-auto mb-20 -ml-[1px] rounded-full bg-black/40" />
            </div>

            {/* Front Metallic Phone Chassis */}
            <div className="relative z-20 w-[206px] sm:w-[258px] h-[388px] sm:h-[480px] rounded-[36px] sm:rounded-[44px] p-[6px] sm:p-[7px] bg-gradient-to-br from-[#7e828a] via-[#2a2c31] to-[#111214] shadow-[-18px_32px_65px_-16px_rgba(15,23,42,0.48),0_12px_28px_-10px_rgba(15,23,42,0.28)]">
              {/* Screen Bezel & Glass */}
              <div className="relative w-full h-full rounded-[30px] sm:rounded-[37px] bg-[#0B0C0E] overflow-hidden border border-white/15">
                {/* Crossfading Live Flagship Cover Images */}
                {HERO_THEMES.map((theme, idx) => {
                  const isCurrent = idx === activeIndex;
                  return (
                    <div
                      key={theme.id}
                      className={`absolute inset-0 transition-opacity duration-700 ${
                        isCurrent ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
                      }`}
                    >
                      <Image
                        src={theme.image}
                        alt={`Pratinjau undangan ${theme.badge} ${theme.couple}`}
                        fill
                        priority={idx === 0}
                        fetchPriority={idx === 0 ? "high" : undefined}
                        quality={78}
                        sizes="(max-width: 640px) 210px, 260px"
                        className={`object-cover object-center transition-transform duration-[6000ms] ease-out ${
                          isCurrent ? "scale-105" : "scale-100"
                        }`}
                      />
                    </div>
                  );
                })}

                {/* Editorial Top & Bottom Scrim for Legibility */}
                <div className="absolute inset-0 z-20 bg-gradient-to-b from-black/65 via-black/15 to-black/85 pointer-events-none" />

                {/* Diagonal Specular Glass Sheen Animation */}
                <div
                  aria-hidden="true"
                  className="synthai-phone-sheen pointer-events-none absolute inset-0 z-30"
                />

                {/* Interactive Overlay UI Inside Phone Screen */}
                <div className="relative z-40 h-full flex flex-col justify-between p-3.5 sm:p-4 text-white">
                  {/* Top Status Bar + Dynamic Island */}
                  <div>
                    <div className="flex items-center justify-between text-[9.5px] font-medium text-white/90 px-1">
                      <span>9:41</span>
                      <div className="w-16 sm:w-20 h-4 sm:h-[18px] rounded-full bg-black border border-white/10" />
                      <div className="flex items-center gap-1">
                        <Signal className="w-2.5 h-2.5" />
                        <Wifi className="w-2.5 h-2.5" />
                        <BatteryFull className="w-3 h-3" />
                      </div>
                    </div>

                    {/* Top Badge + Music Disc */}
                    <div className="flex items-center justify-between mt-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[9.5px] font-semibold tracking-wide ${activeTheme.accentPill}`}
                      >
                        {activeTheme.badge} • Baru
                      </span>
                      <span className="w-6 h-6 rounded-full bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center animate-spin-slow">
                        <Music2 className="w-3 h-3 text-white" />
                      </span>
                    </div>
                  </div>

                  {/* Bottom Editorial Invitation Content + Live CTA */}
                  <div className="space-y-2.5 text-center pb-1">
                    <div className="space-y-0.5">
                      <p className="text-[8.5px] sm:text-[9.5px] tracking-[0.22em] uppercase text-white/75">
                        {activeTheme.eyebrow}
                      </p>
                      <h3 className="text-xl sm:text-2xl font-medium tracking-tight text-white leading-tight">
                        {activeTheme.couple}
                      </h3>
                      <p className="text-[10px] sm:text-[11px] text-white/75">
                        {activeTheme.date}
                      </p>
                    </div>

                    {/* Personalized Guest Pill */}
                    <div className="mx-auto inline-flex flex-col items-center px-3 py-1.5 rounded-xl bg-white/12 backdrop-blur-md border border-white/20">
                      <span className="text-[8px] uppercase tracking-widest text-white/70">
                        Kepada Yth.
                      </span>
                      <span className="text-[10.5px] sm:text-xs font-medium text-white">
                        Budi Setiawan
                      </span>
                    </div>

                    {/* Clickable Open Live Demo CTA */}
                    <Link
                      href={activeTheme.href}
                      className="w-full py-2 sm:py-2.5 px-3 rounded-xl bg-white hover:bg-neutral-100 text-[#171717] text-[10.5px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1.5 shadow-lg transition-transform active:scale-95"
                    >
                      <span>Buka Undangan</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>

                    {/* Home Indicator */}
                    <div className="w-20 h-1 rounded-full bg-white/40 mx-auto pt-0.5" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Floating Live Micro-Chip (Top Right) */}
        <div className="synthai-chip-float hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl bg-white/90 backdrop-blur-md border border-white shadow-[0_14px_30px_-10px_rgba(15,23,42,0.16)] absolute top-4 right-0 z-30">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <div className="leading-tight">
            <p className="text-[11px] font-medium text-[#171717]">RSVP Real-Time</p>
            <p className="text-[10px] text-[#737373]">148 Tamu Hadir</p>
          </div>
        </div>

        {/* Floating Live Micro-Chip (Bottom Left) */}
        <div className="synthai-chip-float-delayed hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl bg-white/90 backdrop-blur-md border border-white shadow-[0_14px_30px_-10px_rgba(15,23,42,0.16)] absolute bottom-2 left-0 z-30">
          <span className="w-6 h-6 rounded-lg bg-[#EBEBFC] text-[#6F65E8] flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5" />
          </span>
          <div className="leading-tight">
            <p className="text-[11px] font-medium text-[#171717]">Link Nama Tamu</p>
            <p className="text-[10px] text-[#737373]">Kirim WA 1-Klik</p>
          </div>
        </div>
      </div>

      {/* Interactive Theme Switcher Pills Below Phones */}
      <div className="mt-3 sm:mt-4 inline-flex items-center gap-1 p-1 rounded-full bg-white/85 backdrop-blur-md border border-black/8 shadow-xs">
        {HERO_THEMES.map((theme, idx) => {
          const active = idx === activeIndex;
          return (
            <button
              key={theme.id}
              type="button"
              onClick={() => {
                setActiveIndex(idx);
                setIsPaused(true);
              }}
              className={`px-3 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? "bg-black text-white shadow-xs"
                  : "text-[#737373] hover:text-[#171717]"
              }`}
            >
              {theme.badge}
            </button>
          );
        })}
      </div>
    </div>
  );
}
