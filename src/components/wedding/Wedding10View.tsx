"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Gift,
  MailOpen,
  MapPin,
  Minus,
  Palette,
  Pause,
  Play,
  Plus,
  QrCode,
  RotateCcw,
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

interface RundownItem {
  time: string;
  title: string;
  description?: string;
}

const DEFAULT_ACCENT = "#B1C4CD";
const DEFAULT_VIDEO_SRC = "/templates/wedding-10/bg-video.mp4?v=2";
const DEFAULT_POSTER_SRC = "/templates/wedding-10/poster.webp?v=2";
const DEFAULT_COVER_SRC = "/templates/wedding-10/cover.webp?v=2";
const DEFAULT_GROOM_SRC = "/templates/wedding-10/groom.webp?v=2";
const DEFAULT_BRIDE_SRC = "/templates/wedding-10/bride.webp?v=2";
const DEFAULT_DRESSCODE_BG = "/templates/wedding-10/dresscode-bg.webp?v=2";
const DEFAULT_CLOSING_BG = "/templates/wedding-10/closing-bg.webp?v=2";

const DEFAULT_STORY = [
  {
    year: "2020",
    title: "Pertemuan di Kota Hujan",
    text: "Kami pertama kali bertemu di sebuah kedai kopi kecil di Bogor. Percakapan sederhana sore itu tanpa disangka menjadi awal dari perjalanan panjang yang penuh tawa.",
    photo: "/templates/wedding-10/story-1.webp?v=2",
  },
  {
    year: "2022",
    title: "Tumbuh Bersama",
    text: "Melewati berbagai musim, jarak, dan kesibukan masing-masing mengajarkan kami bahwa rumah bukan sekadar tempat, melainkan rasa tenang saat saling menggenggam.",
    photo: "/templates/wedding-10/story-2.webp?v=2",
  },
  {
    year: "2025",
    title: "Janji di Tepi Laut",
    text: "Di hadapan keluarga tercinta dan debur ombak senja, kami memantapkan hati untuk melangkah menuju ikatan suci pernikahan.",
    photo: "/templates/wedding-10/story-3.webp?v=2",
  },
];

const DEFAULT_STORY_PHOTOS = [
  "/templates/wedding-10/story-1.webp?v=2",
  "/templates/wedding-10/story-2.webp?v=2",
  "/templates/wedding-10/story-3.webp?v=2",
  "/templates/wedding-10/story-4.webp?v=2",
];

const DEFAULT_RUNDOWN: RundownItem[] = [
  {
    time: "08:00",
    title: "Prosesi Akad Nikah",
    description: "Ijab kabul khidmat bersama keluarga inti, wali, dan para saksi.",
  },
  { time: "09:30", title: "Sesi Foto Keluarga" },
  {
    time: "17:00",
    title: "Penyambutan Tamu & Sunset Welcome",
    description: "Sajian minuman segar dan sapa hangat menjelang matahari terbenam.",
  },
  { time: "18:00", title: "Kirab Pengantin" },
  { time: "18:30", title: "Jamuan Makan Malam & Live Acoustic" },
  {
    time: "19:45",
    title: "Pemotongan Kue & Ucapan Syukur",
    description: "Doa bersama serta sambutan hangat dari kedua keluarga besar.",
  },
  { time: "21:00", title: "Penutupan Acara" },
];

const DEFAULT_GALLERY = [
  "/templates/wedding-10/story-1.webp?v=2",
  "/templates/wedding-10/story-2.webp?v=2",
  "/templates/wedding-10/story-3.webp?v=2",
  "/templates/wedding-10/story-4.webp?v=2",
  "/templates/wedding-10/cover.webp?v=2",
  "/templates/wedding-10/groom.webp?v=2",
  "/templates/wedding-10/bride.webp?v=2",
  "/templates/wedding-10/closing-bg.webp?v=2",
];

const DEFAULT_DRESSCODES: DresscodeSwatch[] = [
  { name: "Warm Ivory", hex: "#F2ECE4" },
  { name: "Champagne Sand", hex: "#CBB292" },
  { name: "Olive Mist", hex: "#8F9A89" },
  { name: "Deep Charcoal", hex: "#363636" },
];

const DEMO_COMMENTS: CommentItem[] = [
  {
    id: 1,
    name: "Farhan & Maya",
    comment:
      "Selamat menempuh hidup baru untuk Alvaro & Nadira! Semoga selalu menjadi pasangan yang saling menguatkan, sakinah, mawaddah, warahmah.",
    rsvp_status: "Hadir (2 Orang)",
    created_at: "1 jam lalu",
  },
  {
    id: 2,
    name: "dr. Rina Lestari",
    comment:
      "MasyaAllah ikut bahagia melihat perjalanan cinta kalian akhirnya berlabuh di pelaminan. Sampai jumpa di hari bahagia nanti!",
    rsvp_status: "Hadir (1 Orang)",
    created_at: "6 jam lalu",
  },
  {
    id: 3,
    name: "Om Hendro & Tante Sari",
    comment:
      "Doa terbaik dari keluarga di Bandung. Semoga rumah tangga kalian selalu dilimpahi keberkahan, rezeki, dan ketenteraman.",
    rsvp_status: "Hadir (2 Orang)",
    created_at: "1 hari lalu",
  },
  {
    id: 4,
    name: "Dimas Saputra",
    comment:
      "Mohon maaf belum bisa hadir langsung karena tugas luar kota, semoga seluruh rangkaian acara berjalan lancar dan penuh kebahagiaan!",
    rsvp_status: "Tidak Hadir",
    created_at: "3 hari lalu",
  },
  {
    id: 5,
    name: "Aurel & Bagas",
    comment:
      "Happy wedding lovebirds! Tidak sabar menyaksikan sunset reception kalian berdua.",
    rsvp_status: "Hadir (2 Orang)",
    created_at: "4 hari lalu",
  },
];

