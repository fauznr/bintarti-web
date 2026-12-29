"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Users, QrCode, Music, Compass, Send, Clock } from "lucide-react";
import type { OrderStep } from "../../data/landing";

/**
 * Lightweight 60fps scroll-reveal wrapper (GPU transform + opacity).
 * Works smoothly on mobile & desktop, respects prefers-reduced-motion.
 */
export function ScrollReveal({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -36px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`synthai-reveal ${visible ? "is-visible" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

export interface StickyPillarItem {
  bg: string;
  eyebrow: string;
  title: string;
  desc: string;
  bullets: string[];
  badge: string;
  iconKey: "users" | "qr" | "music";
  metricValue: string;
  metricLabel: string;
}

const PILLAR_ICONS = {
  users: Users,
  qr: QrCode,
  music: Music,
};

/**
 * SynthAI-style Sticky Stacking Pastel Cards — works on BOTH Mobile & Desktop!
 * As the next card scrolls up over the current card, the underlying card softly
 * scales down slightly so the stacking depth is unmistakable on mobile screens.
 */
export function StickyFeatureStack({ pillars }: { pillars: StickyPillarItem[] }) {
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [scales, setScales] = useState<number[]>(() => pillars.map(() => 1));

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let rafId = 0;
    const updateScales = () => {
      rafId = 0;
      const nextScales = pillars.map((_, idx) => {
        const currentEl = cardRefs.current[idx];
        const nextEl = cardRefs.current[idx + 1];
        if (!currentEl || !nextEl) return 1;

        const currRect = currentEl.getBoundingClientRect();
        const nextRect = nextEl.getBoundingClientRect();
        // Distance between top of current card and top of the incoming card below it
        const overlapSpan = Math.max(currRect.height * 0.65, 220);
        const distance = nextRect.top - currRect.top;
        if (distance >= overlapSpan) return 1;
        const progress = Math.min(1, Math.max(0, 1 - distance / overlapSpan));
        return Number((1 - progress * 0.045).toFixed(4));
      });

      setScales((prev) =>
        prev.every((v, i) => Math.abs(v - nextScales[i]) < 0.002) ? prev : nextScales
      );
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateScales);
      }
    };

    updateScales();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pillars]);

  const stickyTops = [
    "top-20 sm:top-24 z-10",
    "top-24 sm:top-28 z-20",
    "top-28 sm:top-32 z-30",
  ];

  return (
    <div className="relative space-y-6 pb-2">
      {pillars.map((pillar, index) => {
        const IconComp = PILLAR_ICONS[pillar.iconKey];
        const scale = scales[index] ?? 1;

        return (
          <div
            key={pillar.eyebrow}
            ref={(el) => {
              cardRefs.current[index] = el;
            }}
            style={{
              transform: scale < 0.999 ? `scale(${scale})` : "none",
            }}
            className={`${pillar.bg} sticky ${stickyTops[index] || "top-24 z-10"} origin-top rounded-2xl p-6 sm:p-10 lg:p-12 border border-black/[0.04] shadow-[0_12px_32px_-16px_rgba(23,23,23,0.12)] transition-transform duration-150 will-change-transform`}
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
              <div className="lg:col-span-7 space-y-3.5 sm:space-y-4">
                <div className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.12em] text-[#171717]">
                  <IconComp className="w-4 h-4 shrink-0" />
                  <span>{pillar.eyebrow}</span>
                </div>
                <h3 className="text-2xl sm:text-3xl lg:text-[36px] font-medium tracking-[-0.025em] text-[#171717] leading-[1.15]">
                  {pillar.title}
                </h3>
                <p className="text-sm sm:text-base text-[#525252] leading-relaxed max-w-xl">
                  {pillar.desc}
                </p>
                <ul className="space-y-2 sm:space-y-2.5 pt-1 sm:pt-2">
                  {pillar.bullets.map((bullet) => (
                    <li
                      key={bullet}
                      className="flex items-start gap-2.5 text-xs sm:text-sm text-[#171717]"
                    >
                      <span className="w-5 h-5 rounded-full bg-white flex items-center justify-center shrink-0 mt-0.5">
                        <Check className="w-3 h-3 text-[#171717]" />
                      </span>
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-5">
                <div className="bg-white/92 rounded-2xl p-5 sm:p-8 border border-white space-y-5 sm:space-y-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#F5F5F5] text-[#171717] flex items-center justify-center">
                      <IconComp className="w-5 h-5 sm:w-6 sm:h-6" />
                    </span>
                    <span className="px-3 py-1 rounded-full bg-[#FAFAFA] border border-neutral-200/80 text-[11px] sm:text-xs font-medium text-[#171717]">
                      {pillar.badge}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-neutral-100">
                    <p className="text-3xl sm:text-5xl font-medium tracking-[-0.03em] text-[#171717]">
                      {pillar.metricValue}
                    </p>
                    <p className="text-xs sm:text-sm text-[#737373] mt-1">{pillar.metricLabel}</p>
                  </div>
                  <Link
                    href="/formulir"
                    className="w-full py-3 px-4 rounded-lg bg-black hover:bg-[#404040] text-white text-xs font-medium uppercase tracking-[0.06em] inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    Mulai Pesan Sekarang
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

const STEP_BADGE_TINTS = [
  "bg-[#EBEBFC] text-[#171717]",
  "bg-[#EDF4EA] text-[#171717]",
  "bg-[#F7EFF7] text-[#171717]",
  "bg-[#EBEBFC] text-[#171717]",
];

const STEP_ICONS = [Compass, Send, Clock, Users];

/**
 * SynthAI-style Scroll-Filled Vertical Timeline — works smoothly on Mobile & Desktop!
 * Fills the vertical line in solid black (#171717) and activates each step circle as you scroll.
 */
export function ScrollStepTimeline({ steps }: { steps: OrderStep[] }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [fillPct, setFillPct] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const container = containerRef.current;
      if (!container) return;

      const rect = container.getBoundingClientRect();
      const triggerY = window.innerHeight * 0.62;
      const raw = (triggerY - rect.top) / Math.max(rect.height, 1);
      const clamped = Math.min(1, Math.max(0, raw));
      setFillPct(Math.round(clamped * 100));

      let active = 0;
      itemRefs.current.forEach((el, idx) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        if (r.top <= triggerY) {
          active = idx;
        }
      });
      setActiveIndex(active);
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [steps.length]);

  return (
    <div ref={containerRef} className="relative space-y-4">
      {/* Vertical Track Background (visible on Mobile & Desktop) */}
      <div
        aria-hidden="true"
        className="absolute left-[19px] sm:left-[21px] top-6 bottom-6 w-[3px] rounded-full bg-[#EFEFEF] overflow-hidden"
      >
        <div
          className="w-full bg-[#171717] rounded-full transition-[height] duration-150 ease-out"
          style={{ height: `${fillPct}%` }}
        />
      </div>

      {steps.map((s, idx) => {
        const StepIcon = STEP_ICONS[idx] || Compass;
        const isReached = idx <= activeIndex;

        return (
          <div
            key={s.step}
            ref={(el) => {
              itemRefs.current[idx] = el;
            }}
            className="relative flex items-start gap-3.5 sm:gap-6"
          >
            {/* SynthAI Circular Stepper Number */}
            <div
              className={`relative z-10 w-10 h-10 sm:w-11 sm:h-11 rounded-full border flex items-center justify-center text-xs font-medium shrink-0 mt-1 tabular-nums transition-all duration-300 ${
                isReached
                  ? "bg-black text-white border-black scale-105 shadow-md"
                  : "bg-white text-[#737373] border-[#F5F5F5] synthai-step-shadow"
              }`}
            >
              {s.step}
            </div>

            {/* SynthAI Neutral-50 Step Card */}
            <div
              className={`flex-1 rounded-2xl p-4 sm:p-6 border flex items-start justify-between gap-3 sm:gap-4 transition-all duration-300 ${
                isReached
                  ? "bg-white border-neutral-200/90 shadow-[0_8px_24px_-12px_rgba(23,23,23,0.1)]"
                  : "bg-[#FAFAFA] border-neutral-100"
              }`}
            >
              <div className="space-y-1.5">
                <h3 className="text-base sm:text-lg font-medium text-[#171717] tracking-tight">
                  {s.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#737373] leading-relaxed">{s.desc}</p>
              </div>
              <span
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full ${STEP_BADGE_TINTS[idx]} flex items-center justify-center shrink-0`}
              >
                <StepIcon className="w-4 h-4" />
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Smooth count-up animation (0 -> target) with tabular-nums so zero layout shift occurs */
export function AnimatedCount({
  target,
  duration = 1400,
}: {
  target: number;
  duration?: number;
}) {
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const [display, setDisplay] = useState<number>(target);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    const el = spanRef.current;
    if (!el) return;

    let rafId = 0;

    const startCount = () => {
      if (hasAnimatedRef.current) return;
      hasAnimatedRef.current = true;
      const startTime = performance.now();
      setDisplay(0);

      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / duration);
        // Smooth easeOutQuart: brisk initial climb, velvety deceleration into final number
        const eased = 1 - Math.pow(1 - t, 4);
        const next = Math.round(eased * target);
        setDisplay(next);
        if (t < 1) {
          rafId = window.requestAnimationFrame(step);
        } else {
          setDisplay(target);
        }
      };

      rafId = window.requestAnimationFrame(step);
    };

    if (typeof IntersectionObserver === "undefined") {
      startCount();
      return () => {
        if (rafId) window.cancelAnimationFrame(rafId);
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          startCount();
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [target, duration]);

  return (
    <span ref={spanRef} className="inline-block tabular-nums">
      {display}
    </span>
  );
}
