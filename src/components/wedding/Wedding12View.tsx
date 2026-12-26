"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Mail,
  Pause,
  Play,
  QrCode,
  X,
} from "lucide-react";
import InvitationBrandFooter from "@/components/InvitationBrandFooter";
import {
  downloadWeddingIcs,
  filterValidBankAccounts,
  formatRsvpStatusWithPax,
  parseLocalDate,
  parseWeddingAudioUrl,
  safeDecodeWeddingGuest,
  safeEncodeGuestCode,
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

interface StoryChapter {
  title: string;
  text: string;
  year?: string;
}

interface DresscodeSwatch {
  name: string;
  hex: string;
}

// ─── Default Noir Film Editorial Assets (/templates/wedding-12/) ──────────────
const ASSET_BASE = "/templates/wedding-12";
const DEFAULT_COVER = `${ASSET_BASE}/cover.webp`;
const DEFAULT_SLIDESHOW = [
  `${ASSET_BASE}/slide-1.webp`,
  `${ASSET_BASE}/slide-2.webp`,
  `${ASSET_BASE}/slide-3.webp`,
  `${ASSET_BASE}/slide-4.webp`,
  `${ASSET_BASE}/slide-5.webp`,
];
const DEFAULT_GROOM_PHOTO = `${ASSET_BASE}/groom.webp`;
const DEFAULT_BRIDE_PHOTO = `${ASSET_BASE}/bride.webp`;
const DEFAULT_STORY_PHOTO = `${ASSET_BASE}/story.webp`;
const DEFAULT_DRESSCODE_PHOTO = `${ASSET_BASE}/dresscode.webp`;
const DEFAULT_GIFT_PHOTO = `${ASSET_BASE}/gift.webp`;
const DEFAULT_CLOSING_PHOTO = `${ASSET_BASE}/closing.webp`;

const DEFAULT_GALLERY_TOP = [
  `${ASSET_BASE}/slide-5.webp`,
  `${ASSET_BASE}/slide-2.webp`,
  `${ASSET_BASE}/slide-1.webp`,
  `${ASSET_BASE}/slide-4.webp`,
  `${ASSET_BASE}/slide-3.webp`,
];

const DEFAULT_GALLERY_BOTTOM = [
  `${ASSET_BASE}/gift.webp`,
  `${ASSET_BASE}/closing.webp`,
  `${ASSET_BASE}/dresscode.webp`,
  `${ASSET_BASE}/cover.webp`,
];

const DEFAULT_STORY: StoryChapter[] = [
  {
    title: "The Beginning",
    text: "Our story began like a quiet song—unexpected yet comforting. We met at just the right time, when life was still figuring itself out. What started as casual conversations turned into deep connections, shared dreams, and a sense of home in each other's presence.",
  },
  {
    title: "Growing Love",
    text: "As time passed, we grew not just as individuals, but as a team. We celebrated small wins, braved quiet storms, and found endless reasons to laugh along the way—until every ordinary day felt unmistakably ours.",
  },
  {
    title: "Forever Ahead",
    text: "Now, surrounded by the blessing of our families and dearest friends, we are ready to step into a new chapter—carrying the warmth of yesterday into every tomorrow we will write together.",
  },
];

const DEFAULT_DRESSCODES: DresscodeSwatch[] = [
  { name: "Soft Ivory", hex: "#FFF9F9" },
  { name: "Warm Champagne", hex: "#F4E0CF" },
  { name: "Warm Chestnut", hex: "#8A5E47" },
  { name: "Deep Espresso", hex: "#3A2323" },
];

const DEMO_COMMENTS: CommentItem[] = [
  {
    id: "d1",
    name: "Rendra Mahesa",
    rsvp_status: "Attend",
    comment: "Bahagia dan diberkati selalu Damar dan Clara. Semoga cinta kalian terus bertumbuh hangat hingga menua bersama.",
    created_at: "2 days ago",
  },
  {
    id: "d2",
    name: "Nadia Kartika, Studio Senja",
    rsvp_status: "Attend",
    comment: "Congratulations on your wedding Damar & Clara! Wishing you a lifetime of quiet mornings, laughter, and endless grace.",
    created_at: "4 days ago",
  },
  {
    id: "d3",
    name: "Bapak Antonius Wibowo",
    rsvp_status: "Attend",
    comment: "Selamat menempuh hidup baru untuk ananda berdua. Semoga menjadi keluarga yang rukun, harmonis, dan penuh sukacita.",
    created_at: "6 days ago",
  },
  {
    id: "d4",
    name: "Salsa & Bagus",
    rsvp_status: "Attend",
    comment: "Finally the big day is here! Can't wait to celebrate with you both at Paviliun Senja.",
    created_at: "1 week ago",
  },
  {
    id: "d5",
    name: "Kevin Pratama",
    rsvp_status: "Attend",
    comment: "Best wishes to one of our favorite couples. May your home always be filled with peace and warmth!",
    created_at: "2 weeks ago",
  },
];

const DEMO_BANKS = [
  { bank: "BCA", number: "1234567890", holder: "Damar Pratama" },
  { bank: "BCA", number: "0987654321", holder: "Clara Wijaya" },
];

// ─── Scroll Root Context for Reliable IntersectionObserver Reveals ────────────
const NoirScrollRootContext = createContext<HTMLElement | null>(null);

function NoirReveal({
  children,
  className = "",
  direction = "up",
  delayMs = 0,
}: {
  children: React.ReactNode;
  className?: string;
  direction?: "fade" | "up" | "down" | "left" | "right";
  delayMs?: number;
}) {
  const scrollRoot = useContext(NoirScrollRootContext);
  const elRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = elRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
          } else if (entry.intersectionRatio === 0) {
            setVisible(false);
          }
        }
      },
      {
        root: scrollRoot,
        threshold: 0.12,
        rootMargin: "0px 0px -4% 0px",
      }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [scrollRoot]);

  const hiddenTransform =
    direction === "left"
      ? "translate3d(-32px, 0, 0)"
      : direction === "right"
      ? "translate3d(32px, 0, 0)"
      : direction === "down"
      ? "translate3d(0, -24px, 0)"
      : direction === "up"
      ? "translate3d(0, 26px, 0)"
      : "translate3d(0, 0, 0)";

  return (
    <div
      ref={elRef}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translate3d(0, 0, 0)" : hiddenTransform,
        transitionProperty: "opacity, transform",
        transitionDuration: "1150ms",
        transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
        transitionDelay: visible ? `${delayMs}ms` : "0ms",
        willChange: "opacity, transform",
      }}
    >
      {children}
    </div>
  );
}

