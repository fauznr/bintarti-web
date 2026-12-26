"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Gift,
  MailOpen,
  MapPin,
  Play,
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

// ─── Default Assets (/templates/wedding-11/) ──────────────────────────────────
const ASSET_BASE = "/templates/wedding-11";
const DEFAULT_COVER = `${ASSET_BASE}/cover.webp`;
const DEFAULT_STAGE_EXTENDED = `${ASSET_BASE}/stage-extended.webp?v=2`;
const DEFAULT_FLORAL_CORNER = `${ASSET_BASE}/floral-corner.webp?v=2`;
const DEFAULT_STORY_PHOTO = `${ASSET_BASE}/story.webp`;
const DEFAULT_COLLAGE_BACK = `${ASSET_BASE}/collage-back.webp`;
const DEFAULT_COLLAGE_FRONT = `${ASSET_BASE}/collage-front.webp`;
const DEFAULT_CLOSING_PHOTO = `${ASSET_BASE}/closing.webp`;

const DEFAULT_GALLERY = [
  `${ASSET_BASE}/gallery-1.webp`, // Row 1: full landscape
  `${ASSET_BASE}/story.webp`, // Row 2 left: portrait
  `${ASSET_BASE}/gallery-2.webp`, // Row 2 right: landscape
  `${ASSET_BASE}/gallery-3.webp`, // Row 3: full landscape
  `${ASSET_BASE}/collage-front.webp`, // Row 4 left: portrait
  `${ASSET_BASE}/closing.webp`, // Row 4 right: portrait
];

const DEFAULT_STORY = [
  {
    year: "2021",
    title: "Awal Pertemuan",
    text: "Kisah kami berawal sederhana seperti melodi yang tenang—tak terduga namun terasa begitu hangat. Dari perbincangan singkat di sebuah galeri seni di Bandung, waktu perlahan merangkai kedekatan yang tulus.",
  },
  {
    year: "2023",
    title: "Tumbuh Bersama",
    text: "Seiring musim berganti, kami belajar saling menguatkan dalam suka maupun lelah. Kami tidak hanya bertumbuh sebagai pribadi, melainkan menjadi rumah tempat masing-masing selalu ingin pulang.",
  },
  {
    year: "2026",
    title: "Janji Selamanya",
    text: "Dengan hati yang penuh syukur dan restu kedua keluarga tercinta, kami melangkah menuju ikatan suci pernikahan—memulai babak baru yang akan kami jalani bersama selamanya.",
  },
];

const DEFAULT_DRESSCODES: DresscodeSwatch[] = [
  { name: "Warm Taupe", hex: "#AD9078" },
  { name: "Ivory White", hex: "#FFFFFF" },
  { name: "Aether Blue", hex: "#6890B9" },
];

const DEMO_COMMENTS: CommentItem[] = [
  {
    id: 1,
    name: "Nadia & Reza",
    comment:
      "Selamat menempuh hidup baru untuk Klara & Davin! Semoga pernikahan kalian selalu dipenuhi ketenangan, tawa, dan berkah selamanya.",
    rsvp_status: "Hadir (2 Tamu)",
    created_at: "2 jam lalu",
  },
  {
    id: 2,
    name: "dr. Kevin Santoso",
    comment:
      "Turut berbahagia melihat kalian akhirnya melangkah ke pelaminan. Sampai jumpa di Kapel Edelweiss nanti!",
    rsvp_status: "Hadir (1 Tamu)",
    created_at: "5 jam lalu",
  },
  {
    id: 3,
    name: "Tante Dewi & Om Bambang",
    comment:
      "Doa terbaik dari keluarga di Jakarta. Semoga menjadi keluarga yang sakinah, mawaddah, warahmah dan selalu rukun.",
    rsvp_status: "Hadir (2 Tamu)",
    created_at: "1 hari lalu",
  },
  {
    id: 4,
    name: "Celine Wijaya",
    comment:
      "Happy wedding lovebirds! Mohon maaf belum bisa hadir langsung karena masih di luar kota, doa terbaik selalu menyertai kalian.",
    rsvp_status: "Tidak Hadir",
    created_at: "2 hari lalu",
  },
];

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

function normalizeUrl(raw?: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function splitVenueLines(
  location: string,
  explicitAddress?: string
): { place: string; address: string } {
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

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function InstagramIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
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

/** Realistic Gold EMV Bank Chip SVG (for metallic Wedding Gift cards) */
function GoldEmvChip() {
  return (
    <svg width="42" height="32" viewBox="0 0 42 32" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="aetherChipGrad" x1="0" y1="0" x2="42" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F1DC9E" />
          <stop offset="50%" stopColor="#D7B567" />
          <stop offset="100%" stopColor="#B89143" />
        </linearGradient>
      </defs>
      <rect x="0.75" y="0.75" width="40.5" height="30.5" rx="6" fill="url(#aetherChipGrad)" stroke="#9C7A33" strokeWidth="1" />
      <path d="M1 11H14M1 21H14M28 11H41M28 21H41M14 1V31M28 1V31M14 16H28" stroke="#9C7A33" strokeWidth="0.9" strokeOpacity="0.65" />
    </svg>
  );
}

/** Circular Navy Vinyl Disc SVG (Aether Blue signature floating audio toggle) */
function VinylDiscIcon({ spinning }: { spinning: boolean }) {
  return (
    <svg
      viewBox="0 0 40 40"
      className={`w-full h-full ${spinning ? "aether-vinyl-spin" : ""}`}
      aria-hidden="true"
    >
      <circle cx="20" cy="20" r="19" fill="#37516D" />
      <circle cx="20" cy="20" r="15.5" fill="none" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="0.9" />
      <circle cx="20" cy="20" r="12" fill="none" stroke="#FFFFFF" strokeOpacity="0.32" strokeWidth="0.9" />
      <circle cx="20" cy="20" r="8.5" fill="none" stroke="#FFFFFF" strokeOpacity="0.24" strokeWidth="0.9" />
      <path d="M11 11 A13 13 0 0 1 20 7" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="1.5" strokeLinecap="round" fill="none" />
      <circle cx="20" cy="20" r="5" fill="#FFFFFF" />
      <circle cx="20" cy="20" r="1.8" fill="#20364A" />
    </svg>
  );
}

/** Isolated 1-second Countdown so ticks never re-render the 3D chapel parallax tree */
const AetherCountdown = React.memo(function AetherCountdown({
  rawDate,
  timeStr,
}: {
  rawDate: string;
  timeStr: string;
}) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const dt = parseLocalDate(rawDate);
    let targetMs = dt ? dt.getTime() : Date.now() + 45 * 86400000;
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
    <div className="grid grid-cols-4 gap-2 max-w-[310px] mx-auto">
      {[
        { val: timeLeft.days, label: "Days" },
        { val: timeLeft.hours, label: "Hours" },
        { val: timeLeft.minutes, label: "Minutes" },
        { val: timeLeft.seconds, label: "Seconds" },
      ].map((unit, idx) => (
        <div
          key={unit.label}
          className={`flex flex-col items-center py-1 ${
            idx < 3 ? "border-r border-[#264E64]/20" : ""
          }`}
        >
          <span className="aether-lora text-[30px] leading-none font-normal text-[#37516D] tabular-nums">
            {String(unit.val).padStart(2, "0")}
          </span>
          <span className="aether-lora mt-1.5 text-[11.5px] text-[#264E64] font-normal">
            {unit.label}
          </span>
        </div>
      ))}
    </div>
  );
});

/** Scroll-container context so AetherReveal observes against scrollRef instead of window */
const ScrollRootContext = React.createContext<HTMLElement | null>(null);

/** Aether Blue scroll-reveal (.reanimate fade / up / left / right / rotate / zoom — replays cleanly on scroll!) */
const AetherReveal = React.memo(function AetherReveal({
  children,
  variant = "up",
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  variant?: "fade" | "up" | "left" | "right" | "rotate" | "zoom";
  delay?: number;
  className?: string;
}) {
  const scrollRoot = React.useContext(ScrollRootContext);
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
        if (entry.isIntersecting && entry.intersectionRatio >= 0.1) {
          setInView(true);
        } else if (!entry.isIntersecting) {
          // Reset cleanly once fully offscreen so scrolling back replays the Aether Blue entrance!
          setInView(false);
        }
      },
      { root: scrollRoot, threshold: [0, 0.1], rootMargin: "0px 0px -12px 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [scrollRoot]);

  const hiddenTransform =
    variant === "fade"
      ? "scale(0.88)"
      : variant === "zoom"
      ? "translate3d(0, 26px, 0) scale(0.86)"
      : variant === "rotate"
      ? "translate3d(0, 22px, 0) scale(0.84) rotate(-9deg)"
      : variant === "left"
      ? "translate3d(-72px, 0, 0)"
      : variant === "right"
      ? "translate3d(72px, 0, 0)"
      : "translate3d(0, 42px, 0)";

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: inView ? 1 : 0,
        transform: inView ? "translate3d(0, 0, 0) scale(1) rotate(0deg)" : hiddenTransform,
        transition: inView
          ? `opacity 0.95s cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, transform 0.95s cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`
          : "opacity 0.25s ease-out, transform 0.25s ease-out",
        willChange: "opacity, transform",
      }}
    >
      {children}
    </div>
  );
});

