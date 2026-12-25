"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronsUp,
  Copy,
  ExternalLink,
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

const DEMO_COMMENTS: CommentItem[] = [
  {
    id: 1,
    name: "Syifa & Bima",
    comment:
      "Selamat menempuh hidup baru untuk Vincent & Natasha! Semoga selalu dipenuhi kebahagiaan, kehangatan, dan cinta yang tumbuh setiap hari.",
    rsvp_status: "Hadir (2 Orang)",
    created_at: "1 hari yang lalu",
  },
  {
    id: 2,
    name: "Raka Pradipta",
    comment:
      "Happy wedding lovebirds! Tidak sabar merayakan hari spesial kalian berdua di taman yang indah.",
    rsvp_status: "Hadir (1 Orang)",
    created_at: "3 hari yang lalu",
  },
  {
    id: 3,
    name: "Tante Melani",
    comment:
      "Turut berbahagia untuk kalian berdua. Mohon maaf belum bisa hadir langsung, doa terbaik selalu menyertai langkah rumah tangga kalian.",
    rsvp_status: "Tidak Hadir",
    created_at: "5 hari yang lalu",
  },
];

const DEFAULT_STORY = [
  {
    year: "2021",
    title: "The Beginning",
    text: "Our story began like a quiet song—unexpected yet comforting. We met at just the right time, when life was still figuring itself out. What started as casual conversations turned into deep connections and a sense of home in each other's presence.",
  },
  {
    year: "2023",
    title: "Growing Love",
    text: "As time passed, we grew not just as individuals, but as a team. We celebrated wins, braved challenges, and found countless reasons to laugh along the way.",
  },
  {
    year: "2026",
    title: "A Promise for Forever",
    text: "Now, with joyful hearts and hopeful eyes, we're stepping into the next chapter. This wedding isn't just a celebration of a day—it's a celebration of a journey, a promise, and the love we're lucky enough to call our own.",
  },
];

const DEFAULT_GALLERY = [
  "/saferia_nature_couple.jpg",
  "/saferia_groom_portrait.jpg",
  "/saferia_bride_portrait.jpg",
  "/indo_prewed_couple_2_1785092595152.jpg",
  "/indo_prewed_events_1_1785093412537.jpg",
  "/indo_prewed_simple_1_1785092558852.jpg",
];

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

/** Bell curve opacity: peaks at 1 around `center`, fades cleanly between center±radius */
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

/** Reusable Sunny scroll-reveal matching .reanimate.fade / .up / .left / .right / .rotate */
function SunnyReveal({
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
      { threshold: 0.12, rootMargin: "0px 0px -36px 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const hiddenTransform =
    variant === "fade"
      ? "scale(0.84)"
      : variant === "rotate"
      ? "scale(0.6) rotate(-18deg)"
      : variant === "left"
      ? "translateX(-72px)"
      : variant === "right"
      ? "translateX(72px)"
      : "translateY(30px)";

  const duration =
    variant === "fade" ? "1.35s" : variant === "rotate" ? "1.3s" : "1.15s";

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: inView ? 1 : 0,
        transform: inView ? "none" : hiddenTransform,
        transition: `opacity ${duration} cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, transform ${duration} cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`,
        willChange: "opacity, transform",
      }}
    >
      {children}
    </div>
  );
}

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

/** Painterly multi-petal yellow chrysanthemum blossom (reused across bouquets, wreaths & meadow) */
function ChrysanthemumBloom({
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
      {/* Soft shadow halo */}
      <circle r={r * 0.96} fill="#9A7210" opacity="0.16" />
      {/* Outer petals */}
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
      {/* Mid petals */}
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
      {/* Warm golden core */}
      <circle r={r * 0.24} fill="#D49212" />
      <circle r={r * 0.14} fill="#F9DF6D" opacity="0.85" />
    </g>
  );
}