function InstagramGlyph({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

// Minimalist hand-drawn style right arrow matching reference
function HairlineArrowRight({ className = "w-28 h-3" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 12"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M1 6H117M117 6L111 1.5M117 6L111 10.5"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function formatRelativeTime(raw?: string): string {
  if (!raw) return "Just now";
  const d = new Date(raw);
  if (isNaN(d.getTime())) return raw;
  const diffMs = Date.now() - d.getTime();
  if (diffMs < 60_000) return "Just now";
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins} minute${mins === 1 ? "" : "s"} ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? "" : "s"} ago`;
  const days = Math.floor(hrs / 24);
  const remHrs = hrs % 24;
  return remHrs > 0
    ? `${days} day${days === 1 ? "" : "s"} ${remHrs} hour${remHrs === 1 ? "" : "s"} ago`
    : `${days} day${days === 1 ? "" : "s"} ago`;
}

function getEnglishDateParts(date: Date) {
  const days = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
  const months = [
    "JANUARY",
    "FEBRUARY",
    "MARCH",
    "APRIL",
    "MAY",
    "JUNE",
    "JULY",
    "AUGUST",
    "SEPTEMBER",
    "OCTOBER",
    "NOVEMBER",
    "DECEMBER",
  ];
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = String(date.getFullYear());
  const yy = yyyy.slice(-2);
  const dayName = days[date.getDay()] || "SATURDAY";
  const monthName = months[date.getMonth()] || "SEPTEMBER";
  return {
    dayName,
    monthName,
    dd,
    mm,
    yyyy,
    yy,
    fullSlash: `${dayName}, ${dd} / ${mm} / ${yyyy}`,
  };
}

export default function Wedding12View({
  invitationData,
  guestName = "Guest",
  themeId = "wedding-12",
}: Props) {
  const isCustomInvitation = Boolean(invitationData?.id);
  const resolvedThemeId = invitationData?.id || themeId || "wedding-12";

  // ─── Parse Invitation Data (Supports Demo + Custom Formulir Overrides) ─────
  const parsed = useMemo(() => {
    const notesObj = safeJsonParse<any>(invitationData?.notes, {});
    const layoutObj = safeJsonParse<any>(invitationData?.layout_config, {});

    const rawFullName = String(invitationData?.full_name || "").trim();
    let groomNick = String(notesObj.groomNick || "").trim();
    let brideNick = String(notesObj.brideNick || "").trim();

    if ((!groomNick || !brideNick) && rawFullName) {
      const split = rawFullName.split(/\s*(?:&|dan|\+)\s*/i);
      if (split.length >= 2) {
        if (!groomNick) groomNick = split[0].trim();
        if (!brideNick) brideNick = split[1].trim();
      }
    }

    if (!isCustomInvitation) {
      groomNick = groomNick || "Damar";
      brideNick = brideNick || "Clara";
    } else {
      groomNick = groomNick || "Mempelai Pria";
      brideNick = brideNick || "Mempelai Wanita";
    }

    const groomFull =
      String(notesObj.groomFull || "").trim() ||
      (isCustomInvitation ? groomNick : "Damar Pratama");
    const brideFull =
      String(notesObj.brideFull || "").trim() ||
      (isCustomInvitation ? brideNick : "Clara Wijaya");

    const groomParents =
      String(notesObj.groomParents || "").trim() ||
      (isCustomInvitation ? "" : "Mr. Hendra Pratama & Mrs. Ratna Dewi");
    const brideParents =
      String(notesObj.brideParents || "").trim() ||
      (isCustomInvitation ? "" : "Mr. Surya Wijaya & Mrs. Melani Kusuma");

    const groomIg =
      String(notesObj.groomInstagram || notesObj.groomIg || "").trim() ||
      (isCustomInvitation ? "" : "@damarpratama");
    const brideIg =
      String(notesObj.brideInstagram || notesObj.brideIg || "").trim() ||
      (isCustomInvitation ? "" : "");

    const normalizeIg = (raw: string) => {
      const clean = raw.replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/\/.*$/, "").trim();
      return clean ? { handle: `@${clean}`, url: `https://instagram.com/${clean}` } : null;
    };

    // Event Date & Times
    const rawEventDate =
      layoutObj?.acara?.date ||
      invitationData?.event_date ||
      notesObj.akadDate ||
      "2027-09-18";
    const parsedDate = parseLocalDate(rawEventDate) || new Date(2027, 8, 18, 12, 0, 0);
    const dateParts = getEnglishDateParts(parsedDate);

    const akadTitle =
      String(notesObj.akadTitle || "").trim() || "CELEBRATION OF MARRIAGE";
    const akadTime =
      String(notesObj.akadTime || invitationData?.event_time || "").trim() ||
      "12:00 - 15:00 WIB";
    const akadVenue =
      String(notesObj.akadVenue || invitationData?.venue_name || "").trim() ||
      "Paviliun Senja, Menteng";
    const akadAddress =
      String(notesObj.akadAddress || invitationData?.venue_address || "").trim() ||
      "Jl. Teuku Umar No. 28, Menteng, Jakarta Pusat";
    const akadMaps =
      String(notesObj.akadMaps || invitationData?.maps_link || "").trim() ||
      "https://maps.google.com/?q=Menteng+Jakarta+Pusat";

    const hasSecondEvent = Boolean(
      isCustomInvitation &&
        notesObj.hasResepsi !== false &&
        (notesObj.resepsiVenue || notesObj.resepsiTime)
    );
    const resepsiTitle = String(notesObj.resepsiTitle || "WEDDING RECEPTION").trim();
    const resepsiDateObj =
      parseLocalDate(notesObj.resepsiDate || rawEventDate) || parsedDate;
    const resepsiDateParts = getEnglishDateParts(resepsiDateObj);
    const resepsiTime = String(notesObj.resepsiTime || "").trim();
    const resepsiVenue = String(notesObj.resepsiVenue || akadVenue).trim();
    const resepsiAddress = String(notesObj.resepsiAddress || akadAddress).trim();
    const resepsiMaps = String(notesObj.resepsiMaps || akadMaps).trim();

    // Opening Quote & Moments Quote
    const openingQuote =
      String(notesObj.openingQuote || notesObj.quote || "").trim() ||
      "We were two separate stories that found a common melody, creating a song that we will sing together for the rest of our lives.";
    const momentsQuote =
      String(notesObj.momentsQuote || "").trim() ||
      "Today, I marry my best friend, the one I laugh with, live for, dream with, and love.";
    const closingText =
      String(notesObj.closingNote || "").trim() ||
      "We can't wait to share this special moment with you. Your presence will make our day even more meaningful.";

    // Photos
    const rawGallery: string[] = Array.isArray(invitationData?.gallery_images)
      ? invitationData.gallery_images.filter(Boolean)
      : [];

    const coverPhoto =
      String(invitationData?.child_photo_url || notesObj.coverPhoto || "").trim() ||
      DEFAULT_COVER;
    const groomPhoto =
      String(notesObj.groomPhoto || "").trim() || DEFAULT_GROOM_PHOTO;
    const bridePhoto =
      String(notesObj.bridePhoto || "").trim() || DEFAULT_BRIDE_PHOTO;
    const storyPhoto =
      String(notesObj.storyPhoto || rawGallery[0] || "").trim() ||
      DEFAULT_STORY_PHOTO;
    const dresscodePhoto =
      String(notesObj.dresscodePhoto || rawGallery[1] || "").trim() ||
      DEFAULT_DRESSCODE_PHOTO;
    const giftPhoto =
      String(notesObj.giftPhoto || rawGallery[2] || "").trim() ||
      DEFAULT_GIFT_PHOTO;
    const closingPhoto =
      String(notesObj.closingPhoto || rawGallery[rawGallery.length - 1] || "").trim() ||
      DEFAULT_CLOSING_PHOTO;

    const slideshowPhotos =
      isCustomInvitation && rawGallery.length >= 2
        ? rawGallery.slice(0, 5)
        : DEFAULT_SLIDESHOW;

    const galleryTop =
      isCustomInvitation && rawGallery.length > 0
        ? rawGallery.filter((_, i) => i % 2 === 0)
        : DEFAULT_GALLERY_TOP;
    const galleryBottom =
      isCustomInvitation && rawGallery.length > 1
        ? rawGallery.filter((_, i) => i % 2 === 1)
        : isCustomInvitation
        ? []
        : DEFAULT_GALLERY_BOTTOM;
    const allGallery = [...galleryTop, ...galleryBottom];

    // Love Story
    let storyItems: StoryChapter[] = [];
    if (Array.isArray(notesObj.loveStoryList)) {
      storyItems = notesObj.loveStoryList
        .map((s: any) => ({
          year: String(s?.year || "").trim(),
          title: String(s?.title || "").trim(),
          text: String(s?.text || s?.story || "").trim(),
        }))
        .filter((s: StoryChapter) => s.title || s.text);
    } else if (!isCustomInvitation) {
      storyItems = DEFAULT_STORY;
    }

    // Dresscode
    let dresscodes: DresscodeSwatch[] = [];
    if (Array.isArray(notesObj.dresscodes)) {
      dresscodes = notesObj.dresscodes
        .filter((d: any) => d && d.hex)
        .map((d: any) => ({
          name: String(d.name || "").trim(),
          hex: String(d.hex).trim(),
        }));
    } else if (!isCustomInvitation) {
      dresscodes = DEFAULT_DRESSCODES;
    }
    const dresscodeNote =
      String(notesObj.dresscodeNote || "").trim() ||
      "We kindly encourage our guests to wear tones from selected color palette.";

    // Bank Accounts
    const customBanks = filterValidBankAccounts(
      notesObj.bankAccounts || invitationData?.bank_accounts
    ).map((b) => ({
      bank: b.bankName || "BANK",
      number: b.accountNumber,
      holder: b.recipientName || groomFull,
    }));
    const bankAccounts = isCustomInvitation ? customBanks : DEMO_BANKS;
    const showGift = bankAccounts.length > 0;

    // Audio
    const musicUrl = parseWeddingAudioUrl(
      invitationData?.music_url || invitationData?.music || ""
    );

    // Guest name & QR
    const decodedGuest =
      safeDecodeWeddingGuest(guestName) ||
      (isCustomInvitation ? "Tamu Undangan" : "Guest");
    const guestCode = safeEncodeGuestCode(decodedGuest);
    const qrPayload = `${resolvedThemeId}|${guestCode}`;
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=12&data=${encodeURIComponent(
      qrPayload
    )}`;

    return {
      groomNick,
      brideNick,
      groomFull,
      brideFull,
      groomInitial: (groomNick[0] || "D").toUpperCase(),
      brideInitial: (brideNick[0] || "C").toUpperCase(),
      groomParents,
      brideParents,
      groomIg: normalizeIg(groomIg),
      brideIg: normalizeIg(brideIg),
      eventDate: parsedDate,
      dateParts,
      akadTitle,
      akadTime,
      akadVenue,
      akadAddress,
      akadMaps,
      hasSecondEvent,
      resepsiTitle,
      resepsiDateParts,
      resepsiTime,
      resepsiVenue,
      resepsiAddress,
      resepsiMaps,
      openingQuote,
      momentsQuote,
      closingText,
      coverPhoto,
      groomPhoto,
      bridePhoto,
      storyPhoto,
      dresscodePhoto,
      giftPhoto,
      closingPhoto,
      slideshowPhotos,
      galleryTop,
      galleryBottom,
      allGallery,
      storyItems,
      dresscodes,
      dresscodeNote,
      bankAccounts,
      showGift,
      musicUrl,
      decodedGuest,
      qrCodeUrl,
      isPro: Boolean(invitationData ? invitationData.is_pro : true),
      branding: invitationData?.branding || null,
    };
  }, [invitationData, isCustomInvitation, guestName, resolvedThemeId]);

  // ─── Interactive States ────────────────────────────────────────────────────
  const [isOpened, setIsOpened] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [giftOpen, setGiftOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [activeSwatchTip, setActiveSwatchTip] = useState<string | null>(null);

  // Live countdown
  const [countdown, setCountdown] = useState({
    days: "00",
    hours: "00",
    minutes: "00",
    seconds: "00",
  });

  // RSVP & Wishes
  const [comments, setComments] = useState<CommentItem[]>(() =>
    isCustomInvitation ? [] : DEMO_COMMENTS
  );
  const [wishesPage, setWishesPage] = useState(1);
  const WISHES_PER_PAGE = 4;
  const [rsvpName, setRsvpName] = useState(
    parsed.decodedGuest &&
      parsed.decodedGuest !== "Tamu Undangan" &&
      parsed.decodedGuest !== "Guest"
      ? parsed.decodedGuest
      : ""
  );
  const [rsvpAttendance, setRsvpAttendance] = useState<"Hadir" | "Tidak Hadir">("Hadir");
  const [rsvpMessage, setRsvpMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rsvpFeedback, setRsvpFeedback] = useState<string | null>(null);

  // Refs for scroll container, audio, and 60fps direct-DOM parallax
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const scrollElRef = useRef<HTMLDivElement | null>(null);
  const [scrollRootEl, setScrollRootEl] = useState<HTMLElement | null>(null);
  const setScrollContainerRef = useCallback((node: HTMLDivElement | null) => {
    scrollElRef.current = node;
    setScrollRootEl(node);
  }, []);

  const groomBgRef = useRef<HTMLDivElement | null>(null);
  const brideBgRef = useRef<HTMLDivElement | null>(null);
  const dresscodeCardRef = useRef<HTMLDivElement | null>(null);
  const closingBgRef = useRef<HTMLDivElement | null>(null);

  // ─── Fixed 5-Photo Ken Burns Slideshow Timer (5000ms cadence) ──────────────
  useEffect(() => {
    if (parsed.slideshowPhotos.length <= 1) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % parsed.slideshowPhotos.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [parsed.slideshowPhotos.length]);

  // ─── Live Countdown Ticker ─────────────────────────────────────────────────
  useEffect(() => {
    const targetMs = parsed.eventDate.getTime();
    const tick = () => {
      const diff = Math.max(0, targetMs - Date.now());
      const d = Math.floor(diff / 86_400_000);
      const h = Math.floor((diff % 86_400_000) / 3_600_000);
      const m = Math.floor((diff % 3_600_000) / 60_000);
      const s = Math.floor((diff % 60_000) / 1000);
      setCountdown({
        days: String(d).padStart(2, "0"),
        hours: String(h).padStart(2, "0"),
        minutes: String(m).padStart(2, "0"),
        seconds: String(s).padStart(2, "0"),
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [parsed.eventDate]);

  // ─── Load Real Comments for Custom Invitations ─────────────────────────────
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

  // ─── 60fps Direct-DOM Scroll Parallax Engine ───────────────────────────────
  useEffect(() => {
    const scroller = scrollElRef.current;
    if (!scroller || !isOpened) return;

    let rafId = 0;
    let scheduled = false;

    const applyParallax = () => {
      scheduled = false;
      const viewRect = scroller.getBoundingClientRect();
      const viewH = viewRect.height || window.innerHeight || 844;

      const shiftLayer = (el: HTMLDivElement | null, rangePx: number, baseScale = 1.1) => {
        if (!el || !el.parentElement) return;
        const rect = el.parentElement.getBoundingClientRect();
        const progress = (rect.top - viewRect.top) / viewH; // -1..1
        const clamped = Math.max(-1.2, Math.min(1.2, progress));
        const y = -clamped * rangePx;
        el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(${baseScale})`;
      };

      shiftLayer(groomBgRef.current, 42, 1.12);
      shiftLayer(brideBgRef.current, 42, 1.12);
      shiftLayer(dresscodeCardRef.current, 24, 1.0);
      shiftLayer(closingBgRef.current, 44, 1.12);
    };

    const onScroll = () => {
      if (scheduled) return;
      scheduled = true;
      rafId = requestAnimationFrame(applyParallax);
    };

    applyParallax();
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      scroller.removeEventListener("scroll", onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isOpened]);

  // ─── Handlers ──────────────────────────────────────────────────────────────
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
    if (!audioRef.current || !parsed.musicUrl) return;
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
    const scroller = scrollElRef.current;
    const target = document.getElementById(sectionId);
    if (scroller && target) {
      const top =
        target.getBoundingClientRect().top -
        scroller.getBoundingClientRect().top +
        scroller.scrollTop;
      scroller.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }
  }, []);

  const handleCopy = useCallback((key: string, value: string) => {
    if (!value) return;
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2200);
  }, []);

  const handleSaveCalendar = () => {
    downloadWeddingIcs({
      title: `The Wedding of ${parsed.groomNick} & ${parsed.brideNick}`,
      dateStr: `${parsed.dateParts.yyyy}-${parsed.dateParts.mm}-${parsed.dateParts.dd}`,
      timeStr: parsed.akadTime,
      location: `${parsed.akadVenue}, ${parsed.akadAddress}`,
      filename: `wedding-${parsed.groomNick.toLowerCase()}-${parsed.brideNick.toLowerCase()}.ics`,
    });
  };

  const handleSubmitRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = rsvpName.trim();
    const cleanMsg = rsvpMessage.trim();
    if (!cleanName || !cleanMsg) return;

    setIsSubmitting(true);
    setRsvpFeedback(null);
    const statusLabel = formatRsvpStatusWithPax(rsvpAttendance, 1);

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
          setRsvpFeedback("Thank you! Your RSVP and warm wishes have been saved.");
        } else {
          setRsvpFeedback("Unable to send wishes right now. Please try again.");
        }
      } else {
        setComments((prev) => [
          {
            id: Date.now(),
            name: cleanName,
            rsvp_status: rsvpAttendance === "Hadir" ? "Attend" : "Not Attend",
            comment: cleanMsg,
            created_at: "Just now",
          },
          ...prev,
        ]);
        setWishesPage(1);
        setRsvpMessage("");
        setRsvpFeedback("Thank you for your warm wishes!");
      }
    } catch {
      setRsvpFeedback("Connection interrupted. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalWishesPages = Math.max(1, Math.ceil(comments.length / WISHES_PER_PAGE));
  const paginatedComments = useMemo(() => {
    const start = (wishesPage - 1) * WISHES_PER_PAGE;
    return comments.slice(start, start + WISHES_PER_PAGE);
  }, [comments, wishesPage]);

  const navItems = useMemo(() => {
    const items: Array<{ id: string; label: string }> = [
      { id: "noir-opening", label: "Home" },
      { id: "noir-couple", label: "Groom & Bride" },
    ];
    if (parsed.storyItems.length > 0) {
      items.push({ id: "noir-lovestory", label: "Love Story" });
    }
    items.push({ id: "noir-events", label: "Event Details" });
    items.push({ id: "noir-rsvp", label: "RSVP & Wishes" });
    if (parsed.allGallery.length > 0) {
      items.push({ id: "noir-gallery", label: "Gallery" });
    }
    if (parsed.showGift) {
      items.push({ id: "noir-gift", label: "Wedding Gift" });
    }
    return items;
  }, [parsed.storyItems.length, parsed.allGallery.length, parsed.showGift]);

  return (
    <div
      className="fixed inset-0 w-full h-[100dvh] bg-black text-white overflow-hidden select-none flex"
      style={{ fontFamily: "'Montserrat', system-ui, -apple-system, sans-serif" }}
    >
      {/* Editorial Fonts: Bodoni Moda (Belgan Aesthetic editorial high-contrast serif), Great Vibes (Antura calligraphic script), WindSong (Rionaldo handwritten quote), Montserrat (Metropolis geometric sans) */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;0,6..96,500;0,6..96,600;1,6..96,400&family=Great+Vibes&family=Montserrat:ital,wght@0,200;0,300;0,400;0,500;0,600;0,700;1,300;1,400&family=WindSong:wght@400;500&display=swap"
      />

      <style jsx global>{`
        .noir-display {
          font-family: 'Bodoni Moda', Georgia, serif;
        }
        .noir-script {
          font-family: 'Great Vibes', cursive;
        }
        .noir-handwritten {
          font-family: 'WindSong', cursive;
        }
        .noir-scroll-hidden::-webkit-scrollbar {
          display: none;
        }
        .noir-scroll-hidden {
          -ms-overflow-style: none;
          scrollbar-width: none;
          overscroll-behavior-y: contain;
          -webkit-overflow-scrolling: touch;
        }
        .noir-glass-pill {
          background-color: rgba(255, 255, 255, 0.28);
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
          border: 1px solid rgba(255, 255, 255, 0.24);
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.28);
        }
        .noir-glass-pill:hover {
          background-color: rgba(255, 255, 255, 0.4);
        }
        @keyframes noirKenBurns {
          0% {
            transform: scale(1);
          }
          100% {
            transform: scale(1.11);
          }
        }
        .noir-ken-burns {
          animation: noirKenBurns 7.5s ease-out forwards;
        }
        @keyframes noirScrollLine {
          0% {
            transform: scaleY(0);
            transform-origin: top;
            opacity: 0.2;
          }
          45% {
            transform: scaleY(1);
            transform-origin: top;
            opacity: 0.95;
          }
          55% {
            transform: scaleY(1);
            transform-origin: bottom;
            opacity: 0.95;
          }
          100% {
            transform: scaleY(0);
            transform-origin: bottom;
            opacity: 0.2;
          }
        }
        .noir-scroll-line {
          animation: noirScrollLine 2.4s cubic-bezier(0.65, 0, 0.35, 1) infinite;
        }
      `}</style>

      {parsed.musicUrl && <audio ref={audioRef} src={parsed.musicUrl} loop preload="none" />}

      {/* ════════════════════════════════════════════════════════════════
          DESKTOP LEFT EDITORIAL SHOWCASE PANEL
          ════════════════════════════════════════════════════════════════ */}
      <aside className="hidden lg:flex relative flex-1 h-[100dvh] overflow-hidden bg-black items-end p-14 border-r border-white/10">
        {parsed.slideshowPhotos.map((src, idx) => (
          <div
            key={`desk-slide-${idx}`}
            className="absolute inset-0 transition-opacity duration-1000 ease-in-out"
            style={{ opacity: idx === activeSlide ? 1 : 0 }}
          >
            <Image
              src={src}
              alt={`${parsed.groomNick} & ${parsed.brideNick}`}
              fill
              priority={idx === 0}
              unoptimized
              className={`object-cover object-center ${
                idx === activeSlide ? "noir-ken-burns" : ""
              }`}
            />
          </div>
        ))}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/30" />

        <div className="relative z-10 max-w-lg space-y-4">
          <p className="text-[11px] font-semibold tracking-[0.26em] uppercase text-white/75">
            Celebration of Marriage
          </p>
          <div className="relative inline-block">
            <span
              className="noir-script absolute -top-6 right-2 text-[110px] leading-none text-white/25 pointer-events-none select-none"
              aria-hidden="true"
            >
              &amp;
            </span>
            <h2 className="noir-display text-[66px] leading-[0.94] font-normal text-white">
              {parsed.groomNick}
              <br />
              {parsed.brideNick}
            </h2>
          </div>
          <div className="w-24 h-px bg-white/45" />
          <p className="text-xs font-medium tracking-[0.22em] uppercase text-white/80">
            {parsed.dateParts.fullSlash}
          </p>
          <p className="text-xs font-light text-white/60 max-w-sm leading-relaxed">
            {parsed.openingQuote}
          </p>
        </div>
      </aside>

      {/* ════════════════════════════════════════════════════════════════
          MOBILE CINEMA VIEWPORT (FULL-BLEED ON MOBILE, 430px ON DESKTOP)
          ════════════════════════════════════════════════════════════════ */}
      <div className="relative w-full lg:w-[430px] h-[100dvh] mx-auto lg:mx-0 bg-black overflow-hidden shrink-0">
        {/* ─── FIXED 5-PHOTO KEN BURNS SLIDESHOW STAGE ─────────────────── */}
        <div className="absolute inset-0 z-0 overflow-hidden bg-black pointer-events-none">
          {parsed.slideshowPhotos.map((src, idx) => (
            <div
              key={`mob-slide-${idx}`}
              className="absolute inset-0 transition-opacity duration-1000 ease-in-out"
              style={{ opacity: idx === activeSlide ? 1 : 0 }}
            >
              <Image
                src={src}
                alt={`Slideshow ${idx + 1}`}
                fill
                priority={idx === 0}
                unoptimized
                className={`object-cover object-center ${
                  idx === activeSlide ? "noir-ken-burns" : ""
                }`}
              />
            </div>
          ))}
          {/* Moody film darkness vignette so white editorial copy stays razor sharp */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(0,0,0,0.58) 0%, rgba(0,0,0,0.48) 45%, rgba(0,0,0,0.74) 100%)",
            }}
          />
        </div>

        {/* ─── COVER / LOCKSCREEN OVERLAY (#cover-section) ─────────────── */}
        <section
          id="cover-section"
          className={`absolute inset-0 z-50 bg-black flex flex-col justify-between items-center text-center px-7 pt-[60px] pb-[52px] transition-all duration-1000 ease-out ${
            isOpened
              ? "opacity-0 pointer-events-none scale-[1.03]"
              : "opacity-100 scale-100"
          }`}
        >
          {/* Full-bleed B&W Double-Exposure Cover Portrait */}
          <div className="absolute inset-0 z-0 bg-black pointer-events-none">
            <Image
              src={parsed.coverPhoto}
              alt={`${parsed.groomNick} & ${parsed.brideNick}`}
              fill
              priority
              unoptimized
              className="object-cover object-center"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0.22) 45%, rgba(0,0,0,0.62) 100%)",
              }}
            />
          </div>

          {/* Top Lockup: Eyebrow + Stacked Names with Translucent & + Date */}
          <div className="relative z-10 w-full flex flex-col items-center">
            <p className="text-[12px] font-semibold tracking-[0.2em] uppercase text-white/95">
              CELEBRATION OF MARRIAGE
            </p>

            <div className="relative mt-3 mb-2.5 flex flex-col items-center">
              <span
                className="noir-script absolute top-1/2 left-1/2 -translate-x-[18%] -translate-y-[46%] text-[112px] leading-none text-white/45 pointer-events-none select-none"
                aria-hidden="true"
              >
                &amp;
              </span>
              <h1 className="noir-display relative z-10 text-[54px] font-normal leading-[0.94] tracking-[-0.01em] text-white">
                <span className="block">{parsed.groomNick}</span>
                <span className="block">{parsed.brideNick}</span>
              </h1>
            </div>

            <p className="text-[12px] font-medium tracking-[0.18em] uppercase text-white/95 mt-1">
              {parsed.dateParts.fullSlash}
            </p>
          </div>

          {/* Bottom Lockup: Dear Guest + Hairline + Disclaimer + Frosted Pill CTA */}
          <div className="relative z-10 w-full max-w-[300px] flex flex-col items-center">
            <p className="text-[12px] font-light text-white/85">Dear,</p>
            <p className="text-[18px] font-bold text-white mt-0.5 tracking-wide">
              {parsed.decodedGuest}
            </p>
            <div className="w-full max-w-[230px] h-px bg-white/45 my-3" />
            <p className="text-[11px] font-light italic text-white/80 leading-relaxed mb-5">
              We apologize if there is any misspelling of name or title.
            </p>
            <button
              type="button"
              onClick={handleOpenInvitation}
              className="noir-glass-pill px-7 py-3 rounded-full text-white text-[11px] font-semibold tracking-[0.14em] uppercase inline-flex items-center justify-center gap-2.5 transition-all cursor-pointer active:scale-95"
            >
              <Mail className="w-3.5 h-3.5 stroke-[2]" />
              <span>OPEN INVITATION</span>
            </button>
          </div>
        </section>

        {/* ─── FIXED FLOATING NAVIGATION MENU (TOP-RIGHT) ──────────────── */}
        {isOpened && (
          <div className="absolute top-3 right-3 z-40 flex flex-col items-end">
            <div
              className="overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                width: menuOpen ? "min(350px, calc(100vw - 24px))" : "52px",
                height: menuOpen ? "458px" : "44px",
                borderRadius: menuOpen ? "24px" : "12px",
                backgroundColor: menuOpen ? "rgba(0, 0, 0, 0.54)" : "rgba(0, 0, 0, 0)",
                backdropFilter: menuOpen ? "blur(18px)" : "none",
                WebkitBackdropFilter: menuOpen ? "blur(18px)" : "none",
                border: menuOpen
                  ? "1px solid rgba(222, 222, 222, 0.14)"
                  : "1px solid transparent",
                boxShadow: menuOpen ? "0 16px 48px rgba(0, 0, 0, 0.45)" : "none",
              }}
            >
              {/* Toggle Bar */}
              <div className="flex justify-end p-2">
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
                  className="w-9 h-8 flex flex-col items-center justify-center gap-[5px] text-white cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-white/60 rounded-lg"
                >
                  {menuOpen ? (
                    <X className="w-5 h-5 stroke-[1.6]" />
                  ) : (
                    <>
                      <span className="w-6 h-[1.5px] bg-white rounded-full block" />
                      <span className="w-6 h-[1.5px] bg-white rounded-full block" />
                    </>
                  )}
                </button>
              </div>

              {/* Expanded Links */}
              {menuOpen && (
                <div className="px-7 pb-6 pt-1 flex flex-col justify-between h-[396px]">
                  <nav className="flex flex-col gap-3.5">
                    {navItems.map((item, idx) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => scrollToSection(item.id)}
                        className="noir-display text-left text-[26px] leading-[1.2] text-white/95 hover:text-white hover:translate-x-1 transition-all cursor-pointer"
                        style={{
                          transitionDelay: `${idx * 35}ms`,
                        }}
                      >
                        {item.label}
                      </button>
                    ))}
                  </nav>

                  <p className="text-[11px] font-light italic text-white/60">
                    Select one of the menus above to navigate.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ─── FIXED FLOATING MUSIC & QR BUTTONS (BOTTOM) ──────────────── */}
        {isOpened && (
          <>
            {parsed.musicUrl && (
              <button
                type="button"
                onClick={toggleAudio}
                aria-label={isPlaying ? "Pause music" : "Play music"}
                className="noir-glass-pill absolute bottom-5 left-5 z-30 w-10 h-10 rounded-full flex items-center justify-center text-white transition-all cursor-pointer active:scale-95"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4 fill-white" />
                ) : (
                  <Play className="w-4 h-4 fill-white ml-0.5" />
                )}
              </button>
            )}

            {parsed.isPro && (
              <button
                type="button"
                onClick={() => setShowQrModal(true)}
                aria-label="QR Check-in"
                className="noir-glass-pill absolute bottom-5 right-5 z-30 w-10 h-10 rounded-full flex items-center justify-center text-white transition-all cursor-pointer active:scale-95"
              >
                <QrCode className="w-4 h-4" />
              </button>
            )}
          </>
        )}

        {/* ════════════════════════════════════════════════════════════════
            MAIN SCROLL-SNAP INVITATION FLOW (13 EDITORIAL SECTIONS)
            ════════════════════════════════════════════════════════════════ */}
        <NoirScrollRootContext.Provider value={scrollRootEl}>
          <div
            ref={setScrollContainerRef}
            className={`relative z-10 w-full h-[100dvh] noir-scroll-hidden ${
              isOpened
                ? "overflow-y-auto snap-y snap-mandatory scroll-smooth"
                : "overflow-hidden"
            }`}
          >
            {/* ─── SECTION 1: HERO (Over Fixed Ken Burns Slideshow) ──────── */}
            <section
              id="noir-hero"
              className="relative min-h-[100dvh] snap-start snap-always flex flex-col justify-between items-center text-center px-7 pt-[62px] pb-14"
            >
              <NoirReveal direction="fade" delayMs={100} className="w-full flex flex-col items-center">
                <p className="text-[12px] font-semibold tracking-[0.2em] uppercase text-white/95">
                  CELEBRATION OF MARRIAGE
                </p>

                <div className="relative mt-3 mb-2.5 flex flex-col items-center">
                  <span
                    className="noir-script absolute top-1/2 left-1/2 -translate-x-[14%] -translate-y-[45%] text-[112px] leading-none text-white/30 pointer-events-none select-none"
                    aria-hidden="true"
                  >
                    &amp;
                  </span>
                  <h2 className="noir-display relative z-10 text-[54px] font-normal leading-[0.94] tracking-[-0.01em] text-white">
                    <span className="block">{parsed.groomNick}</span>
                    <span className="block">{parsed.brideNick}</span>
                  </h2>
                </div>

                <p className="text-[12px] font-medium tracking-[0.18em] uppercase text-white/95 mt-1">
                  {parsed.dateParts.fullSlash}
                </p>
              </NoirReveal>

              {/* Vertical SCROLL Cue */}
              <button
                type="button"
                onClick={() => scrollToSection("noir-opening")}
                aria-label="Scroll to read invitation"
                className="flex flex-col items-center gap-3 text-white/85 cursor-pointer mb-6"
              >
                <span
                  className="text-[10px] font-medium tracking-[0.34em] uppercase"
                  style={{ writingMode: "vertical-rl" }}
                >
                  SCROLL
                </span>
                <span className="w-px h-14 bg-white/75 noir-scroll-line block" />
              </button>
            </section>

            {/* ─── SECTION 2: OPENING MONOGRAM & QUOTE ───────────────────── */}
            <section
              id="noir-opening"
              className="relative min-h-[100dvh] snap-start snap-always flex flex-col justify-between px-7 pt-24 pb-[108px]"
            >
              <div className="flex-1 flex items-center justify-center">
                <NoirReveal direction="up" delayMs={120}>
                  <div className="relative w-44 h-36 flex items-center justify-center">
                    <span className="noir-display absolute top-0 left-3 text-[84px] leading-none font-normal text-white">
                      {parsed.groomInitial}
                    </span>
                    <span
                      className="noir-script relative z-10 text-[58px] leading-none text-white/55 translate-y-2"
                      aria-hidden="true"
                    >
                      &amp;
                    </span>
                    <span className="noir-display absolute bottom-0 right-3 text-[84px] leading-none font-normal text-white">
                      {parsed.brideInitial}
                    </span>
                  </div>
                </NoirReveal>
              </div>

              <NoirReveal direction="up" delayMs={260} className="space-y-2.5 max-w-[330px]">
                <h2 className="noir-display text-[28px] leading-[1.15] text-white">
                  {parsed.groomNick} &amp; {parsed.brideNick}
                </h2>
                <p className="text-[13px] font-light leading-[1.55] text-white/85">
                  &ldquo;{parsed.openingQuote}&rdquo;
                </p>
              </NoirReveal>
            </section>

            {/* ─── SECTION 3: THE GROOM (Full-Bleed Parallax Portrait) ───── */}
            <section
              id="noir-couple"
              className="relative min-h-[100dvh] snap-start snap-always overflow-hidden flex flex-col justify-end px-7 pb-16 bg-black"
            >
              <div
                ref={groomBgRef}
                className="absolute inset-0 -z-0 will-change-transform"
                style={{ transform: "scale(1.12)" }}
              >
                <Image
                  src={parsed.groomPhoto}
                  alt={parsed.groomFull}
                  fill
                  unoptimized
                  className="object-cover object-center"
                />
              </div>

              {/* Bottom editorial dark gradient */}
              <div
                className="absolute inset-x-0 bottom-0 h-[360px] pointer-events-none"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.48) 45%, rgba(0,0,0,0.86) 100%)",
                }}
              />
              <div
                className="absolute inset-x-0 top-0 h-32 pointer-events-none"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0) 100%)",
                }}
              />

              {/* Top-left vertical rotated THE GROOM + hairline */}
              <div className="absolute top-6 left-4 z-10 flex flex-col items-center gap-3 pointer-events-none">
                <span
                  className="text-[11px] font-semibold tracking-[0.26em] uppercase text-white/90"
                  style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
                >
                  THE GROOM
                </span>
                <span className="w-px h-36 bg-white/55 block" />
              </div>

              {/* Bottom-left identity lockup */}
              <div className="relative z-10 pb-8">
                <NoirReveal direction="up" delayMs={120} className="relative">
                  <span
                    className="noir-script absolute -top-5 left-0 text-[62px] leading-none text-white/25 pointer-events-none select-none"
                    aria-hidden="true"
                  >
                    {parsed.groomNick}
                  </span>
                  <h2 className="noir-display relative z-10 text-[50px] leading-[1.02] font-normal text-white">
                    {parsed.groomNick}
                  </h2>
                </NoirReveal>

                <NoirReveal direction="up" delayMs={240} className="mt-1">
                  <p className="text-[18px] font-bold text-white leading-snug">
                    {parsed.groomFull}
                  </p>
                  {parsed.groomParents && (
                    <p className="text-[13px] font-light text-white/85 mt-1 leading-relaxed">
                      Son of
                      <br />
                      {parsed.groomParents}
                    </p>
                  )}
                </NoirReveal>

                <NoirReveal direction="fade" delayMs={360}>
                  <div className="w-full h-px bg-white/55 my-4" />
                  {parsed.groomIg && (
                    <a
                      href={parsed.groomIg.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="noir-glass-pill inline-flex items-center gap-2 px-4 py-2 rounded-full text-[11px] font-semibold tracking-[0.06em] text-white transition-all"
                    >
                      <InstagramGlyph className="w-3.5 h-3.5" />
                      <span>{parsed.groomIg.handle}</span>
                    </a>
                  )}
                </NoirReveal>
              </div>
            </section>

            {/* ─── SECTION 4: THE BRIDE (Full-Bleed Parallax Portrait) ───── */}
            <section
              id="noir-bride"
              className="relative min-h-[100dvh] snap-start snap-always overflow-hidden flex flex-col justify-end px-7 pb-16 bg-black"
            >
              <div
                ref={brideBgRef}
                className="absolute inset-0 -z-0 will-change-transform"
                style={{ transform: "scale(1.12)" }}
              >
                <Image
                  src={parsed.bridePhoto}
                  alt={parsed.brideFull}
                  fill
                  unoptimized
                  className="object-cover object-center"
                />
              </div>

              <div
                className="absolute inset-x-0 bottom-0 h-[360px] pointer-events-none"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.48) 45%, rgba(0,0,0,0.86) 100%)",
                }}
              />
              <div
                className="absolute inset-x-0 top-0 h-32 pointer-events-none"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(0,0,0,0.38) 0%, rgba(0,0,0,0) 100%)",
                }}
              />

              {/* Top-left vertical rotated THE BRIDE + hairline */}
              <div className="absolute top-6 left-4 z-10 flex flex-col items-center gap-3 pointer-events-none">
                <span
                  className="text-[11px] font-semibold tracking-[0.26em] uppercase text-white/90"
                  style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
                >
                  THE BRIDE
                </span>
                <span className="w-px h-36 bg-white/55 block" />
              </div>

              {/* Bottom-left identity lockup */}
              <div className="relative z-10 pb-8">
                <NoirReveal direction="up" delayMs={120} className="relative">
                  <span
                    className="noir-script absolute -top-5 left-0 text-[62px] leading-none text-white/25 pointer-events-none select-none"
                    aria-hidden="true"
                  >
                    {parsed.brideNick}
                  </span>
                  <h2 className="noir-display relative z-10 text-[50px] leading-[1.02] font-normal text-white">
                    {parsed.brideNick}
                  </h2>
                </NoirReveal>

                <NoirReveal direction="up" delayMs={240} className="mt-1">
                  <p className="text-[18px] font-bold text-white leading-snug">
                    {parsed.brideFull}
                  </p>
                  {parsed.brideParents && (
                    <p className="text-[13px] font-light text-white/85 mt-1 leading-relaxed">
                      Daughter of
                      <br />
                      {parsed.brideParents}
                    </p>
                  )}
                </NoirReveal>

                <NoirReveal direction="fade" delayMs={360}>
                  <div className="w-full h-px bg-white/55 my-4" />
                  {parsed.brideIg && (
                    <a
                      href={parsed.brideIg.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="noir-glass-pill inline-flex items-center gap-2 px-4 py-2 rounded-full text-[11px] font-semibold tracking-[0.06em] text-white transition-all"
                    >
                      <InstagramGlyph className="w-3.5 h-3.5" />
                      <span>{parsed.brideIg.handle}</span>
                    </a>
                  )}
                </NoirReveal>
              </div>
            </section>

            {/* ─── SECTION 5: LOVE STORY (Overlapping Square + Horizontal Swipe) */}
            {parsed.storyItems.length > 0 && (
              <section
                id="noir-lovestory"
                className="relative min-h-[100dvh] snap-start snap-always flex flex-col justify-between pt-16 pb-20 overflow-hidden"
              >
                {/* Overlapping Square Thumbnail + Display Headline */}
                <div className="relative px-4 pt-2">
                  <NoirReveal direction="left" delayMs={80}>
                    <div className="relative w-[198px] h-[198px] overflow-hidden bg-black/50">
                      <Image
                        src={parsed.storyPhoto}
                        alt="Our Love Story"
                        fill
                        unoptimized
                        className="object-cover brightness-[0.75]"
                      />
                    </div>
                  </NoirReveal>

                  <NoirReveal
                    direction="right"
                    delayMs={200}
                    className="absolute top-6 left-[148px] right-5 z-10"
                  >
                    <h2 className="noir-display text-[32px] leading-[1.08] font-normal text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]">
                      The Path Where Two Hearts Unite
                    </h2>
                  </NoirReveal>
                </div>

                {/* Horizontally Scrollable Story Chapters */}
                <NoirReveal direction="up" delayMs={280} className="mt-8">
                  <div className="flex gap-8 overflow-x-auto noir-scroll-hidden snap-x snap-mandatory px-6 pb-2">
                    {parsed.storyItems.map((chapter, idx) => (
                      <article
                        key={`story-${idx}`}
                        className={`w-[78%] shrink-0 snap-start ${
                          idx % 2 === 1 ? "pt-24" : "pt-0"
                        }`}
                      >
                        {chapter.year && (
                          <p className="text-[11px] font-medium tracking-[0.22em] uppercase text-white/60 mb-1">
                            {chapter.year}
                          </p>
                        )}
                        <h3 className="noir-display text-[26px] leading-[1.15] text-white mb-2.5">
                          {chapter.title}
                        </h3>
                        <p className="text-[13px] font-light leading-[1.6] text-white/85">
                          {chapter.text}
                        </p>
                      </article>
                    ))}
                  </div>
                </NoirReveal>

                {/* Bottom Swipe Cue */}
                <NoirReveal
                  direction="fade"
                  delayMs={380}
                  className="px-6 mt-4 flex items-center gap-3 text-white/75"
                >
                  <span className="text-[11px] font-light italic tracking-wide">
                    Scroll to read more
                  </span>
                  <HairlineArrowRight className="w-28 h-3 text-white/75" />
                </NoirReveal>
              </section>
            )}

            {/* ─── SECTION 6: SAVE THE DATE / COUNTDOWN ──────────────────── */}
            <section
              id="noir-countdown"
              className="relative min-h-[100dvh] snap-start snap-always flex items-center overflow-hidden"
            >
              {/* Left Vertical Stacked Date Column */}
              <div className="absolute left-5 top-0 bottom-0 flex flex-col items-center pointer-events-none">
                <span className="w-px h-24 bg-white/45 block" />
                <NoirReveal direction="fade" delayMs={100} className="my-5 text-center">
                  <div className="noir-display text-[38px] leading-[1.06] text-white/45 tracking-wide">
                    <div>{parsed.dateParts.dd}</div>
                    <div>{parsed.dateParts.mm}</div>
                    <div>{parsed.dateParts.yy}</div>
                  </div>
                </NoirReveal>
                <span className="w-px flex-1 bg-white/45 block" />
              </div>

              {/* Right-Offset Countdown Block */}
              <div className="pl-[86px] pr-7 w-full">
                <NoirReveal direction="up" delayMs={150}>
                  <h2 className="noir-display text-[28px] leading-[1.15] uppercase text-white tracking-[0.02em]">
                    ALMOST TIME FOR
                    <br />
                    OUR CELEBRATION
                  </h2>
                </NoirReveal>

                <NoirReveal direction="up" delayMs={260}>
                  <div className="grid grid-cols-4 gap-2 mt-6 mb-7 max-w-[260px]">
                    {[
                      { val: countdown.days, label: "Days" },
                      { val: countdown.hours, label: "Hours" },
                      { val: countdown.minutes, label: "Minutes" },
                      { val: countdown.seconds, label: "Seconds" },
                    ].map((unit) => (
                      <div key={unit.label} className="text-center">
                        <div className="text-[24px] font-light tracking-tight text-white tabular-nums">
                          {unit.val}
                        </div>
                        <div className="text-[11px] font-extralight text-white/75 mt-0.5">
                          {unit.label}
                        </div>
                      </div>
                    ))}
                  </div>
                </NoirReveal>

                <NoirReveal direction="up" delayMs={360}>
                  <button
                    type="button"
                    onClick={handleSaveCalendar}
                    className="noir-glass-pill px-8 py-3 rounded-full text-white text-[11px] font-semibold tracking-[0.14em] uppercase transition-all cursor-pointer active:scale-95"
                  >
                    SAVE THE DATE
                  </button>
                </NoirReveal>
              </div>
            </section>

            {/* ─── SECTION 7: EVENT DETAILS ──────────────────────────────── */}
            <section
              id="noir-events"
              className="relative min-h-[100dvh] snap-start snap-always flex flex-col justify-center items-center text-center px-7 py-20 gap-12"
            >
              {/* Primary Event */}
              <div className="w-full max-w-[340px]">
                <NoirReveal direction="up" delayMs={100}>
                  <h2 className="noir-display text-[28px] leading-[1.15] uppercase text-white tracking-[0.02em]">
                    {parsed.akadTitle}
                  </h2>
                </NoirReveal>

                <NoirReveal direction="fade" delayMs={220}>
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 my-6">
                    <div className="border-y border-white/60 py-2.5 text-[12px] font-medium tracking-[0.12em] uppercase text-white/95">
                      {parsed.dateParts.dayName}
                    </div>
                    <div className="flex flex-col items-center px-1">
                      <span className="text-[11px] font-medium tracking-[0.14em] uppercase text-white/80">
                        {parsed.dateParts.monthName.slice(0, 3)}
                      </span>
                      <span className="noir-display text-[34px] leading-none text-white my-0.5">
                        {parsed.dateParts.dd}
                      </span>
                      <span className="text-[12px] font-light tracking-[0.1em] text-white/85">
                        {parsed.dateParts.yyyy}
                      </span>
                    </div>
                    <div className="border-y border-white/60 py-2.5 text-[11px] font-medium tracking-[0.04em] uppercase text-white/95">
                      {parsed.akadTime}
                    </div>
                  </div>
                </NoirReveal>

                <NoirReveal direction="up" delayMs={320} className="space-y-1">
                  <p className="text-[14px] font-semibold text-white">{parsed.akadVenue}</p>
                  <p className="text-[13px] font-light text-white/80 leading-relaxed">
                    {parsed.akadAddress}
                  </p>
                </NoirReveal>

                {parsed.akadMaps && (
                  <NoirReveal direction="up" delayMs={420} className="mt-6">
                    <a
                      href={parsed.akadMaps}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="noir-glass-pill inline-flex items-center justify-center px-8 py-3 rounded-full text-white text-[11px] font-semibold tracking-[0.14em] uppercase transition-all"
                    >
                      GOOGLE MAPS
                    </a>
                  </NoirReveal>
                )}
              </div>

              {/* Optional Second Event (Resepsi, only if filled by customer) */}
              {parsed.hasSecondEvent && (
                <div className="w-full max-w-[340px] pt-6 border-t border-white/20">
                  <NoirReveal direction="up" delayMs={140}>
                    <h3 className="noir-display text-[24px] leading-[1.15] uppercase text-white">
                      {parsed.resepsiTitle}
                    </h3>
                  </NoirReveal>
                  <NoirReveal direction="fade" delayMs={220}>
                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 my-5">
                      <div className="border-y border-white/55 py-2 text-[11px] font-medium tracking-[0.12em] uppercase text-white/90">
                        {parsed.resepsiDateParts.dayName}
                      </div>
                      <div className="flex flex-col items-center px-1">
                        <span className="text-[10px] font-medium tracking-[0.14em] uppercase text-white/80">
                          {parsed.resepsiDateParts.monthName.slice(0, 3)}
                        </span>
                        <span className="noir-display text-[30px] leading-none text-white my-0.5">
                          {parsed.resepsiDateParts.dd}
                        </span>
                        <span className="text-[11px] font-light text-white/85">
                          {parsed.resepsiDateParts.yyyy}
                        </span>
                      </div>
                      <div className="border-y border-white/55 py-2 text-[11px] font-medium text-white/90">
                        {parsed.resepsiTime}
                      </div>
                    </div>
                  </NoirReveal>
                  <p className="text-[14px] font-semibold text-white">{parsed.resepsiVenue}</p>
                  <p className="text-[13px] font-light text-white/80 mt-1 leading-relaxed">
                    {parsed.resepsiAddress}
                  </p>
                  {parsed.resepsiMaps && (
                    <a
                      href={parsed.resepsiMaps}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="noir-glass-pill mt-5 inline-flex items-center justify-center px-7 py-2.5 rounded-full text-white text-[11px] font-semibold tracking-[0.14em] uppercase transition-all"
                    >
                      GOOGLE MAPS
                    </a>
                  )}
                </div>
              )}
            </section>

            {/* ─── SECTION 8: DRESSCODE (Asymmetric Editorial Card + 4 Bars) ─ */}
            {parsed.dresscodes.length > 0 && (
              <section
                id="noir-dresscode"
                className="relative min-h-[100dvh] snap-start snap-always flex items-center justify-center px-6 py-16 overflow-hidden"
              >
                <div className="relative w-full max-w-[350px] h-[510px]">
                  {/* Vertical Portrait Photo Card */}
                  <div
                    ref={dresscodeCardRef}
                    className="absolute top-6 left-[12%] w-[205px] h-[448px] overflow-hidden bg-black/50 will-change-transform"
                  >
                    <Image
                      src={parsed.dresscodePhoto}
                      alt="Dresscode"
                      fill
                      unoptimized
                      className="object-cover opacity-80"
                    />
                    <div className="absolute inset-0 bg-black/40" />
                  </div>

                  {/* Overlapping Title + Hairline Rule */}
                  <NoirReveal
                    direction="down"
                    delayMs={100}
                    className="absolute top-3 left-[30%] right-2 z-20"
                  >
                    <h2 className="noir-display text-[32px] leading-none font-normal text-white">
                      Dresscode
                    </h2>
                  </NoirReveal>

                  <NoirReveal
                    direction="left"
                    delayMs={180}
                    className="absolute top-[52px] left-1 w-[62%] z-20"
                  >
                    <div className="h-px w-full bg-white/55" />
                  </NoirReveal>

                  {/* 4 Stacked Translucent Horizontal Color Swatch Bars */}
                  <div className="absolute top-[118px] left-[46%] right-2 z-20 flex flex-col gap-3.5">
                    {parsed.dresscodes.slice(0, 4).map((swatch, idx) => (
                      <NoirReveal key={`${swatch.hex}-${idx}`} direction="right" delayMs={200 + idx * 90}>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveSwatchTip((prev) =>
                              prev === swatch.name ? null : swatch.name
                            )
                          }
                          title={swatch.name}
                          className="w-full h-[52px] border border-white/15 transition-transform duration-300 hover:translate-x-1 cursor-pointer relative flex items-center justify-end px-3"
                          style={{
                            backgroundColor: swatch.hex,
                            opacity: 0.88,
                          }}
                        >
                          {activeSwatchTip === swatch.name && swatch.name && (
                            <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 bg-black/55 text-white rounded-sm">
                              {swatch.name}
                            </span>
                          )}
                        </button>
                      </NoirReveal>
                    ))}
                  </div>

                  {/* Bottom-Left Editorial Copy */}
                  <NoirReveal
                    direction="up"
                    delayMs={380}
                    className="absolute bottom-12 left-2 w-[134px] z-20"
                  >
                    <p className="text-[12px] font-light leading-[1.55] text-white/85">
                      {parsed.dresscodeNote}
                    </p>
                  </NoirReveal>
                </div>
              </section>
            )}

            {/* ─── SECTION 9: RSVP FORM ──────────────────────────────────── */}
            <section
              id="noir-rsvp"
              className="relative min-h-[100dvh] snap-start snap-always flex flex-col justify-center px-7 py-20"
            >
              <NoirReveal direction="fade" delayMs={80} className="flex items-center gap-4 mb-5">
                <span className="text-[13px] font-medium tracking-[0.22em] uppercase text-white/75 shrink-0">
                  RSVP
                </span>
                <span className="h-px flex-1 bg-white/55" />
              </NoirReveal>

              <NoirReveal direction="up" delayMs={160}>
                <h2 className="noir-display text-[32px] leading-[1.12] text-white">
                  Will You Attend?
                </h2>
                <p className="text-[13px] font-light text-white/85 leading-[1.55] mt-2.5 mb-7">
                  We kindly request your prompt response to confirm your attendance at our
                  upcoming celebration. Alongside your RSVP, please take a moment to extend your
                  warm regards and best wishes.
                </p>
              </NoirReveal>

              <NoirReveal direction="up" delayMs={260}>
                <form onSubmit={handleSubmitRsvp} className="space-y-5">
                  <div>
                    <label
                      htmlFor="noir-rsvp-name"
                      className="block text-[11px] font-medium tracking-[0.16em] uppercase text-white/85 mb-2"
                    >
                      NAME
                    </label>
                    <input
                      id="noir-rsvp-name"
                      type="text"
                      required
                      placeholder="Guest Name"
                      value={rsvpName}
                      onChange={(e) => setRsvpName(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-none bg-transparent border border-white/60 text-[13px] text-white placeholder:text-white/45 focus:outline-none focus:border-white transition-colors"
                    />
                  </div>

                  <div>
                    <span className="block text-[11px] font-medium tracking-[0.16em] uppercase text-white/85 mb-2">
                      ATTENDANCE
                    </span>
                    <div className="grid grid-cols-2 gap-3">
                      {(
                        [
                          { val: "Hadir", label: "ATTEND" },
                          { val: "Tidak Hadir", label: "NOT ATTEND" },
                        ] as const
                      ).map((opt) => {
                        const active = rsvpAttendance === opt.val;
                        return (
                          <button
                            key={opt.val}
                            type="button"
                            onClick={() => setRsvpAttendance(opt.val)}
                            className={`h-11 rounded-none border text-[11px] font-semibold tracking-[0.12em] uppercase transition-all cursor-pointer ${
                              active
                                ? "bg-white/60 text-black border-white backdrop-blur-xs"
                                : "bg-transparent text-white/90 border-white/60 hover:border-white"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="noir-rsvp-wishes"
                      className="block text-[11px] font-medium tracking-[0.16em] uppercase text-white/85 mb-2"
                    >
                      WISHES
                    </label>
                    <textarea
                      id="noir-rsvp-wishes"
                      rows={4}
                      required
                      placeholder="Write your wishes and blessings"
                      value={rsvpMessage}
                      onChange={(e) => setRsvpMessage(e.target.value)}
                      className="w-full p-3.5 rounded-none bg-transparent border border-white/60 text-[13px] text-white placeholder:text-white/45 focus:outline-none focus:border-white transition-colors resize-none"
                    />
                  </div>

                  {rsvpFeedback && (
                    <p className="text-[12px] font-light text-white/90 bg-white/15 border border-white/20 px-3.5 py-2.5">
                      {rsvpFeedback}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="noir-glass-pill w-full py-3.5 rounded-full text-white text-[12px] font-semibold tracking-[0.16em] uppercase transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting ? "SENDING..." : "SUBMIT"}
                  </button>
                </form>
              </NoirReveal>
            </section>

            {/* ─── SECTION 10: WISHES FEED (Paginated) ───────────────────── */}
            <section
              id="noir-wishes"
              className="relative min-h-[100dvh] snap-start snap-always flex flex-col justify-center px-7 py-20"
            >
              <NoirReveal direction="fade" delayMs={80} className="flex items-center gap-4 mb-7">
                <span className="text-[13px] font-medium tracking-[0.22em] uppercase text-white/75 shrink-0">
                  WISHES
                </span>
                <span className="h-px flex-1 bg-white/55" />
              </NoirReveal>

              <div className="divide-y divide-white/25">
                {paginatedComments.length === 0 ? (
                  <p className="py-10 text-center text-[13px] font-light italic text-white/65">
                    Be the first to share your heartfelt wishes.
                  </p>
                ) : (
                  paginatedComments.map((item, idx) => (
                    <NoirReveal
                      key={item.id}
                      direction="up"
                      delayMs={100 + idx * 70}
                      className="py-4 first:pt-0"
                    >
                      <p className="text-[14px] font-bold text-white leading-snug">
                        {item.name}
                      </p>
                      <p className="text-[13px] font-light text-white/90 mt-1 leading-relaxed">
                        {item.comment}
                      </p>
                      <p className="text-[11px] font-light italic text-white/55 mt-1.5">
                        {formatRelativeTime(item.created_at)}
                      </p>
                    </NoirReveal>
                  ))
                )}
              </div>

              {comments.length > WISHES_PER_PAGE && (
                <div className="mt-8 flex items-center justify-center gap-4">
                  <button
                    type="button"
                    disabled={wishesPage <= 1}
                    onClick={() => setWishesPage((p) => Math.max(1, p - 1))}
                    className="px-3.5 py-1.5 border border-white/45 text-[11px] text-white/90 hover:bg-white/10 disabled:opacity-35 transition-colors cursor-pointer"
                  >
                    &larr; Prev
                  </button>
                  <span className="text-[12px] font-light text-white/75 tabular-nums">
                    {wishesPage} / {totalWishesPages}
                  </span>
                  <button
                    type="button"
                    disabled={wishesPage >= totalWishesPages}
                    onClick={() => setWishesPage((p) => Math.min(totalWishesPages, p + 1))}
                    className="px-3.5 py-1.5 border border-white/45 text-[11px] text-white/90 hover:bg-white/10 disabled:opacity-35 transition-colors cursor-pointer"
                  >
                    Next &rarr;
                  </button>
                </div>
              )}
            </section>

            {/* ─── SECTION 11: GALLERY / MOMENTS IN TIME ─────────────────── */}
            {parsed.allGallery.length > 0 && (
              <section
                id="noir-gallery"
                className="relative min-h-[100dvh] snap-start snap-always flex flex-col justify-between py-14 overflow-hidden"
              >
                {/* Top Strip + Overlapping "Moments In Time" */}
                <div className="relative">
                  <NoirReveal direction="fade" delayMs={80}>
                    <div className="flex gap-2.5 overflow-x-auto noir-scroll-hidden px-4">
                      {parsed.galleryTop.map((src, idx) => (
                        <button
                          key={`g-top-${idx}`}
                          type="button"
                          onClick={() => setLightboxIdx(idx)}
                          className="relative w-[132px] h-[186px] shrink-0 overflow-hidden bg-black/40 cursor-pointer group"
                        >
                          <Image
                            src={src}
                            alt={`Moment ${idx + 1}`}
                            fill
                            unoptimized
                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </button>
                      ))}
                    </div>
                  </NoirReveal>

                  <NoirReveal
                    direction="left"
                    delayMs={180}
                    className="relative z-10 -mt-9 px-4"
                  >
                    <h2 className="noir-display text-[42px] leading-[0.95] font-normal text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.65)]">
                      Moments
                      <br />
                      In Time
                    </h2>
                  </NoirReveal>

                  <div className="flex items-center justify-end gap-2.5 px-5 mt-1 text-white/75">
                    <span className="text-[11px] font-light italic">Swipe to see more</span>
                    <HairlineArrowRight className="w-24 h-3 text-white/70" />
                  </div>
                </div>

                {/* Rotated Handwritten Script Quote */}
                <NoirReveal
                  direction="up"
                  delayMs={240}
                  className="px-6 my-4 flex justify-end"
                >
                  <p
                    className="noir-handwritten text-[34px] leading-[1.12] text-white/90 text-center max-w-[320px] drop-shadow-[0_2px_12px_rgba(0,0,0,0.55)]"
                    style={{ transform: "rotate(-6deg)" }}
                  >
                    &ldquo;{parsed.momentsQuote}&rdquo;
                  </p>
                </NoirReveal>

                {/* Bottom Strip + Caption */}
                <div>
                  {parsed.galleryBottom.length > 0 && (
                    <NoirReveal direction="fade" delayMs={300}>
                      <div className="flex gap-2.5 overflow-x-auto noir-scroll-hidden px-4">
                        {parsed.galleryBottom.map((src, idx) => (
                          <button
                            key={`g-bot-${idx}`}
                            type="button"
                            onClick={() => setLightboxIdx(parsed.galleryTop.length + idx)}
                            className="relative w-[176px] h-[170px] shrink-0 overflow-hidden bg-black/40 cursor-pointer group"
                          >
                            <Image
                              src={src}
                              alt={`Moment ${parsed.galleryTop.length + idx + 1}`}
                              fill
                              unoptimized
                              className="object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          </button>
                        ))}
                      </div>
                    </NoirReveal>
                  )}
                  <p className="text-center text-[11px] font-light italic text-white/65 mt-3">
                    Tap image for slideshow view
                  </p>
                </div>
              </section>
            )}

            {/* ─── SECTION 12: WEDDING GIFT (Morphing Glass Card) ────────── */}
            {parsed.showGift && (
              <section
                id="noir-gift"
                className="relative min-h-[100dvh] snap-start snap-always flex flex-col justify-center px-6 py-20"
              >
                {/* Header: 176px Square Train Photo + Right-Aligned "Wedding Gift" */}
                <div className="flex items-end gap-4">
                  <NoirReveal direction="left" delayMs={80} className="shrink-0">
                    <div className="relative w-[176px] h-[176px] overflow-hidden bg-black/50">
                      <Image
                        src={parsed.giftPhoto}
                        alt="Wedding Gift"
                        fill
                        unoptimized
                        className="object-cover brightness-[0.86]"
                      />
                    </div>
                  </NoirReveal>

                  <NoirReveal direction="right" delayMs={180} className="pb-1">
                    <h2 className="noir-display text-[30px] leading-[1.08] font-normal text-white">
                      Wedding
                      <br />
                      Gift
                    </h2>
                  </NoirReveal>
                </div>

                <NoirReveal direction="up" delayMs={240}>
                  <p className="text-[13px] font-light leading-[1.55] text-white/85 mt-5 mb-7">
                    The greatest gift is having you with us. If you&apos;d like to give a token of
                    love, we would be very grateful.
                  </p>
                </NoirReveal>

                {/* Interactive Morphing Container */}
                <div className="w-full flex justify-center">
                  <div
                    className="overflow-hidden transition-[width,background-color,border-radius] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{
                      width: giftOpen ? "100%" : "164px",
                      borderRadius: giftOpen ? "20px" : "24px",
                      backgroundColor: giftOpen
                        ? "rgba(0, 0, 0, 0.42)"
                        : "rgba(255, 255, 255, 0.28)",
                      backdropFilter: giftOpen ? "blur(16px)" : "blur(8px)",
                      WebkitBackdropFilter: giftOpen ? "blur(16px)" : "blur(8px)",
                      border: "1px solid rgba(255, 255, 255, 0.2)",
                      boxShadow: "0 8px 32px rgba(0, 0, 0, 0.28)",
                    }}
                  >
                    {!giftOpen ? (
                      <button
                        type="button"
                        onClick={() => setGiftOpen(true)}
                        className="w-full py-3 text-white text-[11px] font-semibold tracking-[0.14em] uppercase cursor-pointer"
                      >
                        SEND GIFT
                      </button>
                    ) : (
                      <div className="p-5">
                        <div className="flex justify-end mb-2">
                          <button
                            type="button"
                            onClick={() => setGiftOpen(false)}
                            className="text-[11px] font-medium tracking-[0.12em] uppercase underline underline-offset-4 text-white/85 hover:text-white cursor-pointer"
                          >
                            CLOSE
                          </button>
                        </div>

                        <div className="divide-y divide-white/20">
                          {parsed.bankAccounts.map((acc, idx) => {
                            const key = `bank-${idx}`;
                            const isCopied = copiedKey === key;
                            return (
                              <div
                                key={key}
                                className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                              >
                                <div className="flex items-center gap-3.5 min-w-0">
                                  <div className="w-11 h-11 rounded-xl bg-white text-slate-900 flex items-center justify-center text-[11px] font-extrabold tracking-tight shrink-0 px-1 text-center">
                                    {acc.bank.slice(0, 6).toUpperCase()}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-[13px] font-semibold text-white truncate">
                                      {acc.holder}
                                    </p>
                                    <p className="text-[12px] font-light text-white/80 tracking-wider mt-0.5 tabular-nums">
                                      {acc.number}
                                    </p>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleCopy(key, acc.number)}
                                  aria-label={`Copy ${acc.bank} account number`}
                                  className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 border border-white/15 flex items-center justify-center text-white shrink-0 transition-colors cursor-pointer"
                                >
                                  {isCopied ? (
                                    <Check className="w-4 h-4 text-emerald-300" />
                                  ) : (
                                    <Copy className="w-4 h-4" />
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* ─── SECTION 13: CLOSING & FOOTER (Full-Bleed Motion-Blur) ─── */}
            <section
              id="noir-closing"
              className="relative min-h-[100dvh] snap-start snap-always overflow-hidden flex flex-col justify-between items-center text-center px-7 pt-24 pb-10 bg-black"
            >
              <div
                ref={closingBgRef}
                className="absolute inset-0 -z-0 will-change-transform"
                style={{ transform: "scale(1.12)" }}
              >
                <Image
                  src={parsed.closingPhoto}
                  alt="Closing"
                  fill
                  unoptimized
                  className="object-cover object-center"
                />
              </div>

              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(0,0,0,0.52) 0%, rgba(0,0,0,0.36) 50%, rgba(0,0,0,0.72) 100%)",
                }}
              />

              <div className="relative z-10 max-w-[320px]">
                <NoirReveal direction="up" delayMs={100}>
                  <h2 className="noir-display text-[24px] leading-[1.2] uppercase text-white tracking-[0.02em]">
                    WITH HEARTFELT GRATITUDE FOR YOUR PRESENCE AND BLESSINGS
                  </h2>
                </NoirReveal>
                <NoirReveal direction="up" delayMs={220}>
                  <p className="text-[13px] font-light leading-[1.55] text-white/85 mt-4">
                    {parsed.closingText}
                  </p>
                </NoirReveal>
                <NoirReveal direction="fade" delayMs={340}>
                  <p className="noir-display text-[17px] tracking-[0.14em] uppercase text-white mt-6">
                    {parsed.groomNick} &amp; {parsed.brideNick}
                  </p>
                </NoirReveal>
              </div>

              <div className="relative z-10 w-full pt-8">
                <InvitationBrandFooter branding={parsed.branding} variant="wedding" />
              </div>
            </section>
          </div>
        </NoirScrollRootContext.Provider>
      </div>

      {/* ─── GALLERY LIGHTBOX MODAL ──────────────────────────────────────── */}
      {lightboxIdx !== null && parsed.allGallery[lightboxIdx] && (
        <div
          className="fixed inset-0 z-[110] bg-black/92 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            aria-label="Close lightbox"
            className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {parsed.allGallery.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx(
                    (lightboxIdx - 1 + parsed.allGallery.length) % parsed.allGallery.length
                  );
                }}
                aria-label="Previous photo"
                className="absolute left-3 sm:left-6 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx + 1) % parsed.allGallery.length);
                }}
                aria-label="Next photo"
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
              src={parsed.allGallery[lightboxIdx]}
              alt={`Moment ${lightboxIdx + 1}`}
              fill
              unoptimized
              className="object-contain"
            />
          </div>

          <span className="absolute bottom-6 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-white/15 text-white text-xs font-medium tabular-nums">
            {lightboxIdx + 1} / {parsed.allGallery.length}
          </span>
        </div>
      )}

      {/* ─── QR CHECK-IN MODAL ───────────────────────────────────────────── */}
      {showQrModal && (
        <div
          className="fixed inset-0 z-[110] bg-black/78 backdrop-blur-sm flex items-center justify-center p-5"
          onClick={() => setShowQrModal(false)}
        >
          <div
            className="bg-white text-slate-900 rounded-3xl p-6 max-w-xs w-full text-center relative shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowQrModal(false)}
              aria-label="Close"
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Guest Check-In QR</h3>
              <p className="mt-1 text-xs text-slate-600">
                Show this QR code to the reception usher upon arrival.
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