export default function Wedding11View({ invitationData, guestName, themeId }: Props) {
  const isCustomInvitation = Boolean(invitationData?.id);
  const resolvedThemeId = themeId || invitationData?.id || "wedding-11";

  // ─── Parse Invitation Data (strict optional hiding on custom invitations) ─
  const parsed = useMemo(() => {
    const rawNotes = invitationData?.weddingData
      ? invitationData.weddingData
      : safeJsonParse(invitationData?.notes, null);
    const w = rawNotes && typeof rawNotes === "object" ? rawNotes : {};

    const brideFull =
      String(w.brideName || w.brideFullName || invitationData?.bride_name || "").trim() ||
      (isCustomInvitation ? "Mempelai Wanita" : "Klara Anindita");
    const brideNick =
      String(w.brideNickname || w.brideNickName || "").trim() ||
      brideFull.split(" ")[0] ||
      "Klara";
    const brideParents =
      String(w.brideParents || "").trim() ||
      (isCustomInvitation ? "" : "Bapak Hendra Kusuma, S.T. & Ibu Ratih Permata");
    const brideIg = String(
      w.brideInstagram || w.brideIg || (isCustomInvitation ? "" : "klaraanindita")
    )
      .replace(/^@/, "")
      .trim();

    const groomFull =
      String(w.groomName || w.groomFullName || invitationData?.groom_name || "").trim() ||
      (isCustomInvitation ? "Mempelai Pria" : "Davin Pramudya");
    const groomNick =
      String(w.groomNickname || w.groomNickName || "").trim() ||
      groomFull.split(" ")[0] ||
      "Davin";
    const groomParents =
      String(w.groomParents || "").trim() ||
      (isCustomInvitation ? "" : "Bapak Ir. Agung Pramudya & Ibu Melati Wijaya");
    const groomIg = String(
      w.groomInstagram || w.groomIg || (isCustomInvitation ? "" : "davinpramudya")
    )
      .replace(/^@/, "")
      .trim();

    // Events
    const akadTitle = String(w.akadTitle || "").trim() || "Akad Nikah";
    const rawAkadDate = String(
      w.akadDate || invitationData?.event_date || (isCustomInvitation ? "" : "2027-11-21")
    ).trim();
    const akadDateStr = rawAkadDate
      ? safeFormatIndonesianDate(rawAkadDate, rawAkadDate)
      : isCustomInvitation
      ? ""
      : "Minggu, 21 November 2027";
    const akadTime =
      String(w.akadTime || invitationData?.event_time || "").trim() ||
      (isCustomInvitation ? "" : "09.00 - 11.00 WIB");
    const akadLocSplit = splitVenueLines(
      String(
        w.akadLocation ||
          invitationData?.event_location ||
          (isCustomInvitation ? "" : "Kapel Kaca Edelweiss")
      ),
      String(w.akadAddress || (isCustomInvitation ? "" : "Jl. Bukit Pakar Timur No. 18, Bandung"))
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

    const resepsiTitle = String(w.resepsiTitle || "").trim() || "Resepsi Pernikahan";
    const rawResepsiDate = String(w.resepsiDate || "").trim();
    const resepsiTime =
      String(w.resepsiTime || "").trim() || (isCustomInvitation ? "" : "12.00 - 16.00 WIB");
    const resepsiLocRaw = String(w.resepsiLocation || "").trim();
    const hasResepsi =
      !isCustomInvitation || Boolean(rawResepsiDate || resepsiTime || resepsiLocRaw);
    const resepsiDateStr = rawResepsiDate
      ? safeFormatIndonesianDate(rawResepsiDate, rawResepsiDate)
      : isCustomInvitation
      ? ""
      : akadDateStr;
    const resepsiLocSplit = splitVenueLines(
      resepsiLocRaw || (isCustomInvitation ? "" : "Grand Pavilion Edelweiss"),
      String(w.resepsiAddress || (isCustomInvitation ? "" : "Jl. Bukit Pakar Timur No. 18, Bandung"))
    );
    const resepsiMapsRaw = String(w.resepsiGmaps || w.resepsiMaps || "").trim();
    const resepsiMaps = resepsiMapsRaw
      ? normalizeUrl(resepsiMapsRaw)
      : isCustomInvitation
      ? ""
      : `https://maps.google.com/?q=${encodeURIComponent(
          `${resepsiLocSplit.place} ${resepsiLocSplit.address}`.trim()
        )}`;

    // Quotes (strictly optional on custom invitation)
    const quoteText =
      String(w.quote || w.openingQuote || "").trim() ||
      (isCustomInvitation
        ? ""
        : '"Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup dari jenismu sendiri, supaya kamu merasa tenteram kepadanya, dan dijadikan-Nya di antaramu rasa kasih dan sayang."');
    const quoteSource =
      String(w.quoteSource || w.openingQuoteSource || "").trim() ||
      (isCustomInvitation ? "" : "QS. Ar-Rum : 21");

    const midQuote =
      String(w.closingQuote || "").trim() ||
      (isCustomInvitation
        ? ""
        : "Hatiku terasa jauh lebih tenang dan kuat sejak hadirmu menjadi rumah baginya.");
    const midQuoteSource =
      String(w.closingQuoteSource || "").trim() ||
      (isCustomInvitation ? "" : `${brideNick} & ${groomNick}`);

    // Live streaming
    const liveStreamRaw = String(
      w.liveStreamingUrl || w.livestreamLink || (isCustomInvitation ? "" : "https://youtube.com")
    ).trim();
    const liveStreamUrl = liveStreamRaw ? normalizeUrl(liveStreamRaw) : "";

    // Dresscode
    let dresscodes: DresscodeSwatch[] = [];
    if (Array.isArray(w.dresscodes)) {
      dresscodes = w.dresscodes
        .map((d: any) => ({
          name: String(d?.name || "").trim(),
          hex: String(d?.hex || "").trim(),
        }))
        .filter((d: DresscodeSwatch) => /^#[0-9a-f]{3,8}$/i.test(d.hex) || d.name !== "");
    } else if (!isCustomInvitation) {
      dresscodes = DEFAULT_DRESSCODES;
    }
    const dresscodeNote =
      String(w.dresscodeNote || "").trim() ||
      (!isCustomInvitation
        ? "Merupakan kebahagiaan bagi kami apabila Anda berkenan mengenakan busana bernuansa palet berikut."
        : "");
    const hasDresscode =
      !isCustomInvitation || dresscodes.length > 0 || Boolean(dresscodeNote);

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
          customGallery = arr.filter((u: unknown) => typeof u === "string" && u.trim() !== "");
        }
      } catch {
        customGallery = invitationData.gallery_images
          .split(",")
          .map((s: string) => s.trim())
          .filter(Boolean);
      }
    }
    const gallery =
      customGallery.length > 0 ? customGallery : isCustomInvitation ? [] : DEFAULT_GALLERY;

    // Photos — single clean real editorial photo drives both Cover & the 7-step parallax stage!
    const uploadedCover = String(invitationData?.child_photo_url || w.photoCover || "").trim();
    const uploadedHero = String(w.heroPhotoUrl || w.photoHero || "").trim();
    const coverPhoto = uploadedCover || uploadedHero || customGallery[0] || DEFAULT_COVER;
    const isExtendedDemoStage = !uploadedCover && !uploadedHero && customGallery.length === 0;
    const stagePhoto = isExtendedDemoStage ? DEFAULT_STAGE_EXTENDED : uploadedHero || coverPhoto;
    const storyPhoto =
      String(w.storyPhotoUrl || w.ourStoryPhotoUrl || "").trim() ||
      customGallery[0] ||
      (isCustomInvitation ? uploadedCover : DEFAULT_STORY_PHOTO);
    const collageBackPhoto = customGallery[1] || (isCustomInvitation ? "" : DEFAULT_COLLAGE_BACK);
    const collageFrontPhoto = customGallery[0] || (isCustomInvitation ? "" : DEFAULT_COLLAGE_FRONT);
    const closingPhoto =
      String(w.closingPhotoUrl || w.photoClosing || "").trim() ||
      customGallery[customGallery.length - 1] ||
      (isCustomInvitation ? uploadedCover : DEFAULT_CLOSING_PHOTO);

    // Love Story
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

    // Prewedding Video (YouTube)
    const rawVideo = String(
      w.youtubeVideo ||
        w.videoUrl ||
        invitationData?.video_link ||
        (isCustomInvitation ? "" : "https://www.youtube.com/watch?v=ZbZSe6N_BXs")
    ).trim();
    const ytId = parseYoutubeEmbedId(rawVideo);

    // Bank Accounts & Physical Gift Address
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
        { bankName: "BCA", accountNumber: "6280419520", recipientName: groomFull },
        { bankName: "Mandiri", accountNumber: "1310084927514", recipientName: brideFull },
      ];
    }

    const giftAddress =
      String(invitationData?.gift_address || w.giftAddress || "").trim() ||
      (isCustomInvitation
        ? ""
        : `${brideNick} & ${groomNick} — Jl. Setiabudi Indah Blok C No. 12, Bandung 40143`);

    const showGift = bankAccounts.length > 0 || Boolean(giftAddress);
    const showCheckin = !isCustomInvitation || Boolean(invitationData?.is_pro);

    const rawMusic = String(
      invitationData?.music ??
        invitationData?.music_url ??
        (isCustomInvitation
          ? ""
          : "https://drive.google.com/file/d/1EuOb9geiZmSm67HnGW-akSFCN3dBnl7I/view?usp=drive_link")
    ).trim();
    const musicUrl =
      rawMusic && rawMusic.toLowerCase() !== "none" ? parseWeddingAudioUrl(rawMusic) : "";

    const decodedGuest = safeDecodeWeddingGuest(guestName || "Tamu Undangan");
    const baseOrigin = invitationData?.branding?.baseOrigin || "https://bintarti.store";

    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=6&data=${encodeURIComponent(
      `${baseOrigin}/checkin?id=${encodeURIComponent(resolvedThemeId)}&code=${encodeURIComponent(
        safeEncodeGuestCode(decodedGuest)
      )}&type=Wedding`
    )}`;

    return {
      brideFull,
      brideNick,
      brideParents,
      brideIg,
      groomFull,
      groomNick,
      groomParents,
      groomIg,
      akadTitle,
      rawAkadDate: rawAkadDate || rawResepsiDate || (isCustomInvitation ? "" : "2027-11-21"),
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
      quoteText,
      quoteSource,
      midQuote,
      midQuoteSource,
      liveStreamUrl,
      hasDresscode,
      dresscodes,
      dresscodeNote,
      coverPhoto,
      stagePhoto,
      isExtendedDemoStage,
      storyPhoto,
      collageBackPhoto,
      collageFrontPhoto,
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

  // ─── Dynamic Phase-A Chapters (0=Cover, 1=Verse, 2=Bride, 3=Groom, 4=Events, 5=Dresscode, 6=Quote) ─
  const stageChapters = useMemo(() => {
    const list: Array<
      "cover" | "verse" | "bride" | "groom" | "events" | "dresscode" | "quote"
    > = ["cover"];
    if (parsed.quoteText) list.push("verse");
    list.push("bride", "groom", "events");
    if (parsed.hasDresscode) list.push("dresscode");
    if (parsed.midQuote) list.push("quote");
    return list;
  }, [parsed.quoteText, parsed.hasDresscode, parsed.midQuote]);

  // ─── UI State ──────────────────────────────────────────────────────────────
  const [isOpened, setIsOpened] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [giftExpanded, setGiftExpanded] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [scrollRootEl, setScrollRootEl] = useState<HTMLDivElement | null>(null);

  // RSVP & Wishes
  const [comments, setComments] = useState<CommentItem[]>(() =>
    isCustomInvitation ? [] : DEMO_COMMENTS
  );
  const [rsvpName, setRsvpName] = useState(
    parsed.decodedGuest && parsed.decodedGuest !== "Tamu Undangan" && parsed.decodedGuest !== "Guest"
      ? parsed.decodedGuest
      : ""
  );
  const [rsvpAttendance, setRsvpAttendance] = useState<"Hadir" | "Tidak Hadir">("Hadir");
  const [rsvpPax, setRsvpPax] = useState(1);
  const [rsvpMessage, setRsvpMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rsvpFeedback, setRsvpFeedback] = useState<string | null>(null);

  // Direct-DOM refs for 60fps Unified Real-Photo Camera Stage (ZERO React re-renders on scroll!)
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const stageWrapperRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const worldCameraRef = useRef<HTMLDivElement | null>(null);
  const coverImageRef = useRef<HTMLDivElement | null>(null);
  const coverOverlayRef = useRef<HTMLDivElement | null>(null);
  const coverTextRef = useRef<HTMLDivElement | null>(null);
  const coverGuestRef = useRef<HTMLDivElement | null>(null);
  const swipeCueRef = useRef<HTMLDivElement | null>(null);
  const akadBlockRef = useRef<HTMLDivElement | null>(null);
  const resepsiBlockRef = useRef<HTMLDivElement | null>(null);
  const liveBlockRef = useRef<HTMLDivElement | null>(null);
  const dressSwatchesRef = useRef<HTMLDivElement | null>(null);
  const overlayRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const dotRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const storyTiltRef = useRef<HTMLDivElement | null>(null);
  const collageFrontRef = useRef<HTMLDivElement | null>(null);
  const isSteppingRef = useRef<boolean>(false);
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

  // ─── Direct-DOM 60fps Unified World-Camera 7-Chapter Choreography Engine ────
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const maxChapterIdx = Math.max(1, stageChapters.length - 1);

    // Clean single-photo editorial camera poses on the real cover photograph (cover.webp):
    // #0 Cover -> #1 Verse (center) -> #2 Bride (zoom+pan left) -> #3 Groom (horizontal pan right)
    // -> #4 Events (pan up to bright sky mist, couple at bottom 30%) -> #5 Dresscode (fade in place)
    // -> #6 Quote (glide back down to center full-body couple with quote floating above heads!)
    type CameraPose = {
      camX: number; // % of viewport width
      camY: number; // % of viewport height
      camS: number; // uniform zoom scale (native canvas is 1.8x, so scale <= 1.0 = razor sharp HD)
    };

    const poseByChapter: Record<string, CameraPose> = {
      // #0 Cover (exact 1:1 match with cover lockscreen — seamless dissolve!)
      cover: { camX: 0, camY: 0, camS: 1.0 },
      // #1 Opening Verse (QS Ar-Rum centered over clean real cover photo + cloud mist + Swipe up)
      verse: { camX: 0, camY: 0, camS: 1.04 },
      // #2 Bride — smooth zoom-in & pan left framing Bride on left-center (middle-right brushstroke)
      bride: { camX: -29, camY: 12, camS: 1.68 },
      // #3 Groom — pure horizontal pan right framing Groom on right-center (middle-left brushstroke)
      groom: { camX: 31, camY: 12, camS: 1.68 },
      // #4 Events — pan center & glide UP into airy sky mist (couple smiling cleanly at bottom 25%)
      events: { camX: 0, camY: 68, camS: 1.05 },
      // #5 Dresscode — camera stays rock-steady while Events crossfades cleanly to Dresscode
      dresscode: { camX: 0, camY: 68, camS: 1.05 },
      // #6 Romantic Quote — glide BACK DOWN to center full-body couple with quote floating above heads
      quote: { camX: 0, camY: 18, camS: 1.04 },
    };

    const poses = stageChapters.map((k) => poseByChapter[k]);
    const verseIdx = stageChapters.indexOf("verse");
    const eventsIdx = stageChapters.indexOf("events");
    const dresscodeIdx = stageChapters.indexOf("dresscode");

    let currentP = 0;
    let targetP = 0;
    let rafId = 0;
    let running = false;

    const samplePose = (p: number): CameraPose => {
      const clamped = Math.max(0, Math.min(maxChapterIdx, p));
      const i0 = Math.floor(clamped);
      const i1 = Math.min(maxChapterIdx, i0 + 1);
      const rawT = clamped - i0;
      const t = rawT * rawT * (3 - 2 * rawT);
      const a = poses[i0];
      const b = poses[i1];
      return {
        camX: lerp(a.camX, b.camX, t),
        camY: lerp(a.camY, b.camY, t),
        camS: lerp(a.camS, b.camS, t),
      };
    };

    const renderFrame = (p: number) => {
      const vw = scroller.clientWidth || 420;
      const vh = scroller.clientHeight || window.innerHeight || 800;
      const pastStage = Math.max(0, p - maxChapterIdx);
      const pose = samplePose(p);

      // 0. Scroll-Driven Cover Exit (p: 0 -> 1)
      const coverFade = clamp01(1 - p * 1.15);
      const coverScale = lerp(1, 0.52, clamp01(p));
      if (coverImageRef.current) {
        coverImageRef.current.style.opacity = coverFade.toFixed(3);
      }
      if (coverOverlayRef.current) {
        coverOverlayRef.current.style.opacity = coverFade.toFixed(3);
      }
      if (coverTextRef.current) {
        coverTextRef.current.style.opacity = coverFade.toFixed(3);
        coverTextRef.current.style.transform = `translate3d(0, ${(clamp01(p) * 75).toFixed(
          2
        )}px, 0) scale(${coverScale.toFixed(4)})`;
      }
      if (coverGuestRef.current) {
        coverGuestRef.current.style.opacity = coverFade.toFixed(3);
        coverGuestRef.current.style.transform = `translate3d(0, ${(clamp01(p) * 230).toFixed(
          2
        )}px, 0) scale(${coverScale.toFixed(4)})`;
      }

      // 1. Unified Real-Photo Camera — native 1.8x canvas scaled down (<= 1.0) for crisp HD & 60fps smoothness!
      if (worldCameraRef.current) {
        const txPx = (pose.camX / 100) * vw;
        const tyPx = (pose.camY / 100) * vh;
        const nativeScale = pose.camS / 1.8;
        worldCameraRef.current.style.transform = `translate3d(${txPx.toFixed(
          2
        )}px, ${tyPx.toFixed(2)}px, 0) scale(${nativeScale.toFixed(5)})`;
      }

      // 5. Swipe Up Cue (visible on Section 1 right after opening, fades out once scrolling to Section 2)
      if (swipeCueRef.current) {
        const swipeTarget = verseIdx > -1 ? verseIdx : 1;
        const swipeOp = clamp01(1 - Math.abs(p - swipeTarget) * 1.9) * 0.7;
        swipeCueRef.current.style.opacity = swipeOp.toFixed(3);
      }

      // 6. Chapter Text Overlays (Verse, Bride, Groom, Events, Dresscode, Quote)
      stageChapters.forEach((key, idx) => {
        if (key === "cover") return;
        const el = overlayRefs.current[key];
        if (!el) return;
        const dist = p - idx;
        const absDist = Math.abs(dist);
        const op = clamp01(1 - absDist * 1.55);
        el.style.opacity = op.toFixed(3);
        el.style.pointerEvents = op > 0.55 ? "auto" : "none";

        if (!prefersReducedMotion) {
          if (key === "verse") {
            const sc = 0.92 + clamp01(1 - absDist) * 0.08 + Math.max(0, dist) * 0.35;
            el.style.transform = `translate3d(0, ${(dist * -18).toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
          } else if (key === "bride") {
            const tx = (1 - clamp01(1 - absDist)) * 54;
            el.style.transform = `translate3d(${tx.toFixed(2)}px, 0, 0)`;
          } else if (key === "groom") {
            const tx = -(1 - clamp01(1 - absDist)) * 54;
            el.style.transform = `translate3d(${tx.toFixed(2)}px, 0, 0)`;
          } else if (key === "events") {
            el.style.transform = "translate3d(0, 0, 0)";
            const enterProg = clamp01(1 - absDist);
            const offset = (1 - enterProg) * 64;
            if (akadBlockRef.current) {
              akadBlockRef.current.style.transform = `translate3d(${(-offset).toFixed(2)}px, 0, 0)`;
            }
            if (resepsiBlockRef.current) {
              resepsiBlockRef.current.style.transform = `translate3d(${offset.toFixed(2)}px, 0, 0)`;
            }
            if (liveBlockRef.current) {
              liveBlockRef.current.style.transform = `translate3d(0, ${((1 - enterProg) * 32).toFixed(
                2
              )}px, 0)`;
            }
          } else if (key === "dresscode") {
            const enterProg = clamp01(1 - absDist);
            el.style.transform = `translate3d(0, ${(dist * -22).toFixed(2)}px, 0)`;
            if (dressSwatchesRef.current) {
              const swScale = 0.84 + enterProg * 0.16;
              dressSwatchesRef.current.style.transform = `translate3d(0, ${((1 - enterProg) * 24).toFixed(
                2
              )}px, 0) scale(${swScale.toFixed(4)})`;
            }
          } else {
            const ty = dist * -26;
            el.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0)`;
          }
        }
      });

      // Suppress unused-var lint for eventsIdx/dresscodeIdx references
      void eventsIdx;
      void dresscodeIdx;

      // 7. Side Progress Dots (visible on Phase A chapters 1..N, hidden on Cover & Phase B)
      const activeChapter = Math.round(Math.min(maxChapterIdx, Math.max(0, p)));
      dotRefs.current.forEach((dot, i) => {
        if (!dot) return;
        const hidden = p < 0.5 || pastStage > 0.45;
        const isActive = i === activeChapter && !hidden;
        dot.style.height = isActive ? "18px" : "6px";
        dot.style.backgroundColor = isActive ? "#20364A" : "rgba(32, 54, 74, 0.3)";
        dot.style.opacity = hidden ? "0" : "1";
      });

      // 8. Subtle Parallax Tilt on Phase B Love Story & Moments Collage
      if (!prefersReducedMotion) {
        if (storyTiltRef.current) {
          const rect = storyTiltRef.current.getBoundingClientRect();
          const c = Math.max(-1, Math.min(1, (rect.top + rect.height * 0.5 - vh * 0.5) / vh));
          storyTiltRef.current.style.transform = `translate3d(0, ${(c * -18).toFixed(2)}px, 0) rotate(${(
            4.5 +
            c * 2.2
          ).toFixed(2)}deg)`;
        }
        if (collageFrontRef.current) {
          const rect = collageFrontRef.current.getBoundingClientRect();
          const c = Math.max(-1, Math.min(1, (rect.top + rect.height * 0.5 - vh * 0.5) / vh));
          collageFrontRef.current.style.transform = `translate3d(0, ${(c * -22).toFixed(2)}px, 0)`;
        }
      }
    };

    const tick = () => {
      const diff = targetP - currentP;
      // During programmatic 1-scroll step glides, scrollTop is already cubic-eased — track 1:1 with zero trailing lag!
      if (isSteppingRef.current || Math.abs(diff) < 0.001 || prefersReducedMotion) {
        currentP = targetP;
        renderFrame(currentP);
        running = false;
        return;
      }
      currentP += diff * 0.18;
      renderFrame(currentP);
      rafId = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      const vh = scroller.clientHeight || window.innerHeight || 800;
      targetP = scroller.scrollTop / vh;
      if (!running) {
        running = true;
        rafId = requestAnimationFrame(tick);
      }
    };

    renderFrame(scroller.scrollTop / (scroller.clientHeight || window.innerHeight || 800));
    scroller.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      scroller.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [stageChapters]);

  // Keyboard shortcuts for Lightbox & Modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxIdx(null);
        setShowVideoModal(false);
        setShowQrModal(false);
      } else if (lightboxIdx !== null && parsed.gallery.length > 1) {
        if (e.key === "ArrowLeft") {
          setLightboxIdx((p) =>
            p === null ? null : (p - 1 + parsed.gallery.length) % parsed.gallery.length
          );
        } else if (e.key === "ArrowRight") {
          setLightboxIdx((p) => (p === null ? null : (p + 1) % parsed.gallery.length));
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIdx, parsed.gallery.length]);

  // ─── 1-Scroll = 1-Section Discrete Step Navigation for Phase A (Chapters 0..N -> Save the Date) ─
  useEffect(() => {
    if (!isOpened) return;
    const scroller = scrollRef.current;
    if (!scroller) return;

    const phaseBIdx = stageChapters.length; // Index of "Save the Date" sheet right after Phase A
    let animId = 0;
    let finishTimer: ReturnType<typeof setTimeout> | null = null;
    let lockedUntil = 0;
    let lastDir = 0;
    let touchStartY = 0;
    let touchStartTop = 0;
    let touchInsideInner = false;

    const animateToStep = (targetIdx: number, duration = 620) => {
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
      lockedUntil = startTime + duration + 30;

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
        // Snappy cubic ease-out: instant response on first scroll tick, silky deceleration into target section!
        const eased = 1 - Math.pow(1 - t, 3);
        scroller.scrollTop = startTop + (targetTop - startTop) * eased;
        if (t < 1) {
          animId = requestAnimationFrame(step);
        } else {
          finish();
        }
      };
      animId = requestAnimationFrame(step);
      // Guarantee exact landing even if rAF is throttled on low-power devices
      finishTimer = setTimeout(finish, duration + 35);
    };

    animateToStepRef.current = animateToStep;

    // Auto-glide immediately from #0 Cover -> #1 Verse (QS Ar-Rum / Matthew) upon opening!
    animateToStep(1, 720);

    const hasModalOpen = () => Boolean(document.querySelector("[data-aether-modal='true']"));

    const onWheel = (e: WheelEvent) => {
      if (hasModalOpen()) return;
      // Allow native scroll inside nested scrollable feeds (e.g., Wedding Wishes comments)
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest?.("[data-inner-scroll]")) return;

      const vh = scroller.clientHeight || window.innerHeight || 800;
      const phaseBTop = phaseBIdx * vh;
      const top = scroller.scrollTop;

      const inPhaseA = top < phaseBTop - 6;
      const atPhaseBTopGoingUp = top <= phaseBTop + 18 && e.deltaY < 0;
      if (!inPhaseA && !atPhaseBTopGoingUp) return; // Normal free scroll inside Phase B!

      e.preventDefault();
      if (Math.abs(e.deltaY) < 6) return;

      const dir = e.deltaY > 0 ? 1 : -1;
      const now = performance.now();
      if (isSteppingRef.current && now >= lockedUntil) {
        isSteppingRef.current = false;
      }
      // Block same-direction inertia bursts during animation, but respond crisply once duration completes
      if (isSteppingRef.current || (dir === lastDir && now < lockedUntil)) return;

      const currentIdx = Math.round(top / vh);
      const nextIdx =
        dir > 0 ? Math.min(phaseBIdx, currentIdx + 1) : Math.max(0, currentIdx - 1);
      if (nextIdx !== currentIdx) {
        animateToStep(nextIdx, 620);
      }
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
      if (inPhaseA || atPhaseBTopPullingDown) {
        e.preventDefault();
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (hasModalOpen() || touchInsideInner || isSteppingRef.current || e.changedTouches.length !== 1) return;
      const dy = touchStartY - e.changedTouches[0].clientY;
      if (Math.abs(dy) < 28) return; // Ignore taps

      const vh = scroller.clientHeight || window.innerHeight || 800;
      const phaseBTop = phaseBIdx * vh;
      const inPhaseA = touchStartTop < phaseBTop - 6;
      const atPhaseBTopPullingDown = touchStartTop <= phaseBTop + 18 && dy < 0;
      if (!inPhaseA && !atPhaseBTopPullingDown) return;

      const currentIdx = Math.round(touchStartTop / vh);
      const nextIdx =
        dy > 0 ? Math.min(phaseBIdx, currentIdx + 1) : Math.max(0, currentIdx - 1);
      if (nextIdx !== currentIdx) {
        animateToStep(nextIdx, 660);
      }
    };

    const onKeyStep = (e: KeyboardEvent) => {
      if (hasModalOpen()) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key !== "ArrowDown" && e.key !== "PageDown" && e.key !== "ArrowUp" && e.key !== "PageUp") {
        return;
      }
      const vh = scroller.clientHeight || window.innerHeight || 800;
      const phaseBTop = phaseBIdx * vh;
      const top = scroller.scrollTop;
      const goingDown = e.key === "ArrowDown" || e.key === "PageDown";
      const inPhaseA = top < phaseBTop - 6;
      const atPhaseBTopGoingUp = top <= phaseBTop + 18 && !goingDown;
      if (!inPhaseA && !atPhaseBTopGoingUp) return;

      e.preventDefault();
      if (isSteppingRef.current) return;
      const currentIdx = Math.round(top / vh);
      const nextIdx = goingDown
        ? Math.min(phaseBIdx, currentIdx + 1)
        : Math.max(0, currentIdx - 1);
      if (nextIdx !== currentIdx) {
        animateToStep(nextIdx, 680);
      }
    };

    // Listen on window (wheel) and outer stageWrapper (touch) so z-10 overlays NEVER swallow scroll events!
    const touchTarget = stageWrapperRef.current || scroller;
    window.addEventListener("wheel", onWheel, { passive: false });
    touchTarget.addEventListener("touchstart", onTouchStart, { passive: true });
    touchTarget.addEventListener("touchmove", onTouchMove, { passive: false });
    touchTarget.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("keydown", onKeyStep);

    return () => {
      cancelAnimationFrame(animId);
      if (finishTimer) clearTimeout(finishTimer);
      isSteppingRef.current = false;
      animateToStepRef.current = null;
      window.removeEventListener("wheel", onWheel);
      touchTarget.removeEventListener("touchstart", onTouchStart);
      touchTarget.removeEventListener("touchmove", onTouchMove);
      touchTarget.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("keydown", onKeyStep);
    };
  }, [isOpened, stageChapters.length]);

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

  const jumpToChapter = useCallback((idx: number) => {
    if (animateToStepRef.current) {
      animateToStepRef.current(idx, 820);
      return;
    }
    const scroller = scrollRef.current;
    if (!scroller) return;
    const vh = scroller.clientHeight || window.innerHeight || 800;
    scroller.scrollTo({ top: idx * vh, behavior: "smooth" });
  }, []);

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
    const statusLabel = formatRsvpStatusWithPax(rsvpAttendance, rsvpPax);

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
          setRsvpFeedback("Terima kasih! Konfirmasi kehadiran & ucapan Anda telah tersimpan.");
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
        setRsvpFeedback("Terima kasih atas ucapan & doa hangat Anda!");
      }
    } catch {
      setRsvpFeedback("Koneksi terganggu. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 w-full h-[100dvh] bg-white text-[#20364A] overflow-hidden select-none flex justify-center">
      {/* Google Fonts: Cormorant Garamond (Ganthe-like calligraphic italic serif), Lora, Source Sans 3 */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600;1,700&family=Lora:ital,wght@0,300;0,400;0,500;0,600;1,400&family=Source+Sans+3:wght@500;600;700&display=swap"
      />

      <style jsx global>{`
        .aether-display {
          font-family: 'Cormorant Garamond', Georgia, serif;
          font-style: italic;
          font-weight: 600;
        }
        .aether-heading {
          font-family: 'Cormorant Garamond', Georgia, serif;
          font-weight: 700;
        }
        .aether-lora {
          font-family: 'Lora', Georgia, serif;
        }
        .aether-card-sans {
          font-family: 'Source Sans 3', system-ui, sans-serif;
        }
        .aether-scroll-hidden::-webkit-scrollbar {
          display: none;
        }
        .aether-scroll-hidden {
          -ms-overflow-style: none;
          scrollbar-width: none;
          overscroll-behavior-y: contain;
          -webkit-overflow-scrolling: touch;
        }
        @keyframes aetherSwayLeft {
          0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
          50% { transform: translate3d(-7px, 2px, 0) rotate(-4deg); }
        }
        @keyframes aetherSwayRight {
          0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
          50% { transform: translate3d(7px, -2px, 0) rotate(5deg); }
        }
        @keyframes aetherSwipeBounce {
          0%, 100% { transform: translateY(0); opacity: 0.65; }
          50% { transform: translateY(-7px); opacity: 1; }
        }
        @keyframes aetherVinylSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .aether-sway-left {
          animation: aetherSwayLeft 5.2s ease-in-out infinite;
        }
        .aether-sway-right {
          animation: aetherSwayRight 5.6s ease-in-out infinite;
        }
        .aether-swipe-bounce {
          animation: aetherSwipeBounce 2s ease-in-out infinite;
        }
        .aether-vinyl-spin {
          animation: aetherVinylSpin 7s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .aether-sway-left,
          .aether-sway-right,
          .aether-swipe-bounce,
          .aether-vinyl-spin {
            animation: none !important;
          }
        }
      `}</style>

      {parsed.musicUrl && <audio ref={audioRef} src={parsed.musicUrl} loop preload="none" />}

      {/* ════════════════════════════════════════════════════════════════
          CENTERED MOBILE STAGE (420px MAX ON PURE WHITE DESKTOP)
          ════════════════════════════════════════════════════════════════ */}
      <div
        ref={stageWrapperRef}
        className="relative w-full max-w-[420px] h-[100dvh] bg-white overflow-hidden shadow-[0_0_70px_rgba(32,54,74,0.12)]"
      >
        {/* ─── LAYER 1: FIXED CLEAN REAL-PHOTO EDITORIAL STAGE ──────────── */}
        <div
          className="absolute inset-0 z-0 overflow-hidden pointer-events-none"
          style={{
            background:
              "linear-gradient(180deg, #E8F0F8 0%, #F4F8FC 45%, #FFFFFF 100%)",
          }}
        >
          {/* 1A. UNIFIED REAL-PHOTO CAMERA (1.8x native canvas scaled <= 1.0 for crisp HD & seamless sky extension!) */}
          <div
            ref={worldCameraRef}
            className="absolute -left-[40%] -top-[40%] w-[180%] h-[180%] will-change-transform origin-center"
            style={{ transform: "translate3d(0px, 0px, 0) scale(0.55556)" }}
          >
            {parsed.isExtendedDemoStage ? (
              /* Seamlessly extended editorial garden photograph (-72%..100% Y): ZERO horizontal seam on Events & Dresscode! */
              <img
                src={parsed.stagePhoto}
                alt={`${parsed.brideNick} & ${parsed.groomNick}`}
                className="absolute inset-x-0 -top-[72%] h-[172%] w-full object-cover object-bottom"
              />
            ) : (
              /* Custom customer photo: seamless mirrored blurred top extension + airy daylight mist fade */
              <>
                <img
                  src={parsed.stagePhoto}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-x-0 -top-[72%] h-[74%] w-full object-cover object-top -scale-y-100 blur-lg opacity-85"
                />
                <img
                  src={parsed.stagePhoto}
                  alt={`${parsed.brideNick} & ${parsed.groomNick}`}
                  className="w-full h-full object-cover object-top"
                />
                <div
                  className="absolute inset-x-0 -top-[72%] h-[92%] pointer-events-none"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(239,244,249,0.92) 0%, rgba(244,248,252,0.82) 55%, rgba(244,248,252,0.45) 82%, rgba(244,248,252,0) 100%)",
                  }}
                />
              </>
            )}
          </div>

          {/* 1B. Swipe Up Indicator (Visible cleanly over sunlit stone steps on Verse screen) */}
          <div
            ref={swipeCueRef}
            className="absolute inset-x-0 bottom-7 z-[8] flex flex-col items-center gap-1 pointer-events-none"
          >
            <div className="aether-swipe-bounce flex flex-col items-center text-[#20364A] bg-white/75 backdrop-blur-[2px] px-4 py-1.5 rounded-full shadow-xs">
              <ChevronUp className="w-4 h-4 stroke-[2.2]" />
              <span className="aether-lora text-[10.5px] font-semibold tracking-[0.16em] uppercase">
                Swipe up
              </span>
            </div>
          </div>
        </div>

        {/* ─── LAYER 2: STAGE TEXT OVERLAYS (CROSSFADE DURING PHASE A) ── */}
        <div className="absolute inset-0 z-10 pointer-events-none overflow-hidden">
          {/* Overlay: Opening Verse on Full-Width Soft Horizontal Cloud Mist (Section 1 — right after Open Invitation) */}
          {parsed.quoteText && (
            <div
              ref={(el) => {
                overlayRefs.current.verse = el;
              }}
              className="absolute inset-0 flex items-center justify-center opacity-0 will-change-transform"
            >
              <div
                className="w-full px-8 py-24 text-center"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.88) 26%, rgba(255,255,255,0.95) 52%, rgba(255,255,255,0.88) 74%, rgba(255,255,255,0) 100%)",
                }}
              >
                <p className="aether-lora text-[12.5px] sm:text-[13.5px] leading-[1.78] text-[#20364A] max-w-[320px] mx-auto">
                  {parsed.quoteText}
                </p>
                {parsed.quoteSource && (
                  <p className="aether-lora font-semibold text-[13px] tracking-[0.06em] text-[#20364A] mt-3.5">
                    {parsed.quoteSource}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Overlay: The Bride (Middle-Right Painterly White Brushstroke — exact Aether Blue Section 2) */}
          <div
            ref={(el) => {
              overlayRefs.current.bride = el;
            }}
            className="absolute inset-0 flex items-center justify-end opacity-0 will-change-transform"
          >
            <div className="relative w-[248px] mr-[-8px] mt-10 px-6 py-10 text-center">
              {/* Painterly white diagonal dry-brush stroke backdrop */}
              <svg
                viewBox="0 0 280 220"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                <path
                  d="M42 30 L88 20 L74 27 L154 12 L144 18 L242 4 L278 10 L278 184 L214 198 L228 190 L132 212 L146 203 L44 214 L18 206 L32 192 L8 182 L24 160 L12 134 L28 106 L16 74 L38 48 Z"
                  fill="#FFFFFF"
                  fillOpacity="0.93"
                />
                <path
                  d="M22 44 L118 22 L276 8 L276 172 L152 204 L12 196 L28 148 L10 92 Z"
                  fill="#FFFFFF"
                  fillOpacity="0.52"
                />
              </svg>

              <div className="relative z-10 space-y-1">
                <h2 className="aether-display text-[34px] leading-[0.95] text-[#37516D] break-words">
                  {parsed.brideNick}
                </h2>
                <p className="aether-lora text-[13px] font-semibold text-[#20364A] leading-snug pt-0.5 break-words">
                  {parsed.brideFull}
                </p>
                {parsed.brideParents && (
                  <p className="aether-lora text-[11px] leading-[1.55] text-[#3B3E41] pt-1">
                    {parsed.brideParents.toLowerCase().startsWith("putri")
                      ? parsed.brideParents
                      : `Putri dari ${parsed.brideParents}`}
                  </p>
                )}
                {parsed.brideIg && (
                  <div className="pt-2 flex justify-center">
                    <a
                      href={`https://instagram.com/${encodeURIComponent(parsed.brideIg)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[#3B3E41] hover:text-[#20364A] aether-lora text-[11.5px] font-medium transition-colors"
                    >
                      <InstagramIcon className="w-3.5 h-3.5 text-[#37516D]" />@{parsed.brideIg}
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Overlay: The Groom (Middle-Left Painterly White Brushstroke — exact Aether Blue Section 3) */}
          <div
            ref={(el) => {
              overlayRefs.current.groom = el;
            }}
            className="absolute inset-0 flex items-center justify-start opacity-0 will-change-transform"
          >
            <div className="relative w-[248px] ml-[-8px] mt-10 px-6 py-10 text-center">
              {/* Painterly white diagonal dry-brush stroke backdrop */}
              <svg
                viewBox="0 0 280 220"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                <path
                  d="M2 10 L118 6 L104 14 L210 18 L194 26 L256 34 L242 56 L268 82 L252 114 L272 146 L250 176 L264 198 L178 214 L192 204 L94 212 L108 202 L2 190 Z"
                  fill="#FFFFFF"
                  fillOpacity="0.93"
                />
                <path
                  d="M4 22 L176 16 L266 42 L254 104 L270 166 L158 206 L4 182 Z"
                  fill="#FFFFFF"
                  fillOpacity="0.52"
                />
              </svg>

              <div className="relative z-10 space-y-1">
                <h2 className="aether-display text-[34px] leading-[0.95] text-[#37516D] break-words">
                  {parsed.groomNick}
                </h2>
                <p className="aether-lora text-[13px] font-semibold text-[#20364A] leading-snug pt-0.5 break-words">
                  {parsed.groomFull}
                </p>
                {parsed.groomParents && (
                  <p className="aether-lora text-[11px] leading-[1.55] text-[#3B3E41] pt-1">
                    {parsed.groomParents.toLowerCase().startsWith("putra")
                      ? parsed.groomParents
                      : `Putra dari ${parsed.groomParents}`}
                  </p>
                )}
                {parsed.groomIg && (
                  <div className="pt-2 flex justify-center">
                    <a
                      href={`https://instagram.com/${encodeURIComponent(parsed.groomIg)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[#3B3E41] hover:text-[#20364A] aether-lora text-[11.5px] font-medium transition-colors"
                    >
                      <InstagramIcon className="w-3.5 h-3.5 text-[#37516D]" />@{parsed.groomIg}
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Overlay: Events & Live Streaming blended seamlessly into the sunlit garden sky (Section 4) */}
          <div
            ref={(el) => {
              overlayRefs.current.events = el;
            }}
            className="absolute inset-0 flex flex-col justify-start opacity-0 will-change-transform"
            style={{
              background:
                "linear-gradient(180deg, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0.46) 56%, rgba(255,255,255,0) 84%)",
            }}
          >
            <div className="relative w-full h-[66%] px-6 pt-8 pb-2 flex flex-col justify-between overflow-hidden">
              {/* Swaying Watercolor Blue Rose Top-Right */}
              <div className="aether-sway-left absolute -top-4 -right-5 w-32 h-32 pointer-events-none opacity-90 origin-top-right">
                <Image
                  src={DEFAULT_FLORAL_CORNER}
                  alt=""
                  fill
                  unoptimized
                  className="object-contain"
                />
              </div>

              {/* Ceremony 1: Left-Aligned (slides in from left) */}
              <div ref={akadBlockRef} className="relative z-10 text-left space-y-0.5 max-w-[250px] will-change-transform">
                <h3 className="aether-display text-[30px] leading-tight text-[#20364A]">
                  {parsed.akadTitle}
                </h3>
                {parsed.akadDateStr && (
                  <p className="aether-lora text-[12px] font-semibold text-[#20364A]">
                    {parsed.akadDateStr}
                  </p>
                )}
                {parsed.akadTime && (
                  <p className="aether-lora text-[11.5px] text-[#3B3E41]">{parsed.akadTime}</p>
                )}
                {parsed.akadPlace && (
                  <p className="aether-lora text-[12px] font-semibold text-[#20364A] pt-1">
                    {parsed.akadPlace}
                  </p>
                )}
                {parsed.akadAddress && (
                  <p className="aether-lora text-[11px] leading-[1.45] text-[#3B3E41]">
                    {parsed.akadAddress}
                  </p>
                )}
                {parsed.akadMaps && (
                  <div className="pt-2">
                    <a
                      href={parsed.akadMaps}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[8px] bg-[#20364A] hover:bg-[#37516D] text-white aether-lora text-[11px] font-medium shadow-xs transition-colors"
                    >
                      <MapPin className="w-3 h-3" /> Google Maps
                    </a>
                  </div>
                )}
              </div>

              {/* Ceremony 2: Right-Aligned (slides in from right) */}
              {parsed.hasResepsi && (
                <div ref={resepsiBlockRef} className="relative z-10 text-right space-y-0.5 max-w-[250px] ml-auto will-change-transform">
                  <h3 className="aether-display text-[30px] leading-tight text-[#20364A]">
                    {parsed.resepsiTitle}
                  </h3>
                  {parsed.resepsiDateStr && (
                    <p className="aether-lora text-[12px] font-semibold text-[#20364A]">
                      {parsed.resepsiDateStr}
                    </p>
                  )}
                  {parsed.resepsiTime && (
                    <p className="aether-lora text-[11.5px] text-[#3B3E41]">{parsed.resepsiTime}</p>
                  )}
                  {parsed.resepsiPlace && (
                    <p className="aether-lora text-[12px] font-semibold text-[#20364A] pt-1">
                      {parsed.resepsiPlace}
                    </p>
                  )}
                  {parsed.resepsiAddress && (
                    <p className="aether-lora text-[11px] leading-[1.45] text-[#3B3E41]">
                      {parsed.resepsiAddress}
                    </p>
                  )}
                  {parsed.resepsiMaps && (
                    <div className="pt-2 flex justify-end">
                      <a
                        href={parsed.resepsiMaps}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[8px] bg-[#20364A] hover:bg-[#37516D] text-white aether-lora text-[11px] font-medium shadow-xs transition-colors"
                      >
                        <MapPin className="w-3 h-3" /> Google Maps
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* Live Streaming Centered (rises smoothly from bottom) */}
              {parsed.liveStreamUrl && (
                <div ref={liveBlockRef} className="relative z-10 text-center space-y-2 pt-1 will-change-transform">
                  <p className="aether-lora text-[11px] leading-[1.5] text-[#3B3E41] max-w-[270px] mx-auto">
                    Bagi tamu yang berhalangan hadir langsung, dapat menyaksikan acara melalui tautan berikut.
                  </p>
                  <a
                    href={parsed.liveStreamUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-5 py-1.5 rounded-[8px] bg-[#20364A] hover:bg-[#37516D] text-white aether-lora text-[11px] font-medium shadow-xs transition-colors"
                  >
                    <Video className="w-3 h-3" /> Live Streaming
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Overlay: Dresscode blended seamlessly into the sunlit garden sky (Section 5) */}
          {parsed.hasDresscode && (
            <div
              ref={(el) => {
                overlayRefs.current.dresscode = el;
              }}
              className="absolute inset-0 flex flex-col justify-start opacity-0 will-change-transform"
              style={{
                background:
                  "linear-gradient(180deg, rgba(255,255,255,0.50) 0%, rgba(255,255,255,0.42) 56%, rgba(255,255,255,0) 84%)",
              }}
            >
              <div className="relative w-full h-[66%] px-7 pt-20 pb-8 flex flex-col items-center justify-center text-center space-y-3 overflow-hidden">
                <div className="aether-sway-left absolute -top-4 -right-5 w-32 h-32 pointer-events-none opacity-90 origin-top-right">
                  <Image
                    src={DEFAULT_FLORAL_CORNER}
                    alt=""
                    fill
                    unoptimized
                    className="object-contain"
                  />
                </div>

                <h3 className="aether-display text-[36px] leading-none text-[#37516D]">
                  Dresscode
                </h3>
                {parsed.dresscodeNote && (
                  <p className="aether-lora text-[12px] leading-[1.6] text-[#3B3E41] max-w-[280px]">
                    {parsed.dresscodeNote}
                  </p>
                )}
                {parsed.dresscodes.length > 0 && (
                  <div ref={dressSwatchesRef} className="space-y-2 will-change-transform">
                    <div className="flex items-center justify-center pt-1">
                      {parsed.dresscodes.map((dc, idx) => (
                        <span
                          key={`${dc.hex}-${idx}`}
                          className="w-[50px] h-[50px] rounded-full border-2 border-white shadow-[0_6px_16px_rgba(32,54,74,0.22)] -ml-2.5 first:ml-0"
                          style={{ backgroundColor: dc.hex || "#FFFFFF" }}
                          title={dc.name || dc.hex}
                        />
                      ))}
                    </div>
                    <p className="aether-lora text-[10.5px] uppercase tracking-[0.14em] text-[#264E64] pt-0.5">
                      {parsed.dresscodes
                        .map((d) => d.name)
                        .filter(Boolean)
                        .join(" • ")}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Overlay: Romantic Quote floating cleanly in bright mist above Couple (Section 6) */}
          {parsed.midQuote && (
            <div
              ref={(el) => {
                overlayRefs.current.quote = el;
              }}
              className="absolute inset-0 flex items-start justify-center pt-[6%] px-5 opacity-0 will-change-transform"
            >
              <div className="relative w-full max-w-[330px] px-7 py-10 text-center">
                <svg
                  viewBox="0 0 340 160"
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  aria-hidden="true"
                >
                  <path
                    d="M36 28 L108 14 L92 22 L212 6 L196 15 L306 18 L286 30 L330 46 L310 68 L334 94 L306 116 L320 132 L222 148 L238 138 L124 152 L140 142 L34 146 L52 132 L12 114 L32 90 L8 64 L36 44 Z"
                    fill="#FFFFFF"
                    fillOpacity="0.93"
                  />
                  <path
                    d="M18 38 L164 14 L324 28 L314 126 L168 148 L16 134 Z"
                    fill="#FFFFFF"
                    fillOpacity="0.52"
                  />
                </svg>

                <div className="relative z-10 space-y-2">
                  <p className="aether-lora italic text-[13px] leading-[1.68] text-[#20364A]">
                    &ldquo;{parsed.midQuote.replace(/^["“]|["”]$/g, "")}&rdquo;
                  </p>
                  {parsed.midQuoteSource && (
                    <p className="aether-lora text-[11px] font-semibold text-[#37516D]">
                      — {parsed.midQuoteSource}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ─── LAYER 3: CONTINUOUS SCROLL TRACK (PHASE A CHAPTERS + PHASE B SHEET) ─ */}
        <ScrollRootContext.Provider value={scrollRootEl}>
        <div
          ref={(el) => {
            scrollRef.current = el;
            setScrollRootEl(el);
          }}
          className={`relative z-20 w-full h-[100dvh] aether-scroll-hidden touch-pan-y ${
            isOpened ? "overflow-y-auto" : "overflow-hidden"
          }`}
        >
          {/* Phase A: Transparent 100dvh Scroll Triggers driving the Unified World-Camera Stage */}
          {stageChapters.map((key) => (
            <div
              key={key}
              className="h-[100dvh] w-full pointer-events-none"
              aria-hidden="true"
            />
          ))}

          {/* Phase B: Frosted White Long-Form Content Sheet (#FFFFFFDB) over Zoomed Altar */}
          <div className="relative w-full bg-[#FFFFFFDB] backdrop-blur-[2px] text-[#20364A] rounded-t-[32px] shadow-[0_-16px_45px_rgba(32,54,74,0.1)]">
            {/* 1. SAVE THE DATE & COUNTDOWN */}
            {parsed.rawAkadDate && (
              <section className="relative px-6 pt-20 pb-16 text-center overflow-hidden">
                {/* Top-Left & Bottom-Right Swaying Watercolor Blue Rose Corners */}
                <div className="aether-sway-right absolute -top-4 -left-5 w-32 h-32 pointer-events-none opacity-90 origin-top-left">
                  <Image
                    src={DEFAULT_FLORAL_CORNER}
                    alt=""
                    fill
                    unoptimized
                    className="object-contain -scale-x-100"
                  />
                </div>
                <div className="aether-sway-left absolute -bottom-4 -right-5 w-32 h-32 pointer-events-none opacity-90 origin-bottom-right">
                  <Image
                    src={DEFAULT_FLORAL_CORNER}
                    alt=""
                    fill
                    unoptimized
                    className="object-contain"
                  />
                </div>

                {/* Staggered "Save / the / Date" Typography */}
                <div className="relative z-10 max-w-[260px] mx-auto mb-7">
                  <AetherReveal variant="left">
                    <p
                      className="aether-display text-left text-[56px] leading-[0.86] text-[#37516D]"
                      style={{ textShadow: "-2px 2px 2px rgba(0,0,0,0.18)" }}
                    >
                      Save
                    </p>
                  </AetherReveal>
                  <AetherReveal variant="left" delay={90}>
                    <p
                      className="aether-display text-center text-[30px] leading-[0.9] text-[#6890B9] -my-1"
                      style={{ textShadow: "-4px 4px 2px rgba(54,118,167,0.35)" }}
                    >
                      the
                    </p>
                  </AetherReveal>
                  <AetherReveal variant="right" delay={160}>
                    <p
                      className="aether-display text-right text-[56px] leading-[0.86] text-[#37516D]"
                      style={{ textShadow: "-2px 2px 2px rgba(0,0,0,0.18)" }}
                    >
                      Date
                    </p>
                  </AetherReveal>
                </div>

                <AetherReveal variant="up" delay={180} className="relative z-10">
                  <AetherCountdown rawDate={parsed.rawAkadDate} timeStr={parsed.akadTime} />
                </AetherReveal>

                <AetherReveal variant="zoom" delay={260} className="relative z-10 mt-6">
                  <button
                    type="button"
                    onClick={() =>
                      downloadWeddingIcs({
                        title: `The Wedding of ${parsed.brideNick} & ${parsed.groomNick}`,
                        location: [parsed.akadPlace, parsed.akadAddress].filter(Boolean).join(", "),
                        dateStr: parsed.rawAkadDate,
                        timeStr: parsed.akadTime,
                        filename: `wedding-${parsed.brideNick}-${parsed.groomNick}`,
                      })
                    }
                    className="inline-flex items-center gap-2 px-7 py-2.5 rounded-full bg-[#37516D] hover:bg-[#20364A] text-white aether-lora text-[12px] font-medium shadow-sm transition-colors cursor-pointer"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" /> Save The Date
                  </button>
                </AetherReveal>
              </section>
            )}

            {/* 2. WEDDING WISHES & RSVP (SIGNATURE POWDER-BLUE DOUBLE-WAVE BAND) */}
            <section className="relative w-full">
              {/* Top Organic Double-Wave SVG Divider */}
              <div className="relative w-full leading-none overflow-hidden -mb-px">
                <svg
                  viewBox="0 0 420 56"
                  fill="none"
                  preserveAspectRatio="none"
                  className="w-full h-[46px] block"
                  aria-hidden="true"
                >
                  <path
                    d="M0 32 C95 6, 175 52, 280 26 C345 10, 388 18, 420 28 L420 56 L0 56 Z"
                    fill="#B8CCE0"
                  />
                  <path
                    d="M0 24 C105 46, 195 4, 305 30 C360 42, 395 24, 420 18"
                    stroke="#264E64"
                    strokeWidth="1.25"
                    strokeOpacity="0.45"
                    fill="none"
                  />
                </svg>
              </div>

              {/* Powder-Blue Band Body */}
              <div className="relative bg-[#B8CCE0] px-6 py-9 space-y-6 overflow-hidden">
                {/* Swaying Watercolor Rose Top-Right */}
                <div className="aether-sway-left absolute -top-4 -right-5 w-28 h-28 pointer-events-none opacity-90 origin-top-right">
                  <Image
                    src={DEFAULT_FLORAL_CORNER}
                    alt=""
                    fill
                    unoptimized
                    className="object-contain"
                  />
                </div>

                <div className="relative z-10 text-center space-y-1.5">
                  <AetherReveal variant="left">
                    <h2 className="aether-display text-[40px] leading-tight text-[#20364A]">
                      Wedding Wishes
                    </h2>
                  </AetherReveal>
                  <AetherReveal variant="right" delay={100}>
                    <p className="aether-lora text-[12px] leading-[1.6] text-[#20364A]/85 max-w-[280px] mx-auto">
                      Konfirmasi kehadiran dan tuliskan doa serta harapan terbaik Anda untuk kami.
                    </p>
                  </AetherReveal>
                </div>

                <AetherReveal variant="up" delay={140} className="relative z-10">
                  <form onSubmit={handleSubmitRsvp} className="space-y-3">
                    <input
                      type="text"
                      required
                      value={rsvpName}
                      onChange={(e) => setRsvpName(e.target.value)}
                      placeholder="Nama Lengkap Anda"
                      className="w-full px-3.5 py-2.5 rounded-[8px] bg-white border border-[#A3A4B0] text-[12.5px] aether-lora text-[#20364A] placeholder:text-[#7B8494] focus:outline-none focus:border-[#264E64]"
                    />

                    <textarea
                      rows={3}
                      required
                      value={rsvpMessage}
                      onChange={(e) => setRsvpMessage(e.target.value)}
                      placeholder="Tuliskan ucapan & doa terbaik..."
                      className="w-full px-3.5 py-2.5 rounded-[8px] bg-white border border-[#A3A4B0] text-[12.5px] aether-lora text-[#20364A] placeholder:text-[#7B8494] resize-none focus:outline-none focus:border-[#264E64]"
                    />

                    <div className="grid grid-cols-2 gap-2.5">
                      <select
                        value={rsvpAttendance}
                        onChange={(e) =>
                          setRsvpAttendance(e.target.value as "Hadir" | "Tidak Hadir")
                        }
                        className="w-full px-3 py-2.5 rounded-[8px] bg-white border border-[#A3A4B0] text-[12px] aether-lora text-[#20364A] focus:outline-none focus:border-[#264E64]"
                      >
                        <option value="Hadir">Hadir</option>
                        <option value="Tidak Hadir">Tidak Hadir</option>
                      </select>

                      {rsvpAttendance === "Hadir" ? (
                        <select
                          value={rsvpPax}
                          onChange={(e) => setRsvpPax(parseInt(e.target.value, 10) || 1)}
                          className="w-full px-3 py-2.5 rounded-[8px] bg-white border border-[#A3A4B0] text-[12px] aether-lora text-[#20364A] focus:outline-none focus:border-[#264E64]"
                        >
                          {[1, 2, 3, 4, 5].map((n) => (
                            <option key={n} value={n}>
                              {n} Tamu
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div className="flex items-center justify-center rounded-[8px] bg-white/55 border border-[#A3A4B0]/60 text-[11px] aether-lora text-[#3B3E41]">
                          Doa dari jauh
                        </div>
                      )}
                    </div>

                    {rsvpFeedback && (
                      <p className="aether-lora text-[11.5px] text-[#20364A] font-semibold text-center">
                        {rsvpFeedback}
                      </p>
                    )}

                    <div className="pt-1 flex justify-center">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="px-9 py-2.5 rounded-full bg-[#37516D] hover:bg-[#20364A] text-white aether-lora text-[12px] font-medium shadow-sm disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        {isSubmitting ? "Mengirim..." : "Kirim Ucapan"}
                      </button>
                    </div>
                  </form>
                </AetherReveal>

                {/* White Rounded Wishes Feed Card */}
                <AetherReveal variant="up" delay={180} className="relative z-10">
                <div
                  data-inner-scroll="true"
                  className="rounded-[16px] bg-white/95 border border-[#264E64]/20 shadow-xs max-h-[290px] overflow-y-auto aether-scroll-hidden divide-y divide-[#264E64]/15 px-4"
                >
                  {comments.length === 0 ? (
                    <p className="py-8 text-center aether-lora text-[12px] text-[#5B6470]">
                      Belum ada ucapan. Jadilah yang pertama mengirimkan doa terbaik!
                    </p>
                  ) : (
                    comments.map((c) => (
                      <div key={c.id} className="py-3.5 text-left space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="aether-lora text-[12.5px] font-semibold text-[#20364A]">
                            {c.name}
                          </p>
                          {c.rsvp_status && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#B8CCE0]/55 text-[#20364A] shrink-0">
                              {c.rsvp_status}
                            </span>
                          )}
                        </div>
                        <p className="aether-lora text-[12px] leading-[1.55] text-[#3B3E41] break-words">
                          {c.comment}
                        </p>
                        <p className="aether-lora text-[10px] text-[#6B7482] italic">
                          {formatRelativeTime(c.created_at)}
                        </p>
                      </div>
                    ))
                  )}
                </div>
                </AetherReveal>
              </div>

              {/* Bottom Organic Double-Wave SVG Divider */}
              <div className="relative w-full leading-none overflow-hidden -mt-px">
                <svg
                  viewBox="0 0 420 56"
                  fill="none"
                  preserveAspectRatio="none"
                  className="w-full h-[46px] block"
                  aria-hidden="true"
                >
                  <path
                    d="M0 0 L420 0 L420 26 C330 50, 240 6, 130 32 C65 46, 25 34, 0 24 Z"
                    fill="#B8CCE0"
                  />
                  <path
                    d="M0 32 C95 10, 185 50, 295 24 C355 12, 390 28, 420 36"
                    stroke="#264E64"
                    strokeWidth="1.25"
                    strokeOpacity="0.45"
                    fill="none"
                  />
                </svg>
              </div>
            </section>

            {/* 3. LOVE STORY (TILTED DUAL-FRAME PHOTO + 3 NARRATIVE CHAPTERS) */}
            {parsed.storyItems.length > 0 && (
              <section className="relative px-6 py-14 space-y-8 overflow-hidden">
                {/* Tilted Photo Collage with #264E64 Outline Frame & Swaying Watercolor Florals */}
                {parsed.storyPhoto && (
                  <div className="relative flex justify-center py-6">
                    <div className="aether-sway-right absolute -left-2 top-1/2 -translate-y-1/2 w-24 h-24 pointer-events-none opacity-90">
                      <Image
                        src={DEFAULT_FLORAL_CORNER}
                        alt=""
                        fill
                        unoptimized
                        className="object-contain -scale-x-100"
                      />
                    </div>
                    <div className="aether-sway-left absolute -right-2 bottom-2 w-24 h-24 pointer-events-none opacity-90">
                      <Image
                        src={DEFAULT_FLORAL_CORNER}
                        alt=""
                        fill
                        unoptimized
                        className="object-contain"
                      />
                    </div>

                    <AetherReveal variant="rotate" className="relative w-[210px] aspect-[3/4]">
                      {/* Counter-tilted 2px #264E64 outline frame */}
                      <div
                        className="absolute inset-0 rounded-[20px] border-2 border-[#264E64] pointer-events-none"
                        style={{ transform: "rotate(-5deg)" }}
                      />
                      {/* Parallax tilted portrait */}
                      <div
                        ref={storyTiltRef}
                        className="relative w-full h-full rounded-[20px] overflow-hidden shadow-[0_16px_38px_rgba(32,54,74,0.18)] will-change-transform"
                        style={{ transform: "rotate(4.5deg)" }}
                      >
                        <Image
                          src={parsed.storyPhoto}
                          alt="Love Story"
                          fill
                          unoptimized
                          className="object-cover object-center"
                        />
                      </div>
                    </AetherReveal>
                  </div>
                )}

                <AetherReveal variant="right">
                  <h2 className="aether-display text-[40px] leading-none text-[#264E64] text-right">
                    Love Story
                  </h2>
                </AetherReveal>

                <div className="space-y-6 text-center">
                  {parsed.storyItems.map((chapter, idx) => (
                    <AetherReveal key={idx} variant="up" delay={idx * 90} className="space-y-1.5">
                      {chapter.year && (
                        <span className="aether-lora text-[10.5px] font-semibold tracking-[0.18em] uppercase text-[#6890B9] block">
                          {chapter.year}
                        </span>
                      )}
                      {chapter.title && (
                        <h3 className="aether-heading text-[21px] text-[#264E64] leading-snug">
                          {chapter.title}
                        </h3>
                      )}
                      {chapter.text && (
                        <p className="aether-lora text-[12.5px] leading-[1.7] text-[#3B3E41] max-w-[310px] mx-auto">
                          {chapter.text}
                        </p>
                      )}
                    </AetherReveal>
                  ))}
                </div>
              </section>
            )}

            {/* 4. OUR MOMENTS (OVERLAPPING COLLAGE + 4-ROW ASYMMETRIC MOSAIC + VIDEO) */}
            {(parsed.gallery.length > 0 || parsed.ytId) && (
              <section className="py-12 space-y-7 overflow-hidden">
                {/* Top Overlapping Portrait Collage inside Translucent #6890B994 Card */}
                {parsed.collageBackPhoto && parsed.collageFrontPhoto && (
                  <div className="px-5">
                    <div className="relative rounded-[24px] bg-[#6890B9]/58 min-h-[360px] p-4 overflow-hidden shadow-sm">
                      {/* Right-aligned full-bleed backdrop portrait */}
                      <AetherReveal variant="right" className="relative ml-auto w-[72%] h-[310px] rounded-[18px] overflow-hidden shadow-md">
                        <Image
                          src={parsed.collageBackPhoto}
                          alt="Our Moments"
                          fill
                          unoptimized
                          className="object-cover object-center"
                        />
                      </AetherReveal>

                      {/* Overlapping left polaroid (8px white border) with parallax drift */}
                      <AetherReveal variant="left" delay={140} className="absolute top-[64px] left-5 w-[176px] h-[224px]">
                        <div
                          ref={collageFrontRef}
                          className="relative w-full h-full rounded-[8px] border-[7px] border-white shadow-[0_16px_34px_rgba(32,54,74,0.25)] overflow-hidden bg-white will-change-transform"
                        >
                          <Image
                            src={parsed.collageFrontPhoto}
                            alt="Our Moments Highlight"
                            fill
                            unoptimized
                            className="object-cover object-center"
                          />
                        </div>
                      </AetherReveal>

                      {/* Watercolor Floral Accent on Bottom-Left */}
                      <div className="aether-sway-right absolute -bottom-4 -left-5 w-28 h-28 pointer-events-none opacity-90">
                        <Image
                          src={DEFAULT_FLORAL_CORNER}
                          alt=""
                          fill
                          unoptimized
                          className="object-contain -scale-x-100"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <AetherReveal variant="fade" className="px-6 text-center">
                  <h2 className="aether-display text-[40px] leading-none text-[#37516D]">
                    Our Moments
                  </h2>
                </AetherReveal>

                {/* 4-Row Asymmetric Mosaic Gallery (per-row AetherReveal scroll animations!) */}
                {parsed.gallery.length > 0 && (
                  <div className="px-6 space-y-2.5">
                    {/* Row 1: Full-width landscape */}
                    {parsed.gallery[0] && (
                      <AetherReveal variant="zoom">
                        <button
                          type="button"
                          onClick={() => setLightboxIdx(0)}
                          className="relative w-full aspect-[3/2] rounded-[12px] overflow-hidden block bg-slate-100 cursor-zoom-in group shadow-xs"
                        >
                          <Image
                            src={parsed.gallery[0]}
                            alt="Moment 1"
                            fill
                            unoptimized
                            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        </button>
                      </AetherReveal>
                    )}

                    {/* Row 2: Asymmetric split (38% portrait + 62% landscape) */}
                    {(parsed.gallery[1] || parsed.gallery[2]) && (
                      <div className="grid grid-cols-12 gap-2.5">
                        {parsed.gallery[1] && (
                          <AetherReveal
                            variant="left"
                            className={parsed.gallery[2] ? "col-span-5" : "col-span-12"}
                          >
                            <button
                              type="button"
                              onClick={() => setLightboxIdx(1)}
                              className="relative w-full h-[156px] rounded-[12px] overflow-hidden bg-slate-100 cursor-zoom-in group shadow-xs block"
                            >
                              <Image
                                src={parsed.gallery[1]}
                                alt="Moment 2"
                                fill
                                unoptimized
                                className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                              />
                            </button>
                          </AetherReveal>
                        )}
                        {parsed.gallery[2] && (
                          <AetherReveal variant="right" delay={100} className="col-span-7">
                            <button
                              type="button"
                              onClick={() => setLightboxIdx(2)}
                              className="relative w-full h-[156px] rounded-[12px] overflow-hidden bg-slate-100 cursor-zoom-in group shadow-xs block"
                            >
                              <Image
                                src={parsed.gallery[2]}
                                alt="Moment 3"
                                fill
                                unoptimized
                                className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                              />
                            </button>
                          </AetherReveal>
                        )}
                      </div>
                    )}

                    {/* Row 3: Full-width landscape */}
                    {parsed.gallery[3] && (
                      <AetherReveal variant="up">
                        <button
                          type="button"
                          onClick={() => setLightboxIdx(3)}
                          className="relative w-full aspect-[3/2] rounded-[12px] overflow-hidden block bg-slate-100 cursor-zoom-in group shadow-xs"
                        >
                          <Image
                            src={parsed.gallery[3]}
                            alt="Moment 4"
                            fill
                            unoptimized
                            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        </button>
                      </AetherReveal>
                    )}

                    {/* Row 4+: Two-column portrait split */}
                    {parsed.gallery.length > 4 && (
                      <div className="grid grid-cols-2 gap-2.5">
                        {parsed.gallery.slice(4).map((url, extraIdx) => {
                          const globalIdx = 4 + extraIdx;
                          return (
                            <AetherReveal
                              key={globalIdx}
                              variant={extraIdx % 2 === 0 ? "left" : "right"}
                              delay={(extraIdx % 2) * 90}
                            >
                              <button
                                type="button"
                                onClick={() => setLightboxIdx(globalIdx)}
                                className="relative w-full aspect-[3/4] rounded-[12px] overflow-hidden bg-slate-100 cursor-zoom-in group shadow-xs block"
                              >
                                <Image
                                  src={url}
                                  alt={`Moment ${globalIdx + 1}`}
                                  fill
                                  unoptimized
                                  className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                                />
                              </button>
                            </AetherReveal>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Playable Pre-Wedding YouTube Video Card */}
                {parsed.ytId && (
                  <AetherReveal variant="up" className="px-6 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowVideoModal(true)}
                      className="relative w-full aspect-video rounded-[16px] overflow-hidden bg-[#20364A] shadow-md group cursor-pointer block"
                    >
                      <Image
                        src={parsed.gallery[0] || parsed.coverPhoto}
                        alt="Prewedding Film"
                        fill
                        unoptimized
                        className="object-cover brightness-75 transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <div className="absolute inset-0 bg-[#20364A]/30 flex flex-col items-center justify-center gap-2">
                        <span className="w-13 h-13 rounded-full bg-white/90 text-[#20364A] flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                          <Play className="w-5 h-5 fill-[#20364A] ml-0.5" />
                        </span>
                        <span className="aether-lora text-[11px] font-semibold tracking-[0.16em] uppercase text-white">
                          Putar Film Prewedding
                        </span>
                      </div>
                    </button>
                  </AetherReveal>
                )}
              </section>
            )}

            {/* 5. WEDDING GIFT (METALLIC SILVER-WHITE ATM CARDS) */}
            {parsed.showGift && (
              <section className="px-6 py-14 text-center space-y-5">
                <AetherReveal variant="fade" className="space-y-2">
                  <h2 className="aether-display text-[40px] leading-none text-[#37516D]">
                    Wedding Gift
                  </h2>
                  <p className="aether-lora text-[12px] leading-[1.65] text-[#3B3E41] max-w-[290px] mx-auto">
                    Kehadiran dan doa restu Anda merupakan karunia terindah. Apabila berkenan
                    memberikan tanda kasih, dapat disalurkan melalui tautan berikut.
                  </p>
                </AetherReveal>

                <AetherReveal variant="zoom" delay={120}>
                  <button
                    type="button"
                    onClick={() => setGiftExpanded((v) => !v)}
                    className="inline-flex items-center gap-2 px-7 py-2.5 rounded-full bg-[#37516D] hover:bg-[#20364A] text-white aether-lora text-[12px] font-medium shadow-sm transition-colors cursor-pointer"
                  >
                    <Gift className="w-3.5 h-3.5" />
                    {giftExpanded ? "Tutup Amplop" : "Send Gift"}
                  </button>
                </AetherReveal>

                {giftExpanded && (
                  <div className="space-y-4 pt-2">
                    {parsed.bankAccounts.map((acc, idx) => (
                      <div
                        key={idx}
                        className="relative rounded-[28px] p-5 text-left overflow-hidden shadow-[0_6px_20px_rgba(0,0,0,0.16)] border border-white/80"
                        style={{
                          background:
                            "linear-gradient(135deg, #F8FAFC 0%, #E7ECEF 42%, #F4F6F8 64%, #D7DFE5 100%)",
                        }}
                      >
                        {/* Subtle Satin Diagonal Wave Sheen */}
                        <div
                          className="absolute inset-0 pointer-events-none opacity-60"
                          style={{
                            background:
                              "radial-gradient(ellipse at 80% 10%, rgba(255,255,255,0.95) 0%, transparent 55%), radial-gradient(ellipse at 10% 90%, rgba(180,196,212,0.45) 0%, transparent 60%)",
                          }}
                        />

                        <div className="relative z-10 space-y-4">
                          <div className="flex items-start justify-between gap-2">
                            <GoldEmvChip />
                            <span className="aether-card-sans text-[17px] font-extrabold tracking-tight text-[#20364A] uppercase">
                              {acc.bankName}
                            </span>
                          </div>

                          <div className="space-y-0.5">
                            <p className="aether-card-sans text-[20px] font-semibold tracking-wider text-[#323232] tabular-nums">
                              {acc.accountNumber}
                            </p>
                            {acc.recipientName && (
                              <p className="aether-card-sans text-[13.5px] font-medium text-[#323232]/85">
                                {acc.recipientName}
                              </p>
                            )}
                          </div>

                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => handleCopy(`bank-${idx}`, acc.accountNumber)}
                              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#9EA4AB]/75 hover:bg-[#37516D] text-white aether-card-sans text-[11.5px] font-semibold transition-colors cursor-pointer"
                            >
                              {copiedKey === `bank-${idx}` ? (
                                <>
                                  <Check className="w-3.5 h-3.5" /> Tersalin
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" /> Salin rekening
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}

                    {parsed.giftAddress && (
                      <div
                        className="relative rounded-[28px] p-6 text-center overflow-hidden shadow-[0_6px_20px_rgba(0,0,0,0.14)] border border-white/80 space-y-2"
                        style={{
                          background:
                            "linear-gradient(135deg, #F8FAFC 0%, #E7ECEF 48%, #D7DFE5 100%)",
                        }}
                      >
                        <Gift className="w-9 h-9 text-[#20364A] mx-auto stroke-[1.5]" />
                        <p className="aether-card-sans text-[15px] font-bold text-[#323232]">
                          Kirim Hadiah Fisik
                        </p>
                        <p className="aether-lora text-[12px] leading-[1.6] text-[#3B3E41] max-w-[260px] mx-auto">
                          {parsed.giftAddress}
                        </p>
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => handleCopy("gift-addr", parsed.giftAddress)}
                            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#9EA4AB]/75 hover:bg-[#37516D] text-white aether-card-sans text-[11.5px] font-semibold transition-colors cursor-pointer"
                          >
                            {copiedKey === "gift-addr" ? (
                              <>
                                <Check className="w-3.5 h-3.5" /> Alamat Tersalin
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" /> Salin Alamat
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </section>
            )}

            {/* 6. QR CHECK-IN PASS (PRO / DEMO) */}
            {parsed.showCheckin && (
              <section className="px-6 py-8 text-center">
                <AetherReveal variant="zoom">
                  <div className="mx-auto max-w-[250px] rounded-[24px] bg-white/90 border border-[#264E64]/20 shadow-sm p-5 space-y-2.5">
                    <p className="aether-lora text-[10px] font-semibold tracking-[0.2em] uppercase text-[#6890B9]">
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
                    <p className="aether-lora text-[13px] font-semibold text-[#20364A]">
                      {parsed.decodedGuest}
                    </p>
                  </div>
                </AetherReveal>
              </section>
            )}

            {/* 7. LAYERED POLAROID CLOSING CARD & BRAND FOOTER */}
            <section className="relative px-6 pt-16 pb-12 overflow-hidden">
              <AetherReveal variant="up" className="relative mx-auto max-w-[295px] pt-14">
                {/* Counter-rotated 2px #264E64 Outline Frame */}
                <div
                  className="absolute inset-x-0 top-14 bottom-0 rounded-[20px] border-2 border-[#264E64] pointer-events-none"
                  style={{ transform: "rotate(-5.5deg)" }}
                />

                {/* Translucent Powder-Blue Card (#6890B994) */}
                <div className="relative rounded-[20px] bg-[#6890B9]/65 backdrop-blur-sm px-6 pt-28 pb-9 text-center text-white shadow-md">
                  {/* Top-Right & Bottom-Left Swaying Watercolor Blue Roses */}
                  <div className="aether-sway-left absolute -top-5 -right-6 w-24 h-24 pointer-events-none opacity-95">
                    <Image
                      src={DEFAULT_FLORAL_CORNER}
                      alt=""
                      fill
                      unoptimized
                      className="object-contain"
                    />
                  </div>
                  <div className="aether-sway-right absolute -bottom-6 -left-6 w-24 h-24 pointer-events-none opacity-95">
                    <Image
                      src={DEFAULT_FLORAL_CORNER}
                      alt=""
                      fill
                      unoptimized
                      className="object-contain -scale-x-100"
                    />
                  </div>

                  <AetherReveal variant="fade" delay={140} className="relative z-10 space-y-3">
                    <h2 className="aether-display text-[36px] leading-tight text-white">
                      {parsed.brideNick} &amp; {parsed.groomNick}
                    </h2>
                    <p className="aether-lora text-[12px] leading-[1.7] text-white/95">
                      Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i
                      berkenan hadir serta memberikan doa restu pada hari bahagia kami.
                    </p>
                  </AetherReveal>
                </div>

                {/* Top-Left Overlapping Thick-Border Polaroid Photo */}
                {parsed.closingPhoto && (
                  <AetherReveal variant="rotate" delay={120} className="absolute top-0 left-4 w-[138px] aspect-[4/5] z-20">
                    <div
                      className="relative w-full h-full rounded-[8px] border-[7px] border-white shadow-[0_14px_30px_rgba(32,54,74,0.24)] overflow-hidden bg-white"
                      style={{ transform: "rotate(-3.5deg)" }}
                    >
                      <Image
                        src={parsed.closingPhoto}
                        alt={`${parsed.brideNick} & ${parsed.groomNick}`}
                        fill
                        unoptimized
                        className="object-cover object-center"
                      />
                    </div>
                  </AetherReveal>
                )}
              </AetherReveal>

              {/* Brand Footer */}
              <div className="pt-14 text-center">
                <InvitationBrandFooter
                  branding={invitationData?.branding || null}
                  variant="wedding"
                />
              </div>
            </section>
          </div>
        </div>
        </ScrollRootContext.Provider>

        {/* ─── RIGHT-EDGE PHASE A CHAPTER DOTS ─────────────────────────── */}
        {isOpened && (
          <div
            className="absolute right-2.5 top-1/2 -translate-y-1/2 z-30 flex flex-col items-center gap-1.5"
            aria-label="Navigasi adegan"
          >
            {stageChapters.map((key, idx) => (
              <button
                key={key}
                ref={(el) => {
                  dotRefs.current[idx] = el;
                }}
                type="button"
                onClick={() => jumpToChapter(idx)}
                aria-label={`Adegan ${idx + 1}`}
                className="w-1.5 h-1.5 rounded-full transition-all duration-300 cursor-pointer"
                style={{ backgroundColor: "rgba(32, 54, 74, 0.3)" }}
              />
            ))}
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════
            COVER LOCKSCREEN OVERLAY (EXACT AETHER BLUE SCROLL-DRIVEN EXIT 0 -> 1)
            ════════════════════════════════════════════════════════════════ */}
        <section
          id="cover-section"
          className={`absolute inset-0 z-40 overflow-hidden ${
            isOpened ? "pointer-events-none" : "pointer-events-auto"
          }`}
        >
          <div ref={coverImageRef} className="absolute inset-0 will-change-transform">
            <Image
              src={parsed.coverPhoto}
              alt={`The Wedding of ${parsed.brideNick} & ${parsed.groomNick}`}
              fill
              priority
              unoptimized
              className="object-cover object-top"
            />
          </div>

          {/* Signature Aether Blue Bottom-Up White Mist Fade */}
          <div
            ref={coverOverlayRef}
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "linear-gradient(to top, #FFFFFF 0%, #FFFFFF 17%, rgba(255,255,255,0.92) 30%, rgba(255,255,255,0.5) 44%, rgba(255,255,255,0) 60%)",
            }}
          />

          <div className="relative z-10 h-full flex flex-col justify-end items-center text-center px-6 pb-10 space-y-2">
            <div ref={coverTextRef} className="space-y-1.5 will-change-transform">
              <p className="aether-lora text-[12px] font-light tracking-[0.14em] uppercase text-[#20364A]">
                The Wedding of
              </p>
              <h1 className="aether-display text-[clamp(40px,11vw,48px)] leading-[1.02] text-[#20364A] break-words">
                {parsed.brideNick} &amp; {parsed.groomNick}
              </h1>
              {parsed.akadDateStr && (
                <p className="aether-lora text-[12.5px] text-[#20364A]/90 pb-2">
                  {parsed.akadDateStr}
                </p>
              )}
            </div>

            <div
              ref={coverGuestRef}
              className="pt-1 flex flex-col items-center space-y-0.5 will-change-transform"
            >
              <p className="aether-lora text-[11.5px] font-light text-[#20364A]/80">Dear,</p>
              <p className="aether-lora text-[14.5px] font-semibold text-[#20364A]">
                {parsed.decodedGuest}
              </p>

              {!isOpened && (
                <button
                  type="button"
                  onClick={handleOpenInvitation}
                  className="mt-3 inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-[8px] bg-[#20364A] hover:bg-[#37516D] text-white aether-lora text-[12px] font-medium shadow-[0_8px_22px_rgba(32,54,74,0.28)] active:scale-[0.98] transition-all cursor-pointer pointer-events-auto"
                >
                  <MailOpen className="w-3.5 h-3.5" />
                  Open Invitation
                </button>
              )}
            </div>
          </div>
        </section>

        {/* ─── FLOATING BOTTOM-LEFT NAVY VINYL DISC AUDIO WIDGET ───────── */}
        {isOpened && parsed.musicUrl && (
          <button
            type="button"
            onClick={toggleAudio}
            aria-label={isPlaying ? "Jeda Musik" : "Putar Musik"}
            title={isPlaying ? "Jeda Musik" : "Putar Musik"}
            className="fixed sm:absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-3 z-50 w-11 h-11 rounded-full shadow-[0_6px_18px_rgba(32,54,74,0.3)] cursor-pointer transition-transform active:scale-95"
          >
            <VinylDiscIcon spinning={isPlaying} />
          </button>
        )}

        {/* ─── FLOATING BOTTOM-RIGHT QR CHECK-IN BUTTON ────────────────── */}
        {isOpened && parsed.showCheckin && (
          <button
            type="button"
            onClick={() => setShowQrModal(true)}
            aria-label="Barcode Kehadiran"
            title="Barcode Kehadiran"
            className="fixed sm:absolute bottom-[max(1rem,env(safe-area-inset-bottom))] right-3 z-50 w-10 h-10 rounded-full bg-[#37516D] hover:bg-[#20364A] text-white shadow-[0_6px_18px_rgba(32,54,74,0.28)] flex items-center justify-center cursor-pointer transition-colors"
          >
            <QrCode className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* ─── GALLERY LIGHTBOX MODAL ──────────────────────────────────── */}
      {lightboxIdx !== null && parsed.gallery[lightboxIdx] && (
        <div
          data-aether-modal="true"
          className="fixed inset-0 z-[110] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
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
            className="relative w-full max-w-[440px] aspect-[3/4] max-h-[82vh]"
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

      {/* ─── YOUTUBE PREWEDDING FILM MODAL ───────────────────────────── */}
      {showVideoModal && parsed.ytId && (
        <div
          data-aether-modal="true"
          className="fixed inset-0 z-[110] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowVideoModal(false)}
        >
          <button
            type="button"
            onClick={() => setShowVideoModal(false)}
            aria-label="Tutup video"
            className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div
            className="w-full max-w-2xl aspect-video rounded-2xl overflow-hidden bg-black border border-white/15 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <iframe
              src={`https://www.youtube.com/embed/${parsed.ytId}?autoplay=1&rel=0&modestbranding=1`}
              title="Prewedding Film"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full"
              style={{ border: 0 }}
            />
          </div>
        </div>
      )}

      {/* ─── QR CHECK-IN MODAL ───────────────────────────────────────── */}
      {showQrModal && (
        <div
          data-aether-modal="true"
          className="fixed inset-0 z-[110] bg-black/75 backdrop-blur-sm flex items-center justify-center p-5"
          onClick={() => setShowQrModal(false)}
        >
          <div
            className="bg-white text-[#20364A] rounded-3xl p-6 max-w-xs w-full text-center relative shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowQrModal(false)}
              aria-label="Tutup"
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div>
              <h3 className="text-base font-extrabold text-[#20364A]">Barcode Kehadiran</h3>
              <p className="mt-1 text-xs text-slate-600">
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
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#20364A]">
              {parsed.decodedGuest}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