/** Lush botanical yellow chrysanthemum bouquet (RSVP top-right & Wedding Gift left) */
function SunnyFloralBouquet({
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
      {/* Slender green stems */}
      <g stroke="#5F7E3D" strokeLinecap="round">
        <path d="M132 346 C128 265 118 190 92 92" strokeWidth="4.2" />
        <path d="M134 346 C134 260 138 175 142 66" strokeWidth="4.6" />
        <path d="M136 346 C144 260 165 185 196 112" strokeWidth="4" />
        <path d="M130 344 C112 260 88 205 62 146" strokeWidth="3.5" />
        <path d="M138 344 C156 270 184 218 206 168" strokeWidth="3.4" />
      </g>

      {/* Botanical foliage leaves */}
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

      {/* Tied ribbon for Gift bouquet */}
      {variant === "gift" && (
        <g>
          <path
            d="M114 288 C126 294 142 294 154 288"
            stroke="#8B735B"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M128 292 C116 306 108 320 102 332"
            stroke="#8B735B"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M139 292 C148 308 156 322 162 334"
            stroke="#8B735B"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* Layered yellow chrysanthemum blooms */}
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
}

/** Crescent yellow chrysanthemum wreath framing top & bottom of the Love Story arch */
function SunnyFloralWreath({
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
      {/* Curved green vine + leaves */}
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

      {/* Crescent blooms from left edge -> center -> right edge */}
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
}

/** Foreground depth-of-field sunlit golden wildflower meadow strips (swaying + scroll parallax) */
function SunnyForegroundFlowers({
  layer,
  style,
}: {
  layer: "back" | "front";
  style?: React.CSSProperties;
}) {
  const isFront = layer === "front";
  return (
    <div
      className="pointer-events-none absolute inset-x-[-14%] bottom-[-18px] select-none"
      style={{
        ...style,
        willChange: "transform, opacity",
      }}
      aria-hidden="true"
    >
      <div className={isFront ? "sunny-sway-right" : "sunny-sway-left"}>
        <svg
          viewBox="0 0 560 190"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-auto block"
          style={{
            filter: isFront ? "blur(1.4px)" : "blur(0.4px)",
          }}
        >
          {/* Meadow grass blades & stems */}
          <g stroke={isFront ? "#4E6E2E" : "#5F8339"} strokeLinecap="round" opacity={isFront ? 0.85 : 0.78}>
            {[
              26, 62, 102, 144, 190, 236, 282, 326, 370, 414, 460, 502, 536,
            ].map((x, idx) => (
              <path
                key={x}
                d={`M${x} 195 Q${x + (idx % 2 === 0 ? -12 : 14)} 130 ${
                  x + (idx % 3 === 0 ? 10 : -8)
                } ${isFront ? 70 + (idx % 4) * 16 : 92 + (idx % 3) * 18}`}
                strokeWidth={isFront ? 5 : 3.5}
              />
            ))}
          </g>

          {/* Soft golden sunlight bokeh behind blossoms */}
          <g opacity={isFront ? 0.34 : 0.22}>
            <circle cx="70" cy="128" r="34" fill="#FDE047" />
            <circle cx="215" cy="142" r="42" fill="#FACC15" />
            <circle cx="385" cy="134" r="38" fill="#FDE047" />
            <circle cx="505" cy="122" r="36" fill="#FACC15" />
          </g>

          {/* Blooming meadow flowers */}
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
    </div>
  );
}

/** Silver-wave ATM style gift card matching Sunny's Wedding Gift drawer */
function SunnyBankCard({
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
      className="relative overflow-hidden rounded-[28px] p-6 text-left text-[#323232]"
      style={{
        background:
          "linear-gradient(135deg, #ECEAE4 0%, #D9D6CE 38%, #F4F2ED 68%, #C8C4BA 100%)",
        boxShadow: "0 0 12px rgba(0,0,0,0.22)",
      }}
    >
      {/* Subtle silver wave sheen */}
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
          {/* Metallic ATM chip icon */}
          <div className="w-10 h-7 rounded-md border border-[#9E9788] bg-gradient-to-br from-[#EFECE4] via-[#CFC9BC] to-[#B7B0A0] grid grid-cols-3 gap-[1px] p-1 opacity-90">
            <span className="border border-[#8E8778]/50 rounded-[1px]" />
            <span className="border border-[#8E8778]/50 rounded-[1px]" />
            <span className="border border-[#8E8778]/50 rounded-[1px]" />
          </div>
          <span className="text-sm font-extrabold tracking-wider uppercase text-[#47403D]">
            {bankName}
          </span>
        </div>

        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[20px] font-semibold tracking-wider tabular-nums text-[#323232] truncate">
              {accountNumber}
            </p>
            {recipientName && (
              <p className="text-[14px] font-medium text-[#323232]/85 mt-0.5 truncate">
                {recipientName}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onCopy}
            className="px-3.5 py-1.5 rounded-[6px] bg-[#B1B1B1]/85 hover:bg-[#9E9E9E] text-[#323232] text-[12px] font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Wedding9View({ invitationData, guestName, themeId }: Props) {
  const isCustomInvitation = Boolean(invitationData?.id);
  const resolvedThemeId = themeId || invitationData?.id || "wedding-9";

  // Parse wedding structured data from notes/weddingData
  const parsed = useMemo(() => {
    const rawNotes = invitationData?.weddingData
      ? invitationData.weddingData
      : safeJsonParse(invitationData?.notes, null);
    const w = rawNotes && typeof rawNotes === "object" ? rawNotes : {};

    const groomFull =
      w.groomFullName?.trim() ||
      invitationData?.groom_name?.trim() ||
      "Vincent Raphael";
    const groomNick =
      w.groomNickName?.trim() ||
      groomFull.split(" ")[0] ||
      "Vincent";
    const groomParents =
      w.groomParents?.trim() ||
      "Bapak Hendra Raphael & Ibu Clara Wijaya";
    const groomIg = (w.groomInstagram || w.groomIg || "vincent")
      .replace(/^@/, "")
      .trim();

    const brideFull =
      w.brideFullName?.trim() ||
      invitationData?.bride_name?.trim() ||
      "Natasha Aurelia";
    const brideNick =
      w.brideNickName?.trim() ||
      brideFull.split(" ")[0] ||
      "Natasha";
    const brideParents =
      w.brideParents?.trim() ||
      "Bapak Daniel Aurelia & Ibu Veronica Tan";
    const brideIg = (w.brideInstagram || w.brideIg || "natasha")
      .replace(/^@/, "")
      .trim();

    const rawAkadDate =
      w.akadDate || invitationData?.event_date || "2026-08-22";
    const akadDateStr = safeFormatIndonesianDate(
      rawAkadDate,
      "Sabtu, 22 Agustus 2026"
    );
    const akadTime =
      w.akadTime?.trim() || invitationData?.event_time?.trim() || "13.00 - 14.00 WIB";
    const akadPlace =
      w.akadLocation?.trim() ||
      invitationData?.event_location?.trim() ||
      "Plaza Rafaela Garden";
    const akadAddress =
      w.akadAddress?.trim() ||
      "Jl. Suryalaya Indah No. 28, Buah Batu, Bandung";
    const akadMaps =
      w.akadMaps?.trim() ||
      invitationData?.maps_link?.trim() ||
      `https://maps.google.com/?q=${encodeURIComponent(`${akadPlace} ${akadAddress}`)}`;

    const rawResepsiDate = w.resepsiDate || rawAkadDate;
    const resepsiDateStr = safeFormatIndonesianDate(
      rawResepsiDate,
      akadDateStr
    );
    const resepsiTime = w.resepsiTime?.trim() || "14.00 - 17.00 WIB";
    const resepsiPlace = w.resepsiLocation?.trim() || akadPlace;
    const resepsiAddress = w.resepsiAddress?.trim() || akadAddress;
    const resepsiMaps =
      w.resepsiMaps?.trim() ||
      `https://maps.google.com/?q=${encodeURIComponent(`${resepsiPlace} ${resepsiAddress}`)}`;

    const liveStreamUrl =
      w.liveStreamingUrl?.trim() ||
      w.livestreamLink?.trim() ||
      (isCustomInvitation ? "" : "https://youtube.com");

    const quoteText =
      w.quote?.trim() ||
      '"So they are no longer two, but one flesh. Therefore what God has joined together, let no one separate."';
    const quoteSource = w.quoteSource?.trim() || "Matthew 19:6";

    const closingQuoteText =
      w.closingQuote?.trim() ||
      '"You know you\'re in love when you can\'t fall asleep because reality is finally better than your dreams."';
    const closingQuoteSource = w.closingQuoteSource?.trim() || "Dr. Seuss";

    // Photos (supports customer uploads from Wedding formulir!)
    const coverPhoto =
      w.photoHero?.trim() ||
      invitationData?.child_photo_url?.trim() ||
      "/indo_prewed_simple_1_1785092558852.jpg";
    const stageCouplePhoto =
      w.photoCouple?.trim() ||
      w.photoHero?.trim() ||
      "/saferia_nature_couple.jpg";
    const groomPhoto =
      w.photoGroom?.trim() || "/saferia_groom_portrait.jpg";
    const bridePhoto =
      w.photoBride?.trim() || "/saferia_bride_portrait.jpg";
    const storyPhoto =
      w.photoStory?.trim() || "/indo_prewed_peakoflove_1_1785094159557.jpg";
    const closingPhoto =
      w.photoClosing?.trim() || "/indo_prewed_couple_2_1785092595152.jpg";

    // Love story (strictly hide on custom invitation if customer left it empty!)
    let storyItems: Array<{ year?: string; title: string; text: string }> = [];
    if (Array.isArray(w.loveStory)) {
      storyItems = w.loveStory
        .map((s: any) => ({
          year: String(s?.year || "").trim(),
          title: String(s?.title || "").trim(),
          text: String(s?.story || s?.text || "").trim(),
        }))
        .filter((s: any) => s.title || s.text);
    } else if (!isCustomInvitation) {
      storyItems = DEFAULT_STORY;
    }

    // Gallery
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

    // Video
    const ytId = parseYoutubeEmbedId(
      w.videoUrl || invitationData?.video_link || (isCustomInvitation ? "" : "https://www.youtube.com/watch?v=ZbZSe6N_BXs")
    );

    // Bank accounts & physical gift address
    let bankAccounts: Array<{
      bankName: string;
      accountNumber: string;
      recipientName: string;
    }> = [];
    if (invitationData?.bank_account) {
      const parsedBank = safeJsonParse(invitationData.bank_account, null);
      if (Array.isArray(parsedBank)) {
        bankAccounts = filterValidBankAccounts(parsedBank).map((acc: any) => ({
          bankName: String(acc.bankName || acc.bank || "Bank").trim(),
          accountNumber: String(acc.accountNumber || acc.account || "").trim(),
          recipientName: String(
            acc.recipientName || acc.accountHolder || acc.accountName || acc.name || ""
          ).trim(),
        }));
      }
    } else if (!isCustomInvitation) {
      bankAccounts = [
        { bankName: "BCA", accountNumber: "1234567890", recipientName: groomFull },
        { bankName: "Mandiri", accountNumber: "1300098765432", recipientName: brideFull },
      ];
    }

    const giftAddress =
      invitationData?.gift_address?.trim() ||
      w.giftAddress?.trim() ||
      (isCustomInvitation ? "" : "Jl. Arcadia Raya No. 9, Bandung 40288");

    const showGift = bankAccounts.length > 0 || Boolean(giftAddress);
    const showCheckin = !isCustomInvitation || Boolean(invitationData?.is_pro);

    const musicUrl = parseWeddingAudioUrl(
      invitationData?.music ||
        invitationData?.music_url ||
        "https://drive.google.com/file/d/1EuOb9geiZmSm67HnGW-akSFCN3dBnl7I/view?usp=drive_link"
    );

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
      rawAkadDate,
      akadDateStr,
      akadTime,
      akadPlace,
      akadAddress,
      akadMaps,
      resepsiDateStr,
      resepsiTime,
      resepsiPlace,
      resepsiAddress,
      resepsiMaps,
      liveStreamUrl,
      quoteText,
      quoteSource,
      closingQuoteText,
      closingQuoteSource,
      coverPhoto,
      stageCouplePhoto,
      groomPhoto,
      bridePhoto,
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

  // ─── UI & Scroll Choreography State ─────────────────────────────────────────
  const [showPreloader, setShowPreloader] = useState(true);
  const [isOpened, setIsOpened] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0); // 0..6 across scenes 1..7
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

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  // Brief preloader pulse
  useEffect(() => {
    const t = setTimeout(() => setShowPreloader(false), 900);
    return () => clearTimeout(t);
  }, []);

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

  // Countdown timer
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  useEffect(() => {
    const dt = parseLocalDate(parsed.rawAkadDate);
    let targetMs = dt ? dt.getTime() : Date.now() + 30 * 86400000;
    if (dt && parsed.akadTime) {
      const m = parsed.akadTime.match(/(\d{1,2})[:.](\d{2})/);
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
  }, [parsed.rawAkadDate, parsed.akadTime]);

  // Continuous 60fps scroll progress tracker driving the #stage parallax choreography
  useEffect(() => {
    if (!isOpened) return;
    const scroller = scrollContainerRef.current;
    if (!scroller) return;

    let rafId = 0;
    const handleScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const vh = scroller.clientHeight || window.innerHeight || 800;
        const p = clamp(scroller.scrollTop / vh, 0, 6);
        setScrollProgress(p);
      });
    };

    handleScroll();
    scroller.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      scroller.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [isOpened]);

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

  const jumpToScene = (idx: number) => {
    const scroller = scrollContainerRef.current;
    if (!scroller) return;
    const vh = scroller.clientHeight || window.innerHeight || 800;
    scroller.scrollTo({ top: idx * vh, behavior: "smooth" });
  };

  const handleCopy = (key: string, text: string) => {
    if (!text) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2200);
  };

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
            invitation_id: resolvedThemeId,
            name: cleanName,
            rsvp_status: statusLabel,
            comment: cleanMsg,
          }),
        });
        if (res.ok) {
          const saved = await res.json().catch(() => null);
          setComments((prev) => [
            {
              id: saved?.id || Date.now(),
              name: cleanName,
              rsvp_status: statusLabel,
              comment: cleanMsg,
              created_at: new Date().toISOString(),
            },
            ...prev,
          ]);
          setRsvpMessage("");
          setRsvpFeedback("Thank you! Your RSVP & wishes have been recorded.");
        } else {
          setRsvpFeedback("Failed to submit wishes. Please try again.");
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
        setRsvpFeedback("Thank you for your warm wishes!");
      }
    } catch {
      setRsvpFeedback("Connection error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ─── Compute Continuous Scroll-Motion Interpolation Values (p in 0..6) ──────
  const p = scrollProgress;

  // Scene opacities (0=Verse, 1=Groom, 2=Bride, 3=Events, 4=Dresscode, 5=Closing Quote, 6=Editorial)
  const verseOpacity = sceneBell(p, 0, 0.65);
  const groomOpacity = sceneBell(p, 1, 0.62);
  const brideOpacity = sceneBell(p, 2, 0.62);
  const eventsOpacity = sceneBell(p, 3, 0.62);
  const dresscodeOpacity = sceneBell(p, 4, 0.62);
  const quote2Opacity = sceneBell(p, 5, 0.65);

  // Camera zoom & pan choreography across scenes
  let stageScale = 1.03;
  let stagePanX = 0;
  let stagePanY = 0;
  let fgScale = 1.02;
  let fgShiftX = 0;
  let fgShiftY = 0;

  if (p <= 1) {
    // Scene 0 -> 1: Zoom in & pan left onto Groom; foreground flowers rush outward
    const t = smoothstep(0, 1, p);
    stageScale = lerp(1.03, 1.18, t);
    stagePanX = lerp(0, -16, t);
    stagePanY = lerp(0, -8, t);
    fgScale = lerp(1.02, 1.62, t);
    fgShiftX = lerp(0, -34, t);
    fgShiftY = lerp(0, 26, t);
  } else if (p <= 2) {
    // Scene 1 -> 2: Smooth horizontal pan right from Groom to Bride
    const t = smoothstep(1, 2, p);
    stageScale = lerp(1.18, 1.2, t);
    stagePanX = lerp(-16, 16, t);
    stagePanY = lerp(-8, -6, t);
    fgScale = lerp(1.62, 1.56, t);
    fgShiftX = lerp(-34, 34, t);
    fgShiftY = lerp(26, 22, t);
  } else if (p <= 3) {
    // Scene 2 -> 3: Pull back into misty white cloud Events stage
    const t = smoothstep(2, 3, p);
    stageScale = lerp(1.2, 1.06, t);
    stagePanX = lerp(16, -8, t);
    stagePanY = lerp(-6, 0, t);
    fgScale = lerp(1.56, 1.12, t);
    fgShiftX = lerp(34, 0, t);
    fgShiftY = lerp(22, 6, t);
  } else if (p <= 4) {
    // Scene 3 -> 4: Gentle drift across Dresscode cloud
    const t = smoothstep(3, 4, p);
    stageScale = lerp(1.06, 1.04, t);
    stagePanX = lerp(-8, 4, t);
    fgScale = lerp(1.12, 1.06, t);
    fgShiftX = lerp(0, -10, t);
    fgShiftY = lerp(6, 4, t);
  } else if (p <= 5) {
    // Scene 4 -> 5: Clear mist back to wide sunlit couple meadow
    const t = smoothstep(4, 5, p);
    stageScale = lerp(1.04, 1.03, t);
    stagePanX = lerp(4, 0, t);
    fgScale = lerp(1.06, 1.02, t);
    fgShiftX = lerp(-10, 0, t);
    fgShiftY = lerp(4, 0, t);
  } else {
    // Scene 5 -> 6: Settle smoothly as bright white-washed backdrop behind Section 7
    const t = smoothstep(5, 6, p);
    stageScale = lerp(1.03, 1.08, t);
    fgScale = lerp(1.02, 1.22, t);
    fgShiftY = lerp(0, 32, t);
  }

  // Crossfade opacities for the 3 scenic photo layers
  const groomPhotoOpacity = smoothstep(0.25, 0.85, p) * (1 - smoothstep(1.25, 1.85, p));
  const bridePhotoOpacity = smoothstep(1.25, 1.85, p) * (1 - smoothstep(2.25, 2.85, p));

  // Misty white cloud wash (strong on Events [3], Dresscode [4], and Editorial [6])
  const cloudEventsDress = smoothstep(2.35, 2.95, p) * (1 - smoothstep(4.2, 4.9, p));
  const cloudEditorial = smoothstep(5.3, 5.95, p);
  const cloudWashOpacity = Math.max(cloudEventsDress * 0.78, cloudEditorial * 0.82);

  // Bottom white gradient behind Groom/Bride names
  const bottomGradientOpacity = Math.max(groomOpacity, brideOpacity) * 0.88;

  // Hide swipe-up prompt once inside Section 7
  const swipePromptOpacity = 1 - smoothstep(5.2, 5.7, p);
  const activeSceneIdx = Math.round(clamp(p, 0, 6));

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
        .sunny-scroll-hidden::-webkit-scrollbar {
          display: none;
        }
        .sunny-scroll-hidden {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>

      {parsed.musicUrl && (
        <audio ref={audioRef} src={parsed.musicUrl} loop preload="none" />
      )}

      {/* Preloader Overlay */}
      <div
        className={`fixed inset-0 z-[90] flex flex-col items-center justify-center bg-black/70 backdrop-blur-[5px] transition-opacity duration-500 ${
          showPreloader ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      >
        <span className="sunny-script sunny-preloader-pulse text-6xl text-white tracking-tight">
          {parsed.groomNick.charAt(0)}&amp;{parsed.brideNick.charAt(0)}
        </span>
      </div>

      {/* ════════════════════════════════════════════════════════════════
          CENTERED MOBILE STAGE CONTAINER (440px MAX ON DESKTOP)
          ════════════════════════════════════════════════════════════════ */}
      <div className="relative mx-auto w-full max-w-[440px] h-[100dvh] bg-[#F4F1EC] overflow-hidden shadow-[0_0_80px_rgba(0,0,0,0.65)]">
        {/* ─── LAYER 1: FIXED PARALLAX STAGE (#stage) ──────────────────── */}
        <div
          id="stage"
          className="absolute inset-0 z-10 overflow-hidden pointer-events-none bg-[#DCEAF7]"
        >
          {/* Base Scenic Meadow & Couple Layer */}
          <div
            className="absolute inset-[-10%] will-change-transform"
            style={{
              transform: `translate3d(${stagePanX}px, ${stagePanY}px, 0) scale(${stageScale})`,
            }}
          >
            {/* Wide Sunny Couple Photo (Scene 0, 3, 4, 5, 6) */}
            <Image
              src={parsed.stageCouplePhoto}
              alt={`${parsed.groomNick} & ${parsed.brideNick}`}
              fill
              priority
              sizes="480px"
              className="object-cover object-center"
            />

            {/* Groom Zoom/Pan Crossfade Layer (Scene 1) */}
            <div
              className="absolute inset-0 transition-opacity duration-200"
              style={{ opacity: groomPhotoOpacity }}
            >
              <Image
                src={parsed.groomPhoto}
                alt={parsed.groomFull}
                fill
                sizes="480px"
                className="object-cover object-top"
              />
            </div>

            {/* Bride Zoom/Pan Crossfade Layer (Scene 2) */}
            <div
              className="absolute inset-0 transition-opacity duration-200"
              style={{ opacity: bridePhotoOpacity }}
            >
              <Image
                src={parsed.bridePhoto}
                alt={parsed.brideFull}
                fill
                sizes="480px"
                className="object-cover object-top"
              />
            </div>

            {/* Subtle sunny golden glow wash */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(168,215,255,0.22) 0%, rgba(255,255,255,0) 36%, rgba(255,232,140,0.12) 100%)",
              }}
            />
          </div>

          {/* Misty White Cloud Wash (Events, Dresscode, Editorial backdrop) */}
          <div
            className="absolute inset-0"
            style={{
              opacity: cloudWashOpacity,
              background:
                "linear-gradient(180deg, rgba(255,255,255,0.88) 0%, rgba(255,255,255,0.84) 48%, rgba(255,255,255,0.92) 100%)",
            }}
          />

          {/* Soft Top Cloud Mist for Quotes (Scene 0 & Scene 5) */}
          <div
            className="absolute inset-x-0 top-0 h-[46%]"
            style={{
              opacity: Math.max(verseOpacity, quote2Opacity) * 0.92,
              background:
                "linear-gradient(180deg, rgba(255,255,255,0.86) 0%, rgba(255,255,255,0.62) 45%, rgba(255,255,255,0) 100%)",
            }}
          />

          {/* Foreground Depth-of-Field Swaying Golden Wildflowers (Back & Front Planes) */}
          <SunnyForegroundFlowers
            layer="back"
            style={{
              opacity: 1 - cloudEditorial * 0.65,
              transform: `translate3d(${fgShiftX * 0.55}px, ${fgShiftY * 0.55}px, 0) scale(${lerp(
                1,
                fgScale,
                0.55
              )})`,
            }}
          />
          <SunnyForegroundFlowers
            layer="front"
            style={{
              opacity: 1 - cloudEditorial * 0.78,
              transform: `translate3d(${fgShiftX}px, ${fgShiftY}px, 0) scale(${fgScale})`,
            }}
          />

          {/* Bottom White Mist Gradient behind Groom & Bride Typography */}
          <div
            className="absolute inset-x-0 bottom-0 h-[56%]"
            style={{
              opacity: bottomGradientOpacity,
              background:
                "linear-gradient(359deg, rgba(255,255,255,0.96) 0%, rgba(255,255,255,0.72) 52%, rgba(255,255,255,0) 92%)",
            }}
          />
        </div>

        {/* ─── LAYER 1B: INTERACTIVE STAGE TEXT OVERLAYS (z-30, CLICK-THROUGH EXCEPT BUTTONS) */}
        {isOpened && p < 5.45 && (
          <div className="absolute inset-0 z-30 pointer-events-none overflow-hidden">
            {/* ─── SCENE 0 OVERLAY: OPENING VERSE ────────────────────── */}
            <div
              className="absolute inset-x-0 top-0 pt-14 px-8 text-center"
              style={{
                opacity: verseOpacity,
                transform: `translate3d(0, ${(p - 0) * -28}px, 0)`,
              }}
            >
              <p className="text-[13.5px] leading-[1.65] text-[#47403D] font-normal max-w-[310px] mx-auto">
                {parsed.quoteText}
              </p>
              <p className="mt-2.5 text-[13px] font-bold tracking-wide text-[#47403D]">
                {parsed.quoteSource}
              </p>
            </div>

            {/* ─── SCENE 1 OVERLAY: GROOM PROFILE ────────────────────── */}
            <div
              className="absolute inset-x-0 bottom-14 px-7 text-center"
              style={{
                opacity: groomOpacity,
                transform: `translate3d(0, ${(1 - p) * 32}px, 0)`,
              }}
            >
              <h2 className="sunny-script text-[64px] leading-[0.88] text-[#47403D] drop-shadow-[0_2px_10px_rgba(255,255,255,0.85)]">
                {parsed.groomNick}
              </h2>
              <p className="mt-2 text-[16px] font-bold text-[#47403D]">{parsed.groomFull}</p>
              <p className="mt-1.5 text-[13px] leading-[1.45] text-[#47403D]/90">
                Putra dari
                <br />
                {parsed.groomParents}
              </p>
              {parsed.groomIg && (
                <a
                  href={`https://instagram.com/${encodeURIComponent(parsed.groomIg)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`mt-3.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[8px] border border-[#47403D] bg-white/60 hover:bg-white/90 backdrop-blur-xs text-[12px] font-semibold text-[#47403D] transition-colors ${
                    groomOpacity > 0.5 ? "pointer-events-auto" : "pointer-events-none"
                  }`}
                >
                  <InstagramIcon className="w-3.5 h-3.5" />
                  {parsed.groomIg}
                </a>
              )}
            </div>

            {/* ─── SCENE 2 OVERLAY: BRIDE PROFILE ────────────────────── */}
            <div
              className="absolute inset-x-0 bottom-14 px-7 text-center"
              style={{
                opacity: brideOpacity,
                transform: `translate3d(0, ${(2 - p) * 32}px, 0)`,
              }}
            >
              <h2 className="sunny-script text-[64px] leading-[0.88] text-[#47403D] drop-shadow-[0_2px_10px_rgba(255,255,255,0.85)]">
                {parsed.brideNick}
              </h2>
              <p className="mt-2 text-[16px] font-bold text-[#47403D]">{parsed.brideFull}</p>
              <p className="mt-1.5 text-[13px] leading-[1.45] text-[#47403D]/90">
                Putri dari
                <br />
                {parsed.brideParents}
              </p>
              {parsed.brideIg && (
                <a
                  href={`https://instagram.com/${encodeURIComponent(parsed.brideIg)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`mt-3.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[8px] border border-[#47403D] bg-white/60 hover:bg-white/90 backdrop-blur-xs text-[12px] font-semibold text-[#47403D] transition-colors ${
                    brideOpacity > 0.5 ? "pointer-events-auto" : "pointer-events-none"
                  }`}
                >
                  <InstagramIcon className="w-3.5 h-3.5" />
                  {parsed.brideIg}
                </a>
              )}
            </div>

            {/* ─── SCENE 3 OVERLAY: EVENTS & LIVE STREAMING ──────────── */}
            <div
              className="absolute inset-0 flex flex-col justify-center px-7 gap-7"
              style={{
                opacity: eventsOpacity,
                transform: `translate3d(0, ${(3 - p) * 30}px, 0)`,
              }}
            >
              {/* Holy Matrimony / Akad (Left-aligned) */}
              <div className="text-left pr-8">
                <h2 className="sunny-script text-[44px] leading-[0.95] text-[#735D53]">
                  Akad Nikah
                </h2>
                <p className="mt-1.5 text-[13px] font-bold text-[#47403D]">
                  {parsed.akadDateStr}
                </p>
                <p className="text-[12.5px] text-[#47403D]/85">{parsed.akadTime}</p>
                <p className="mt-1.5 text-[13px] font-bold text-[#47403D]">{parsed.akadPlace}</p>
                <p className="text-[12px] leading-[1.45] text-[#47403D]/80">{parsed.akadAddress}</p>
                <a
                  href={parsed.akadMaps}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`mt-2.5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] bg-[#735D53] hover:bg-[#5E4B42] text-white text-[11.5px] font-bold transition-colors shadow-xs ${
                    eventsOpacity > 0.5 ? "pointer-events-auto" : "pointer-events-none"
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  Google Maps
                </a>
              </div>

              {/* Reception / Resepsi (Right-aligned) */}
              <div className="text-right pl-8">
                <h2 className="sunny-script text-[44px] leading-[0.95] text-[#735D53]">
                  Resepsi
                </h2>
                <p className="mt-1.5 text-[13px] font-bold text-[#47403D]">
                  {parsed.resepsiDateStr}
                </p>
                <p className="text-[12.5px] text-[#47403D]/85">{parsed.resepsiTime}</p>
                <p className="mt-1.5 text-[13px] font-bold text-[#47403D]">{parsed.resepsiPlace}</p>
                <p className="text-[12px] leading-[1.45] text-[#47403D]/80">
                  {parsed.resepsiAddress}
                </p>
                <a
                  href={parsed.resepsiMaps}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`mt-2.5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[6px] bg-[#735D53] hover:bg-[#5E4B42] text-white text-[11.5px] font-bold transition-colors shadow-xs ${
                    eventsOpacity > 0.5 ? "pointer-events-auto" : "pointer-events-none"
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  Google Maps
                </a>
              </div>

              {/* Live Streaming (Centered) */}
              {parsed.liveStreamUrl && (
                <div className="text-center pt-1">
                  <p className="text-[12px] leading-[1.5] text-[#47403D]/85 max-w-[270px] mx-auto">
                    Bagi tamu yang berhalangan hadir langsung, dapat menyaksikan siaran acara
                    melalui tautan berikut.
                  </p>
                  <a
                    href={parsed.liveStreamUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`mt-2.5 inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-[6px] bg-[#735D53] hover:bg-[#5E4B42] text-white text-[11.5px] font-bold transition-colors shadow-xs ${
                      eventsOpacity > 0.5 ? "pointer-events-auto" : "pointer-events-none"
                    }`}
                  >
                    <Video className="w-3.5 h-3.5" />
                    Live Streaming
                  </a>
                </div>
              )}
            </div>

            {/* ─── SCENE 4 OVERLAY: DRESSCODE SWATCHES ───────────────── */}
            <div
              className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center"
              style={{
                opacity: dresscodeOpacity,
                transform: `translate3d(0, ${(4 - p) * 30}px, 0)`,
              }}
            >
              <h2 className="sunny-script text-[54px] leading-[0.95] text-[#735D53]">Dresscode</h2>
              <p className="mt-3 text-[13.5px] leading-[1.6] text-[#47403D] max-w-[260px]">
                Merupakan kebahagiaan bagi kami apabila Anda berkenan mengenakan busana bernuansa
                hangat berikut:
              </p>
              <div className="mt-6 flex items-center justify-center">
                <span
                  className="w-[52px] h-[52px] rounded-full bg-[#AD9078] -mx-1.5"
                  style={{ boxShadow: "0 0 20px -5px rgba(0,0,0,0.48)" }}
                  title="Warm Taupe"
                />
                <span
                  className="w-[52px] h-[52px] rounded-full bg-[#FFFFFF] -mx-1.5"
                  style={{ boxShadow: "0 0 20px -5px rgba(0,0,0,0.42)" }}
                  title="Pure Ivory White"
                />
              </div>
              <p className="mt-3 text-[11.5px] font-semibold tracking-wider uppercase text-[#735D53]">
                Warm Earth Tone &amp; White
              </p>
            </div>

            {/* ─── SCENE 5 OVERLAY: ROMANTIC QUOTE ───────────────────── */}
            <div
              className="absolute inset-x-0 top-0 pt-14 px-8 text-center"
              style={{
                opacity: quote2Opacity,
                transform: `translate3d(0, ${(5 - p) * 28}px, 0)`,
              }}
            >
              <p className="text-[13.5px] leading-[1.65] text-[#47403D] max-w-[300px] mx-auto">
                {parsed.closingQuoteText}
              </p>
              <p className="mt-2.5 text-[13px] font-bold tracking-wide text-[#47403D]">
                — {parsed.closingQuoteSource}
              </p>
            </div>

            {/* Swipe-Up Indicator (Visible across scenes 0..5) */}
            {swipePromptOpacity > 0.02 && (
              <div
                className="absolute inset-x-0 bottom-4 flex flex-col items-center justify-center gap-0.5 pointer-events-none"
                style={{ opacity: swipePromptOpacity }}
              >
                <ChevronsUp className="w-4 h-4 text-[#47403D] sunny-swipe-bounce" />
                <span className="text-[10.5px] font-semibold tracking-wide text-[#47403D]">
                  Swipe up
                </span>
              </div>
            )}
          </div>
        )}

        {/* ─── LAYER 2: SCROLL-SNAP TRACK + SECTION 7 EDITORIAL STACK ─── */}
        <div
          ref={scrollContainerRef}
          className={`relative z-20 w-full h-[100dvh] sunny-scroll-hidden ${
            isOpened
              ? "overflow-y-auto snap-y snap-mandatory"
              : "overflow-hidden"
          }`}
          style={{ scrollBehavior: "smooth" }}
        >
          {/* 6 Scroll-Snap Scene Triggers driving #stage choreography */}
          {[0, 1, 2, 3, 4, 5].map((sceneIdx) => (
            <div
              key={sceneIdx}
              id={`sunny-scene-${sceneIdx}`}
              className="w-full h-[100dvh] snap-start snap-always pointer-events-none"
              aria-hidden="true"
            />
          ))}

          {/* ════════════════════════════════════════════════════════════
              SECTION 7: EDITORIAL CONTENT STACK (COUNTDOWN -> FOOTER)
              ════════════════════════════════════════════════════════════ */}
          <div
            id="sunny-editorial"
            className="relative w-full min-h-[100dvh] snap-start select-text"
          >
            {/* 7a. COUNTDOWN & SAVE THE DATE */}
            <section className="pt-14 pb-12 px-6 text-center">
              <SunnyReveal variant="fade">
                <div className="grid grid-cols-4 gap-2 max-w-[260px] mx-auto text-[#47403D]">
                  {[
                    { val: timeLeft.days, label: "Days" },
                    { val: timeLeft.hours, label: "Hours" },
                    { val: timeLeft.minutes, label: "Minutes" },
                    { val: timeLeft.seconds, label: "Seconds" },
                  ].map((item) => (
                    <div key={item.label} className="flex flex-col items-center">
                      <span className="text-[30px] sm:text-[32px] font-bold leading-none tabular-nums">
                        {String(item.val).padStart(2, "0")}
                      </span>
                      <span className="mt-1.5 text-[12px] font-normal text-[#47403D]/85">
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>
              </SunnyReveal>

              <SunnyReveal variant="up" delay={120}>
                <button
                  type="button"
                  onClick={() =>
                    downloadWeddingIcs({
                      title: `The Wedding of ${parsed.groomNick} & ${parsed.brideNick}`,
                      location: `${parsed.akadPlace}, ${parsed.akadAddress}`,
                      dateStr: parsed.rawAkadDate,
                      timeStr: parsed.akadTime,
                      filename: `wedding-${parsed.groomNick}-${parsed.brideNick}`,
                    })
                  }
                  className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-[20px] bg-[#735D53] hover:bg-[#5F4C43] text-white text-[12px] font-bold tracking-wider uppercase transition-all active:scale-[0.98] cursor-pointer shadow-xs"
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  SAVE THE DATE
                </button>
              </SunnyReveal>
            </section>

            {/* 7b. RSVP & WISHES */}
            <section className="relative pt-14 pb-12 px-5 overflow-hidden">
              {/* Tilted Yellow Chrysanthemum Bouquet at Top-Right */}
              <SunnyReveal
                variant="right"
                className="pointer-events-none absolute -right-12 -top-4 w-[210px] opacity-95"
              >
                <SunnyFloralBouquet
                  variant="rsvp"
                  className="w-full h-auto -rotate-[24deg] drop-shadow-xs"
                />
              </SunnyReveal>

              <div className="relative z-10">
                {/* Staggered Stacked Title: Rsvp / & / Wishes */}
                <SunnyReveal variant="left" className="text-left pl-2">
                  <div className="relative inline-block">
                    <h2 className="sunny-script text-[62px] leading-[0.82] text-[#47403D]">
                      Rsvp
                    </h2>
                    <span className="sunny-script absolute left-8 top-10 text-[44px] text-[#66513E]/45 pointer-events-none">
                      &amp;
                    </span>
                    <h2 className="sunny-script text-[62px] leading-[0.82] text-[#47403D] pl-14 -mt-3">
                      Wishes
                    </h2>
                  </div>
                </SunnyReveal>

                <SunnyReveal variant="up" delay={80}>
                  <p className="mt-5 text-[13.5px] leading-[1.55] text-[#594737] max-w-[290px]">
                    Berikan konfirmasi kehadiran serta doa terbaik Anda untuk langkah baru kami!
                  </p>
                </SunnyReveal>

                {/* Crisp White Form */}
                <SunnyReveal variant="up" delay={140}>
                  <form onSubmit={handleSubmitRsvp} className="mt-5 space-y-3">
                    <input
                      type="text"
                      required
                      value={rsvpName}
                      onChange={(e) => setRsvpName(e.target.value)}
                      placeholder="Name"
                      className="w-full px-3.5 py-2.5 rounded-[8px] bg-white border border-[#A3A4B0] text-[13px] text-[#323232] placeholder:text-slate-400 focus:outline-none focus:border-[#735D53]"
                    />

                    <textarea
                      rows={3}
                      required
                      value={rsvpMessage}
                      onChange={(e) => setRsvpMessage(e.target.value)}
                      placeholder="Leave a Message"
                      className="w-full px-3.5 py-2.5 rounded-[8px] bg-white border border-[#A3A4B0] text-[13px] text-[#323232] placeholder:text-slate-400 resize-none focus:outline-none focus:border-[#735D53]"
                    />

                    <div className="grid grid-cols-2 gap-2.5">
                      <select
                        value={rsvpAttendance}
                        onChange={(e) => setRsvpAttendance(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-[8px] bg-white border border-[#A3A4B0] text-[13px] text-[#323232] focus:outline-none focus:border-[#735D53] cursor-pointer"
                      >
                        <option value="Hadir">Hadir</option>
                        <option value="Tidak Hadir">Tidak Hadir</option>
                        <option value="Ragu-ragu">Ragu-ragu</option>
                      </select>

                      <select
                        value={rsvpPax}
                        disabled={rsvpAttendance !== "Hadir"}
                        onChange={(e) => setRsvpPax(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-[8px] bg-white border border-[#A3A4B0] text-[13px] text-[#323232] disabled:opacity-50 focus:outline-none focus:border-[#735D53] cursor-pointer"
                      >
                        <option value="1">1 Orang</option>
                        <option value="2">2 Orang</option>
                        <option value="3">3 Orang</option>
                        <option value="4">4 Orang</option>
                      </select>
                    </div>

                    {rsvpFeedback && (
                      <p className="text-[12px] font-semibold text-[#735D53] text-center">
                        {rsvpFeedback}
                      </p>
                    )}

                    <div className="pt-1 flex justify-center">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="px-10 py-2.5 rounded-full bg-[#735D53] hover:bg-[#5E4B42] disabled:opacity-60 text-white text-[12px] font-bold tracking-wider uppercase cursor-pointer transition-all active:scale-[0.98]"
                      >
                        {isSubmitting ? "SENDING..." : "SUBMIT"}
                      </button>
                    </div>
                  </form>
                </SunnyReveal>

                {/* Wishes Box (.rsvp-data-container: crisp white, 0.5px black border, #735D53 dividers) */}
                <SunnyReveal variant="up" delay={180}>
                  <div className="mt-6 rounded-[4px] bg-white border-[0.5px] border-black/80 p-4 max-h-[290px] overflow-y-auto divide-y divide-[#735D53]">
                    {comments.length === 0 ? (
                      <p className="text-center text-[12px] text-[#735D53]/70 py-6">
                        Belum ada ucapan. Jadilah yang pertama mengirimkan doa!
                      </p>
                    ) : (
                      comments.map((c) => (
                        <div key={c.id} className="py-3 first:pt-0 last:pb-0 text-left">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[13px] font-bold text-[#735D53]">{c.name}</p>
                            {c.rsvp_status && (
                              <span className="text-[10px] font-semibold text-[#735D53]/75">
                                {c.rsvp_status}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[12.5px] leading-[1.55] text-[#47403D] break-words">
                            {c.comment}
                          </p>
                          <p className="mt-1 text-[10.5px] italic text-[#735D53]/70">
                            {formatRelativeTime(c.created_at)}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </SunnyReveal>
              </div>
            </section>

            {/* 7c. OUR LOVE STORY (PILL ARCH + MIRRORED YELLOW CHRYSANTHEMUM WREATHS) */}
            {parsed.storyItems.length > 0 && (
              <section className="relative py-24 px-6">
                <div className="relative mx-auto max-w-[360px]">
                  {/* Top Floral Wreath (Mirrored) */}
                  <SunnyReveal
                    variant="fade"
                    className="pointer-events-none absolute -top-14 inset-x-[-14px] z-20"
                  >
                    <SunnyFloralWreath flipped className="w-full h-auto drop-shadow-sm" />
                  </SunnyReveal>

                  {/* Pill Arch Story Photo Container */}
                  <div className="relative overflow-hidden rounded-[220px] px-7 pt-28 pb-32 text-center shadow-lg">
                    <Image
                      src={parsed.storyPhoto}
                      alt="Our Love Story"
                      fill
                      sizes="380px"
                      className="object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-black/42" />

                    <div className="relative z-10 space-y-6 text-white">
                      <SunnyReveal variant="fade">
                        <h2 className="sunny-script text-[48px] leading-[0.92] text-white drop-shadow-sm">
                          Our Love Story
                        </h2>
                      </SunnyReveal>

                      <div className="space-y-6">
                        {parsed.storyItems.map((chapter, idx) => (
                          <SunnyReveal key={idx} variant="up" delay={idx * 90}>
                            <div className="space-y-1.5">
                              <h3 className="sunny-serif text-[21px] font-bold tracking-wide text-white">
                                {chapter.title}
                              </h3>
                              <p className="text-[13px] leading-[1.68] text-white/95 font-normal">
                                {chapter.text}
                              </p>
                            </div>
                          </SunnyReveal>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Bottom Floral Wreath */}
                  <SunnyReveal
                    variant="fade"
                    className="pointer-events-none absolute -bottom-14 inset-x-[-14px] z-20"
                  >
                    <SunnyFloralWreath className="w-full h-auto drop-shadow-sm" />
                  </SunnyReveal>
                </div>
              </section>
            )}

            {/* 7d. GALLERY — OUR MOMENTS (SHARP ASYMMETRIC MOSAIC) */}
            {parsed.gallery.length > 0 && (
              <section className="pt-8 pb-6 px-4 text-center">
                <SunnyReveal variant="fade">
                  <h2 className="sunny-script relative z-10 text-[54px] leading-[0.82] text-[#222222] -mb-3">
                    Our Moments
                  </h2>
                </SunnyReveal>

                <div className="grid grid-cols-2 gap-[2px]">
                  {parsed.gallery.map((imgUrl, idx) => {
                    // Alternating Sunny mosaic pattern: every 3rd tile (0, 3, 6...) spans full width landscape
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
                          sizes={isFullWide ? "440px" : "220px"}
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 7e. PREWEDDING VIDEO */}
            {parsed.ytId && (
              <section className="py-5 px-4">
                <SunnyReveal variant="up">
                  <div className="w-full aspect-video overflow-hidden bg-black shadow-md">
                    <iframe
                      src={`https://www.youtube.com/embed/${parsed.ytId}?rel=0&modestbranding=1`}
                      title="Prewedding Video"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full"
                      style={{ border: 0 }}
                    />
                  </div>
                </SunnyReveal>
              </section>
            )}

            {/* 7f. WEDDING GIFT (2-COL FLORAL HEADER + EXPANDABLE SILVER-WAVE CARDS) */}
            {parsed.showGift && (
              <section className="pt-12 pb-14 px-5">
                <div className="grid grid-cols-12 items-center gap-2">
                  <SunnyReveal variant="fade" className="col-span-5 -ml-3">
                    <SunnyFloralBouquet variant="gift" className="w-full max-w-[160px] h-auto" />
                  </SunnyReveal>

                  <SunnyReveal variant="right" className="col-span-7 text-left space-y-2.5">
                    <h2 className="sunny-script text-[46px] leading-[0.88] text-[#47403D]">
                      Wedding Gift
                    </h2>
                    <p className="text-[12.5px] leading-[1.55] text-[#47403D]/90">
                      Doa restu Anda merupakan karunia terindah bagi kami. Namun apabila berkenan
                      memberikan tanda kasih, dapat disalurkan di bawah ini.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowGiftCards((v) => !v)}
                      className="mt-1 inline-flex items-center gap-2 px-6 py-2.5 rounded-[20px] bg-[#735D53] hover:bg-[#5F4C43] text-[#E2DED7] text-[11.5px] font-bold tracking-wider uppercase cursor-pointer transition-all active:scale-[0.98]"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      {showGiftCards ? "HIDE GIFT" : "SEND GIFT"}
                    </button>
                  </SunnyReveal>
                </div>

                {/* Expandable Silver-Wave Gift Cards */}
                {showGiftCards && (
                  <div className="mt-7 space-y-4">
                    {parsed.bankAccounts.map((acc, idx) => (
                      <SunnyReveal key={`bank-${idx}`} variant="up" delay={idx * 80}>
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
                      <SunnyReveal variant="up" delay={160}>
                        <div
                          className="rounded-[28px] p-6 text-center text-[#323232] space-y-2"
                          style={{
                            background:
                              "linear-gradient(135deg, #ECEAE4 0%, #DCD8CF 45%, #F4F2ED 100%)",
                            boxShadow: "0 0 12px rgba(0,0,0,0.22)",
                          }}
                        >
                          <div className="w-10 h-10 rounded-full bg-white/80 text-[#735D53] flex items-center justify-center mx-auto shadow-xs">
                            <Gift className="w-5 h-5" />
                          </div>
                          <h3 className="text-[18px] font-semibold text-[#323232]">Send Gift</h3>
                          <p className="text-[13.5px] font-medium text-[#323232]/85">
                            {parsed.groomNick} &amp; {parsed.brideNick}
                          </p>
                          <p className="text-[13px] leading-relaxed text-[#323232]/80 max-w-[260px] mx-auto">
                            {parsed.giftAddress}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleCopy("gift-addr", parsed.giftAddress)}
                            className="mt-2 px-4 py-1.5 rounded-[6px] bg-[#B1B1B1]/85 hover:bg-[#9E9E9E] text-[#323232] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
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

            {/* 7g. QR CHECK-IN PASS (PRO / DEMO) */}
            {parsed.showCheckin && (
              <section className="pb-10 px-6 text-center">
                <SunnyReveal variant="up">
                  <div className="mx-auto max-w-[260px] rounded-[24px] bg-white/85 backdrop-blur-sm border border-[#735D53]/25 p-5 shadow-xs space-y-3">
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#735D53]">
                      Guest Check-In Pass
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowQrModal(true)}
                      className="mx-auto block w-36 h-36 rounded-xl bg-white p-2 border border-slate-200 cursor-zoom-in"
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
                    <p className="text-[13px] font-bold text-[#47403D]">{parsed.decodedGuest}</p>
                  </div>
                </SunnyReveal>
              </section>
            )}

            {/* 7h. CLOSING OVAL PORTRAIT + ROTATED CALLIGRAPHY + FOOTER */}
            <section className="pt-4 pb-16 px-7 text-center space-y-12">
              <div className="relative mx-auto w-[258px] aspect-[3/4]">
                <SunnyReveal variant="fade" className="w-full h-full">
                  <div className="relative w-full h-full rounded-[150px] overflow-hidden border-[5px] border-double border-white shadow-md">
                    <Image
                      src={parsed.closingPhoto}
                      alt={`${parsed.groomNick} & ${parsed.brideNick}`}
                      fill
                      sizes="280px"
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

                {/* Overlapping Diagonal Rotated Calligraphy Names */}
                <SunnyReveal
                  variant="fade"
                  delay={140}
                  className="pointer-events-none absolute -right-5 -bottom-9 z-10 text-right"
                >
                  <p className="sunny-script text-[46px] leading-[0.86] text-[#47403D] -rotate-[22deg] drop-shadow-[0_2px_8px_rgba(255,255,255,0.9)]">
                    {parsed.groomNick} &amp;
                    <br />
                    {parsed.brideNick}
                  </p>
                </SunnyReveal>
              </div>

              <SunnyReveal variant="up" delay={100}>
                <p className="text-[13.5px] leading-[1.68] text-[#47403D] max-w-[310px] mx-auto pt-4">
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
          className={`absolute inset-0 z-40 overflow-hidden transition-all duration-700 ease-out ${
            isOpened
              ? "opacity-0 scale-[1.05] pointer-events-none"
              : "opacity-100 scale-100 pointer-events-auto"
          }`}
        >
          {/* Full-Bleed Prewedding Cover Photo */}
          <div className="absolute inset-0 sunny-ken-burns">
            <Image
              src={parsed.coverPhoto}
              alt={`The Wedding of ${parsed.groomNick} & ${parsed.brideNick}`}
              fill
              priority
              sizes="440px"
              className="object-cover object-center"
            />
          </div>

          {/* Subtle Foreground Wildflowers Peeking at Bottom of Cover */}
          <SunnyForegroundFlowers layer="back" style={{ opacity: 0.45 }} />

          {/* Sunny Soft Misty White Bottom Fade (#coverOverlay) */}
          <div
            className="absolute inset-x-0 bottom-0 h-[56%] pointer-events-none"
            style={{
              background:
                "linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.62) 28%, rgba(255,255,255,0.88) 68%, rgba(255,255,255,0.96) 100%)",
            }}
          />

          {/* Bottom-Aligned Cover Typography & Open Button */}
          <div className="relative z-10 h-full flex flex-col justify-end items-center text-center px-6 pb-12 text-[#47403D]">
            <p className="text-[12px] font-medium tracking-[0.14em] uppercase">
              The Wedding of
            </p>
            <h1 className="sunny-script mt-1 text-[54px] sm:text-[58px] leading-[0.96] text-[#47403D]">
              {parsed.groomNick} &amp; {parsed.brideNick}
            </h1>
            <p className="mt-2 text-[12px] font-medium tracking-wide text-[#47403D]/90">
              {parsed.akadDateStr}
            </p>

            <div className="mt-7 space-y-1">
              <p className="text-[11.5px] font-normal text-[#47403D]/80">Dear,</p>
              <p className="text-[14.5px] font-semibold text-[#47403D]">{parsed.decodedGuest}</p>
            </div>

            <button
              type="button"
              onClick={handleOpenInvitation}
              className="mt-4 inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-[8px] bg-[#735D53] hover:bg-[#5E4B42] text-white text-[12px] font-bold tracking-[0.12em] uppercase shadow-md transition-all active:scale-[0.97] cursor-pointer"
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
            className="fixed sm:absolute bottom-5 left-4 z-50 w-[44px] h-[44px] rounded-full bg-[#47403D]/90 hover:bg-[#47403D] text-white shadow-lg flex items-center justify-center cursor-pointer transition-transform active:scale-95"
          >
            <svg
              viewBox="0 0 40 40"
              className={`w-7 h-7 ${isPlaying ? "sunny-vinyl-spin" : "opacity-65"}`}
              fill="none"
            >
              <circle cx="20" cy="20" r="18" stroke="currentColor" strokeWidth="2" />
              <circle cx="20" cy="20" r="12" stroke="currentColor" strokeWidth="1" strokeDasharray="4 3" />
              <circle cx="20" cy="20" r="4.5" fill="currentColor" />
            </svg>
          </button>
        )}

        {/* ─── FLOATING QUICK SCENE DOTS (RIGHT EDGE, SCENES 0..6) ────── */}
        {isOpened && (
          <div className="fixed sm:absolute right-2.5 top-1/2 -translate-y-1/2 z-30 flex flex-col gap-2">
            {[
              "Opening",
              parsed.groomNick,
              parsed.brideNick,
              "Acara",
              "Dresscode",
              "Quote",
              "Detail & RSVP",
            ].map((label, idx) => (
              <button
                key={label}
                type="button"
                onClick={() => jumpToScene(idx)}
                title={label}
                aria-label={`Lompat ke ${label}`}
                className={`rounded-full transition-all cursor-pointer ${
                  activeSceneIdx === idx
                    ? "w-2 h-5 bg-[#735D53] shadow-xs"
                    : "w-1.5 h-1.5 bg-[#47403D]/35 hover:bg-[#735D53]/70"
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
            className="fixed sm:absolute bottom-5 right-4 z-50 w-10 h-10 rounded-full bg-white/85 hover:bg-white text-[#47403D] border border-[#735D53]/30 shadow-md flex items-center justify-center cursor-pointer"
          >
            <QrCode className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* ─── GALLERY LIGHTBOX MODAL ──────────────────────────────────── */}
      {lightboxIdx !== null && parsed.gallery[lightboxIdx] && (
        <div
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
              sizes="420px"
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
          className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-5"
          onClick={() => setShowQrModal(false)}
        >
          <div
            className="bg-white text-[#47403D] rounded-3xl p-6 max-w-xs w-full text-center relative shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowQrModal(false)}
              aria-label="Tutup"
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div>
              <h3 className="text-base font-extrabold">Barcode Kehadiran</h3>
              <p className="mt-1 text-xs text-slate-500">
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
            <p className="text-xs font-extrabold uppercase tracking-wider">
              {parsed.decodedGuest}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