const ACCENT_PRESETS = [
  { name: "Zen Slate", hex: "#B1C4CD" },
  { name: "Champagne Gold", hex: "#D6C29F" },
  { name: "Mist Sage", hex: "#B8C9BA" },
  { name: "Dusty Rose", hex: "#D7B8B8" },
  { name: "Pearl Silver", hex: "#E2E8F0" },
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

function normalizeVideoUrl(raw?: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed || trimmed === "https://" || trimmed === "http://") return "";
  if (trimmed.toLowerCase() === "none") return "none";
  if (trimmed.includes("drive.google.com")) {
    const match = trimmed.match(/[-\w]{25,}/);
    if (match) return `https://drive.google.com/uc?export=download&id=${match[0]}`;
  }
  if (trimmed.startsWith("/") || /^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function sanitizeHexColor(raw?: string): string {
  const val = (raw || "").trim();
  return /^#[0-9a-f]{3,8}$/i.test(val) ? val : "";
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

/** Isolated 1-second countdown so timer ticks never re-render the video/parallax tree */
const ZenCountdown = React.memo(function ZenCountdown({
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
    <div className="grid grid-cols-4 gap-2 max-w-[320px] mx-auto">
      {[
        { val: timeLeft.days, label: "Days" },
        { val: timeLeft.hours, label: "Hours" },
        { val: timeLeft.minutes, label: "Minutes" },
        { val: timeLeft.seconds, label: "Seconds" },
      ].map((unit, idx) => (
        <div
          key={unit.label}
          className={`flex flex-col items-center py-2 ${
            idx < 3 ? "border-r border-white/20" : ""
          }`}
        >
          <span className="zen-display text-[32px] sm:text-[36px] leading-none text-white tabular-nums">
            {String(unit.val).padStart(2, "0")}
          </span>
          <span className="mt-1.5 text-[10.5px] uppercase tracking-[0.16em] text-white/70 font-light">
            {unit.label}
          </span>
        </div>
      ))}
    </div>
  );
});

/** Zen Royal scroll-reveal (.reanimate fade / up / left / right / scale) — triggers once for jitter-free mobile Safari scrolling */
const ZenReveal = React.memo(function ZenReveal({
  children,
  variant = "up",
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  variant?: "fade" | "up" | "left" | "right" | "scale";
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
          obs.unobserve(el);
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -16px 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const hiddenTransform =
    variant === "fade"
      ? "none"
      : variant === "scale"
      ? "scale(0.92)"
      : variant === "left"
      ? "translate3d(-44px, 0, 0)"
      : variant === "right"
      ? "translate3d(44px, 0, 0)"
      : "translate3d(0, 26px, 0)";

  const duration = variant === "fade" ? "1.15s" : "0.95s";

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: inView ? 1 : 0,
        transform: inView ? "translate3d(0, 0, 0) scale(1)" : hiddenTransform,
        transition: `opacity ${duration} cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, transform ${duration} cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`,
        willChange: inView ? "auto" : "opacity, transform",
      }}
    >
      {children}
    </div>
  );
});

export default function Wedding10View({ invitationData, guestName, themeId }: Props) {
  const isCustomInvitation = Boolean(invitationData?.id);
  const resolvedThemeId = themeId || invitationData?.id || "wedding-10";

  // ─── Parse Invitation Data (strict optional hiding on custom invitations) ─
  const parsed = useMemo(() => {
    const rawNotes = invitationData?.weddingData
      ? invitationData.weddingData
      : safeJsonParse(invitationData?.notes, null);
    const w = rawNotes && typeof rawNotes === "object" ? rawNotes : {};

    const groomFull =
      String(w.groomName || w.groomFullName || invitationData?.groom_name || "").trim() ||
      (isCustomInvitation ? "Mempelai Pria" : "Alvaro Mahendra Pratama");
    const groomNick =
      String(w.groomNickname || w.groomNickName || "").trim() ||
      groomFull.split(" ")[0] ||
      "Alvaro";
    const groomParents =
      String(w.groomParents || "").trim() ||
      (isCustomInvitation ? "" : "Bapak Ir. Surya Pratama & Ibu Ratna Kusuma");
    const groomIg = String(
      w.groomInstagram || w.groomIg || (isCustomInvitation ? "" : "alvaropratama")
    )
      .replace(/^@/, "")
      .trim();

    const brideFull =
      String(w.brideName || w.brideFullName || invitationData?.bride_name || "").trim() ||
      (isCustomInvitation ? "Mempelai Wanita" : "Nadira Larasati Wibowo");
    const brideNick =
      String(w.brideNickname || w.brideNickName || "").trim() ||
      brideFull.split(" ")[0] ||
      "Nadira";
    const brideParents =
      String(w.brideParents || "").trim() ||
      (isCustomInvitation ? "" : "Bapak Dr. Budi Wibowo & Ibu Melinda Santoso");
    const brideIg = String(
      w.brideInstagram || w.brideIg || (isCustomInvitation ? "" : "nadiralrst")
    )
      .replace(/^@/, "")
      .trim();

    // Events
    const akadTitle = String(w.akadTitle || "").trim() || "Akad Nikah";
    const rawAkadDate = String(
      w.akadDate || invitationData?.event_date || (isCustomInvitation ? "" : "2026-10-18")
    ).trim();
    const akadDateStr = rawAkadDate
      ? safeFormatIndonesianDate(rawAkadDate, rawAkadDate)
      : isCustomInvitation
      ? ""
      : "Minggu, 18 Oktober 2026";
    const akadTime =
      String(w.akadTime || invitationData?.event_time || "").trim() ||
      (isCustomInvitation ? "" : "08.00 - 10.00 WIB");
    const akadLocSplit = splitVenueLines(
      String(
        w.akadLocation ||
          invitationData?.event_location ||
          (isCustomInvitation ? "" : "Glass House Pavilion Uluwatu")
      ),
      String(w.akadAddress || (isCustomInvitation ? "" : "Jl. Raya Uluwatu Pecatu No. 88, Badung, Bali"))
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
      String(w.resepsiTime || "").trim() || (isCustomInvitation ? "" : "17.00 - 21.00 WIB");
    const resepsiLocRaw = String(w.resepsiLocation || "").trim();
    const hasResepsi =
      !isCustomInvitation || Boolean(rawResepsiDate || resepsiTime || resepsiLocRaw);
    const resepsiDateStr = rawResepsiDate
      ? safeFormatIndonesianDate(rawResepsiDate, rawResepsiDate)
      : isCustomInvitation
      ? ""
      : akadDateStr;
    const resepsiLocSplit = splitVenueLines(
      resepsiLocRaw || (isCustomInvitation ? "" : "Tirtha Cliffside Terrace"),
      String(w.resepsiAddress || (isCustomInvitation ? "" : "Jl. Pantai Selatan Gau, Banjar Karang Boma, Bali"))
    );
    const resepsiMapsRaw = String(w.resepsiGmaps || w.resepsiMaps || "").trim();
    const resepsiMaps = resepsiMapsRaw
      ? normalizeUrl(resepsiMapsRaw)
      : isCustomInvitation
      ? ""
      : `https://maps.google.com/?q=${encodeURIComponent(
          `${resepsiLocSplit.place} ${resepsiLocSplit.address}`.trim()
        )}`;

    // Rundown (strictly optional on custom invitation)
    let rundownItems: RundownItem[] = [];
    if (Array.isArray(w.rundown) && w.rundown.length > 0) {
      rundownItems = w.rundown
        .map((r: any) => ({
          time: String(r?.time || "").trim(),
          title: String(r?.title || r?.description || "").trim(),
          description: String(r?.subtitle || r?.desc || "").trim(),
        }))
        .filter((r: RundownItem) => r.time || r.title);
    } else if (typeof invitationData?.schedule === "string" && invitationData.schedule.trim()) {
      rundownItems = invitationData.schedule
        .split(/\r?\n/)
        .map((line: string) => line.trim())
        .filter(Boolean)
        .map((line: string) => {
          const m = line.match(/^\[(.*?)\]\s*(.*)$/) || line.match(/^(\d{1,2}[:.]\d{2})\s*[-–]?\s*(.*)$/);
          if (m) return { time: m[1].trim(), title: m[2].trim() };
          return { time: "", title: line };
        });
    } else if (!isCustomInvitation) {
      rundownItems = DEFAULT_RUNDOWN;
    }

    // Opening verse (strictly optional on custom invitation)
    const quoteText =
      String(w.quote || w.openingQuote || "").trim() ||
      (isCustomInvitation
        ? ""
        : '"Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup dari jenismu sendiri, supaya kamu merasa tenteram kepadanya, dan dijadikan-Nya di antaramu rasa kasih dan sayang."');
    const quoteSource =
      String(w.quoteSource || w.openingQuoteSource || "").trim() ||
      (isCustomInvitation ? "" : "QS. Ar-Rum : 21");

    // Gallery cursive quote (strictly optional on custom invitation)
    const galleryQuote =
      String(w.closingQuote || "").trim() ||
      (isCustomInvitation
        ? ""
        : "Dalam setiap detik yang berlalu, memilihmu adalah keputusan terindah dalam hidupku.");
    const galleryQuoteSource =
      String(w.closingQuoteSource || "").trim() ||
      (isCustomInvitation ? "" : `${groomNick} & ${brideNick}`);

    // Custom accent color (optional)
    const initialAccent = sanitizeHexColor(w.accentColor) || DEFAULT_ACCENT;

    // Live streaming (strictly optional on custom invitation)
    const liveStreamRaw = String(
      w.liveStreamingUrl || w.livestreamLink || (isCustomInvitation ? "" : "https://youtube.com")
    ).trim();
    const liveStreamUrl = liveStreamRaw ? normalizeUrl(liveStreamRaw) : "";

    // Dresscode (strictly optional on custom invitation)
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
        ? "Dengan penuh hormat, kami mengundang tamu berkenan mengenakan busana bernuansa warna bumi & netral berikut."
        : "");
    const hasDresscode =
      !isCustomInvitation || dresscodes.length > 0 || Boolean(dresscodeNote);

    // Gallery (strictly optional on custom invitation)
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

    // Background video + Photos (strict: never leak demo strangers into custom groom/bride portraits)
    const rawBgVideo = normalizeVideoUrl(String(w.bgVideoUrl || "").trim());
    const bgVideoUrl = rawBgVideo === "none" ? "" : rawBgVideo || DEFAULT_VIDEO_SRC;
    const uploadedCover = String(invitationData?.child_photo_url || w.photoCover || "").trim();
    const uploadedHero = String(w.heroPhotoUrl || w.photoHero || "").trim();
    const coverPhoto = uploadedCover || uploadedHero || customGallery[0] || DEFAULT_COVER_SRC;
    const posterPhoto = uploadedHero || uploadedCover || customGallery[0] || DEFAULT_POSTER_SRC;
    const groomPhoto = String(w.groomPhotoUrl || w.photoGroom || "").trim() || (isCustomInvitation ? "" : DEFAULT_GROOM_SRC);
    const bridePhoto = String(w.bridePhotoUrl || w.photoBride || "").trim() || (isCustomInvitation ? "" : DEFAULT_BRIDE_SRC);
    const dresscodeBg = String(w.dresscodeBgUrl || "").trim() || uploadedHero || uploadedCover || customGallery[0] || DEFAULT_DRESSCODE_BG;
    const closingBg = String(w.closingPhotoUrl || w.photoClosing || "").trim() || uploadedCover || customGallery[0] || DEFAULT_CLOSING_BG;

    // Love Story (strictly optional on custom invitation; deduplicated photo assignment)
    const storyPhotoSingle = String(w.storyPhotoUrl || "").trim();
    let storyItems: Array<{ year?: string; title: string; text: string; photo?: string }> = [];
    if (Array.isArray(w.loveStory)) {
      const availableStoryPhotos = Array.from(
        new Set([storyPhotoSingle, ...customGallery].filter(Boolean))
      );
      storyItems = w.loveStory
        .map((s: any, idx: number) => ({
          year: String(s?.year || "").trim(),
          title: String(s?.title || "").trim(),
          text: String(s?.description || s?.story || s?.text || "").trim(),
          photo: String(s?.photo || "").trim() || availableStoryPhotos[idx] || "",
        }))
        .filter((s: any) => s.title || s.text);
    } else if (!isCustomInvitation) {
      storyItems = DEFAULT_STORY;
    }

    const storyPhotos = !isCustomInvitation
      ? DEFAULT_STORY_PHOTOS
      : Array.from(new Set([storyPhotoSingle, ...customGallery].filter(Boolean))).slice(0, 4);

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
        { bankName: "BCA", accountNumber: "7410285931", recipientName: groomFull },
        { bankName: "BNI", accountNumber: "0829416375", recipientName: brideFull },
      ];
    }

    const giftAddress =
      String(invitationData?.gift_address || w.giftAddress || "").trim() ||
      (isCustomInvitation ? "" : "Jl. Dago Pakar Barat No. 42, Cimenyan, Bandung 40198");

    const showGift = bankAccounts.length > 0 || Boolean(giftAddress);
    const showCheckin = !isCustomInvitation || Boolean(invitationData?.is_pro);

    const rawMusic = String(
      invitationData?.music ??
        invitationData?.music_url ??
        (isCustomInvitation
          ? ""
          : "https://drive.google.com/file/d/1J1jrhW12n1f0dhqWpYaJD9rLu6fqOa8s/view?usp=drive_link")
    ).trim();
    const musicUrl =
      rawMusic && rawMusic.toLowerCase() !== "none" ? parseWeddingAudioUrl(rawMusic) : "";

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
      rawAkadDate: rawAkadDate || rawResepsiDate || (isCustomInvitation ? "" : "2026-10-18"),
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
      rundownItems,
      quoteText,
      quoteSource,
      galleryQuote,
      galleryQuoteSource,
      initialAccent,
      liveStreamUrl,
      hasDresscode,
      dresscodes,
      dresscodeNote,
      bgVideoUrl,
      coverPhoto,
      posterPhoto,
      groomPhoto,
      bridePhoto,
      dresscodeBg,
      closingBg,
      storyItems,
      storyPhotos,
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

  // ─── UI State ──────────────────────────────────────────────────────────────
  const [showPreloader, setShowPreloader] = useState(true);
  const [isOpened, setIsOpened] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [giftExpanded, setGiftExpanded] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);

  // Live accent color picker (respects customer's saved accent color from formulir)
  const [accentColor, setAccentColor] = useState(parsed.initialAccent);
  const [accentPickerOpen, setAccentPickerOpen] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    setAccentColor(parsed.initialAccent);
  }, [parsed.initialAccent]);

  // RSVP & Wishes pagination
  const [comments, setComments] = useState<CommentItem[]>(() =>
    isCustomInvitation ? [] : DEMO_COMMENTS
  );
  const [wishesPage, setWishesPage] = useState(1);
  const WISHES_PER_PAGE = 4;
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

  // Direct-DOM refs for zero-re-render 60fps scroll parallax
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const videoStageRef = useRef<HTMLDivElement | null>(null);
  const heroLockupRef = useRef<HTMLDivElement | null>(null);
  const dresscodeBgRef = useRef<HTMLDivElement | null>(null);
  const closingBgRef = useRef<HTMLDivElement | null>(null);
  const storyPhotoRefs = useRef<Array<HTMLDivElement | null>>([]);

  // Brief snappy preloader (dismissible on tap)
  useEffect(() => {
    const t = setTimeout(() => setShowPreloader(false), 650);
    return () => clearTimeout(t);
  }, []);

  // Smart video playback lifecycle: play when opened, pause when hidden or YouTube modal open
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !parsed.bgVideoUrl || videoFailed) return;
    vid.muted = true;

    const syncPlayback = () => {
      if (document.hidden || showVideoModal || !isOpened) {
        vid.pause();
      } else {
        vid.play().catch(() => {});
      }
    };

    syncPlayback();
    document.addEventListener("visibilitychange", syncPlayback);
    return () => {
      document.removeEventListener("visibilitychange", syncPlayback);
    };
  }, [isOpened, showVideoModal, parsed.bgVideoUrl, videoFailed]);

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

  // ─── Direct-DOM 60fps Scroll Parallax Engine (Zero React Re-renders) ──────
  useEffect(() => {
    if (!isOpened) return;
    const scroller = scrollRef.current;
    if (!scroller) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    let rafId = 0;
    let scheduled = false;

    const updateParallax = () => {
      scheduled = false;
      const scrollTop = scroller.scrollTop;
      const vh = scroller.clientHeight || window.innerHeight || 800;
      const maxScroll = Math.max(1, scroller.scrollHeight - vh);
      const ratio = Math.min(1, Math.max(0, scrollTop / maxScroll));

      // 1. Fixed Video Background: gentle cinematic zoom + counter-drift
      if (videoStageRef.current) {
        const vidScale = 1.03 + ratio * 0.09;
        const vidShiftY = -ratio * 24;
        videoStageRef.current.style.transform = `translate3d(0, ${vidShiftY.toFixed(
          2
        )}px, 0) scale(${vidScale.toFixed(4)})`;
      }

      // 2. Hero Lockup: smooth upward parallax & gentle fade as user scrolls past hero
      if (heroLockupRef.current) {
        const heroP = Math.min(1.2, Math.max(0, scrollTop / vh));
        const shiftY = -heroP * 70;
        const op = Math.max(0, 1 - heroP * 1.15);
        heroLockupRef.current.style.transform = `translate3d(0, ${shiftY.toFixed(2)}px, 0)`;
        heroLockupRef.current.style.opacity = op.toFixed(3);
      }

      // 3. Love Story Tilted Photos: alternating parallax depth + tilt
      storyPhotoRefs.current.forEach((el, idx) => {
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const centerDist = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
        const clamped = Math.max(-1.2, Math.min(1.2, centerDist));
        const baseRot = idx % 2 === 0 ? -5.5 : 5.5;
        const shiftY = clamped * (idx % 2 === 0 ? -26 : 26);
        const dynamicRot = baseRot + clamped * (idx % 2 === 0 ? -2.2 : 2.2);
        el.style.transform = `translate3d(0, ${shiftY.toFixed(2)}px, 0) rotate(${dynamicRot.toFixed(
          2
        )}deg)`;
      });

      // 4. Full-Bleed Grayscale Parallax Break Sections (Dresscode & Closing)
      const applyBgParallax = (el: HTMLDivElement | null, strength: number) => {
        if (!el || !el.parentElement) return;
        const rect = el.parentElement.getBoundingClientRect();
        const progress = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
        const clamped = Math.max(-1.2, Math.min(1.2, progress));
        el.style.transform = `translate3d(0, ${(clamped * strength).toFixed(2)}px, 0) scale(1.16)`;
      };

      applyBgParallax(dresscodeBgRef.current, -42);
      applyBgParallax(closingBgRef.current, -54);
    };

    const onScroll = () => {
      if (!scheduled) {
        scheduled = true;
        rafId = requestAnimationFrame(updateParallax);
      }
    };

    updateParallax();
    scroller.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      scroller.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [isOpened]);

  // Keyboard shortcuts for Lightbox / Modals
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxIdx(null);
        setShowVideoModal(false);
        setShowQrModal(false);
        setMenuOpen(false);
        setAccentPickerOpen(false);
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

  const handleOpenInvitation = () => {
    setIsOpened(true);
    if (videoRef.current) {
      videoRef.current.muted = true;
      videoRef.current.play().catch(() => {});
    }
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

  const scrollToSection = useCallback((sectionId: string) => {
    setMenuOpen(false);
    const scroller = scrollRef.current;
    const target = document.getElementById(sectionId);
    if (scroller && target) {
      const top =
        target.getBoundingClientRect().top -
        scroller.getBoundingClientRect().top +
        scroller.scrollTop;
      scroller.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }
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
          setWishesPage(1);
          setRsvpMessage("");
          setRsvpFeedback("Thank you! Your RSVP & wishes have been recorded.");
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
        setWishesPage(1);
        setRsvpMessage("");
        setRsvpFeedback("Thank you for your warm wishes!");
      }
    } catch {
      setRsvpFeedback("Koneksi terganggu. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Gallery rows split (Zen Royal 2-row horizontal strip)
  const galleryRow1 = useMemo(
    () => parsed.gallery.filter((_, i) => i % 2 === 0),
    [parsed.gallery]
  );
  const galleryRow2 = useMemo(
    () => parsed.gallery.filter((_, i) => i % 2 === 1),
    [parsed.gallery]
  );

  // Paginated wishes
  const totalWishesPages = Math.max(1, Math.ceil(comments.length / WISHES_PER_PAGE));
  const paginatedComments = useMemo(() => {
    const start = (wishesPage - 1) * WISHES_PER_PAGE;
    return comments.slice(start, start + WISHES_PER_PAGE);
  }, [comments, wishesPage]);

  // Dynamic drawer menu items (only lists sections actually rendered)
  const navItems = useMemo(() => {
    const items: Array<{ id: string; label: string }> = [
      { id: "zen-opening", label: "Home" },
      { id: "zen-couple", label: "Groom & Bride" },
    ];
    if (parsed.storyItems.length > 0) {
      items.push({ id: "zen-lovestory", label: "Love Story" });
    }
    items.push({ id: "zen-events", label: "Event Details" });
    if (parsed.gallery.length > 0 || parsed.ytId) {
      items.push({ id: "zen-gallery", label: "Gallery" });
    }
    items.push({ id: "zen-rsvp", label: "RSVP & Wishes" });
    if (parsed.showGift) {
      items.push({ id: "zen-gift", label: "Wedding Gift" });
    }
    return items;
  }, [parsed.storyItems.length, parsed.gallery.length, parsed.ytId, parsed.showGift]);

  return (
    <div
      className="fixed inset-0 w-full h-[100dvh] bg-black text-white overflow-hidden select-none flex"
      style={
        {
          "--zen-accent": accentColor,
          fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
        } as React.CSSProperties
      }
    >
      {/* Google Fonts: Cormorant Garamond (Magna-like high-contrast royal serif), Playfair Display, Corinthia, Plus Jakarta Sans */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Corinthia:wght@400;700&family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;0,600;1,300;1,400&family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&family=Plus+Jakarta+Sans:ital,wght@0,200;0,300;0,400;0,500;0,600;0,700;0,800;1,300;1,400&display=swap"
      />

      <style jsx global>{`
        .zen-display {
          font-family: 'Cormorant Garamond', Georgia, serif;
          font-weight: 400;
        }
        .zen-serif {
          font-family: 'Playfair Display', Georgia, serif;
        }
        .zen-script {
          font-family: 'Corinthia', cursive;
        }
        .zen-accent-text {
          color: var(--zen-accent);
        }
        .zen-accent-border {
          border-color: var(--zen-accent);
        }
        .zen-accent-bg {
          background-color: var(--zen-accent);
        }
        .zen-scroll-hidden::-webkit-scrollbar {
          display: none;
        }
        .zen-scroll-hidden {
          -ms-overflow-style: none;
          scrollbar-width: none;
          overscroll-behavior-y: contain;
          -webkit-overflow-scrolling: touch;
        }
        @keyframes zenScrollCue {
          0%, 100% { transform: translateY(0); opacity: 0.55; }
          50% { transform: translateY(8px); opacity: 1; }
        }
        @keyframes zenPreloaderPulse {
          0%, 100% { transform: scale(1); opacity: 0.85; }
          50% { transform: scale(1.06); opacity: 1; }
        }
        .zen-scroll-cue {
          animation: zenScrollCue 2.2s ease-in-out infinite;
        }
        .zen-preloader-pulse {
          animation: zenPreloaderPulse 2s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .zen-scroll-cue,
          .zen-preloader-pulse {
            animation: none !important;
          }
        }
      `}</style>

      {parsed.musicUrl && <audio ref={audioRef} src={parsed.musicUrl} loop preload="none" />}

      {/* ─── PRELOADER OVERLAY (ZEN ROYAL MONOGRAM — TAP TO SKIP) ────── */}
      <div
        onClick={() => setShowPreloader(false)}
        className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/92 backdrop-blur-md transition-opacity duration-500 ${
          showPreloader ? "opacity-100 pointer-events-auto cursor-pointer" : "opacity-0 pointer-events-none"
        }`}
      >
        <p className="zen-serif text-[12px] font-bold tracking-[0.28em] uppercase text-white/75 mb-4">
          THE WEDDING OF
        </p>
        <div className="zen-serif zen-preloader-pulse text-[78px] sm:text-[92px] leading-none text-white tracking-tight flex items-center gap-3">
          <span>{parsed.groomNick.charAt(0)}</span>
          <span className="text-[48px] font-light opacity-50">&amp;</span>
          <span>{parsed.brideNick.charAt(0)}</span>
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════════
          DESKTOP LEFT FIXED SHOWCASE PANEL (EXACT ZEN ROYAL SPLIT-SCREEN)
          ════════════════════════════════════════════════════════════════ */}
      <aside className="hidden lg:flex relative flex-1 h-[100dvh] overflow-hidden bg-black items-end p-12 border-r border-white/10">
        <Image
          src={parsed.coverPhoto}
          alt={`${parsed.groomNick} & ${parsed.brideNick}`}
          fill
          priority
          unoptimized
          className="object-cover object-center opacity-75 scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/35" />

        <div className="relative z-10 max-w-lg space-y-4">
          <p className="text-xs font-medium tracking-[0.26em] uppercase zen-accent-text">
            The Wedding of
          </p>
          <h2 className="zen-display text-[68px] leading-[0.94] text-white">
            {parsed.groomNick}{" "}
            <span className="text-white/40 text-[52px] mx-1">&amp;</span>{" "}
            {parsed.brideNick}
          </h2>
          <div className="w-24 h-px bg-white/45" />
          {parsed.akadDateStr && (
            <p className="text-xs tracking-[0.22em] uppercase text-white/80 font-light">
              {parsed.akadDateStr}
            </p>
          )}
          <p className="text-xs text-white/55 font-light max-w-sm leading-relaxed pt-2">
            Scroll pada panel undangan di sebelah kanan untuk menikmati pengalaman video latar
            sinematik &amp; efek parallax Zen Royal.
          </p>
        </div>
      </aside>

      {/* ════════════════════════════════════════════════════════════════
          MAIN MOBILE / RIGHT COLUMN STAGE (460px MAX ON DESKTOP)
          ════════════════════════════════════════════════════════════════ */}
      <div className="relative w-full lg:w-[460px] xl:w-[490px] mx-auto lg:mx-0 h-[100dvh] bg-black overflow-hidden shadow-[0_0_90px_rgba(0,0,0,0.85)] shrink-0">
        {/* ─── LAYER 1: FIXED FULL-BLEED BACKGROUND VIDEO / PHOTO STAGE ─ */}
        <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none bg-black">
          <div
            ref={videoStageRef}
            className="relative w-full h-full will-change-transform"
            style={{ transform: "scale(1.03)" }}
          >
            {parsed.bgVideoUrl && !videoFailed ? (
              <video
                ref={videoRef}
                src={parsed.bgVideoUrl}
                poster={parsed.posterPhoto}
                autoPlay
                loop
                muted
                playsInline
                disablePictureInPicture
                preload={isOpened ? "auto" : "metadata"}
                onError={() => setVideoFailed(true)}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <Image
                src={parsed.posterPhoto}
                alt={`${parsed.groomNick} & ${parsed.brideNick}`}
                fill
                unoptimized
                className="object-cover object-center"
              />
            )}
          </div>
          {/* Signature Zen Royal 0.62 dark film veil for ultra-legible typography */}
          <div className="absolute inset-0 bg-black/62" />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.18) 38%, rgba(0,0,0,0.28) 72%, rgba(0,0,0,0.68) 100%)",
            }}
          />
        </div>

        {/* ─── LAYER 2: CONTINUOUS SCROLL CONTENT COLUMN ──────────────── */}
        <div
          ref={scrollRef}
          className={`relative z-10 w-full h-[100dvh] zen-scroll-hidden touch-pan-y ${
            isOpened ? "overflow-y-auto" : "overflow-hidden"
          }`}
        >
          {/* 1. HERO SECTION (#zen-opening, 100dvh) */}
          <section
            id="zen-opening"
            className="relative min-h-[100dvh] flex flex-col justify-between items-center px-7 pt-14 pb-10 text-center"
          >
            <div className="w-full flex flex-col items-center gap-3 pt-4">
              <p className="text-[11px] sm:text-[12px] font-medium tracking-[0.26em] uppercase zen-accent-text">
                The Wedding of
              </p>
              <div className="w-40 h-px bg-white/45" />
            </div>

            {/* Staggered Rendra & Sophie Lockup with Scroll Parallax */}
            <div
              ref={heroLockupRef}
              className="w-full max-w-[340px] mx-auto py-8 will-change-transform"
            >
              <div className="relative py-4">
                <h1 className="zen-display text-left text-[clamp(54px,16vw,78px)] leading-[0.88] text-white tracking-tight">
                  {parsed.groomNick}
                </h1>
                <span
                  className="zen-display absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[clamp(64px,18vw,86px)] leading-none text-white/25 pointer-events-none"
                  aria-hidden="true"
                >
                  &amp;
                </span>
                <h1 className="zen-display text-right text-[clamp(54px,16vw,78px)] leading-[0.88] text-white tracking-tight mt-2">
                  {parsed.brideNick}
                </h1>
              </div>

              <div className="w-48 h-px bg-white/40 mx-auto my-5" />
              {parsed.akadDateStr && (
                <p className="text-[12px] font-medium tracking-[0.22em] uppercase zen-accent-text">
                  {parsed.akadDateStr}
                </p>
              )}
            </div>

            {/* Vertical SCROLL Cue */}
            <div className="flex flex-col items-center gap-2 pb-2 zen-scroll-cue">
              <span className="text-[10px] tracking-[0.34em] uppercase text-white/75 font-medium">
                Scroll
              </span>
              <div className="w-px h-9 bg-gradient-to-b from-white/75 to-transparent" />
            </div>
          </section>

          {/* 2. OPENING VERSE (Optional on custom invitation) */}
          {parsed.quoteText && (
            <section className="px-7 py-20 text-center">
              <ZenReveal variant="fade">
                {parsed.quoteSource && (
                  <h2 className="zen-display text-[40px] sm:text-[46px] leading-tight zen-accent-text mb-5">
                    {parsed.quoteSource}
                  </h2>
                )}
                <p className="text-[13.5px] sm:text-[14.5px] leading-[1.85] font-light italic text-white/92 max-w-[330px] mx-auto">
                  {parsed.quoteText}
                </p>
              </ZenReveal>
            </section>
          )}

          {/* 3. THE GROOM (#zen-couple — Left-Aligned Editorial Showcase) */}
          <section
            id="zen-couple"
            className={`${
              parsed.groomPhoto ? "min-h-[88dvh]" : "py-20"
            } flex flex-col justify-center items-start px-7 py-16 text-left`}
          >
            {parsed.groomPhoto && (
              <ZenReveal variant="left">
                <div className="relative w-[228px] sm:w-[264px] aspect-square rounded-[24px] overflow-hidden border border-white/20 shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
                  <Image
                    src={parsed.groomPhoto}
                    alt={parsed.groomFull}
                    fill
                    unoptimized
                    className="object-cover object-center"
                  />
                </div>
              </ZenReveal>
            )}

            <ZenReveal
              variant="up"
              delay={120}
              className={`${parsed.groomPhoto ? "mt-7" : ""} space-y-2 max-w-[340px] w-full`}
            >
              <p className="text-[11px] font-medium tracking-[0.22em] uppercase zen-accent-text opacity-80">
                The Groom
              </p>
              <h2 className="zen-display text-[clamp(48px,14vw,74px)] leading-[0.9] text-white break-words">
                {parsed.groomNick}
              </h2>
              <p className="zen-serif text-[20px] sm:text-[22px] text-white/95 leading-snug pt-1 break-words">
                {parsed.groomFull}
              </p>
              {parsed.groomParents && (
                <p className="text-[13.5px] leading-[1.65] font-light text-white/80 pt-1">
                  {parsed.groomParents.toLowerCase().startsWith("putra")
                    ? parsed.groomParents
                    : `Putra dari ${parsed.groomParents}`}
                </p>
              )}
              {parsed.groomIg && (
                <div className="pt-3">
                  <a
                    href={`https://instagram.com/${encodeURIComponent(parsed.groomIg)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-[12px] font-semibold tracking-wide text-[#171717] transition-opacity hover:opacity-90"
                    style={{ backgroundColor: "color-mix(in srgb, var(--zen-accent) 82%, transparent)" }}
                  >
                    <InstagramIcon className="w-3.5 h-3.5" />@{parsed.groomIg}
                  </a>
                </div>
              )}
            </ZenReveal>
          </section>

          {/* 4. THE BRIDE (Mirrored Right-Aligned Editorial Showcase) */}
          <section
            className={`${
              parsed.bridePhoto ? "min-h-[88dvh]" : "py-20"
            } flex flex-col justify-center items-end px-7 py-16 text-right`}
          >
            {parsed.bridePhoto && (
              <ZenReveal variant="right">
                <div className="relative w-[228px] sm:w-[264px] aspect-square rounded-[24px] overflow-hidden border border-white/20 shadow-[0_24px_60px_rgba(0,0,0,0.55)]">
                  <Image
                    src={parsed.bridePhoto}
                    alt={parsed.brideFull}
                    fill
                    unoptimized
                    className="object-cover object-center"
                  />
                </div>
              </ZenReveal>
            )}

            <ZenReveal
              variant="up"
              delay={120}
              className={`${parsed.bridePhoto ? "mt-7" : ""} space-y-2 max-w-[340px] w-full`}
            >
              <p className="text-[11px] font-medium tracking-[0.22em] uppercase zen-accent-text opacity-80">
                The Bride
              </p>
              <h2 className="zen-display text-[clamp(48px,14vw,74px)] leading-[0.9] text-white break-words">
                {parsed.brideNick}
              </h2>
              <p className="zen-serif text-[20px] sm:text-[22px] text-white/95 leading-snug pt-1 break-words">
                {parsed.brideFull}
              </p>
              {parsed.brideParents && (
                <p className="text-[13.5px] leading-[1.65] font-light text-white/80 pt-1">
                  {parsed.brideParents.toLowerCase().startsWith("putri")
                    ? parsed.brideParents
                    : `Putri dari ${parsed.brideParents}`}
                </p>
              )}
              {parsed.brideIg && (
                <div className="pt-3 flex justify-end">
                  <a
                    href={`https://instagram.com/${encodeURIComponent(parsed.brideIg)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-[12px] font-semibold tracking-wide text-[#171717] transition-opacity hover:opacity-90"
                    style={{ backgroundColor: "color-mix(in srgb, var(--zen-accent) 82%, transparent)" }}
                  >
                    <InstagramIcon className="w-3.5 h-3.5" />@{parsed.brideIg}
                  </a>
                </div>
              )}
            </ZenReveal>
          </section>

          {/* 5. LOVE STORY (#zen-lovestory — Alternating Tilted Parallax Photos) */}
          {parsed.storyItems.length > 0 && (
            <section id="zen-lovestory" className="py-20 px-6 overflow-hidden">
              <ZenReveal variant="fade" className="text-center mb-14">
                <p className="text-[11px] font-medium tracking-[0.24em] uppercase text-white/70 mb-2">
                  Kisah Cinta
                </p>
                <h2 className="zen-display text-[36px] sm:text-[40px] leading-[1.15] zen-accent-text max-w-[300px] mx-auto">
                  Jejak Langkah Menuju Selamanya
                </h2>
              </ZenReveal>

              <div className="space-y-14">
                {parsed.storyItems.map((chapter, idx) => {
                  const isEven = idx % 2 === 0;
                  const photoSrc = chapter.photo || parsed.storyPhotos[idx];
                  return (
                    <div key={idx} className="space-y-5">
                      {photoSrc && (
                        <div
                          className={`flex ${
                            isEven ? "justify-end -mr-2" : "justify-start -ml-2"
                          }`}
                        >
                          <div
                            ref={(el) => {
                              storyPhotoRefs.current[idx] = el;
                            }}
                            className="relative w-[195px] sm:w-[210px] aspect-square rounded-[20px] overflow-hidden border border-white/20 shadow-[0_20px_45px_rgba(0,0,0,0.55)] will-change-transform"
                            style={{
                              transform: `rotate(${isEven ? -5.5 : 5.5}deg)`,
                            }}
                          >
                            <Image
                              src={photoSrc}
                              alt={chapter.title || `Story ${idx + 1}`}
                              fill
                              unoptimized
                              className="object-cover object-center"
                            />
                          </div>
                        </div>
                      )}

                      <ZenReveal
                        variant={isEven ? "left" : "right"}
                        className={`max-w-[310px] ${
                          isEven ? "text-left mr-auto" : "text-right ml-auto"
                        }`}
                      >
                        {chapter.year && (
                          <span className="text-[11px] tracking-[0.22em] uppercase zen-accent-text font-semibold block mb-1">
                            {chapter.year}
                          </span>
                        )}
                        {chapter.title && (
                          <h3 className="zen-serif text-[20px] text-white mb-2">
                            {chapter.title}
                          </h3>
                        )}
                        {chapter.text && (
                          <p className="text-[13.5px] leading-[1.78] font-light text-white/85">
                            {chapter.text}
                          </p>
                        )}
                      </ZenReveal>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* 6. SAVE THE DATE & COUNTDOWN (Only rendered when event date exists) */}
          {parsed.rawAkadDate && (
            <section className="py-16 px-6 text-center space-y-6">
              <ZenReveal variant="fade">
                <p className="text-[11px] font-medium tracking-[0.26em] uppercase text-white/75">
                  Save The Date
                </p>
                <h2 className="zen-display text-[36px] sm:text-[40px] leading-[1.15] zen-accent-text mt-2 max-w-[310px] mx-auto">
                  Menghitung Hari Bahagia
                </h2>
              </ZenReveal>

              <ZenReveal variant="up" delay={120}>
                <ZenCountdown rawDate={parsed.rawAkadDate} timeStr={parsed.akadTime} />
              </ZenReveal>

              <ZenReveal variant="up" delay={200}>
                <button
                  type="button"
                  onClick={() =>
                    downloadWeddingIcs({
                      title: `The Wedding of ${parsed.groomNick} & ${parsed.brideNick}`,
                      location: [parsed.akadPlace, parsed.akadAddress].filter(Boolean).join(", "),
                      dateStr: parsed.rawAkadDate,
                      timeStr: parsed.akadTime,
                      filename: `wedding-${parsed.groomNick}-${parsed.brideNick}`,
                    })
                  }
                  className="mt-2 inline-flex items-center gap-2 px-7 py-2.5 rounded-full border zen-accent-border zen-accent-text hover:bg-white/10 text-[12px] font-semibold tracking-[0.16em] uppercase transition-colors cursor-pointer"
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  Save The Date
                </button>
              </ZenReveal>
            </section>
          )}

          {/* 7. EVENTS & RUNDOWN (#zen-events) */}
          <section id="zen-events" className="py-16 px-7 space-y-14">
            {/* Ceremony 1: Left-aligned + right hairline */}
            <ZenReveal variant="left" className="text-left space-y-2.5">
              <div className="flex items-center gap-4">
                <h2 className="zen-display text-[38px] leading-none zen-accent-text shrink-0">
                  {parsed.akadTitle}
                </h2>
                <div className="h-px flex-1 bg-white/35" />
              </div>
              {parsed.akadDateStr && (
                <p className="text-[14px] font-semibold text-white pt-1">{parsed.akadDateStr}</p>
              )}
              {parsed.akadTime && (
                <p className="text-[13px] font-light text-white/80">{parsed.akadTime}</p>
              )}
              {parsed.akadPlace && (
                <p className="text-[14px] font-semibold text-white pt-1.5">{parsed.akadPlace}</p>
              )}
              {parsed.akadAddress && (
                <p className="text-[12.5px] leading-[1.6] font-light text-white/75 max-w-[300px]">
                  {parsed.akadAddress}
                </p>
              )}
              {parsed.akadMaps && (
                <div className="pt-2">
                  <a
                    href={parsed.akadMaps}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full border zen-accent-border zen-accent-text hover:bg-white/10 text-[11px] font-semibold tracking-[0.14em] uppercase transition-colors"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    Google Maps
                  </a>
                </div>
              )}
            </ZenReveal>

            {/* Ceremony 2: Resepsi (Right-aligned + left hairline) */}
            {parsed.hasResepsi && (
              <ZenReveal variant="right" className="text-right space-y-2.5">
                <div className="flex items-center gap-4">
                  <div className="h-px flex-1 bg-white/35" />
                  <h2 className="zen-display text-[38px] leading-none zen-accent-text shrink-0">
                    {parsed.resepsiTitle}
                  </h2>
                </div>
                {parsed.resepsiDateStr && (
                  <p className="text-[14px] font-semibold text-white pt-1">
                    {parsed.resepsiDateStr}
                  </p>
                )}
                {parsed.resepsiTime && (
                  <p className="text-[13px] font-light text-white/80">{parsed.resepsiTime}</p>
                )}
                {parsed.resepsiPlace && (
                  <p className="text-[14px] font-semibold text-white pt-1.5">
                    {parsed.resepsiPlace}
                  </p>
                )}
                {parsed.resepsiAddress && (
                  <p className="text-[12.5px] leading-[1.6] font-light text-white/75 max-w-[300px] ml-auto">
                    {parsed.resepsiAddress}
                  </p>
                )}
                {parsed.resepsiMaps && (
                  <div className="pt-2 flex justify-end">
                    <a
                      href={parsed.resepsiMaps}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full border zen-accent-border zen-accent-text hover:bg-white/10 text-[11px] font-semibold tracking-[0.14em] uppercase transition-colors"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      Google Maps
                    </a>
                  </div>
                )}
              </ZenReveal>
            )}

            {/* Vertical White Timeline Rail: Rundown */}
            {parsed.rundownItems.length > 0 && (
              <div className="pt-4">
                <ZenReveal variant="fade" className="mb-7">
                  <h2 className="zen-display text-[36px] leading-none zen-accent-text">
                    Rundown
                  </h2>
                </ZenReveal>

                <div className="relative pl-7 border-l border-white/35 space-y-6">
                  {parsed.rundownItems.map((slot, idx) => (
                    <ZenReveal key={idx} variant="up" delay={idx * 65} className="relative">
                      <span
                        className="absolute -left-[33px] top-1.5 w-2.5 h-2.5 rounded-full bg-white ring-4 ring-black/70"
                        aria-hidden="true"
                      />
                      {slot.time && (
                        <p className="text-[11px] font-bold tracking-[0.18em] uppercase zen-accent-text">
                          {slot.time}
                        </p>
                      )}
                      <p className="text-[15px] font-semibold text-white mt-0.5">{slot.title}</p>
                      {slot.description && (
                        <p className="text-[12.5px] font-light text-white/70 leading-relaxed mt-0.5">
                          {slot.description}
                        </p>
                      )}
                    </ZenReveal>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* 8. LIVE STREAMING (Rotated Vertical Label Left + Card) */}
          {parsed.liveStreamUrl && (
            <section className="py-16 px-6">
              <div className="flex items-stretch gap-3">
                <div className="w-8 flex items-center justify-center shrink-0">
                  <span
                    className="text-[11px] font-semibold tracking-[0.34em] uppercase zen-accent-text whitespace-nowrap"
                    style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
                  >
                    Live Streaming
                  </span>
                </div>

                <ZenReveal variant="up" className="flex-1 space-y-4">
                  <div className="relative w-full aspect-[16/10] rounded-2xl overflow-hidden border border-white/20 shadow-lg">
                    <Image
                      src={parsed.posterPhoto}
                      alt="Live Streaming"
                      fill
                      unoptimized
                      className="object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                      <span className="w-12 h-12 rounded-full bg-white/15 backdrop-blur-md border border-white/40 flex items-center justify-center text-white">
                        <Video className="w-5 h-5" />
                      </span>
                    </div>
                  </div>
                  <h3 className="zen-display text-[30px] leading-[1.15] text-white">
                    Saksikan Siaran Langsung Acara Kami
                  </h3>
                  {parsed.akadDateStr && (
                    <p className="text-[12.5px] font-light text-white/80">
                      {parsed.akadDateStr}
                      {parsed.akadTime ? ` • ${parsed.akadTime}` : ""}
                    </p>
                  )}
                  <a
                    href={parsed.liveStreamUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full border zen-accent-border zen-accent-text hover:bg-white/10 text-[11.5px] font-semibold tracking-[0.16em] uppercase transition-colors"
                  >
                    <Video className="w-3.5 h-3.5" />
                    Join Live
                  </a>
                </ZenReveal>
              </div>
            </section>
          )}

          {/* 9. DRESSCODE (FULL-BLEED GRAYSCALE PARALLAX BREAK) */}
          {parsed.hasDresscode && (
            <section className="relative min-h-[380px] flex items-center overflow-hidden border-y border-white/15 my-6">
              {/* Parallax Full-Bleed Grayscale Backdrop */}
              <div
                ref={dresscodeBgRef}
                className="absolute inset-[-12%] will-change-transform pointer-events-none"
              >
                <Image
                  src={parsed.dresscodeBg}
                  alt="Dresscode"
                  fill
                  unoptimized
                  className="object-cover object-center grayscale brightness-50"
                />
              </div>
              <div className="absolute inset-0 bg-black/45 pointer-events-none" />

              <div className="relative z-10 w-full px-7 py-14 flex items-center justify-between gap-4">
                <ZenReveal variant="left" className="flex-1 space-y-5 text-left">
                  <h2 className="zen-display text-[38px] leading-none zen-accent-text">
                    Dresscode
                  </h2>
                  {parsed.dresscodes.length > 0 && (
                    <div className="flex items-center pt-1">
                      {parsed.dresscodes.map((swatch, idx) => (
                        <span
                          key={`${swatch.hex}-${idx}`}
                          className="w-11 h-11 rounded-full border border-white/40 shadow-md -ml-2 first:ml-0"
                          style={{ backgroundColor: swatch.hex || "#FFFFFF" }}
                          title={swatch.name || swatch.hex}
                        />
                      ))}
                    </div>
                  )}
                  {parsed.dresscodeNote && (
                    <p className="text-[13px] leading-[1.68] font-light text-white/90 max-w-[260px]">
                      {parsed.dresscodeNote}
                    </p>
                  )}
                  {parsed.dresscodes.length > 0 && (
                    <p className="text-[10.5px] tracking-[0.16em] uppercase text-white/70">
                      {parsed.dresscodes
                        .map((d) => d.name)
                        .filter(Boolean)
                        .join(" • ")}
                    </p>
                  )}
                </ZenReveal>

                <div className="w-7 flex items-center justify-center shrink-0">
                  <span
                    className="text-[11px] font-semibold tracking-[0.34em] uppercase zen-accent-text whitespace-nowrap"
                    style={{ writingMode: "vertical-rl" }}
                  >
                    Dresscode
                  </span>
                </div>
              </div>
            </section>
          )}

          {/* 10. GALLERY & VIDEO (#zen-gallery — Horizontal Strips + Playable Video + Corinthia Quote) */}
          {(parsed.gallery.length > 0 || parsed.ytId) && (
            <section id="zen-gallery" className="py-16 space-y-6">
              <ZenReveal variant="fade" className="px-7">
                <p className="text-[11px] font-medium tracking-[0.24em] uppercase text-white/65 mb-1">
                  Galeri Foto
                </p>
                <h2 className="zen-display text-[38px] leading-none zen-accent-text">
                  Bingkai Kenangan
                </h2>
              </ZenReveal>

              {/* Row 1 Horizontal Strip */}
              {galleryRow1.length > 0 && (
                <div className="flex gap-2.5 overflow-x-auto px-7 pb-1 zen-scroll-hidden snap-x snap-mandatory scroll-smooth">
                  {galleryRow1.map((url, idx) => {
                    const globalIdx = idx * 2;
                    return (
                      <button
                        key={`r1-${idx}`}
                        type="button"
                        onClick={() => setLightboxIdx(globalIdx)}
                        className="relative h-[182px] w-[142px] sm:w-[156px] rounded-xl overflow-hidden shrink-0 snap-start border border-white/15 bg-white/5 cursor-zoom-in group"
                      >
                        <Image
                          src={url}
                          alt={`Moment ${globalIdx + 1}`}
                          fill
                          unoptimized
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Row 2 Horizontal Strip (Leads with Playable YouTube Video Thumbnail if available) */}
              {(parsed.ytId || galleryRow2.length > 0) && (
                <div className="flex gap-2.5 overflow-x-auto px-7 pb-1 zen-scroll-hidden snap-x snap-mandatory scroll-smooth">
                  {parsed.ytId && (
                    <button
                      type="button"
                      onClick={() => setShowVideoModal(true)}
                      className="relative h-[182px] w-[275px] sm:w-[290px] rounded-xl overflow-hidden shrink-0 snap-start border border-white/20 bg-black cursor-pointer group"
                    >
                      <Image
                        src={parsed.posterPhoto}
                        alt="Prewedding Film"
                        fill
                        unoptimized
                        className="object-cover brightness-75 transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/25">
                        <span className="w-14 h-14 rounded-full border border-white/80 bg-black/30 backdrop-blur-sm flex items-center justify-center text-white group-hover:scale-110 transition-transform">
                          <Play className="w-5 h-5 fill-white ml-0.5" />
                        </span>
                        <span className="text-[10px] tracking-[0.2em] uppercase text-white/90 font-semibold">
                          Play Film
                        </span>
                      </div>
                    </button>
                  )}

                  {galleryRow2.map((url, idx) => {
                    const globalIdx = idx * 2 + 1;
                    return (
                      <button
                        key={`r2-${idx}`}
                        type="button"
                        onClick={() => setLightboxIdx(globalIdx)}
                        className="relative h-[182px] w-[142px] sm:w-[156px] rounded-xl overflow-hidden shrink-0 snap-start border border-white/15 bg-white/5 cursor-zoom-in group"
                      >
                        <Image
                          src={url}
                          alt={`Moment ${globalIdx + 1}`}
                          fill
                          unoptimized
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Signature Corinthia Cursive Quote (Strictly optional on custom invitations) */}
              {parsed.galleryQuote && (
                <ZenReveal variant="fade" className="px-7 pt-3 text-center">
                  <p className="zen-script text-[30px] sm:text-[34px] leading-[1.15] text-white/90">
                    &ldquo;{parsed.galleryQuote.replace(/^["“]|["”]$/g, "")}&rdquo;
                  </p>
                  {parsed.galleryQuoteSource && (
                    <p className="text-[11px] tracking-[0.18em] uppercase zen-accent-text mt-1">
                      — {parsed.galleryQuoteSource}
                    </p>
                  )}
                </ZenReveal>
              )}
            </section>
          )}

          {/* 11. RSVP & WISHES (#zen-rsvp — Transparent Dark Form + Paginated Feed) */}
          <section id="zen-rsvp" className="py-16 px-7 space-y-8">
            <ZenReveal variant="fade" className="text-left space-y-2">
              <p className="text-[11px] font-medium tracking-[0.24em] uppercase zen-accent-text">
                RSVP &amp; Ucapan
              </p>
              <h2 className="zen-display text-[40px] leading-none text-white">
                Konfirmasi Kehadiran
              </h2>
              <p className="text-[13px] font-light text-white/75 leading-relaxed">
                Konfirmasi kehadiran dan tuliskan doa terbaik Anda untuk hari bahagia kami.
              </p>
            </ZenReveal>

            <ZenReveal variant="up" delay={100}>
              <form onSubmit={handleSubmitRsvp} className="space-y-4">
                <div>
                  <label className="block text-[10.5px] font-semibold tracking-[0.18em] uppercase text-white/70 mb-1.5">
                    Name
                  </label>
                  <input
                    type="text"
                    required
                    value={rsvpName}
                    onChange={(e) => setRsvpName(e.target.value)}
                    placeholder="Nama lengkap Anda"
                    className="w-full px-3.5 py-2.5 bg-transparent border border-white/40 focus:border-white text-[13px] text-white placeholder:text-white/40 focus:outline-none transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-[10.5px] font-semibold tracking-[0.18em] uppercase text-white/70 mb-1.5">
                    Attendance
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(["Hadir", "Tidak Hadir"] as const).map((status) => {
                      const active = rsvpAttendance === status;
                      return (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setRsvpAttendance(status)}
                          className={`py-2.5 text-[11.5px] font-bold tracking-[0.14em] uppercase border transition-colors cursor-pointer ${
                            active
                              ? "zen-accent-bg zen-accent-border text-[#171717]"
                              : "bg-transparent border-white/40 text-white/80 hover:border-white/75"
                          }`}
                        >
                          {status === "Hadir" ? "Attend" : "Not Attend"}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {rsvpAttendance === "Hadir" && (
                  <div>
                    <label className="block text-[10.5px] font-semibold tracking-[0.18em] uppercase text-white/70 mb-1.5">
                      Number of Guests
                    </label>
                    <div className="inline-flex items-center border border-white/40">
                      <button
                        type="button"
                        onClick={() => setRsvpPax((p) => Math.max(1, p - 1))}
                        className="w-10 h-10 flex items-center justify-center text-white hover:bg-white/10 cursor-pointer"
                        aria-label="Kurangi tamu"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-12 text-center text-sm font-bold tabular-nums text-white">
                        {rsvpPax}
                      </span>
                      <button
                        type="button"
                        onClick={() => setRsvpPax((p) => Math.min(5, p + 1))}
                        className="w-10 h-10 flex items-center justify-center text-white hover:bg-white/10 cursor-pointer"
                        aria-label="Tambah tamu"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[10.5px] font-semibold tracking-[0.18em] uppercase text-white/70 mb-1.5">
                    Wishes
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={rsvpMessage}
                    onChange={(e) => setRsvpMessage(e.target.value)}
                    placeholder="Write your wishes and blessings..."
                    className="w-full px-3.5 py-2.5 bg-transparent border border-white/40 focus:border-white text-[13px] text-white placeholder:text-white/40 resize-none focus:outline-none transition-colors"
                  />
                </div>

                {rsvpFeedback && (
                  <p className="text-[12px] zen-accent-text font-medium">{rsvpFeedback}</p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 rounded-full zen-accent-bg text-[#171717] text-[12px] font-bold tracking-[0.18em] uppercase hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
                >
                  {isSubmitting ? "SENDING..." : "SUBMIT"}
                </button>
              </form>
            </ZenReveal>

            {/* Transparent Paginated Wishes Feed */}
            <div className="pt-4 space-y-3">
              <div className="divide-y divide-white/25 border-t border-b border-white/25">
                {paginatedComments.length === 0 ? (
                  <p className="py-8 text-center text-xs text-white/55">
                    Belum ada ucapan. Jadilah yang pertama mengirimkan doa terbaik!
                  </p>
                ) : (
                  paginatedComments.map((c) => (
                    <div key={c.id} className="py-4 text-left space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[13.5px] font-extrabold text-white">{c.name}</p>
                        {c.rsvp_status && (
                          <span className="text-[10px] tracking-wider uppercase zen-accent-text shrink-0">
                            {c.rsvp_status}
                          </span>
                        )}
                      </div>
                      <p className="text-[13px] font-light leading-[1.6] text-white/85 break-words">
                        {c.comment}
                      </p>
                      <p className="text-[10px] italic text-white/50">
                        {formatRelativeTime(c.created_at)}
                      </p>
                    </div>
                  ))
                )}
              </div>

              {totalWishesPages > 1 && (
                <div className="flex items-center justify-between pt-2 text-[11px] text-white/75">
                  <button
                    type="button"
                    disabled={wishesPage <= 1}
                    onClick={() => setWishesPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 border border-white/35 rounded-[4px] disabled:opacity-35 hover:bg-white/10 cursor-pointer"
                  >
                    ← Prev
                  </button>
                  <span className="tabular-nums">
                    {wishesPage} / {totalWishesPages}
                  </span>
                  <button
                    type="button"
                    disabled={wishesPage >= totalWishesPages}
                    onClick={() => setWishesPage((p) => Math.min(totalWishesPages, p + 1))}
                    className="px-3 py-1.5 border border-white/35 rounded-[4px] disabled:opacity-35 hover:bg-white/10 cursor-pointer"
                  >
                    Next →
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* 12. WEDDING GIFT (#zen-gift — Vertical Hairlines + Morphing Frosted Glass Card) */}
          {parsed.showGift && (
            <section id="zen-gift" className="py-16 px-7 text-center flex flex-col items-center">
              <div className="w-px h-14 bg-white/35 mb-8" />

              <ZenReveal variant="fade" className="space-y-3 max-w-[310px]">
                <h2 className="zen-display text-[40px] leading-none zen-accent-text">
                  Wedding Gift
                </h2>
                <p className="text-[13px] font-light leading-[1.7] text-white/80">
                  Kehadiran dan doa restu Anda merupakan karunia terindah. Apabila berkenan
                  memberikan tanda kasih, dapat disalurkan melalui tautan berikut.
                </p>
              </ZenReveal>

              {/* Morphing Frosted Glass Gift Container */}
              <div className="w-full mt-7 flex justify-center">
                {!giftExpanded ? (
                  <button
                    type="button"
                    onClick={() => setGiftExpanded(true)}
                    className="inline-flex items-center gap-2 px-7 py-2.5 rounded-full border zen-accent-border zen-accent-text hover:bg-white/10 text-[12px] font-semibold tracking-[0.16em] uppercase transition-all cursor-pointer"
                  >
                    <Gift className="w-3.5 h-3.5" />
                    Send Gift
                  </button>
                ) : (
                  <div className="w-full rounded-[24px] bg-black/35 backdrop-blur-md border border-white/15 p-5 sm:p-6 text-left space-y-5 shadow-2xl">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold tracking-[0.2em] uppercase zen-accent-text">
                        Digital Envelope
                      </span>
                      <button
                        type="button"
                        onClick={() => setGiftExpanded(false)}
                        className="text-[11px] italic underline text-white/75 hover:text-white cursor-pointer"
                      >
                        CLOSE
                      </button>
                    </div>

                    <div className="space-y-3.5">
                      {parsed.bankAccounts.map((acc, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white/[0.06] border border-white/10"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-11 h-11 rounded-xl bg-white text-black font-extrabold text-[10px] flex items-center justify-center px-1 text-center leading-tight shrink-0">
                              {acc.bankName.slice(0, 8).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="text-[14px] font-bold tracking-wider tabular-nums text-white truncate">
                                {acc.accountNumber}
                              </p>
                              {acc.recipientName && (
                                <p className="text-[12px] font-light text-white/75 truncate">
                                  {acc.recipientName}
                                </p>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleCopy(`bank-${idx}`, acc.accountNumber)}
                            className="w-9 h-9 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                            title="Salin nomor rekening"
                          >
                            {copiedKey === `bank-${idx}` ? (
                              <Check className="w-4 h-4 text-emerald-300" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      ))}

                      {parsed.giftAddress && (
                        <div className="p-3.5 rounded-2xl bg-white/[0.06] border border-white/10 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold tracking-wider uppercase zen-accent-text">
                              Send Physical Gift
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy("gift-addr", parsed.giftAddress)}
                              className="px-2.5 py-1 rounded-md bg-white/15 hover:bg-white/25 text-[11px] font-semibold text-white inline-flex items-center gap-1 cursor-pointer"
                            >
                              {copiedKey === "gift-addr" ? (
                                <Check className="w-3 h-3 text-emerald-300" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                              {copiedKey === "gift-addr" ? "Copied" : "Copy"}
                            </button>
                          </div>
                          <p className="text-[12.5px] font-light text-white/80 leading-relaxed">
                            {parsed.giftAddress}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="w-px h-14 bg-white/35 mt-8" />
            </section>
          )}

          {/* 13. QR CHECK-IN PASS (PRO / DEMO) */}
          {parsed.showCheckin && (
            <section className="py-10 px-7 text-center">
              <ZenReveal variant="up">
                <div className="mx-auto max-w-[260px] rounded-[24px] bg-black/40 backdrop-blur-md border border-white/15 p-5 space-y-3">
                  <p className="text-[10.5px] font-semibold tracking-[0.22em] uppercase zen-accent-text">
                    Guest Check-In Pass
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowQrModal(true)}
                    className="mx-auto block w-36 h-36 rounded-xl bg-white p-2 cursor-zoom-in"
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
                  <p className="text-[13px] font-semibold text-white">{parsed.decodedGuest}</p>
                </div>
              </ZenReveal>
            </section>
          )}

          {/* 14. CLOSING & FOOTER (FULL-BLEED GRAYSCALE PARALLAX BREAK, 100dvh) */}
          <section className="relative min-h-[96dvh] flex flex-col justify-between items-center text-center px-7 pt-24 pb-12 overflow-hidden border-t border-white/15">
            <div
              ref={closingBgRef}
              className="absolute inset-[-12%] will-change-transform pointer-events-none"
            >
              <Image
                src={parsed.closingBg}
                alt="Closing"
                fill
                unoptimized
                className="object-cover object-center grayscale brightness-50"
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/55 pointer-events-none" />

            <div />

            <ZenReveal variant="fade" className="relative z-10 max-w-[330px] space-y-5">
              <h2 className="zen-display text-[38px] sm:text-[42px] leading-[1.12] zen-accent-text">
                Terima Kasih Atas Doa &amp; Kehadiran Anda
              </h2>
              <p className="text-[13.5px] font-light leading-[1.75] text-white/85">
                Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i
                berkenan hadir serta memberikan doa restu bagi langkah baru kami.
              </p>
              <div className="w-16 h-px bg-white/40 mx-auto my-2" />
              <p className="zen-serif text-[26px] text-white tracking-wide">
                {parsed.groomNick} &amp; {parsed.brideNick}
              </p>
            </ZenReveal>

            <div className="relative z-10 pt-10 w-full">
              <InvitationBrandFooter
                branding={invitationData?.branding || null}
                variant="wedding"
              />
            </div>
          </section>
        </div>

        {/* ════════════════════════════════════════════════════════════════
            COVER LOCKSCREEN OVERLAY (FADES OUT WHEN OPENED)
            ════════════════════════════════════════════════════════════════ */}
        <section
          id="cover-section"
          className={`absolute inset-0 z-40 overflow-hidden transition-all duration-[1000ms] ease-out ${
            isOpened
              ? "opacity-0 scale-[1.06] pointer-events-none"
              : "opacity-100 scale-100 pointer-events-auto"
          }`}
        >
          <Image
            src={parsed.coverPhoto}
            alt={`The Wedding of ${parsed.groomNick} & ${parsed.brideNick}`}
            fill
            priority
            unoptimized
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-black/35" />
          <div
            className="absolute inset-x-0 top-0 h-[42%] pointer-events-none"
            style={{
              background: "linear-gradient(180deg, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0) 100%)",
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-[48%] pointer-events-none"
            style={{
              background: "linear-gradient(0deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0) 100%)",
            }}
          />

          <div className="relative z-10 h-full flex flex-col justify-between items-center text-center px-7 pt-12 pb-10">
            {/* Top Eyebrow */}
            <div className="w-full flex flex-col items-center gap-3">
              <p className="text-[11px] sm:text-[12px] font-medium tracking-[0.26em] uppercase zen-accent-text">
                The Wedding of
              </p>
              <div className="w-40 h-px bg-white/45" />
            </div>

            {/* Center Staggered Couple Lockup */}
            <div className="w-full max-w-[330px] mx-auto">
              <div className="relative py-2">
                <h1 className="zen-display text-left text-[clamp(52px,15.5vw,74px)] leading-[0.88] text-white">
                  {parsed.groomNick}
                </h1>
                <span
                  className="zen-display absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[clamp(62px,17vw,82px)] leading-none text-white/25 pointer-events-none"
                  aria-hidden="true"
                >
                  &amp;
                </span>
                <h1 className="zen-display text-right text-[clamp(52px,15.5vw,74px)] leading-[0.88] text-white mt-2">
                  {parsed.brideNick}
                </h1>
              </div>

              <div className="w-44 h-px bg-white/40 mx-auto my-4" />
              {parsed.akadDateStr && (
                <p className="text-[11.5px] font-medium tracking-[0.22em] uppercase zen-accent-text">
                  {parsed.akadDateStr}
                </p>
              )}
            </div>

            {/* Bottom Guest Block & Open Invitation CTA */}
            <div className="w-full max-w-[300px] flex flex-col items-center space-y-2.5">
              <p className="text-[12.5px] font-light text-white/90">Dear,</p>
              <p className="text-[18px] font-bold tracking-wide text-white">
                {parsed.decodedGuest}
              </p>
              <div className="w-[220px] h-px bg-white/40" />
              <p className="text-[10.5px] italic font-light text-white/70">
                Mohon maaf apabila ada kesalahan penulisan nama atau gelar.
              </p>

              <button
                type="button"
                onClick={handleOpenInvitation}
                className="mt-2 inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full text-[12px] font-bold tracking-[0.14em] uppercase text-[#141414] shadow-[0_12px_30px_rgba(0,0,0,0.4)] hover:opacity-92 active:scale-[0.98] transition-all cursor-pointer"
                style={{ backgroundColor: "color-mix(in srgb, var(--zen-accent) 88%, transparent)" }}
              >
                <MailOpen className="w-3.5 h-3.5" />
                Open Invitation
              </button>
            </div>
          </div>
        </section>

        {/* ─── FLOATING TOP-RIGHT MORPHING HAMBURGER MENU & GLASS DRAWER ─ */}
        {isOpened && (
          <>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? "Tutup menu" : "Buka menu navigasi"}
              className="fixed lg:absolute top-3.5 right-3.5 z-50 w-[56px] h-[44px] rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md border border-white/20 flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <span
                className={`block w-5 h-[1.75px] bg-white transition-transform duration-300 ${
                  menuOpen ? "translate-y-[3.75px] rotate-45" : ""
                }`}
              />
              <span
                className={`block w-5 h-[1.75px] bg-white transition-transform duration-300 ${
                  menuOpen ? "-translate-y-[3.75px] -rotate-45" : ""
                }`}
              />
            </button>

            <div
              className={`fixed lg:absolute top-16 right-3.5 left-3.5 z-40 rounded-[24px] bg-black/60 backdrop-blur-xl border border-white/15 p-6 shadow-2xl transition-all duration-500 origin-top-right ${
                menuOpen
                  ? "opacity-100 scale-100 pointer-events-auto"
                  : "opacity-0 scale-95 pointer-events-none"
              }`}
            >
              <nav className="flex flex-col divide-y divide-white/10">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => scrollToSection(item.id)}
                    className="py-3.5 text-left zen-display text-[26px] leading-none text-white hover:pl-2 transition-all cursor-pointer flex items-center justify-between"
                  >
                    <span>{item.label}</span>
                    <span className="text-xs font-sans zen-accent-text opacity-70">→</span>
                  </button>
                ))}
              </nav>
              <p className="mt-4 pt-3 border-t border-white/10 text-[11px] text-white/55 text-center font-light">
                Select one of the menus above to navigate.
              </p>
            </div>
          </>
        )}

        {/* ─── FLOATING BOTTOM-LEFT AUDIO CONTROL ──────────────────────── */}
        {isOpened && parsed.musicUrl && (
          <button
            type="button"
            onClick={toggleAudio}
            aria-label={isPlaying ? "Pause Music" : "Play Music"}
            title={isPlaying ? "Jeda Musik" : "Putar Musik"}
            className="fixed lg:absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-4 z-50 w-10 h-10 rounded-full bg-black/50 hover:bg-black/75 backdrop-blur-md border border-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>
        )}

        {/* ─── FLOATING BOTTOM-RIGHT CONTROLS (ACCENT PICKER IN DEMO + QR) ─ */}
        {isOpened && (
          <div className="fixed lg:absolute bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-4 z-50 flex flex-col items-end gap-2.5">
            {!isCustomInvitation && accentPickerOpen && (
              <div className="w-[224px] rounded-2xl bg-white text-slate-900 p-3.5 shadow-2xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700">
                    Accent Color
                  </span>
                  <button
                    type="button"
                    onClick={() => setAccentColor(DEFAULT_ACCENT)}
                    className="text-[10px] font-bold text-slate-500 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> Reset
                  </button>
                </div>
                <div className="flex items-center justify-between gap-1.5">
                  {ACCENT_PRESETS.map((p) => (
                    <button
                      key={p.hex}
                      type="button"
                      onClick={() => setAccentColor(p.hex)}
                      title={p.name}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform hover:scale-110 ${
                        accentColor.toLowerCase() === p.hex.toLowerCase()
                          ? "border-slate-900 scale-110"
                          : "border-slate-200"
                      }`}
                      style={{ backgroundColor: p.hex }}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="w-8 h-8 rounded-lg border border-slate-200 cursor-pointer shrink-0"
                    aria-label="Pilih warna aksen"
                  />
                  <span className="text-xs font-mono font-bold text-slate-700 uppercase">
                    {accentColor}
                  </span>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2">
              {!isCustomInvitation && (
                <button
                  type="button"
                  onClick={() => setAccentPickerOpen((v) => !v)}
                  aria-label="Ubah warna aksen tema"
                  title="Coba Warna Aksen"
                  className="w-10 h-10 rounded-full border border-white/40 shadow-lg flex items-center justify-center text-[#141414] cursor-pointer transition-transform active:scale-95"
                  style={{ backgroundColor: accentColor }}
                >
                  <Palette className="w-4 h-4" />
                </button>
              )}

              {parsed.showCheckin && (
                <button
                  type="button"
                  onClick={() => setShowQrModal(true)}
                  aria-label="Barcode Kehadiran"
                  title="Barcode Kehadiran"
                  className="w-10 h-10 rounded-full bg-black/50 hover:bg-black/75 backdrop-blur-md border border-white/25 text-white flex items-center justify-center cursor-pointer"
                >
                  <QrCode className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ─── GALLERY LIGHTBOX MODAL ──────────────────────────────────── */}
      {lightboxIdx !== null && parsed.gallery[lightboxIdx] && (
        <div
          className="fixed inset-0 z-[110] bg-black/92 backdrop-blur-sm flex items-center justify-center p-4"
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
          className="fixed inset-0 z-[110] bg-black/92 backdrop-blur-sm flex items-center justify-center p-4"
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
          className="fixed inset-0 z-[110] bg-black/75 backdrop-blur-sm flex items-center justify-center p-5"
          onClick={() => setShowQrModal(false)}
        >
          <div
            className="bg-white text-slate-900 rounded-3xl p-6 max-w-xs w-full text-center relative shadow-2xl space-y-4"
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
              <h3 className="text-base font-extrabold text-slate-900">Barcode Kehadiran</h3>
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
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
              {parsed.decodedGuest}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
