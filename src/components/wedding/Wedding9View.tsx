"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsUp,
  Copy,
  Gift,
  MailOpen,
  MapPin,
  QrCode,
  Video,
  X,
} from "lucide-react";
import InvitationBrandFooter from "@/components/InvitationBrandFooter";
import {
  downloadWeddingIcs,
  filterValidBankAccounts,
  formatRsvpStatusWithPax,
  parseLocalDate,
  parseWeddingAudioUrl,
  parseYoutubeEmbedId,
  safeDecodeWeddingGuest,
  safeEncodeGuestCode,
  safeFormatIndonesianDate,
  safeJsonParse,
} from "./weddingHelpers";

interface Props {
  invitationData?: any;
  guestName?: string;
  themeId?: string;
}

interface CommentItem {
  id: string | number;
  name: string;
  comment: string;
  rsvp_status: string;
  created_at?: string;
}

interface DresscodeSwatch {
  name: string;
  hex: string;
}

type StageSceneId =
  | "opening"
  | "groom"
  | "bride"
  | "events"
  | "dresscode"
  | "closingQuote";

interface SceneKeyframe {
  id: StageSceneId | "editorial";
  label: string;
  scale: number;
  panX: number;
  panY: number;
  fgScale: number;
  fgX: number;
  fgY: number;
  cloud: number;
  topMist: number;
  bottomGrad: number;
}

const DEMO_COMMENTS: CommentItem[] = [
  {
    id: 1,
    name: "Nadia & Fajar",
    comment:
      "Selamat menempuh hidup baru untuk Damar & Freya! Semoga selalu dipenuhi kebahagiaan, kehangatan, dan cinta yang bertumbuh setiap hari.",
    rsvp_status: "Hadir (2 Orang)",
    created_at: "1 hari yang lalu",
  },
  {
    id: 2,
    name: "Galih Mahendra",
    comment:
      "Happy wedding untuk kalian berdua! Tidak sabar ikut merayakan hari bahagia kalian di taman Lembang nanti.",
    rsvp_status: "Hadir (1 Orang)",
    created_at: "3 hari yang lalu",
  },
  {
    id: 3,
    name: "Ibu Retno Wulandari",
    comment:
      "Turut berbahagia untuk Damar & Freya. Mohon maaf belum dapat hadir secara langsung, doa terbaik selalu menyertai perjalanan rumah tangga kalian.",
    rsvp_status: "Tidak Hadir",
    created_at: "5 hari yang lalu",
  },
];

const DEFAULT_STORY = [
  {
    year: "2021",
    title: "Langkah Pertama",
    text: "Semuanya berawal dari pertemuan singkat di sebuah pameran arsitektur di Yogyakarta. Obrolan hangat tentang seni dan kopi sore itu perlahan membuka ruang cerita yang tak pernah selesai.",
  },
  {
    year: "2024",
    title: "Bertumbuh Bersama",
    text: "Tahun demi tahun berjalan melewati kesibukan dan jarak, mengajarkan kami arti saling mendengar, saling menjaga, dan menemukan rasa pulang di setiap tawa bersama.",
  },
  {
    year: "2027",
    title: "Janji Seumur Hidup",
    text: "Dengan restu kedua orang tua dan hati yang mantap, kami melangkah menuju babak baru — merayakan awal perjalanan panjang yang ingin kami jalani selamanya.",
  },
];

const DEFAULT_GALLERY = [
  "/templates/wedding-9/stage-couple-wide.webp",
  "/templates/wedding-9/gallery-groom.webp",
  "/templates/wedding-9/gallery-bride.webp",
  "/templates/wedding-9/gallery-joy.webp",
  "/templates/wedding-9/story.webp",
  "/templates/wedding-9/closing.webp",
];

const DEFAULT_DRESSCODE_SWATCHES: DresscodeSwatch[] = [
  { name: "Warm Taupe", hex: "#AD9078" },
  { name: "Ivory White", hex: "#FFFFFF" },
];

const BLACK_GLASS_BTN =
  "bg-black/75 hover:bg-black/90 text-white border border-black/90 ring-1 ring-inset ring-white/35 backdrop-blur-md shadow-[0_8px_22px_rgba(0,0,0,0.22)] transition-all active:scale-[0.98] cursor-pointer";

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function sceneBell(progress: number, center: number, fadeRadius = 0.62): number {
  const d = Math.abs(progress - center);
  if (d >= fadeRadius) return 0;
  const t = 1 - d / fadeRadius;
  return t * t * (3 - 2 * t);
}

function formatRelativeTime(raw?: string): string {
  if (!raw) return "Baru saja";
  if (!/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw;
  const ts = new Date(raw).getTime();
  if (isNaN(ts)) return "Baru saja";
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 1) return "Baru saja";
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay} hari lalu`;
  return new Date(ts).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function splitVenueLines(location: string, explicitAddress?: string): { place: string; address: string } {
  const cleanLoc = (location || "").trim();
  const cleanAddr = (explicitAddress || "").trim();
  if (cleanAddr) return { place: cleanLoc, address: cleanAddr };
  if (!cleanLoc) return { place: "", address: "" };
  const lines = cleanLoc
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length >= 2) {
    return { place: lines[0], address: lines.slice(1).join(", ") };
  }
  const commaIdx = cleanLoc.indexOf(",");
  if (commaIdx > 4 && commaIdx < 55) {
    return {
      place: cleanLoc.slice(0, commaIdx).trim(),
      address: cleanLoc.slice(commaIdx + 1).trim(),
    };
  }
  return { place: cleanLoc, address: "" };
}

function normalizeUrl(raw?: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/** Isolated 1-second countdown component so ticks never re-render the stage or SVGs */
const SunnyCountdown = React.memo(function SunnyCountdown({
  rawDate,
  timeStr,
}: {
  rawDate: string;
  timeStr: string;
}) {
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  useEffect(() => {
    const dt = parseLocalDate(rawDate);
    let targetMs = dt ? dt.getTime() : Date.now() + 30 * 86400000;
    if (dt && timeStr) {
      const m = timeStr.match(/(\d{1,2})[:.](\d{2})/);
      if (m) {
        dt.setHours(parseInt(m[1], 10), parseInt(m[2], 10), 0, 0);
        targetMs = dt.getTime();
      }
    }
    const tick = () => {
      const diff = Math.max(0, targetMs - Date.now());
      setTimeLeft({
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff / 3600000) % 24),
        minutes: Math.floor((diff / 60000) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [rawDate, timeStr]);

  return (
    <div className="grid grid-cols-4 gap-2 max-w-[270px] mx-auto text-black">
      {[
        { val: timeLeft.days, label: "Days" },
        { val: timeLeft.hours, label: "Hours" },
        { val: timeLeft.minutes, label: "Minutes" },
        { val: timeLeft.seconds, label: "Seconds" },
      ].map((item) => (
        <div key={item.label} className="flex flex-col items-center">
          <span className="text-[28px] sm:text-[32px] font-bold leading-none tabular-nums text-black">
            {String(item.val).padStart(2, "0")}
          </span>
          <span className="mt-1.5 text-[11.5px] font-normal text-black">
            {item.label}
          </span>
        </div>
      ))}
    </div>
  );
});

/** Reusable Sunny scroll-reveal matching .reanimate.fade / .up / .left / .right / .rotate */
const SunnyReveal = React.memo(function SunnyReveal({
  children,
  variant = "up",
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  variant?: "fade" | "up" | "left" | "right" | "rotate";
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
        } else if (entry.boundingClientRect.top > 0) {
          setInView(false);
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -24px 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const hiddenTransform =
    variant === "fade"
      ? "scale(0.88)"
      : variant === "rotate"
      ? "scale(0.68) rotate(-14deg)"
      : variant === "left"
      ? "translateX(-54px)"
      : variant === "right"
      ? "translateX(54px)"
      : "translateY(26px)";

  const duration =
    variant === "fade" ? "1.35s" : variant === "rotate" ? "1.3s" : "1.2s";

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: inView ? 1 : 0,
        transform: inView ? "none" : hiddenTransform,
        transition: `opacity ${duration} cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, transform ${duration} cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`,
        willChange: inView ? "auto" : "opacity, transform",
      }}
    >
      {children}
    </div>
  );
});

function InstagramIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

const ChrysanthemumBloom = React.memo(function ChrysanthemumBloom({
  cx,
  cy,
  r = 22,
  seed = 0,
}: {
  cx: number;
  cy: number;
  r?: number;
  seed?: number;
}) {
  const outerPetals = 16;
  const innerPetals = 12;
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${seed * 17})`}>
      <circle r={r * 0.96} fill="#9A7210" opacity="0.16" />
      {Array.from({ length: outerPetals }).map((_, i) => {
        const angle = (i * 360) / outerPetals;
        return (
          <ellipse
            key={`o-${i}`}
            cx={0}
            cy={-r * 0.56}
            rx={r * 0.2}
            ry={r * 0.52}
            fill={i % 2 === 0 ? "#F6CC3A" : "#EAB823"}
            transform={`rotate(${angle})`}
          />
        );
      })}
      {Array.from({ length: innerPetals }).map((_, i) => {
        const angle = (i * 360) / innerPetals + 15;
        return (
          <ellipse
            key={`m-${i}`}
            cx={0}
            cy={-r * 0.36}
            rx={r * 0.16}
            ry={r * 0.38}
            fill={i % 2 === 0 ? "#FCE068" : "#F3C42E"}
            transform={`rotate(${angle})`}
          />
        );
      })}
      <circle r={r * 0.24} fill="#D49212" />
      <circle r={r * 0.14} fill="#F9DF6D" opacity="0.85" />
    </g>
  );
});

