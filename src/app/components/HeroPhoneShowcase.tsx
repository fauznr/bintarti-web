"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";

interface HeroPhoneVariant {
  id: string;
  label: string;
  couple: string;
  href: string;
  image: string;
}

const FRONT_VARIANTS: HeroPhoneVariant[] = [
  {
    id: "wedding-12",
    label: "Wedding 12",
    couple: "Arga & Sienna",
    href: "/wedding-12",
    image: "/hero/phone-wedding-12.webp",
  },
  {
    id: "wedding-11",
    label: "Wedding 11",
    couple: "Nadine & Bagas",
    href: "/wedding-11",
    image: "/hero/phone-wedding-11.webp",
  },
];

export default function HeroPhoneShowcase() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [scrollShift, setScrollShift] = useState(0);

  // Smooth auto-cycle between Wedding 12 & Wedding 11 (pauses on hover/click)
  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % FRONT_VARIANTS.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  // Smooth scroll depth parallax on both mobile & desktop
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let rafId = 0;

    const updateScroll = () => {
      rafId = 0;
      const y = window.scrollY || 0;
      setScrollShift(Math.min(260, Math.max(0, y)));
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
      x: Number((nx * 10).toFixed(2)),
      y: Number((-ny * 8).toFixed(2)),
    });
  };

  const handleMouseLeave = () => {
    setTilt({ x: 0, y: 0 });
    setIsPaused(false);
  };

  const activeVariant = FRONT_VARIANTS[activeIndex];
  const frontParallaxY = -(scrollShift * 0.1);
  const backParallaxY = scrollShift * 0.065;

  return (
    <div
      ref={stageRef}
      onMouseEnter={() => setIsPaused(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative flex flex-col items-center select-none"
    >
      {/* Photorealistic Dual 3D iPhone Stage */}
      <div className="relative w-full max-w-[540px] h-[430px] sm:h-[520px] flex items-center justify-center">
        {/* Soft Ambient Glow Aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-6 rounded-full bg-[radial-gradient(circle_at_55%_48%,rgba(111,101,232,0.16),rgba(237,244,234,0.32)_46%,transparent_72%)] blur-2xl"
        />

        {/* Orbital Arc Rings behind the phones */}
        <svg
          aria-hidden="true"
          viewBox="0 0 560 480"
          fill="none"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-80"
        >
          <ellipse
            cx="285"
            cy="255"
            rx="246"
            ry="148"
            transform="rotate(-14 285 255)"
            stroke="rgba(23,23,23,0.09)"
            strokeWidth="1.2"
          />
          <ellipse
            cx="285"
            cy="255"
            rx="192"
            ry="114"
            transform="rotate(11 285 255)"
            stroke="rgba(111,101,232,0.16)"
            strokeWidth="1.1"
            strokeDasharray="5 7"
          />
          <circle cx="88" cy="182" r="4" fill="#6F65E8" opacity="0.45" />
          <circle cx="486" cy="296" r="3.5" fill="#171717" opacity="0.28" />
        </svg>

        {/* BACK LEFT REAL 3D IPHONE — Panel Tamu & E-Pass QR */}
        <div
          className="absolute left-3 sm:left-10 bottom-2 sm:bottom-3 z-10 transition-transform duration-300 ease-out will-change-transform"
          style={{
            transform: `perspective(1200px) translate3d(${-tilt.x * 0.75}px, ${
              backParallaxY - tilt.y * 0.65
            }px, 0) rotateY(${tilt.x * 0.28}deg) rotateX(${tilt.y * 0.22}deg)`,
          }}
        >
          <div className="synthai-phone-float-back relative w-[166px] sm:w-[214px] aspect-[426/1012]">
            <Image
              src="/hero/phone-panel-tamu.webp"
              alt="Tampilan Panel Tamu & E-Pass QR Bintarti di iPhone"
              fill
              quality={90}
              sizes="(max-width: 640px) 170px, 220px"
              className="object-contain drop-shadow-[0_24px_38px_rgba(15,23,42,0.32)]"
            />
          </div>
        </div>

        {/* FRONT RIGHT REAL 3D IPHONE — Live Invitation (Wedding 12 / 11) */}
        <div
          className="relative z-20 translate-x-11 sm:translate-x-16 -translate-y-2 transition-transform duration-300 ease-out will-change-transform"
          style={{
            transform: `perspective(1200px) translate3d(${tilt.x}px, ${
              frontParallaxY + tilt.y
            }px, 0) rotateY(${tilt.x * 0.45}deg) rotateX(${tilt.y * 0.35}deg)`,
          }}
        >
          <Link
            href={activeVariant.href}
            aria-label={`Buka demo live ${activeVariant.label} (${activeVariant.couple})`}
            className="synthai-phone-float-front group relative block w-[192px] sm:w-[244px] aspect-[424/1026] cursor-pointer"
          >
            {FRONT_VARIANTS.map((variant, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <div
                  key={variant.id}
                  className={`absolute inset-0 transition-all duration-700 ${
                    isCurrent
                      ? "opacity-100 scale-100 z-10"
                      : "opacity-0 scale-[0.985] z-0 pointer-events-none"
                  }`}
                >
                  <Image
                    src={variant.image}
                    alt={`Mockup 3D iPhone undangan digital ${variant.label} ${variant.couple}`}
                    fill
                    priority={idx === 0}
                    fetchPriority={idx === 0 ? "high" : undefined}
                    quality={92}
                    sizes="(max-width: 640px) 196px, 250px"
                    className="object-contain drop-shadow-[-18px_28px_44px_rgba(15,23,42,0.42)] group-hover:scale-[1.015] transition-transform duration-500"
                  />
                </div>
              );
            })}
          </Link>
        </div>

        {/* Floating Live Micro-Chip (Top Right — Desktop) */}
        <div className="synthai-chip-float hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl bg-white/92 backdrop-blur-md border border-white shadow-[0_14px_30px_-10px_rgba(15,23,42,0.16)] absolute top-5 right-1 z-30">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <div className="leading-tight">
            <p className="text-[11px] font-medium text-[#171717]">RSVP Real-Time</p>
            <p className="text-[10px] text-[#737373]">148 Tamu Hadir</p>
          </div>
        </div>

        {/* Floating Live Micro-Chip (Bottom Left — Desktop) */}
        <div className="synthai-chip-float-delayed hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl bg-white/92 backdrop-blur-md border border-white shadow-[0_14px_30px_-10px_rgba(15,23,42,0.16)] absolute bottom-4 left-0 z-30">
          <span className="w-6 h-6 rounded-lg bg-[#EBEBFC] text-[#6F65E8] flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5" />
          </span>
          <div className="leading-tight">
            <p className="text-[11px] font-medium text-[#171717]">E-Pass &amp; QR Scan</p>
            <p className="text-[10px] text-[#737373]">Kirim WA 1-Klik</p>
          </div>
        </div>
      </div>

      {/* Interactive Theme Switcher + Direct Demo Link */}
      <div className="mt-3 sm:mt-4 flex flex-wrap items-center justify-center gap-2">
        <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white/88 backdrop-blur-md border border-black/8 shadow-xs">
          {FRONT_VARIANTS.map((variant, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={variant.id}
                type="button"
                onClick={() => {
                  setActiveIndex(idx);
                  setIsPaused(true);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-black text-white shadow-xs"
                    : "text-[#737373] hover:text-[#171717]"
                }`}
              >
                {variant.label}
              </button>
            );
          })}
        </div>

        <Link
          href={activeVariant.href}
          className="px-3.5 py-2 rounded-full bg-white/90 hover:bg-white border border-black/10 text-[#171717] text-xs font-medium inline-flex items-center gap-1 shadow-xs transition-colors whitespace-nowrap"
        >
          <span>Demo {activeVariant.label}</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