const SunnyFloralBouquet = React.memo(function SunnyFloralBouquet({
  className = "",
  variant = "rsvp",
}: {
  className?: string;
  variant?: "rsvp" | "gift";
}) {
  return (
    <svg
      viewBox="0 0 260 360"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <g stroke="#5F7E3D" strokeLinecap="round">
        <path d="M132 346 C128 265 118 190 92 92" strokeWidth="4.2" />
        <path d="M134 346 C134 260 138 175 142 66" strokeWidth="4.6" />
        <path d="M136 346 C144 260 165 185 196 112" strokeWidth="4" />
        <path d="M130 344 C112 260 88 205 62 146" strokeWidth="3.5" />
        <path d="M138 344 C156 270 184 218 206 168" strokeWidth="3.4" />
      </g>
      <g fill="#6B8E42" opacity="0.92">
        <ellipse cx="98" cy="222" rx="22" ry="9" transform="rotate(-38 98 222)" />
        <ellipse cx="164" cy="228" rx="24" ry="9.5" transform="rotate(34 164 228)" />
        <ellipse cx="80" cy="182" rx="20" ry="8" transform="rotate(-52 80 182)" />
        <ellipse cx="184" cy="186" rx="20" ry="8" transform="rotate(46 184 186)" />
        <ellipse cx="116" cy="154" rx="18" ry="7.5" transform="rotate(-24 116 154)" />
        <ellipse cx="162" cy="148" rx="18" ry="7.5" transform="rotate(26 162 148)" />
        <ellipse cx="114" cy="264" rx="19" ry="7.5" transform="rotate(-28 114 264)" fill="#587734" />
        <ellipse cx="152" cy="268" rx="19" ry="7.5" transform="rotate(28 152 268)" fill="#587734" />
      </g>
      {variant === "gift" && (
        <g>
          <path d="M114 288 C126 294 142 294 154 288" stroke="#8B735B" strokeWidth="7" strokeLinecap="round" />
          <path d="M128 292 C116 306 108 320 102 332" stroke="#8B735B" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M139 292 C148 308 156 322 162 334" stroke="#8B735B" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      )}
      <ChrysanthemumBloom cx={66} cy={142} r={24} seed={1} />
      <ChrysanthemumBloom cx={200} cy={162} r={22} seed={2} />
      <ChrysanthemumBloom cx={98} cy={88} r={30} seed={3} />
      <ChrysanthemumBloom cx={188} cy={104} r={28} seed={4} />
      <ChrysanthemumBloom cx={142} cy={62} r={32} seed={5} />
      <ChrysanthemumBloom cx={136} cy={132} r={28} seed={6} />
      <ChrysanthemumBloom cx={102} cy={166} r={20} seed={7} />
      <ChrysanthemumBloom cx={170} cy={154} r={21} seed={8} />
    </svg>
  );
});

const SunnyFloralWreath = React.memo(function SunnyFloralWreath({
  className = "",
  flipped = false,
}: {
  className?: string;
  flipped?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 420 155"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ transform: flipped ? "rotate(180deg)" : undefined }}
      aria-hidden="true"
    >
      <path
        d="M36 24 C66 112 134 136 210 136 C286 136 354 112 384 24"
        stroke="#5E7F3B"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <g fill="#6B8F41" opacity="0.94">
        <ellipse cx="44" cy="46" rx="22" ry="8.5" transform="rotate(64 44 46)" />
        <ellipse cx="70" cy="84" rx="24" ry="9" transform="rotate(42 70 84)" />
        <ellipse cx="114" cy="112" rx="24" ry="9" transform="rotate(24 114 112)" />
        <ellipse cx="162" cy="130" rx="24" ry="9" transform="rotate(10 162 130)" />
        <ellipse cx="258" cy="130" rx="24" ry="9" transform="rotate(-10 258 130)" />
        <ellipse cx="306" cy="112" rx="24" ry="9" transform="rotate(-24 306 112)" />
        <ellipse cx="350" cy="84" rx="24" ry="9" transform="rotate(-42 350 84)" />
        <ellipse cx="376" cy="46" rx="22" ry="8.5" transform="rotate(-64 376 46)" />
        <ellipse cx="136" cy="96" rx="18" ry="7" transform="rotate(-18 136 96)" fill="#7EA34E" />
        <ellipse cx="284" cy="96" rx="18" ry="7" transform="rotate(18 284 96)" fill="#7EA34E" />
      </g>
      <ChrysanthemumBloom cx={42} cy={32} r={19} seed={1} />
      <ChrysanthemumBloom cx={68} cy={70} r={24} seed={2} />
      <ChrysanthemumBloom cx={108} cy={102} r={27} seed={3} />
      <ChrysanthemumBloom cx={158} cy={120} r={29} seed={4} />
      <ChrysanthemumBloom cx={210} cy={124} r={32} seed={5} />
      <ChrysanthemumBloom cx={262} cy={120} r={29} seed={6} />
      <ChrysanthemumBloom cx={312} cy={102} r={27} seed={7} />
      <ChrysanthemumBloom cx={352} cy={70} r={24} seed={8} />
      <ChrysanthemumBloom cx={378} cy={32} r={19} seed={9} />
    </svg>
  );
});

const SunnyForegroundFlowersSvg = React.memo(function SunnyForegroundFlowersSvg({
  layer,
}: {
  layer: "back" | "front";
}) {
  const isFront = layer === "front";
  return (
    <div
      className={isFront ? "sunny-sway-right" : "sunny-sway-left"}
      style={{ WebkitBackfaceVisibility: "hidden", backfaceVisibility: "hidden" }}
    >
      <svg
        viewBox="0 -24 560 214"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto block"
        style={{
          opacity: isFront ? 0.94 : 0.82,
        }}
      >
        <g
          stroke={isFront ? "#4E6E2E" : "#5F8339"}
          strokeLinecap="round"
          opacity={isFront ? 0.85 : 0.78}
        >
          {[26, 62, 102, 144, 190, 236, 282, 326, 370, 414, 460, 502, 536].map(
            (x, idx) => (
              <path
                key={x}
                d={`M${x} 195 Q${x + (idx % 2 === 0 ? -12 : 14)} 130 ${
                  x + (idx % 3 === 0 ? 10 : -8)
                } ${isFront ? 70 + (idx % 4) * 16 : 92 + (idx % 3) * 18}`}
                strokeWidth={isFront ? 5 : 3.5}
              />
            )
          )}
        </g>
        <g opacity={isFront ? 0.34 : 0.22}>
          <circle cx="70" cy="128" r="34" fill="#FDE047" />
          <circle cx="215" cy="142" r="42" fill="#FACC15" />
          <circle cx="385" cy="134" r="38" fill="#FDE047" />
          <circle cx="505" cy="122" r="36" fill="#FACC15" />
        </g>
        {isFront ? (
          <>
            <ChrysanthemumBloom cx={36} cy={88} r={28} seed={2} />
            <ChrysanthemumBloom cx={106} cy={120} r={24} seed={5} />
            <ChrysanthemumBloom cx={176} cy={138} r={22} seed={8} />
            <ChrysanthemumBloom cx={278} cy={148} r={20} seed={3} />
            <ChrysanthemumBloom cx={386} cy={136} r={23} seed={6} />
            <ChrysanthemumBloom cx={462} cy={112} r={27} seed={9} />
            <ChrysanthemumBloom cx={526} cy={86} r={30} seed={4} />
          </>
        ) : (
          <>
            <ChrysanthemumBloom cx={68} cy={104} r={20} seed={1} />
            <ChrysanthemumBloom cx={140} cy={118} r={18} seed={4} />
            <ChrysanthemumBloom cx={224} cy={128} r={19} seed={7} />
            <ChrysanthemumBloom cx={312} cy={122} r={18} seed={2} />
            <ChrysanthemumBloom cx={416} cy={114} r={20} seed={5} />
            <ChrysanthemumBloom cx={496} cy={102} r={21} seed={8} />
          </>
        )}
      </svg>
    </div>
  );
});

const SunnyBankCard = React.memo(function SunnyBankCard({
  bankName,
  accountNumber,
  recipientName,
  copied,
  onCopy,
}: {
  bankName: string;
  accountNumber: string;
  recipientName: string;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <div
      className="relative overflow-hidden rounded-[28px] p-6 text-left text-black"
      style={{
        background:
          "linear-gradient(135deg, #ECEAE4 0%, #D9D6CE 38%, #F4F2ED 68%, #C8C4BA 100%)",
        boxShadow: "0 0 12px rgba(0,0,0,0.22)",
      }}
    >
      <div
        className="pointer-events-none absolute -right-12 -top-12 w-52 h-52 rounded-full opacity-45"
        style={{
          background:
            "radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0) 70%)",
        }}
      />
      <div
        className="pointer-events-none absolute -left-10 -bottom-16 w-60 h-40 rounded-full opacity-35"
        style={{
          background:
            "radial-gradient(circle, rgba(160,152,138,0.55) 0%, rgba(160,152,138,0) 72%)",
        }}
      />

      <div className="relative z-10 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="w-10 h-7 rounded-md border border-[#9E9788] bg-gradient-to-br from-[#EFECE4] via-[#CFC9BC] to-[#B7B0A0] grid grid-cols-3 gap-[1px] p-1 opacity-90">
            <span className="border border-[#8E8778]/50 rounded-[1px]" />
            <span className="border border-[#8E8778]/50 rounded-[1px]" />
            <span className="border border-[#8E8778]/50 rounded-[1px]" />
          </div>
          <span className="text-sm font-extrabold tracking-wider uppercase text-black">
            {bankName}
          </span>
        </div>

        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[18px] sm:text-[20px] font-semibold tracking-wider tabular-nums text-black truncate">
              {accountNumber}
            </p>
            {recipientName && (
              <p className="text-[13.5px] sm:text-[14px] font-medium text-black mt-0.5 truncate">
                {recipientName}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onCopy}
            className={`px-3.5 py-1.5 rounded-[8px] text-[12px] font-semibold inline-flex items-center gap-1.5 shrink-0 ${BLACK_GLASS_BTN}`}
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
    </div>
  );
});

export default function Wedding9View({ invitationData, guestName, themeId }: Props) {
  const isCustomInvitation = Boolean(invitationData?.id);
  const resolvedThemeId = themeId || invitationData?.id || "wedding-9";

  // Parse wedding structured data with 100% compatibility across official /formulir, reseller, admin & demo
  const parsed = useMemo(() => {
    const rawNotes = invitationData?.weddingData
      ? invitationData.weddingData
      : safeJsonParse(invitationData?.notes, null);
    const w = rawNotes && typeof rawNotes === "object" ? rawNotes : {};

    // ─── Mempelai Pria ────────────────────────────────────────────────
    const groomFull =
      String(w.groomName || w.groomFullName || invitationData?.groom_name || "").trim() ||
      (isCustomInvitation ? "Mempelai Pria" : "Damar Pradipta Wijaya");
    const groomNick =
      String(w.groomNickname || w.groomNickName || "").trim() ||
      groomFull.split(" ")[0] ||
      "Damar";
    const groomParents =
      String(w.groomParents || "").trim() ||
      (isCustomInvitation ? "" : "Bapak Ir. Bambang Wijaya & Ibu Kartika Sari");
    const groomIg = String(
      w.groomInstagram || w.groomIg || (isCustomInvitation ? "" : "damarpradipta")
    )
      .replace(/^@/, "")
      .trim();

    // ─── Mempelai Wanita ──────────────────────────────────────────────
    const brideFull =
      String(w.brideName || w.brideFullName || invitationData?.bride_name || "").trim() ||
      (isCustomInvitation ? "Mempelai Wanita" : "Freya Anindita Kusuma");
    const brideNick =
      String(w.brideNickname || w.brideNickName || "").trim() ||
      brideFull.split(" ")[0] ||
      "Freya";
    const brideParents =
      String(w.brideParents || "").trim() ||
      (isCustomInvitation ? "" : "Bapak Drs. Hendra Kusuma & Ibu Dian Permatasari");
    const brideIg = String(
      w.brideInstagram || w.brideIg || (isCustomInvitation ? "" : "freyanindita")
    )
      .replace(/^@/, "")
      .trim();

    // ─── Akad / Pemberkatan ───────────────────────────────────────────
    const akadTitle = String(w.akadTitle || "").trim() || "Akad Nikah";
    const rawAkadDate = String(
      w.akadDate || invitationData?.event_date || (isCustomInvitation ? "" : "2027-09-19")
    ).trim();
    const akadDateStr = rawAkadDate
      ? safeFormatIndonesianDate(rawAkadDate, rawAkadDate)
      : isCustomInvitation
      ? ""
      : "Minggu, 19 September 2027";
    const akadTime =
      String(w.akadTime || invitationData?.event_time || "").trim() ||
      (isCustomInvitation ? "" : "09.00 - 11.00 WIB");
    const akadLocSplit = splitVenueLines(
      String(
        w.akadLocation ||
          invitationData?.event_location ||
          (isCustomInvitation ? "" : "Paviliun Kaca Lembah Sutra")
      ),
      String(w.akadAddress || (isCustomInvitation ? "" : "Jl. Kolonel Masturi Km. 6, Lembang, Bandung Barat"))
    );
    const akadMapsRaw = String(
      w.akadGmaps || w.akadMaps || invitationData?.maps_link || ""
    ).trim();
    const akadMaps = akadMapsRaw
      ? normalizeUrl(akadMapsRaw)
      : isCustomInvitation
      ? ""
      : `https://maps.google.com/?q=${encodeURIComponent(
          `${akadLocSplit.place} ${akadLocSplit.address}`.trim()
        )}`;

    // ─── Resepsi (strictly optional if left empty on custom invitation) ─
    const resepsiTitle = String(w.resepsiTitle || "").trim() || "Resepsi";
    const rawResepsiDate = String(w.resepsiDate || "").trim();
    const resepsiTime =
      String(w.resepsiTime || "").trim() || (isCustomInvitation ? "" : "12.00 - 15.30 WIB");
    const resepsiLocationRaw = String(w.resepsiLocation || "").trim();
    const hasResepsi =
      !isCustomInvitation ||
      Boolean(rawResepsiDate || resepsiTime || resepsiLocationRaw);

    const resepsiDateStr = rawResepsiDate
      ? safeFormatIndonesianDate(rawResepsiDate, rawResepsiDate)
      : isCustomInvitation
      ? ""
      : akadDateStr;
    const resepsiLocSplit = splitVenueLines(
      resepsiLocationRaw || (isCustomInvitation ? "" : "Taman Kaca Lembah Sutra"),
      String(w.resepsiAddress || (isCustomInvitation ? "" : akadLocSplit.address))
    );
    const resepsiMapsRaw = String(w.resepsiGmaps || w.resepsiMaps || "").trim();
    const resepsiMaps = resepsiMapsRaw
      ? normalizeUrl(resepsiMapsRaw)
      : isCustomInvitation
      ? ""
      : `https://maps.google.com/?q=${encodeURIComponent(
          `${resepsiLocSplit.place} ${resepsiLocSplit.address}`.trim()
        )}`;

    // ─── Live Streaming (strictly optional) ───────────────────────────
    const liveStreamRaw = String(
      w.liveStreamingUrl || w.livestreamLink || (isCustomInvitation ? "" : "https://youtube.com")
    ).trim();
    const liveStreamUrl = liveStreamRaw ? normalizeUrl(liveStreamRaw) : "";

    // ─── Opening Quote (strictly optional on custom invitation) ───────
    const quoteText =
      String(w.quote || w.openingQuote || "").trim() ||
      (isCustomInvitation
        ? ""
        : '"Dan di antara tanda-tanda kebesaran-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, serta dijadikan-Nya di antaramu rasa kasih dan sayang."');
    const quoteSource =
      String(w.quoteSource || w.openingQuoteSource || "").trim() ||
      (isCustomInvitation ? "" : "QS. Ar-Rum : 21");

    // ─── Dresscode (strictly optional on custom invitation) ───────────
    let dresscodes: DresscodeSwatch[] = [];
    if (Array.isArray(w.dresscodes)) {
      dresscodes = w.dresscodes
        .map((d: any) => ({
          name: String(d?.name || "").trim(),
          hex: String(d?.hex || "").trim(),
        }))
        .filter((d: DresscodeSwatch) => /^#[0-9a-f]{3,8}$/i.test(d.hex) || d.name !== "");
    } else if (!isCustomInvitation) {
      dresscodes = DEFAULT_DRESSCODE_SWATCHES;
    }
    const dresscodeNote =
      String(w.dresscodeNote || "").trim() ||
      (!isCustomInvitation
        ? "Merupakan kebahagiaan bagi kami apabila Anda berkenan mengenakan busana bernuansa hangat berikut:"
        : dresscodes.length > 0
        ? "Merupakan kebahagiaan bagi kami apabila Anda berkenan mengenakan busana sesuai palet warna berikut:"
        : "");
    const hasDresscode =
      !isCustomInvitation || dresscodes.length > 0 || Boolean(String(w.dresscodeNote || "").trim());

    // ─── Closing Quote (strictly optional on custom invitation) ───────
    const closingQuoteText =
      String(w.closingQuote || "").trim() ||
      (isCustomInvitation
        ? ""
        : '"Cinta bukan tentang menemukan seseorang yang sempurna, melainkan belajar melihat ketulusan yang sempurna dalam perjalanan bersama."');
    const closingQuoteSource =
      String(w.closingQuoteSource || "").trim() ||
      (isCustomInvitation ? "" : `${groomNick} & ${brideNick}`);
    const hasClosingQuote = !isCustomInvitation || Boolean(closingQuoteText);

    // ─── Photos (supports both official formulir keys & admin detail modal keys) ─
    const uploadedCover = String(
      invitationData?.child_photo_url || w.photoCover || ""
    ).trim();
    const uploadedHero = String(
      w.heroPhotoUrl || w.photoHero || w.photoCouple || ""
    ).trim();
    const uploadedStory = String(
      w.storyPhotoUrl || w.photoStory || ""
    ).trim();
    const uploadedClosing = String(
      w.closingPhotoUrl || w.photoClosing || ""
    ).trim();

    const coverPhoto =
      uploadedCover || uploadedHero || "/templates/wedding-9/cover.webp";
    const stageCouplePhoto =
      uploadedHero || uploadedCover || "/templates/wedding-9/stage-couple-wide.webp";
    const storyPhoto =
      uploadedStory ||
      uploadedHero ||
      uploadedCover ||
      "/templates/wedding-9/story.webp";
    const closingPhoto =
      uploadedClosing ||
      uploadedCover ||
      uploadedHero ||
      "/templates/wedding-9/closing.webp";

    // ─── Love Story (strictly hidden on custom invitation if empty!) ──
    let storyItems: Array<{ year?: string; title: string; text: string }> = [];
    if (Array.isArray(w.loveStory)) {
      storyItems = w.loveStory
        .map((s: any) => ({
          year: String(s?.year || "").trim(),
          title: String(s?.title || "").trim(),
          text: String(s?.description || s?.story || s?.text || "").trim(),
        }))
        .filter((s: any) => s.title || s.text);
    } else if (!isCustomInvitation) {
      storyItems = DEFAULT_STORY;
    }

    // ─── Gallery (strictly hidden on custom invitation if empty!) ─────
    let customGallery: string[] = [];
    if (Array.isArray(invitationData?.gallery_images)) {
      customGallery = invitationData.gallery_images.filter(
        (u: unknown) => typeof u === "string" && u.trim() !== ""
      );
    } else if (typeof invitationData?.gallery_images === "string") {
      try {
        const arr = JSON.parse(invitationData.gallery_images);
        if (Array.isArray(arr)) {
          customGallery = arr.filter(
            (u: unknown) => typeof u === "string" && u.trim() !== ""
          );
        }
      } catch {
        customGallery = invitationData.gallery_images
          .split(",")
          .map((s: string) => s.trim())
          .filter(Boolean);
      }
    }
    const gallery =
      customGallery.length > 0
        ? customGallery
        : isCustomInvitation
        ? []
        : DEFAULT_GALLERY;

    // ─── Prewedding Video (strictly hidden on custom invitation if empty!) ─
    const rawVideo = String(
      w.youtubeVideo ||
        w.videoUrl ||
        invitationData?.video_link ||
        (isCustomInvitation ? "" : "https://www.youtube.com/watch?v=ZbZSe6N_BXs")
    ).trim();
    const ytId = parseYoutubeEmbedId(rawVideo);

    // ─── Wedding Gift: Bank Accounts + Physical Address (strictly optional) ─
    let bankAccounts: Array<{
      bankName: string;
      accountNumber: string;
      recipientName: string;
    }> = [];
    const rawBankSource = invitationData?.bank_account
      ? safeJsonParse(invitationData.bank_account, null)
      : Array.isArray(w.bankAccounts)
      ? w.bankAccounts
      : null;

    if (Array.isArray(rawBankSource)) {
      bankAccounts = filterValidBankAccounts(rawBankSource).map((acc: any) => ({
        bankName: String(acc.bankName || acc.bank || "Bank").trim(),
        accountNumber: String(acc.accountNumber || acc.account || "").trim(),
        recipientName: String(
          acc.recipientName || acc.accountHolder || acc.accountName || acc.name || ""
        ).trim(),
      }));
    } else if (!isCustomInvitation) {
      bankAccounts = [
        { bankName: "BCA", accountNumber: "8120495731", recipientName: groomFull },
        { bankName: "Mandiri", accountNumber: "1310048291750", recipientName: brideFull },
      ];
    }

    const giftAddress =
      String(invitationData?.gift_address || w.giftAddress || "").trim() ||
      (isCustomInvitation ? "" : "Jl. Ciumbuleuit Indah No. 14, Cidadap, Bandung 40142");

    const showGift = bankAccounts.length > 0 || Boolean(giftAddress);
    const showCheckin = !isCustomInvitation || Boolean(invitationData?.is_pro);

    // ─── Music (respects empty / disabled music on custom invitations) ─
    const rawMusic = String(
      invitationData?.music ??
        invitationData?.music_url ??
        (isCustomInvitation
          ? ""
          : "https://drive.google.com/file/d/1EuOb9geiZmSm67HnGW-akSFCN3dBnl7I/view?usp=drive_link")
    ).trim();
    const musicUrl =
      rawMusic && rawMusic.toLowerCase() !== "none"
        ? parseWeddingAudioUrl(rawMusic)
        : "";

    const decodedGuest = safeDecodeWeddingGuest(guestName || "Guest");
    const baseOrigin =
      invitationData?.branding?.baseOrigin ||
      (typeof window !== "undefined" ? window.location.origin : "https://bintarti.store");

    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=6&data=${encodeURIComponent(
      `${baseOrigin}/checkin?id=${encodeURIComponent(resolvedThemeId)}&code=${encodeURIComponent(
        safeEncodeGuestCode(decodedGuest)
      )}&type=Wedding`
    )}`;

    return {
      groomFull,
      groomNick,
      groomParents,
      groomIg,
      brideFull,
      brideNick,
      brideParents,
      brideIg,
      akadTitle,
      rawAkadDate: rawAkadDate || rawResepsiDate || "2027-09-19",
      akadDateStr,
      akadTime,
      akadPlace: akadLocSplit.place,
      akadAddress: akadLocSplit.address,
      akadMaps,
      hasResepsi,
      resepsiTitle,
      resepsiDateStr,
      resepsiTime,
      resepsiPlace: resepsiLocSplit.place,
      resepsiAddress: resepsiLocSplit.address,
      resepsiMaps,
      liveStreamUrl,
      quoteText,
      quoteSource,
      hasDresscode,
      dresscodes,
      dresscodeNote,
      hasClosingQuote,
      closingQuoteText,
      closingQuoteSource,
      coverPhoto,
      stageCouplePhoto,
      storyPhoto,
      closingPhoto,
      storyItems,
      gallery,
      ytId,
      bankAccounts,
      giftAddress,
      showGift,
      showCheckin,
      musicUrl,
      decodedGuest,
      qrCodeUrl,
    };
  }, [invitationData, guestName, isCustomInvitation, resolvedThemeId]);

  // ─── Dynamic Scene Keyframes (skips empty optional scenes cleanly!) ─────────
  const keyframes = useMemo<SceneKeyframe[]>(() => {
    const frames: SceneKeyframe[] = [
      {
        id: "opening",
        label: "Opening",
        scale: 1.0,
        panX: 0,
        panY: -2,
        fgScale: 1.02,
        fgX: 0,
        fgY: 0,
        cloud: 0,
        topMist: parsed.quoteText ? 0.92 : 0,
        bottomGrad: 0,
      },
      {
        id: "groom",
        label: parsed.groomNick,
        scale: 1.44,
        panX: 5.7,
        panY: -9.5,
        fgScale: 1.78,
        fgX: 54,
        fgY: 30,
        cloud: 0,
        topMist: 0,
        bottomGrad: 0.88,
      },
      {
        id: "bride",
        label: parsed.brideNick,
        scale: 1.44,
        panX: -4.9,
        panY: -9.5,
        fgScale: 1.74,
        fgX: -54,
        fgY: 26,
        cloud: 0,
        topMist: 0,
        bottomGrad: 0.88,
      },
      {
        id: "events",
        label: "Acara",
        scale: 1.06,
        panX: 16,
        panY: -2,
        fgScale: 1.12,
        fgX: 18,
        fgY: 6,
        cloud: 0.78,
        topMist: 0,
        bottomGrad: 0,
      },
    ];

    if (parsed.hasDresscode) {
      frames.push({
        id: "dresscode",
        label: "Dresscode",
        scale: 1.06,
        panX: -14,
        panY: -2,
        fgScale: 1.06,
        fgX: -16,
        fgY: 4,
        cloud: 0.78,
        topMist: 0,
        bottomGrad: 0,
      });
    }

    if (parsed.hasClosingQuote) {
      frames.push({
        id: "closingQuote",
        label: "Quote",
        scale: 1.0,
        panX: 0,
        panY: -2,
        fgScale: 1.02,
        fgX: 0,
        fgY: 0,
        cloud: 0,
        topMist: 0.92,
        bottomGrad: 0,
      });
    }

    frames.push({
      id: "editorial",
      label: "Detail & RSVP",
      scale: 1.06,
      panX: 0,
      panY: -2,
      fgScale: 1.24,
      fgX: 0,
      fgY: 32,
      cloud: 0.84,
      topMist: 0,
      bottomGrad: 0,
    });

    return frames;
  }, [
    parsed.quoteText,
    parsed.groomNick,
    parsed.brideNick,
    parsed.hasDresscode,
    parsed.hasClosingQuote,
  ]);

  const stageScenes = useMemo(
    () => keyframes.slice(0, keyframes.length - 1) as Array<SceneKeyframe & { id: StageSceneId }>,
    [keyframes]
  );
  const maxProgress = keyframes.length - 1;

  // ─── Lightweight UI State (NEVER updated on every animation frame!) ────────
  const [isOpened, setIsOpened] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeSceneIdx, setActiveSceneIdx] = useState(0);
  const [showGiftCards, setShowGiftCards] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);

  // RSVP state
  const [comments, setComments] = useState<CommentItem[]>(() =>
    isCustomInvitation ? [] : DEMO_COMMENTS
  );
  const [rsvpName, setRsvpName] = useState(
    parsed.decodedGuest && parsed.decodedGuest !== "Tamu Undangan" && parsed.decodedGuest !== "Guest"
      ? parsed.decodedGuest
      : ""
  );
  const [rsvpMessage, setRsvpMessage] = useState("");
  const [rsvpAttendance, setRsvpAttendance] = useState("Hadir");
  const [rsvpPax, setRsvpPax] = useState("1");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rsvpFeedback, setRsvpFeedback] = useState<string | null>(null);

  // Direct DOM refs for 60-120fps zero-re-render camera & overlay choreography
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const stageWrapperRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const stageImgWrapRef = useRef<HTMLDivElement | null>(null);
  const cloudWashRef = useRef<HTMLDivElement | null>(null);
  const topMistRef = useRef<HTMLDivElement | null>(null);
  const fgBackRef = useRef<HTMLDivElement | null>(null);
  const fgFrontRef = useRef<HTMLDivElement | null>(null);
  const bottomGradRef = useRef<HTMLDivElement | null>(null);
  const swipePromptRef = useRef<HTMLDivElement | null>(null);
  const overlayRootRef = useRef<HTMLDivElement | null>(null);
  const sceneOverlayRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const targetProgressRef = useRef(0);
  const smoothProgressRef = useRef(0);
  const lastActiveDotRef = useRef(0);
  const isSteppingRef = useRef(false);
  const animateToStepRef = useRef<((targetIdx: number, duration?: number) => void) | null>(null);

  // Load real comments for custom invitations
  useEffect(() => {
    if (!isCustomInvitation || !resolvedThemeId) return;
    let cancelled = false;
    fetch(`/api/comments?invitationId=${encodeURIComponent(resolvedThemeId)}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!cancelled && Array.isArray(data)) setComments(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isCustomInvitation, resolvedThemeId]);

  // Direct DOM paint function driven solely by progress `p` in [0, maxProgress]
  const applyProgressToDom = useCallback(
    (p: number) => {
      const clampedP = clamp(p, 0, maxProgress);
      const i0 = Math.min(maxProgress - 1, Math.floor(clampedP));
      const i1 = Math.min(maxProgress, i0 + 1);
      const localT = smoothstep(0, 1, clampedP - i0);
      const k0 = keyframes[i0];
      const k1 = keyframes[i1];

      const scale = lerp(k0.scale, k1.scale, localT);
      const panX = lerp(k0.panX, k1.panX, localT);
      const panY = lerp(k0.panY, k1.panY, localT);
      const fgScale = lerp(k0.fgScale, k1.fgScale, localT);
      const fgX = lerp(k0.fgX, k1.fgX, localT);
      const fgY = lerp(k0.fgY, k1.fgY, localT);
      const cloud = lerp(k0.cloud, k1.cloud, localT);
      const topMist = lerp(k0.topMist, k1.topMist, localT);
      const bottomGrad = lerp(k0.bottomGrad, k1.bottomGrad, localT);

      if (stageImgWrapRef.current) {
        stageImgWrapRef.current.style.transform = `translate(-50%, -50%) scale(${scale.toFixed(
          4
        )}) translate3d(${panX.toFixed(3)}%, ${panY.toFixed(3)}%, 0)`;
      }
      if (cloudWashRef.current) {
        cloudWashRef.current.style.opacity = cloud.toFixed(3);
      }
      if (topMistRef.current) {
        topMistRef.current.style.opacity = topMist.toFixed(3);
      }
      if (bottomGradRef.current) {
        bottomGradRef.current.style.opacity = bottomGrad.toFixed(3);
      }

      const editorialProgress = smoothstep(maxProgress - 0.75, maxProgress - 0.05, clampedP);
      if (fgBackRef.current) {
        fgBackRef.current.style.opacity = (1 - editorialProgress * 0.65).toFixed(3);
        fgBackRef.current.style.transform = `translate3d(${(fgX * 0.55).toFixed(2)}px, ${(
          fgY * 0.55
        ).toFixed(2)}px, 0) scale(${lerp(1, fgScale, 0.55).toFixed(4)})`;
      }
      if (fgFrontRef.current) {
        fgFrontRef.current.style.opacity = (1 - editorialProgress * 0.78).toFixed(3);
        fgFrontRef.current.style.transform = `translate3d(${fgX.toFixed(2)}px, ${fgY.toFixed(
          2
        )}px, 0) scale(${fgScale.toFixed(4)})`;
      }

      // Hide entire stage text overlay layer once inside Section 7 editorial stack
      if (overlayRootRef.current) {
        const showOverlay = clampedP < maxProgress - 0.45;
        overlayRootRef.current.style.visibility = showOverlay ? "visible" : "hidden";
      }

      // Update each scene overlay opacity, vertical drift, and interactive link hit-testing
      for (let idx = 0; idx < stageScenes.length; idx++) {
        const scene = stageScenes[idx];
        const el = sceneOverlayRefs.current[scene.id];
        if (!el) continue;

        const radius = scene.id === "opening" || scene.id === "closingQuote" ? 0.65 : 0.62;
        const opacity = sceneBell(clampedP, idx, radius);
        el.style.opacity = opacity.toFixed(3);
        el.style.visibility = opacity > 0.01 ? "visible" : "hidden";

        const driftY =
          scene.id === "opening" ? (clampedP - idx) * -26 : (idx - clampedP) * 28;
        el.style.transform = `translate3d(0, ${driftY.toFixed(2)}px, 0)`;

        // Toggle interactive links inside this scene only when clearly visible
        const interactive = opacity > 0.48;
        el.dataset.active = interactive ? "1" : "0";
      }

      // Swipe-up prompt fades out before entering Section 7
      if (swipePromptRef.current) {
        const promptOp = 1 - smoothstep(maxProgress - 0.85, maxProgress - 0.3, clampedP);
        swipePromptRef.current.style.opacity = promptOp.toFixed(3);
        swipePromptRef.current.style.visibility = promptOp > 0.02 ? "visible" : "hidden";
      }

      // Only trigger React state update when integer active scene dot actually changes
      const rounded = Math.round(clampedP);
      if (rounded !== lastActiveDotRef.current) {
        lastActiveDotRef.current = rounded;
        setActiveSceneIdx(rounded);
      }
    },
    [keyframes, stageScenes, maxProgress]
  );

  // Cinematic damped 60-120fps scroll engine (zero React re-renders during scroll)
  useEffect(() => {
    if (!isOpened) return;
    const scroller = scrollContainerRef.current;
    if (!scroller) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const dampingSpeed = prefersReducedMotion ? 16 : 2.5;

    let rafId = 0;
    let isLooping = false;
    let lastTime = performance.now();

    const readTarget = () => {
      const vh = scroller.clientHeight || window.innerHeight || 800;
      targetProgressRef.current = clamp(scroller.scrollTop / vh, 0, maxProgress);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const target = targetProgressRef.current;
      const current = smoothProgressRef.current;
      const diff = target - current;

      // Follow the theatrical sine step curve 1:1 during discrete cinematic stepping
      if (isSteppingRef.current || Math.abs(diff) < 0.0006) {
        smoothProgressRef.current = target;
        applyProgressToDom(target);
        isLooping = false;
        return;
      }

      const factor = 1 - Math.exp(-dampingSpeed * dt);
      const next = current + diff * factor;
      smoothProgressRef.current = next;
      applyProgressToDom(next);
      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      readTarget();
      if (!isLooping) {
        isLooping = true;
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    readTarget();
    smoothProgressRef.current = targetProgressRef.current;
    applyProgressToDom(targetProgressRef.current);

    scroller.addEventListener("scroll", startLoop, { passive: true });
    window.addEventListener("resize", startLoop, { passive: true });
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => startLoop())
        : null;
    ro?.observe(scroller);

    return () => {
      cancelAnimationFrame(rafId);
      scroller.removeEventListener("scroll", startLoop);
      window.removeEventListener("resize", startLoop);
      ro?.disconnect();
    };
  }, [isOpened, maxProgress, applyProgressToDom]);

  // ─── 1-Scroll = 1-Scene Discrete Cinematic Step Navigation (matching Wedding 11) ───
  useEffect(() => {
    if (!isOpened) return;
    const scroller = scrollContainerRef.current;
    if (!scroller) return;

    const phaseBIdx = maxProgress;
    let animId = 0;
    let finishTimer: ReturnType<typeof setTimeout> | null = null;
    let lockedUntil = 0;
    let lastDir = 0;
    let touchStartY = 0;
    let touchStartTop = 0;
    let touchInsideInner = false;

    const animateToStep = (targetIdx: number, duration = 1350) => {
      const clampedIdx = Math.max(0, Math.min(phaseBIdx, targetIdx));
      const vh = scroller.clientHeight || window.innerHeight || 800;
      const startTop = scroller.scrollTop;
      const targetTop = clampedIdx * vh;

      cancelAnimationFrame(animId);
      if (finishTimer) {
        clearTimeout(finishTimer);
        finishTimer = null;
      }
      if (Math.abs(targetTop - startTop) < 2) {
        scroller.scrollTop = targetTop;
        isSteppingRef.current = false;
        lockedUntil = 0;
        return;
      }

      isSteppingRef.current = true;
      lastDir = targetTop > startTop ? 1 : -1;
      const startTime = performance.now();
      lockedUntil = startTime + duration + 60;

      const finish = () => {
        cancelAnimationFrame(animId);
        if (finishTimer) {
          clearTimeout(finishTimer);
          finishTimer = null;
        }
        scroller.scrollTop = targetTop;
        isSteppingRef.current = false;
      };

      const step = () => {
        const t = Math.max(0, Math.min(1, (performance.now() - startTime) / duration));
        // Slow theatrical sine ease-in-out: gentle start, dramatic velvety glide, whisper-soft landing
        const eased = -(Math.cos(Math.PI * t) - 1) / 2;
        scroller.scrollTop = startTop + (targetTop - startTop) * eased;
        if (t < 1) {
          animId = requestAnimationFrame(step);
        } else {
          finish();
        }
      };
      animId = requestAnimationFrame(step);
      finishTimer = setTimeout(finish, duration + 50);
    };

    animateToStepRef.current = animateToStep;

    const hasModalOpen = () => Boolean(document.querySelector("[data-sunny-modal='true']"));

    const onWheel = (e: WheelEvent) => {
      if (hasModalOpen()) return;
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest?.("[data-inner-scroll]")) return;

      const vh = scroller.clientHeight || window.innerHeight || 800;
      const phaseBTop = phaseBIdx * vh;
      const top = scroller.scrollTop;

      const inPhaseA = top < phaseBTop - 6;
      const atPhaseBTopGoingUp = top <= phaseBTop + 18 && e.deltaY < 0;
      if (!inPhaseA && !atPhaseBTopGoingUp) return;

      e.preventDefault();
      if (Math.abs(e.deltaY) < 6) return;

      const dir = e.deltaY > 0 ? 1 : -1;
      const now = performance.now();
      if (isSteppingRef.current && now >= lockedUntil) {
        isSteppingRef.current = false;
      }
      if (isSteppingRef.current || (dir === lastDir && now < lockedUntil)) return;

      const currentIdx = Math.round(top / vh);
      const nextIdx =
        dir > 0 ? Math.min(phaseBIdx, currentIdx + 1) : Math.max(0, currentIdx - 1);
      if (nextIdx !== currentIdx) animateToStep(nextIdx, 1350);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (hasModalOpen() || e.touches.length !== 1) return;
      const targetEl = e.target as HTMLElement | null;
      touchInsideInner = Boolean(targetEl?.closest?.("[data-inner-scroll]"));
      touchStartY = e.touches[0].clientY;
      touchStartTop = scroller.scrollTop;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (hasModalOpen() || touchInsideInner || e.touches.length !== 1) return;
      const vh = scroller.clientHeight || window.innerHeight || 800;
      const phaseBTop = phaseBIdx * vh;
      const dy = touchStartY - e.touches[0].clientY;
      const inPhaseA = touchStartTop < phaseBTop - 6;
      const atPhaseBTopPullingDown = touchStartTop <= phaseBTop + 18 && dy < -6;
      if (inPhaseA || atPhaseBTopPullingDown) e.preventDefault();
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (
        hasModalOpen() ||
        touchInsideInner ||
        isSteppingRef.current ||
        e.changedTouches.length !== 1
      ) {
        return;
      }
      const dy = touchStartY - e.changedTouches[0].clientY;
      if (Math.abs(dy) < 28) return;

      const vh = scroller.clientHeight || window.innerHeight || 800;
      const phaseBTop = phaseBIdx * vh;
      const inPhaseA = touchStartTop < phaseBTop - 6;
      const atPhaseBTopPullingDown = touchStartTop <= phaseBTop + 18 && dy < 0;
      if (!inPhaseA && !atPhaseBTopPullingDown) return;

      const currentIdx = Math.round(touchStartTop / vh);
      const nextIdx =
        dy > 0 ? Math.min(phaseBIdx, currentIdx + 1) : Math.max(0, currentIdx - 1);
      if (nextIdx !== currentIdx) animateToStep(nextIdx, 1250);
    };

    const touchTarget = stageWrapperRef.current || scroller;
    window.addEventListener("wheel", onWheel, { passive: false });
    touchTarget.addEventListener("touchstart", onTouchStart, { passive: true });
    touchTarget.addEventListener("touchmove", onTouchMove, { passive: false });
    touchTarget.addEventListener("touchend", onTouchEnd, { passive: true });

    return () => {
      cancelAnimationFrame(animId);
      if (finishTimer) clearTimeout(finishTimer);
      isSteppingRef.current = false;
      animateToStepRef.current = null;
      window.removeEventListener("wheel", onWheel);
      touchTarget.removeEventListener("touchstart", onTouchStart);
      touchTarget.removeEventListener("touchmove", onTouchMove);
      touchTarget.removeEventListener("touchend", onTouchEnd);
    };
  }, [isOpened, maxProgress]);

  const jumpToScene = useCallback((idx: number) => {
    if (animateToStepRef.current) {
      animateToStepRef.current(idx, 1250);
      return;
    }
    const scroller = scrollContainerRef.current;
    if (!scroller) return;
    const vh = scroller.clientHeight || window.innerHeight || 800;
    scroller.scrollTo({ top: idx * vh, behavior: "smooth" });
  }, []);

  // Keyboard shortcuts for Lightbox, QR modal, and desktop scene stepping
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (lightboxIdx !== null) {
        if (e.key === "Escape") setLightboxIdx(null);
        else if (e.key === "ArrowLeft" && parsed.gallery.length > 1) {
          setLightboxIdx((prev) =>
            prev === null ? null : (prev - 1 + parsed.gallery.length) % parsed.gallery.length
          );
        } else if (e.key === "ArrowRight" && parsed.gallery.length > 1) {
          setLightboxIdx((prev) =>
            prev === null ? null : (prev + 1) % parsed.gallery.length
          );
        }
        return;
      }

      if (showQrModal && e.key === "Escape") {
        setShowQrModal(false);
        return;
      }

      if (!isOpened) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (
        e.key !== "ArrowDown" &&
        e.key !== "PageDown" &&
        e.key !== "ArrowUp" &&
        e.key !== "PageUp"
      ) {
        return;
      }

      const scroller = scrollContainerRef.current;
      if (!scroller) return;
      const vh = scroller.clientHeight || window.innerHeight || 800;
      const phaseBTop = maxProgress * vh;
      const top = scroller.scrollTop;
      const goingDown = e.key === "ArrowDown" || e.key === "PageDown";
      const inPhaseA = top < phaseBTop - 6;
      const atPhaseBTopGoingUp = top <= phaseBTop + 18 && !goingDown;
      if (!inPhaseA && !atPhaseBTopGoingUp) return;

      e.preventDefault();
      if (isSteppingRef.current) return;
      const currentIdx = Math.round(top / vh);
      const nextIdx = goingDown
        ? Math.min(maxProgress, currentIdx + 1)
        : Math.max(0, currentIdx - 1);
      if (nextIdx !== currentIdx) {
        if (animateToStepRef.current) {
          animateToStepRef.current(nextIdx, 1300);
        } else {
          jumpToScene(nextIdx);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIdx, showQrModal, isOpened, parsed.gallery.length, maxProgress, jumpToScene]);

  const handleOpenInvitation = () => {
    setIsOpened(true);
    if (audioRef.current && parsed.musicUrl) {
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  };

  const toggleAudio = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  };

  const handleCopy = useCallback((key: string, text: string) => {
    if (!text) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2200);
  }, []);

  const handleSubmitRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = rsvpName.trim();
    const cleanMsg = rsvpMessage.trim();
    if (!cleanName || !cleanMsg) return;

    setIsSubmitting(true);
    setRsvpFeedback(null);
    const statusLabel = formatRsvpStatusWithPax(rsvpAttendance, Number(rsvpPax) || 1);

    try {
      if (isCustomInvitation) {
        const res = await fetch("/api/comments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            invitationId: resolvedThemeId,
            name: cleanName,
            rsvpStatus: statusLabel,
            comment: cleanMsg,
          }),
        });
        if (res.ok) {
          const saved = await res.json().catch(() => null);
          setComments((prev) => [
            {
              id: saved?.comment?.id || saved?.id || Date.now(),
              name: cleanName,
              rsvp_status: statusLabel,
              comment: cleanMsg,
              created_at: saved?.comment?.created_at || new Date().toISOString(),
            },
            ...prev,
          ]);
          setRsvpMessage("");
          setRsvpFeedback("Terima kasih! Konfirmasi & ucapan Anda telah tersimpan.");
        } else {
          setRsvpFeedback("Gagal mengirim ucapan. Silakan coba lagi.");
        }
      } else {
        setComments((prev) => [
          {
            id: Date.now(),
            name: cleanName,
            rsvp_status: statusLabel,
            comment: cleanMsg,
            created_at: "Baru saja",
          },
          ...prev,
        ]);
        setRsvpMessage("");
        setRsvpFeedback("Terima kasih atas doa & ucapannya!");
      }
    } catch {
      setRsvpFeedback("Koneksi terganggu. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 w-full h-[100dvh] bg-[#222222] overflow-hidden select-none"
      style={{ fontFamily: "'Cabin', system-ui, -apple-system, sans-serif" }}
    >
      {/* Google Fonts: WindSong (airy bridal calligraphy) + Cabin + Cormorant Garamond */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Cabin:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Cormorant+Garamond:ital,wght@0,600;0,700;1,600&family=WindSong:wght@400;500&display=swap"
      />

      <style jsx global>{`
        .sunny-script {
          font-family: 'WindSong', cursive;
        }
        .sunny-serif {
          font-family: 'Cormorant Garamond', Georgia, serif;
        }
        .sunny-body {
          font-family: 'Cabin', system-ui, sans-serif;
        }
        .sunny-scene-layer[data-active="1"] .sunny-interactive {
          pointer-events: auto;
        }
        .sunny-scene-layer[data-active="0"] .sunny-interactive {
          pointer-events: none;
        }
        @keyframes sunnySwayLeft {
          0%, 100% { transform: translateX(0px) rotate(0deg); }
          50% { transform: translateX(-8px) rotate(-1.2deg); }
        }
        @keyframes sunnySwayRight {
          0%, 100% { transform: translateX(0px) rotate(0deg); }
          50% { transform: translateX(9px) rotate(1.3deg); }
        }
        @keyframes sunnyKenBurns {
          0% { transform: scale(1); }
          100% { transform: scale(1.07); }
        }
        @keyframes sunnySwipeBounce {
          0%, 100% { transform: translateY(0); opacity: 0.75; }
          50% { transform: translateY(-7px); opacity: 1; }
        }
        @keyframes sunnySpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes sunnyPulse {
          0%, 100% { transform: scale(1); opacity: 0.9; }
          50% { transform: scale(1.18); opacity: 1; }
        }
        .sunny-sway-left {
          animation: sunnySwayLeft 5.2s ease-in-out infinite;
        }
        .sunny-sway-right {
          animation: sunnySwayRight 5.8s ease-in-out infinite;
        }
        .sunny-ken-burns {
          animation: sunnyKenBurns 14s ease-out forwards;
        }
        .sunny-swipe-bounce {
          animation: sunnySwipeBounce 1.8s ease-in-out infinite;
        }
        .sunny-vinyl-spin {
          animation: sunnySpin 6s linear infinite;
        }
        .sunny-preloader-pulse {
          animation: sunnyPulse 1.8s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .sunny-sway-left,
          .sunny-sway-right,
          .sunny-ken-burns,
          .sunny-swipe-bounce,
          .sunny-vinyl-spin {
            animation: none !important;
          }
        }
        .sunny-scroll-hidden::-webkit-scrollbar {
          display: none;
        }
        .sunny-scroll-hidden {
          -ms-overflow-style: none;
          scrollbar-width: none;
          overscroll-behavior-y: contain;
          -webkit-overflow-scrolling: touch;
        }
      `}</style>

      {parsed.musicUrl && (
        <audio ref={audioRef} src={parsed.musicUrl} loop preload="none" />
      )}

      {/* ════════════════════════════════════════════════════════════════
          CENTERED MOBILE STAGE CONTAINER (440px MAX ON DESKTOP)
          ════════════════════════════════════════════════════════════════ */}
      <div
        ref={stageWrapperRef}
        className="relative mx-auto w-full max-w-[440px] h-[100dvh] bg-[#F4F1EC] overflow-hidden shadow-[0_0_80px_rgba(0,0,0,0.65)]"
      >
        {/* ─── LAYER 1: FIXED PARALLAX STAGE (#stage) ──────────────────── */}
        <div
          id="stage"
          className="absolute inset-0 z-10 overflow-hidden pointer-events-none bg-[#DCEAF7]"
        >
          {/* Single Wide 16:9 Landscape Meadow & Couple Layer — Direct-DOM GPU Camera Zoom & Pan */}
          <div
            ref={stageImgWrapRef}
            className="absolute left-1/2 top-1/2 min-w-full h-full aspect-[16/9] will-change-transform"
            style={{
              transform: "translate(-50%, -50%) scale(1) translate3d(0%, -2%, 0)",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={parsed.stageCouplePhoto}
              alt={`${parsed.groomNick} & ${parsed.brideNick}`}
              decoding="async"
              fetchPriority="high"
              className="w-full h-full object-cover object-center select-none"
            />
          </div>

          {/* Misty White Cloud Wash (Events, Dresscode, Editorial backdrop) */}
          <div
            ref={cloudWashRef}
            className="absolute inset-0 will-change-[opacity]"
            style={{
              opacity: 0,
              background:
                "linear-gradient(180deg, rgba(255,255,255,0.88) 0%, rgba(255,255,255,0.84) 48%, rgba(255,255,255,0.92) 100%)",
            }}
          />

          {/* Soft Top Cloud Mist for Quotes */}
          <div
            ref={topMistRef}
            className="absolute inset-x-0 top-0 h-[46%] will-change-[opacity]"
            style={{
              opacity: parsed.quoteText ? 0.92 : 0,
              background:
                "linear-gradient(180deg, rgba(255,255,255,0.86) 0%, rgba(255,255,255,0.62) 45%, rgba(255,255,255,0) 100%)",
            }}
          />

          {/* Foreground Depth-of-Field Swaying Golden Wildflowers (Back & Front Planes) */}
          <div
            ref={fgBackRef}
            className="pointer-events-none absolute inset-x-[-14%] bottom-[-18px] select-none will-change-transform"
            aria-hidden="true"
          >
            <SunnyForegroundFlowersSvg layer="back" />
          </div>
          <div
            ref={fgFrontRef}
            className="pointer-events-none absolute inset-x-[-14%] bottom-[-18px] select-none will-change-transform"
            aria-hidden="true"
          >
            <SunnyForegroundFlowersSvg layer="front" />
          </div>

          {/* Bottom White Mist Gradient behind Groom & Bride Typography */}
          <div
            ref={bottomGradRef}
            className="absolute inset-x-0 bottom-0 h-[56%] will-change-[opacity]"
            style={{
              opacity: 0,
              background:
                "linear-gradient(359deg, rgba(255,255,255,0.96) 0%, rgba(255,255,255,0.72) 52%, rgba(255,255,255,0) 92%)",
            }}
          />
        </div>

        {/* ─── LAYER 1B: INTERACTIVE STAGE TEXT OVERLAYS (z-30, CLICK-THROUGH EXCEPT BUTTONS) */}
        {isOpened && (
          <div
            ref={overlayRootRef}
            className="absolute inset-0 z-30 pointer-events-none overflow-hidden"
          >
            {/* SCENE: OPENING VERSE (optional text; wide couple still frames cleanly if blank) */}
            <div
              ref={(el) => {
                sceneOverlayRefs.current.opening = el;
              }}
              data-active="1"
              className="sunny-scene-layer absolute inset-x-0 top-0 pt-12 sm:pt-14 px-7 sm:px-8 text-center text-black will-change-transform"
            >
              {parsed.quoteText && (
                <>
                  <p className="text-[13px] sm:text-[13.5px] leading-[1.65] text-black font-normal max-w-[310px] mx-auto">
                    {parsed.quoteText}
                  </p>
                  {parsed.quoteSource && (
                    <p className="mt-2.5 text-[12.5px] sm:text-[13px] font-bold tracking-wide text-black">
                      {parsed.quoteSource}
                    </p>
                  )}
                </>
              )}
            </div>

            {/* SCENE: GROOM PROFILE */}
            <div
              ref={(el) => {
                sceneOverlayRefs.current.groom = el;
              }}
              data-active="0"
              style={{ opacity: 0, visibility: "hidden" }}
              className="sunny-scene-layer absolute inset-x-0 bottom-14 px-6 sm:px-7 text-center text-black will-change-transform"
            >
              <h2 className="sunny-script text-[clamp(48px,14vw,64px)] leading-[0.88] text-black drop-shadow-[0_2px_10px_rgba(255,255,255,0.85)]">
                {parsed.groomNick}
              </h2>
              <p className="mt-2 text-[15px] sm:text-[16px] font-bold text-black break-words">
                {parsed.groomFull}
              </p>
              {parsed.groomParents && (
                <p className="mt-1.5 text-[12.5px] sm:text-[13px] leading-[1.45] text-black max-w-[310px] mx-auto">
                  {parsed.groomParents.toLowerCase().startsWith("putra") ? (
                    parsed.groomParents
                  ) : (
                    <>
                      Putra dari
                      <br />
                      {parsed.groomParents}
                    </>
                  )}
                </p>
              )}
              {parsed.groomIg && (
                <a
                  href={`https://instagram.com/${encodeURIComponent(parsed.groomIg)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`sunny-interactive mt-3.5 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[10px] text-[12px] font-semibold ${BLACK_GLASS_BTN}`}
                >
                  <InstagramIcon className="w-3.5 h-3.5" />
                  {parsed.groomIg}
                </a>
              )}
            </div>

            {/* SCENE: BRIDE PROFILE */}
            <div
              ref={(el) => {
                sceneOverlayRefs.current.bride = el;
              }}
              data-active="0"
              style={{ opacity: 0, visibility: "hidden" }}
              className="sunny-scene-layer absolute inset-x-0 bottom-14 px-6 sm:px-7 text-center text-black will-change-transform"
            >
              <h2 className="sunny-script text-[clamp(48px,14vw,64px)] leading-[0.88] text-black drop-shadow-[0_2px_10px_rgba(255,255,255,0.85)]">
                {parsed.brideNick}
              </h2>
              <p className="mt-2 text-[15px] sm:text-[16px] font-bold text-black break-words">
                {parsed.brideFull}
              </p>
              {parsed.brideParents && (
                <p className="mt-1.5 text-[12.5px] sm:text-[13px] leading-[1.45] text-black max-w-[310px] mx-auto">
                  {parsed.brideParents.toLowerCase().startsWith("putri") ? (
                    parsed.brideParents
                  ) : (
                    <>
                      Putri dari
                      <br />
                      {parsed.brideParents}
                    </>
                  )}
                </p>
              )}
              {parsed.brideIg && (
                <a
                  href={`https://instagram.com/${encodeURIComponent(parsed.brideIg)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`sunny-interactive mt-3.5 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[10px] text-[12px] font-semibold ${BLACK_GLASS_BTN}`}
                >
                  <InstagramIcon className="w-3.5 h-3.5" />
                  {parsed.brideIg}
                </a>
              )}
            </div>

            {/* SCENE: EVENTS & OPTIONAL LIVE STREAMING */}
            <div
              ref={(el) => {
                sceneOverlayRefs.current.events = el;
              }}
              data-active="0"
              style={{ opacity: 0, visibility: "hidden" }}
              className="sunny-scene-layer absolute inset-0 flex flex-col justify-center px-6 sm:px-7 gap-5 sm:gap-7 text-black will-change-transform"
            >
              {/* Akad / Pemberkatan */}
              <div className={parsed.hasResepsi ? "text-left pr-6" : "text-center px-2"}>
                <h2 className="sunny-script text-[clamp(36px,10.5vw,44px)] leading-[0.95] text-black">
                  {parsed.akadTitle}
                </h2>
                {parsed.akadDateStr && (
                  <p className="mt-1.5 text-[12.5px] sm:text-[13px] font-bold text-black">
                    {parsed.akadDateStr}
                  </p>
                )}
                {parsed.akadTime && (
                  <p className="text-[12px] sm:text-[12.5px] text-black">{parsed.akadTime}</p>
                )}
                {parsed.akadPlace && (
                  <p className="mt-1.5 text-[12.5px] sm:text-[13px] font-bold text-black">
                    {parsed.akadPlace}
                  </p>
                )}
                {parsed.akadAddress && (
                  <p className="text-[11.5px] sm:text-[12px] leading-[1.45] text-black">
                    {parsed.akadAddress}
                  </p>
                )}
                {parsed.akadMaps && (
                  <a
                    href={parsed.akadMaps}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`sunny-interactive mt-2.5 inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] text-[11.5px] font-bold ${BLACK_GLASS_BTN}`}
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    Google Maps
                  </a>
                )}
              </div>

              {/* Resepsi (Only shown if filled) */}
              {parsed.hasResepsi && (
                <div className="text-right pl-6">
                  <h2 className="sunny-script text-[clamp(36px,10.5vw,44px)] leading-[0.95] text-black">
                    {parsed.resepsiTitle}
                  </h2>
                  {parsed.resepsiDateStr && (
                    <p className="mt-1.5 text-[12.5px] sm:text-[13px] font-bold text-black">
                      {parsed.resepsiDateStr}
                    </p>
                  )}
                  {parsed.resepsiTime && (
                    <p className="text-[12px] sm:text-[12.5px] text-black">
                      {parsed.resepsiTime}
                    </p>
                  )}
                  {parsed.resepsiPlace && (
                    <p className="mt-1.5 text-[12.5px] sm:text-[13px] font-bold text-black">
                      {parsed.resepsiPlace}
                    </p>
                  )}
                  {parsed.resepsiAddress && (
                    <p className="text-[11.5px] sm:text-[12px] leading-[1.45] text-black">
                      {parsed.resepsiAddress}
                    </p>
                  )}
                  {parsed.resepsiMaps && (
                    <a
                      href={parsed.resepsiMaps}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`sunny-interactive mt-2.5 inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] text-[11.5px] font-bold ${BLACK_GLASS_BTN}`}
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      Google Maps
                    </a>
                  )}
                </div>
              )}

              {/* Live Streaming (Only shown if filled) */}
              {parsed.liveStreamUrl && (
                <div className="text-center pt-1">
                  <p className="text-[11.5px] sm:text-[12px] leading-[1.5] text-black max-w-[270px] mx-auto">
                    Bagi tamu yang berhalangan hadir langsung, dapat menyaksikan siaran acara
                    melalui tautan berikut.
                  </p>
                  <a
                    href={parsed.liveStreamUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`sunny-interactive mt-2.5 inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-[10px] text-[11.5px] font-bold ${BLACK_GLASS_BTN}`}
                  >
                    <Video className="w-3.5 h-3.5" />
                    Live Streaming
                  </a>
                </div>
              )}
            </div>

            {/* SCENE: DRESSCODE (Only mounted when Dresscode is enabled/filled) */}
            {parsed.hasDresscode && (
              <div
                ref={(el) => {
                  sceneOverlayRefs.current.dresscode = el;
                }}
                data-active="0"
                style={{ opacity: 0, visibility: "hidden" }}
                className="sunny-scene-layer absolute inset-0 flex flex-col items-center justify-center px-7 sm:px-8 text-center text-black will-change-transform"
              >
                <h2 className="sunny-script text-[clamp(44px,12vw,54px)] leading-[0.95] text-black">
                  Dresscode
                </h2>
                {parsed.dresscodeNote && (
                  <p className="mt-3 text-[13px] sm:text-[13.5px] leading-[1.6] text-black max-w-[270px]">
                    {parsed.dresscodeNote}
                  </p>
                )}
                {parsed.dresscodes.length > 0 && (
                  <>
                    <div className="mt-6 flex items-center justify-center flex-wrap">
                      {parsed.dresscodes.map((swatch, idx) => (
                        <span
                          key={`${swatch.hex}-${idx}`}
                          className="w-[50px] h-[50px] sm:w-[52px] sm:h-[52px] rounded-full -mx-1.5 border border-black/15"
                          style={{
                            backgroundColor: swatch.hex || "#FFFFFF",
                            boxShadow: "0 0 20px -5px rgba(0,0,0,0.45)",
                          }}
                          title={swatch.name || swatch.hex}
                        />
                      ))}
                    </div>
                    <p className="mt-3 text-[11.5px] font-semibold tracking-wider uppercase text-black">
                      {parsed.dresscodes
                        .map((d) => d.name)
                        .filter(Boolean)
                        .join(" & ")}
                    </p>
                  </>
                )}
              </div>
            )}

            {/* SCENE: CLOSING QUOTE (Only mounted when Closing Quote is filled) */}
            {parsed.hasClosingQuote && (
              <div
                ref={(el) => {
                  sceneOverlayRefs.current.closingQuote = el;
                }}
                data-active="0"
                style={{ opacity: 0, visibility: "hidden" }}
                className="sunny-scene-layer absolute inset-x-0 top-0 pt-12 sm:pt-14 px-7 sm:px-8 text-center text-black will-change-transform"
              >
                <p className="text-[13px] sm:text-[13.5px] leading-[1.65] text-black max-w-[300px] mx-auto">
                  {parsed.closingQuoteText}
                </p>
                {parsed.closingQuoteSource && (
                  <p className="mt-2.5 text-[12.5px] sm:text-[13px] font-bold tracking-wide text-black">
                    — {parsed.closingQuoteSource}
                  </p>
                )}
              </div>
            )}

            {/* Swipe-Up Indicator */}
            <div
              ref={swipePromptRef}
              className="absolute inset-x-0 bottom-4 flex flex-col items-center justify-center gap-0.5 pointer-events-none"
            >
              <ChevronsUp className="w-4 h-4 text-black sunny-swipe-bounce" />
              <span className="text-[10.5px] font-semibold tracking-wide text-black">
                Swipe up
              </span>
            </div>
          </div>
        )}

        {/* ─── LAYER 2: CINEMATIC STEP TRACK + EDITORIAL STACK ─── */}
        <div
          ref={scrollContainerRef}
          className={`relative z-20 w-full h-[100dvh] sunny-scroll-hidden ${
            isOpened ? "overflow-y-auto" : "overflow-hidden"
          }`}
        >
          {/* Dynamic Scene Triggers driving #stage choreography (1 scroll = 1 cinematic scene) */}
          {stageScenes.map((scene) => (
            <div
              key={scene.id}
              id={`sunny-scene-${scene.id}`}
              className="w-full h-[100dvh] pointer-events-none"
              aria-hidden="true"
            />
          ))}

          {/* ════════════════════════════════════════════════════════════
              EDITORIAL CONTENT STACK (COUNTDOWN -> FOOTER)
              ════════════════════════════════════════════════════════════ */}
          <div
            id="sunny-editorial"
            className="relative w-full min-h-[100dvh] select-text pb-6"
          >
            {/* COUNTDOWN & SAVE THE DATE */}
            <section className="pt-14 pb-12 px-6 text-center text-black">
              <SunnyReveal variant="fade">
                <SunnyCountdown rawDate={parsed.rawAkadDate} timeStr={parsed.akadTime} />
              </SunnyReveal>

              <SunnyReveal variant="up" delay={100}>
                <button
                  type="button"
                  onClick={() =>
                    downloadWeddingIcs({
                      title: `The Wedding of ${parsed.groomNick} & ${parsed.brideNick}`,
                      location: [parsed.akadPlace, parsed.akadAddress]
                        .filter(Boolean)
                        .join(", "),
                      dateStr: parsed.rawAkadDate,
                      timeStr: parsed.akadTime,
                      filename: `wedding-${parsed.groomNick}-${parsed.brideNick}`,
                    })
                  }
                  className={`mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-[20px] text-[12px] font-bold tracking-wider uppercase ${BLACK_GLASS_BTN}`}
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  SAVE THE DATE
                </button>
              </SunnyReveal>
            </section>

            {/* RSVP & WISHES */}
            <section className="relative pt-14 pb-12 px-5 overflow-hidden text-black">
              <SunnyReveal
                variant="right"
                className="pointer-events-none absolute -right-12 -top-4 w-[190px] sm:w-[210px] opacity-95"
              >
                <SunnyFloralBouquet
                  variant="rsvp"
                  className="w-full h-auto -rotate-[24deg]"
                />
              </SunnyReveal>

              <div className="relative z-10">
                <SunnyReveal variant="left" className="text-left pl-2">
                  <div className="relative inline-block">
                    <h2 className="sunny-script text-[56px] sm:text-[62px] leading-[0.82] text-black">
                      Rsvp
                    </h2>
                    <span className="sunny-script absolute left-8 top-9 sm:top-10 text-[40px] sm:text-[44px] text-black/45 pointer-events-none">
                      &amp;
                    </span>
                    <h2 className="sunny-script text-[56px] sm:text-[62px] leading-[0.82] text-black pl-12 sm:pl-14 -mt-3">
                      Wishes
                    </h2>
                  </div>
                </SunnyReveal>

                <SunnyReveal variant="up" delay={70}>
                  <p className="mt-5 text-[13px] sm:text-[13.5px] leading-[1.55] text-black max-w-[290px]">
                    Berikan konfirmasi kehadiran serta doa terbaik Anda untuk langkah baru kami!
                  </p>
                </SunnyReveal>

                <SunnyReveal variant="up" delay={120}>
                  <form onSubmit={handleSubmitRsvp} className="mt-5 space-y-3">
                    <input
                      type="text"
                      required
                      value={rsvpName}
                      onChange={(e) => setRsvpName(e.target.value)}
                      placeholder="Nama Anda"
                      className="w-full px-3.5 py-2.5 rounded-[8px] bg-white border border-black/35 text-[13px] text-black placeholder:text-black/45 focus:outline-none focus:border-black"
                    />

                    <textarea
                      rows={3}
                      required
                      value={rsvpMessage}
                      onChange={(e) => setRsvpMessage(e.target.value)}
                      placeholder="Tulis ucapan & doa terbaik..."
                      className="w-full px-3.5 py-2.5 rounded-[8px] bg-white border border-black/35 text-[13px] text-black placeholder:text-black/45 resize-none focus:outline-none focus:border-black"
                    />

                    <div className="grid grid-cols-2 gap-2.5">
                      <select
                        value={rsvpAttendance}
                        onChange={(e) => setRsvpAttendance(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-[8px] bg-white border border-black/35 text-[13px] text-black focus:outline-none focus:border-black cursor-pointer"
                      >
                        <option value="Hadir">Hadir</option>
                        <option value="Tidak Hadir">Tidak Hadir</option>
                        <option value="Ragu-ragu">Ragu-ragu</option>
                      </select>

                      <select
                        value={rsvpPax}
                        disabled={rsvpAttendance !== "Hadir"}
                        onChange={(e) => setRsvpPax(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-[8px] bg-white border border-black/35 text-[13px] text-black disabled:opacity-50 focus:outline-none focus:border-black cursor-pointer"
                      >
                        <option value="1">1 Orang</option>
                        <option value="2">2 Orang</option>
                        <option value="3">3 Orang</option>
                        <option value="4">4 Orang</option>
                      </select>
                    </div>

                    {rsvpFeedback && (
                      <p className="text-[12px] font-semibold text-black text-center">
                        {rsvpFeedback}
                      </p>
                    )}

                    <div className="pt-1 flex justify-center">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className={`px-10 py-2.5 rounded-full disabled:opacity-60 text-[12px] font-bold tracking-wider uppercase ${BLACK_GLASS_BTN}`}
                      >
                        {isSubmitting ? "SENDING..." : "SUBMIT"}
                      </button>
                    </div>
                  </form>
                </SunnyReveal>

                {/* Wishes Box */}
                <SunnyReveal variant="up" delay={160}>
                  <div className="mt-6 rounded-[4px] bg-white border-[0.5px] border-black p-4 max-h-[290px] overflow-y-auto divide-y divide-black/25">
                    {comments.length === 0 ? (
                      <p className="text-center text-[12px] text-black/70 py-6">
                        Belum ada ucapan. Jadilah yang pertama mengirimkan doa!
                      </p>
                    ) : (
                      comments.map((c) => (
                        <div key={c.id} className="py-3 first:pt-0 last:pb-0 text-left">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[13px] font-bold text-black">{c.name}</p>
                            {c.rsvp_status && (
                              <span className="text-[10px] font-semibold text-black/75 shrink-0">
                                {c.rsvp_status}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[12.5px] leading-[1.55] text-black break-words">
                            {c.comment}
                          </p>
                          <p className="mt-1 text-[10.5px] italic text-black/65">
                            {formatRelativeTime(c.created_at)}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </SunnyReveal>
              </div>
            </section>

            {/* OUR LOVE STORY (Only rendered when filled) */}
            {parsed.storyItems.length > 0 && (
              <section className="relative py-24 px-5 sm:px-6">
                <div className="relative mx-auto max-w-[360px]">
                  <SunnyReveal
                    variant="fade"
                    className="pointer-events-none absolute -top-14 inset-x-[-14px] z-20"
                  >
                    <SunnyFloralWreath flipped className="w-full h-auto" />
                  </SunnyReveal>

                  <div className="relative overflow-hidden rounded-[220px] px-6 sm:px-7 pt-28 pb-32 text-center shadow-lg">
                    <Image
                      src={parsed.storyPhoto}
                      alt="Our Love Story"
                      fill
                      unoptimized
                      className="object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-black/45" />

                    <div className="relative z-10 space-y-6 text-white">
                      <SunnyReveal variant="fade">
                        <h2 className="sunny-script text-[44px] sm:text-[48px] leading-[0.92] text-white drop-shadow-sm">
                          Our Love Story
                        </h2>
                      </SunnyReveal>

                      <div className="space-y-6">
                        {parsed.storyItems.map((chapter, idx) => (
                          <SunnyReveal key={idx} variant="up" delay={idx * 80}>
                            <div className="space-y-1.5">
                              {chapter.year && (
                                <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-white/85">
                                  {chapter.year}
                                </p>
                              )}
                              {chapter.title && (
                                <h3 className="sunny-serif text-[20px] sm:text-[21px] font-bold tracking-wide text-white">
                                  {chapter.title}
                                </h3>
                              )}
                              {chapter.text && (
                                <p className="text-[12.5px] sm:text-[13px] leading-[1.68] text-white/95 font-normal">
                                  {chapter.text}
                                </p>
                              )}
                            </div>
                          </SunnyReveal>
                        ))}
                      </div>
                    </div>
                  </div>

                  <SunnyReveal
                    variant="fade"
                    className="pointer-events-none absolute -bottom-14 inset-x-[-14px] z-20"
                  >
                    <SunnyFloralWreath className="w-full h-auto" />
                  </SunnyReveal>
                </div>
              </section>
            )}

            {/* GALLERY — OUR MOMENTS (Only rendered when filled) */}
            {parsed.gallery.length > 0 && (
              <section className="pt-8 pb-6 px-4 text-center">
                <SunnyReveal variant="fade">
                  <h2 className="sunny-script relative z-10 text-[48px] sm:text-[54px] leading-[0.82] text-black -mb-3">
                    Our Moments
                  </h2>
                </SunnyReveal>

                <div className="grid grid-cols-2 gap-[2px]">
                  {parsed.gallery.map((imgUrl, idx) => {
                    const isFullWide =
                      idx % 3 === 0 ||
                      (idx === parsed.gallery.length - 1 && idx % 3 === 1);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setLightboxIdx(idx)}
                        className={`group relative overflow-hidden bg-slate-200 cursor-zoom-in focus:outline-none ${
                          isFullWide
                            ? "col-span-2 aspect-[16/10]"
                            : "col-span-1 aspect-[2/3]"
                        }`}
                      >
                        <Image
                          src={imgUrl}
                          alt={`Moment ${idx + 1}`}
                          fill
                          unoptimized
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* PREWEDDING VIDEO (Only rendered when filled) */}
            {parsed.ytId && (
              <section className="py-5 px-4">
                <SunnyReveal variant="up">
                  <div className="w-full aspect-video overflow-hidden bg-black shadow-md">
                    <iframe
                      src={`https://www.youtube.com/embed/${parsed.ytId}?rel=0&modestbranding=1`}
                      title="Prewedding Video"
                      loading="lazy"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full"
                      style={{ border: 0 }}
                    />
                  </div>
                </SunnyReveal>
              </section>
            )}

            {/* WEDDING GIFT (Only rendered when bank accounts or address filled) */}
            {parsed.showGift && (
              <section className="pt-12 pb-14 px-5">
                <div className="grid grid-cols-12 items-center gap-2">
                  <SunnyReveal variant="fade" className="col-span-5 -ml-3">
                    <SunnyFloralBouquet variant="gift" className="w-full max-w-[160px] h-auto" />
                  </SunnyReveal>

                  <SunnyReveal
                    variant="right"
                    className="col-span-7 text-left space-y-2.5 text-black"
                  >
                    <h2 className="sunny-script text-[42px] sm:text-[46px] leading-[0.88] text-black">
                      Wedding Gift
                    </h2>
                    <p className="text-[12px] sm:text-[12.5px] leading-[1.55] text-black">
                      Doa restu Anda merupakan karunia terindah bagi kami. Namun apabila berkenan
                      memberikan tanda kasih, dapat disalurkan di bawah ini.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowGiftCards((v) => !v)}
                      className={`mt-1 inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 rounded-[20px] text-[11.5px] font-bold tracking-wider uppercase ${BLACK_GLASS_BTN}`}
                    >
                      <Gift className="w-3.5 h-3.5" />
                      {showGiftCards ? "HIDE GIFT" : "SEND GIFT"}
                    </button>
                  </SunnyReveal>
                </div>

                {showGiftCards && (
                  <div className="mt-7 space-y-4">
                    {parsed.bankAccounts.map((acc, idx) => (
                      <SunnyReveal key={`bank-${idx}`} variant="up" delay={idx * 70}>
                        <SunnyBankCard
                          bankName={acc.bankName}
                          accountNumber={acc.accountNumber}
                          recipientName={acc.recipientName}
                          copied={copiedKey === `bank-${idx}`}
                          onCopy={() => handleCopy(`bank-${idx}`, acc.accountNumber)}
                        />
                      </SunnyReveal>
                    ))}

                    {parsed.giftAddress && (
                      <SunnyReveal variant="up" delay={140}>
                        <div
                          className="rounded-[28px] p-6 text-center text-black space-y-2"
                          style={{
                            background:
                              "linear-gradient(135deg, #ECEAE4 0%, #DCD8CF 45%, #F4F2ED 100%)",
                            boxShadow: "0 0 12px rgba(0,0,0,0.22)",
                          }}
                        >
                          <div className="w-10 h-10 rounded-full bg-white/80 text-black flex items-center justify-center mx-auto shadow-xs">
                            <Gift className="w-5 h-5" />
                          </div>
                          <h3 className="text-[18px] font-semibold text-black">Send Gift</h3>
                          <p className="text-[13.5px] font-medium text-black">
                            {parsed.groomNick} &amp; {parsed.brideNick}
                          </p>
                          <p className="text-[13px] leading-relaxed text-black max-w-[260px] mx-auto">
                            {parsed.giftAddress}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleCopy("gift-addr", parsed.giftAddress)}
                            className={`mt-2 px-4 py-1.5 rounded-[8px] text-[12px] font-semibold inline-flex items-center gap-1.5 ${BLACK_GLASS_BTN}`}
                          >
                            {copiedKey === "gift-addr" ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            {copiedKey === "gift-addr" ? "Copied" : "Copy Address"}
                          </button>
                        </div>
                      </SunnyReveal>
                    )}
                  </div>
                )}
              </section>
            )}

            {/* QR CHECK-IN PASS (PRO / DEMO) */}
            {parsed.showCheckin && (
              <section className="pb-10 px-6 text-center text-black">
                <SunnyReveal variant="up">
                  <div className="mx-auto max-w-[260px] rounded-[24px] bg-white/85 backdrop-blur-sm border border-black/20 p-5 shadow-xs space-y-3">
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-black">
                      Guest Check-In Pass
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowQrModal(true)}
                      className="mx-auto block w-36 h-36 rounded-xl bg-white p-2 border border-black/15 cursor-zoom-in"
                      title="Perbesar QR Code"
                    >
                      <Image
                        src={parsed.qrCodeUrl}
                        alt="QR Check-in"
                        width={144}
                        height={144}
                        unoptimized
                        className="w-full h-full object-contain"
                      />
                    </button>
                    <p className="text-[13px] font-bold text-black">{parsed.decodedGuest}</p>
                  </div>
                </SunnyReveal>
              </section>
            )}

            {/* CLOSING OVAL PORTRAIT + ROTATED CALLIGRAPHY + FOOTER */}
            <section className="pt-4 pb-16 px-7 text-center space-y-12 text-black">
              <div className="relative mx-auto w-[236px] sm:w-[258px] aspect-[3/4]">
                <SunnyReveal variant="fade" className="w-full h-full">
                  <div className="relative w-full h-full rounded-[150px] overflow-hidden border-[5px] border-double border-white shadow-md">
                    <Image
                      src={parsed.closingPhoto}
                      alt={`${parsed.groomNick} & ${parsed.brideNick}`}
                      fill
                      unoptimized
                      className="object-cover object-center"
                    />
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background:
                          "linear-gradient(180deg, rgba(255,255,255,0) 68%, rgba(255,255,255,0.96) 100%)",
                      }}
                    />
                  </div>
                </SunnyReveal>

                <SunnyReveal
                  variant="fade"
                  delay={120}
                  className="pointer-events-none absolute -right-4 sm:-right-5 -bottom-9 z-10 text-right"
                >
                  <p className="sunny-script text-[40px] sm:text-[46px] leading-[0.86] text-black -rotate-[22deg] drop-shadow-[0_2px_8px_rgba(255,255,255,0.9)]">
                    {parsed.groomNick} &amp;
                    <br />
                    {parsed.brideNick}
                  </p>
                </SunnyReveal>
              </div>

              <SunnyReveal variant="up" delay={90}>
                <p className="text-[13px] sm:text-[13.5px] leading-[1.68] text-black max-w-[310px] mx-auto pt-4">
                  Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i
                  berkenan hadir serta memberikan doa restu untuk hari bahagia kami.
                </p>
              </SunnyReveal>

              <div className="pt-2">
                <InvitationBrandFooter
                  branding={invitationData?.branding || null}
                  variant="wedding"
                />
              </div>
            </section>
          </div>
        </div>

        {/* ════════════════════════════════════════════════════════════════
            COVER LOCKSCREEN OVERLAY (FADES OUT WHEN OPENED)
            ════════════════════════════════════════════════════════════════ */}
        <section
          id="cover-section"
          className={`absolute inset-0 z-40 overflow-hidden transition-all duration-[1100ms] ease-out ${
            isOpened
              ? "opacity-0 scale-[1.07] pointer-events-none"
              : "opacity-100 scale-100 pointer-events-auto"
          }`}
        >
          <div className="absolute inset-0 sunny-ken-burns">
            <Image
              src={parsed.coverPhoto}
              alt={`The Wedding of ${parsed.groomNick} & ${parsed.brideNick}`}
              fill
              priority
              unoptimized
              className="object-cover object-center"
            />
          </div>

          <div
            className="pointer-events-none absolute inset-x-[-14%] bottom-[-18px] select-none opacity-45"
            aria-hidden="true"
          >
            <SunnyForegroundFlowersSvg layer="back" />
          </div>

          <div
            className="absolute inset-x-0 bottom-0 h-[56%] pointer-events-none"
            style={{
              background:
                "linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.62) 28%, rgba(255,255,255,0.88) 68%, rgba(255,255,255,0.96) 100%)",
            }}
          />

          <div className="relative z-10 h-full flex flex-col justify-end items-center text-center px-6 pb-11 sm:pb-12 text-black">
            <p className="text-[12px] font-medium tracking-[0.14em] uppercase text-black">
              The Wedding of
            </p>
            <h1 className="sunny-script mt-1 text-[clamp(44px,13.5vw,58px)] leading-[0.96] text-black">
              {parsed.groomNick} &amp; {parsed.brideNick}
            </h1>
            {parsed.akadDateStr && (
              <p className="mt-2 text-[12px] font-medium tracking-wide text-black">
                {parsed.akadDateStr}
              </p>
            )}

            <div className="mt-6 sm:mt-7 space-y-1">
              <p className="text-[11.5px] font-normal text-black">Dear,</p>
              <p className="text-[14.5px] font-semibold text-black">{parsed.decodedGuest}</p>
            </div>

            <button
              type="button"
              onClick={handleOpenInvitation}
              className={`mt-4 inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-[10px] text-[12px] font-bold tracking-[0.12em] uppercase ${BLACK_GLASS_BTN}`}
            >
              <MailOpen className="w-3.5 h-3.5" />
              OPEN INVITATION
            </button>
          </div>
        </section>

        {/* ─── FLOATING VINYL MUSIC DISC (BOTTOM-LEFT) ────────────────── */}
        {isOpened && parsed.musicUrl && (
          <button
            type="button"
            onClick={toggleAudio}
            aria-label={isPlaying ? "Pause Music" : "Play Music"}
            title={isPlaying ? "Jeda Musik" : "Putar Musik"}
            className={`fixed sm:absolute bottom-5 left-4 z-50 w-[44px] h-[44px] rounded-full flex items-center justify-center ${BLACK_GLASS_BTN}`}
          >
            <svg
              viewBox="0 0 40 40"
              className={`w-7 h-7 ${isPlaying ? "sunny-vinyl-spin" : "opacity-65"}`}
              fill="none"
            >
              <circle cx="20" cy="20" r="18" stroke="currentColor" strokeWidth="2" />
              <circle
                cx="20"
                cy="20"
                r="12"
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="4 3"
              />
              <circle cx="20" cy="20" r="4.5" fill="currentColor" />
            </svg>
          </button>
        )}

        {/* ─── FLOATING QUICK SCENE DOTS (RIGHT EDGE, DYNAMIC) ────────── */}
        {isOpened && (
          <div className="fixed sm:absolute right-2.5 top-1/2 -translate-y-1/2 z-30 flex flex-col gap-2">
            {keyframes.map((kf, idx) => (
              <button
                key={kf.id}
                type="button"
                onClick={() => jumpToScene(idx)}
                title={kf.label}
                aria-label={`Lompat ke ${kf.label}`}
                className={`rounded-full transition-all cursor-pointer ${
                  activeSceneIdx === idx
                    ? "w-2 h-5 bg-black shadow-xs"
                    : "w-1.5 h-1.5 bg-black/35 hover:bg-black/70"
                }`}
              />
            ))}
          </div>
        )}

        {/* Floating QR Quick Button (Bottom-Right when PRO) */}
        {isOpened && parsed.showCheckin && (
          <button
            type="button"
            onClick={() => setShowQrModal(true)}
            aria-label="Barcode Kehadiran"
            title="Barcode Kehadiran"
            className={`fixed sm:absolute bottom-5 right-4 z-50 w-10 h-10 rounded-full flex items-center justify-center ${BLACK_GLASS_BTN}`}
          >
            <QrCode className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* ─── GALLERY LIGHTBOX MODAL ──────────────────────────────────── */}
      {lightboxIdx !== null && parsed.gallery[lightboxIdx] && (
        <div
          data-sunny-modal="true"
          className="fixed inset-0 z-[100] bg-black/92 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            aria-label="Tutup galeri"
            className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {parsed.gallery.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx(
                    (lightboxIdx - 1 + parsed.gallery.length) % parsed.gallery.length
                  );
                }}
                aria-label="Foto sebelumnya"
                className="absolute left-3 sm:left-6 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx + 1) % parsed.gallery.length);
                }}
                aria-label="Foto berikutnya"
                className="absolute right-3 sm:right-6 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <div
            className="relative w-full max-w-[420px] aspect-[3/4] max-h-[80vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={parsed.gallery[lightboxIdx]}
              alt={`Foto ${lightboxIdx + 1}`}
              fill
              unoptimized
              className="object-contain rounded-xl"
            />
          </div>

          <span className="absolute bottom-6 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-white/15 text-white text-xs font-bold">
            {lightboxIdx + 1} / {parsed.gallery.length}
          </span>
        </div>
      )}

      {/* ─── QR CHECK-IN MODAL ───────────────────────────────────────── */}
      {showQrModal && (
        <div
          data-sunny-modal="true"
          className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-5"
          onClick={() => setShowQrModal(false)}
        >
          <div
            className="bg-white text-black rounded-3xl p-6 max-w-xs w-full text-center relative shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowQrModal(false)}
              aria-label="Tutup"
              className={`absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center ${BLACK_GLASS_BTN}`}
            >
              <X className="w-4 h-4" />
            </button>
            <div>
              <h3 className="text-base font-extrabold text-black">Barcode Kehadiran</h3>
              <p className="mt-1 text-xs text-black">
                Tunjukkan QR ini kepada penerima tamu saat tiba di lokasi acara.
              </p>
            </div>
            <div className="mx-auto w-48 h-48 rounded-2xl border border-slate-200 p-2.5 bg-white">
              <Image
                src={parsed.qrCodeUrl}
                alt="QR Check-in"
                width={192}
                height={192}
                unoptimized
                className="w-full h-full object-contain"
              />
            </div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-black">
              {parsed.decodedGuest}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
