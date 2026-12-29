"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  Cake,
  Calendar,
  CalendarPlus,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Disc3,
  ExternalLink,
  Gift,
  MapPin,
  MessageCircle,
  Navigation,
  PartyPopper,
  QrCode,
  Send,
  Sparkles,
  User,
  Users,
  Video,
  X,
} from "lucide-react";
import InvitationBrandFooter from "@/components/InvitationBrandFooter";
import {
  downloadWeddingIcs,
  filterValidBankAccounts,
  getSymmetricalGalleryTile,
  isAttendingRsvp,
  parseLocalDate,
  parseWeddingAudioUrl,
  parseYoutubeEmbedId,
  safeEncodeGuestCode,
  safeFormatIndonesianDate,
} from "@/components/wedding/weddingHelpers";
import type { BirthdayThemeSpec } from "./birthdayThemes";
import {
  buildDynamicOverlay,
  getSpacingMultiplier,
  resolveDesignerFontCss,
  resolvePhotoShapeClass,
  type DesignerSectionKey,
  type ModernSectionOverride,
} from "@/components/designer/designerConfig";
import {
  DesignerOrnamentsLayer,
  useModernVisualDesignerState,
} from "@/components/designer/useModernVisualDesigner";

const ModernVisualDesigner = dynamic(
  () => import("@/components/designer/ModernVisualDesigner"),
  { ssr: false }
);

interface BirthdayInvitationViewProps {
  theme: BirthdayThemeSpec;
  invitationData?: any;
  initialBaseTemplateConfig?: string | null;
  guestName: string;
  themeId: string;
  isCustomInvitation: boolean;
}

interface CommentItem {
  id: string | number;
  name: string;
  comment: string;
  rsvp_status: string;
  created_at?: string;
}

const DEMO_BIRTHDAY_COMMENTS: CommentItem[] = [
  {
    id: 1,
    name: "Tante Sarah & Om Dimas",
    comment:
      "Happy Birthday! Semoga panjang umur, sehat selalu, tambah pintar, dan selalu jadi kebanggaan Ayah & Ibu ya. Kado cantiknya nyusul pas hari H!",
    rsvp_status: "Hadir",
    created_at: "2 jam yang lalu",
  },
  {
    id: 2,
    name: "Kakak Rian Hidayat",
    comment:
      "Selamat ulang tahun! Seru banget acaranya, gak sabar mau datang dan main bareng teman-teman. Happy Birthday!",
    rsvp_status: "Hadir",
    created_at: "5 jam yang lalu",
  },
  {
    id: 3,
    name: "Tante Fatimah",
    comment:
      "Barakallah fii umrik, semoga tumbuh sehat, ceria, dan cerdas. Maaf Tante belum bisa hadir karena di luar kota, doa terbaik selalu mengiringi!",
    rsvp_status: "Tidak Hadir",
    created_at: "1 hari yang lalu",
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

function formatFriendlyTime(raw?: string | null): string {
  if (!raw) return "10:00 WIB - Selesai";
  const trimmed = String(raw).trim();
  if (/^\d{2}:\d{2}$/.test(trimmed)) return `${trimmed} WIB`;
  if (/^\d{2}:\d{2}:\d{2}$/.test(trimmed)) return `${trimmed.slice(0, 5)} WIB`;
  return trimmed;
}

function formatBirthdayAgeBadge(rawAge?: string | null): string {
  const cleaned = String(rawAge || "").trim();
  if (!cleaned) return "Birthday Celebration";
  // Pure number (e.g. "1", "2", "3", "5")
  if (/^\d+$/.test(cleaned)) {
    const n = parseInt(cleaned, 10);
    const mod100 = n % 100;
    const suffix =
      mod100 >= 11 && mod100 <= 13
        ? "th"
        : n % 10 === 1
        ? "st"
        : n % 10 === 2
        ? "nd"
        : n % 10 === 3
        ? "rd"
        : "th";
    return `${n}${suffix} Birthday Party`;
  }
  if (/birthday|ulang tahun/i.test(cleaned)) return cleaned;
  return `Ulang Tahun ${cleaned}`;
}

/** Smooth scroll-triggered reveal animation */
function ScrollReveal({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.unobserve(el);
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(22px)",
        transition: `opacity 0.75s cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, transform 0.75s cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

/** Playful aesthetic divider matched to theme accent */
function SectionDivider({ accentHex }: { accentHex: string }) {
  return (
    <div className="flex items-center justify-center gap-3 w-36 mx-auto mt-3">
      <span
        className="h-[1.5px] flex-1 rounded-full"
        style={{ backgroundColor: `${accentHex}45` }}
      />
      <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: accentHex }} />
      <span
        className="h-[1.5px] flex-1 rounded-full"
        style={{ backgroundColor: `${accentHex}45` }}
      />
    </div>
  );
}

export default function BirthdayInvitationView({
  theme,
  invitationData,
  initialBaseTemplateConfig = null,
  guestName,
  themeId,
  isCustomInvitation,
}: BirthdayInvitationViewProps) {
  const router = useRouter();
  const {
    isAdminDesigner,
    visualConfig,
    setVisualConfig,
    previewWidth,
    setPreviewWidth,
  } = useModernVisualDesignerState(
    initialBaseTemplateConfig,
    invitationData?.layout_config
  );

  const glob = visualConfig.global || {};
  const effDisplayFont = resolveDesignerFontCss(glob.displayFont, theme.displayFont);
  const effBodyFont = resolveDesignerFontCss(glob.bodyFont, theme.bodyFont);
  const effHeadingColor = glob.headingColor || theme.headingColor;
  const effAccentHex = glob.accentColor || glob.headingColor || theme.accentHex;
  const effTextPrimary = glob.textPrimary || theme.textPrimary;
  const effTextSecondary = glob.textSecondary || theme.textSecondary;
  const effCanvasBg = glob.canvasBg || theme.canvasBg;
  const effPhotoScale = glob.photoScale ?? 1;
  const spacingMult = getSpacingMultiplier(glob.spacingMode);
  const photoShape = resolvePhotoShapeClass(glob.photoShape, "rounded");
  const photoAspect =
    (glob.photoShape || "rounded") === "circle"
      ? "aspect-square"
      : "aspect-[3/4]";
  const canvasMaxWidth = isAdminDesigner ? `${previewWidth}px` : "430px";

  const sec = (key: DesignerSectionKey): ModernSectionOverride =>
    visualConfig.sections?.[key] || {};

  const getSectionContainerStyle = (
    key: DesignerSectionKey,
    defaultBg: string,
    defaultPadY = 56,
    extraBgColor?: string
  ): React.CSSProperties => {
    const s = sec(key);
    const padY = Math.round((s.paddingY ?? defaultPadY) * spacingMult);
    return {
      ...(extraBgColor ? { backgroundColor: extraBgColor } : {}),
      backgroundImage: `url(${s.bgUrl || defaultBg})`,
      backgroundPosition:
        s.bgPosition === "top"
          ? "center top"
          : s.bgPosition === "bottom"
          ? "center bottom"
          : "center center",
      paddingTop: `${padY}px`,
      paddingBottom: key === "closing" ? `${Math.max(112, padY + 56)}px` : `${padY}px`,
    };
  };

  const getSectionOverlay = (
    key: DesignerSectionKey,
    defaultOverlay: string
  ): string => buildDynamicOverlay(defaultOverlay, effCanvasBg, sec(key).overlayOpacity);

  const getTitleStyle = (key: DesignerSectionKey): React.CSSProperties => ({
    fontFamily: effDisplayFont,
    color: effHeadingColor,
    transform:
      sec(key).titleScale && sec(key).titleScale !== 1
        ? `scale(${sec(key).titleScale})`
        : undefined,
    transformOrigin: "center",
  });

  const getBodyStyle = (
    key: DesignerSectionKey,
    color: string
  ): React.CSSProperties => ({
    color,
    fontSize:
      sec(key).bodyScale && sec(key).bodyScale !== 1
        ? `${(13.5 * (sec(key).bodyScale || 1)).toFixed(1)}px`
        : undefined,
  });

  const [isOpened, setIsOpened] = useState(false);
  const [isOpeningCover, setIsOpeningCover] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isAutoScrolling, setIsAutoScrolling] = useState(false);
  const [activeNav, setActiveNav] = useState("profile");
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // RSVP & Comments state
  const [comments, setComments] = useState<CommentItem[]>(() =>
    isCustomInvitation ? [] : DEMO_BIRTHDAY_COMMENTS
  );
  const [formName, setFormName] = useState(
    guestName && guestName !== "Tamu Undangan" ? guestName : ""
  );
  const [formRsvp, setFormRsvp] = useState<"Hadir" | "Tidak Hadir">("Hadir");
  const [formComment, setFormComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitFeedback, setSubmitFeedback] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (guestName && guestName !== "Tamu Undangan" && !formName) {
      setFormName(guestName);
    }
  }, [guestName, formName]);

  // Fetch live comments for real invitations
  useEffect(() => {
    const activeId = invitationData?.id || themeId;
    if (!isCustomInvitation || !activeId) return;
    let cancelled = false;
    fetch(`/api/comments?invitationId=${encodeURIComponent(activeId)}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!cancelled && Array.isArray(data)) {
          setComments(data);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isCustomInvitation, invitationData?.id, themeId]);

  const parsed = useMemo(() => {
    const childFullName =
      invitationData?.full_name?.trim() || theme.demoChildFullName;
    const childNickname =
      invitationData?.nickname?.trim() ||
      (invitationData?.full_name
        ? invitationData.full_name.trim().split(" ")[0]
        : theme.demoChildNickname);
    const birthdayAgeRaw =
      invitationData?.birthday_age?.trim() ||
      (isCustomInvitation ? "" : theme.demoAge);
    const ageBadgeText = formatBirthdayAgeBadge(birthdayAgeRaw);
    const childOrder = invitationData?.child_order?.trim() || "";
    const parentsName =
      invitationData?.parents_name?.trim() || theme.demoParents;

    const rawEventDate = invitationData?.event_date || "2026-08-23";
    const eventDateStr = safeFormatIndonesianDate(
      rawEventDate,
      "Minggu, 23 Agustus 2026"
    );
    const eventTimeStr = formatFriendlyTime(
      invitationData?.event_time || "10:00 WIB - Selesai"
    );
    const eventLocationStr =
      invitationData?.event_location?.trim() ||
      "Pranaya Java Hotel, Jl. Merdeka No. 48, Bandung";

    const rawMaps = invitationData?.maps_link?.trim() || "";
    const mapsOpenUrl = rawMaps
      ? /^https?:\/\//i.test(rawMaps)
        ? rawMaps
        : `https://maps.google.com/?q=${encodeURIComponent(rawMaps)}`
      : `https://maps.google.com/?q=${encodeURIComponent(eventLocationStr)}`;

    const mapsEmbedUrl =
      rawMaps && rawMaps.includes("maps/embed")
        ? rawMaps
        : `https://maps.google.com/maps?q=${encodeURIComponent(
            eventLocationStr
          )}&t=&z=15&ie=UTF8&iwloc=&output=embed`;

    const childPhoto =
      invitationData?.child_photo_url?.trim() || theme.demoChildPhoto;

    const activitiesPhoto = invitationData?.activities_photo_url?.trim()
      ? invitationData.activities_photo_url.trim()
      : !isCustomInvitation
      ? theme.demoActivitiesPhoto
      : "";

    // Gallery photos
    let customGallery: string[] = [];
    if (invitationData?.gallery_images) {
      if (Array.isArray(invitationData.gallery_images)) {
        customGallery = invitationData.gallery_images.filter(
          (u: unknown) => typeof u === "string" && u.trim() !== ""
        );
      } else if (typeof invitationData.gallery_images === "string") {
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
    }
    const galleryList =
      customGallery.length > 0
        ? customGallery
        : isCustomInvitation
        ? []
        : theme.demoGallery;

    // YouTube video
    const ytId = parseYoutubeEmbedId(invitationData?.video_link);
    const showVideo = isCustomInvitation ? Boolean(ytId) : false;

    // Schedule / Activities
    const scheduleLines: string[] = invitationData?.schedule
      ? String(invitationData.schedule)
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean)
      : isCustomInvitation
      ? []
      : [
          "10:00 WIB - Kedatangan Tamu & Sesi Foto Ceria",
          "10:30 WIB - Pembukaan & Doa Bersama",
          "11:00 WIB - Tiup Lilin, Potong Kue & Magic Bubble Show",
          "11:45 WIB - Games Seru, Makan Siang & Pembagian Goodie Bag",
        ];

    const showActivities =
      scheduleLines.length > 0 || Boolean(activitiesPhoto);

    // Bank accounts & Gift address
    let bankAccounts: Array<{
      bankName: string;
      accountNumber: string;
      recipientName: string;
    }> = [];
    let legacyBankText = "";

    if (invitationData?.bank_account) {
      try {
        const parsedBank =
          typeof invitationData.bank_account === "string"
            ? JSON.parse(invitationData.bank_account)
            : invitationData.bank_account;
        if (Array.isArray(parsedBank)) {
          bankAccounts = filterValidBankAccounts(parsedBank).map((acc: any) => ({
            bankName: String(acc.bankName || acc.bank || "Bank").trim(),
            accountNumber: String(acc.accountNumber || acc.account || "").trim(),
            recipientName: String(
              acc.recipientName || acc.accountHolder || acc.accountName || acc.name || ""
            ).trim(),
          }));
        } else {
          legacyBankText = String(invitationData.bank_account).trim();
        }
      } catch {
        legacyBankText = String(invitationData.bank_account).trim();
      }
    } else if (!isCustomInvitation) {
      bankAccounts = [
        {
          bankName: "Bank BCA",
          accountNumber: "1234 5678 90",
          recipientName: "Hendra Pratama",
        },
        {
          bankName: "OVO / GoPay",
          accountNumber: "0812 3456 7890",
          recipientName: "Sari Dewi",
        },
      ];
    }

    const giftAddress = invitationData?.gift_address?.trim() || "";
    const showEnvelope =
      bankAccounts.length > 0 ||
      Boolean(legacyBankText) ||
      Boolean(giftAddress);

    // Turut Mengundang
    const invitedGuests: string[] = invitationData?.invited_guests
      ? String(invitationData.invited_guests)
          .split("\n")
          .map((g) => g.trim())
          .filter(Boolean)
      : isCustomInvitation
      ? []
      : [
          "Keluarga Besar Bapak Hendra Pratama",
          "Keluarga Besar Ibu Sari Dewi",
          "Sahabat & Teman Bermain",
        ];

    const showCheckin = !isCustomInvitation || Boolean(invitationData?.is_pro);
    const musicSrc = parseWeddingAudioUrl(
      glob.musicUrl || invitationData?.music || invitationData?.music_url || theme.defaultMusic
    );

    const baseOrigin =
      invitationData?.branding?.baseOrigin ||
      (typeof window !== "undefined" ? window.location.origin : "https://bintarti.store");

    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=6&data=${encodeURIComponent(
      `${baseOrigin}/checkin?id=${encodeURIComponent(themeId)}&code=${encodeURIComponent(
        safeEncodeGuestCode(guestName)
      )}&type=Birthday`
    )}`;

    return {
      childFullName,
      childNickname,
      ageBadgeText,
      childOrder,
      parentsName,
      rawEventDate,
      eventDateStr,
      eventTimeStr,
      eventLocationStr,
      mapsOpenUrl,
      mapsEmbedUrl,
      childPhoto,
      activitiesPhoto,
      galleryList,
      ytId,
      showVideo,
      scheduleLines,
      showActivities,
      bankAccounts,
      legacyBankText,
      giftAddress,
      showEnvelope,
      invitedGuests,
      showCheckin,
      musicSrc,
      qrCodeUrl,
    };
  }, [invitationData, theme, isCustomInvitation, themeId, guestName, glob.musicUrl]);

  // Countdown timer
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  useEffect(() => {
    const dt = parseLocalDate(parsed.rawEventDate);
    let targetMs = dt ? dt.getTime() : Date.now() + 14 * 86400000;
    if (dt && invitationData?.event_time) {
      const m = String(invitationData.event_time).match(/(\d{1,2})[:.](\d{2})/);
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
  }, [parsed.rawEventDate, invitationData?.event_time]);

  // Active section observer
  useEffect(() => {
    if (!isOpened || typeof IntersectionObserver === "undefined") return;
    const sectionIds = ["profile", "event", "maps", "gallery", "rsvp", "envelope"];
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveNav(entry.target.id.replace("-section", ""));
          }
        });
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: 0 }
    );
    sectionIds.forEach((id) => {
      const el = document.getElementById(`${id}-section`);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [isOpened]);

  // Smooth auto-scroll
  useEffect(() => {
    if (!isAutoScrolling || !isOpened) return;
    let frameId = 0;
    let y = window.scrollY;
    const step = () => {
      y += 0.85;
      window.scrollTo({ top: y, behavior: "auto" });
      if (y + window.innerHeight >= document.documentElement.scrollHeight - 4) {
        setIsAutoScrolling(false);
        return;
      }
      frameId = requestAnimationFrame(step);
    };
    frameId = requestAnimationFrame(step);
    const stopOnInteract = () => setIsAutoScrolling(false);
    window.addEventListener("wheel", stopOnInteract, { passive: true });
    window.addEventListener("touchstart", stopOnInteract, { passive: true });
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("wheel", stopOnInteract);
      window.removeEventListener("touchstart", stopOnInteract);
    };
  }, [isAutoScrolling, isOpened]);

  const handleOpenInvitation = () => {
    setIsOpeningCover(true);
    if (audioRef.current && parsed.musicSrc) {
      audioRef.current
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
    setTimeout(() => {
      setIsOpened(true);
      setIsOpeningCover(false);
      setShowConfetti(true);
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
      setTimeout(() => setShowConfetti(false), 4500);
    }, 300);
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

  const handleCopy = (key: string, text: string) => {
    if (!text) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2200);
  };

  const scrollToSection = (id: string) => {
    setIsAutoScrolling(false);
    const el = document.getElementById(`${id}-section`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSubmitRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formName.trim();
    const cleanMsg = formComment.trim();
    if (!cleanName || !cleanMsg) return;

    setIsSubmitting(true);
    setSubmitFeedback(null);

    try {
      if (isCustomInvitation) {
        const res = await fetch("/api/comments", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            invitationId: invitationData?.id || themeId,
            name: cleanName,
            rsvpStatus: formRsvp,
            comment: cleanMsg,
          }),
        });
        if (res.ok) {
          const saved = await res.json().catch(() => null);
          const nextItem: CommentItem = {
            id: saved?.comment?.id || saved?.id || Date.now(),
            name: cleanName,
            rsvp_status: formRsvp,
            comment: cleanMsg,
            created_at: saved?.comment?.created_at || new Date().toISOString(),
          };
          setComments((prev) => [nextItem, ...prev]);
          setFormComment("");
          setSubmitFeedback("Terima kasih, ucapan & konfirmasi Anda telah tersimpan!");
        } else {
          setSubmitFeedback("Gagal mengirim ucapan. Silakan coba kembali.");
        }
      } else {
        setComments((prev) => [
          {
            id: Date.now(),
            name: cleanName,
            rsvp_status: formRsvp,
            comment: cleanMsg,
            created_at: "Baru saja",
          },
          ...prev,
        ]);
        setFormComment("");
        setSubmitFeedback("Terima kasih atas ucapan & doa manis Anda!");
      }
    } catch {
      setSubmitFeedback("Koneksi bermasalah. Silakan coba kembali.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const navItems = useMemo(() => {
    const items: Array<{ id: DesignerSectionKey; label: string; icon: any }> = [];
    if (!sec("profile").hidden) items.push({ id: "profile", label: "Profil", icon: User });
    if (!sec("event").hidden) items.push({ id: "event", label: "Acara", icon: Calendar });
    if (!sec("maps").hidden) items.push({ id: "maps", label: "Lokasi", icon: MapPin });
    if (!sec("gallery").hidden && (parsed.galleryList.length > 0 || parsed.showVideo)) {
      items.push({ id: "gallery", label: "Galeri", icon: Camera });
    }
    if (!sec("rsvp").hidden) items.push({ id: "rsvp", label: "Ucapan", icon: MessageCircle });
    if (!sec("envelope").hidden && parsed.showEnvelope) {
      items.push({ id: "envelope", label: "Kado", icon: Gift });
    }
    return items;
  }, [parsed.galleryList.length, parsed.showVideo, parsed.showEnvelope, visualConfig.sections]);

  return (
    <div
      className="min-h-screen w-full antialiased"
      style={{
        backgroundColor: theme.outerBg,
        color: effTextPrimary,
        fontFamily: effBodyFont,
      }}
    >
      {/* Subtle Confetti Animation Style */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @keyframes bdayConfettiFall {
              0% { transform: translateY(-10vh) rotate(0deg); opacity: 1; }
              85% { opacity: 1; }
              100% { transform: translateY(105vh) rotate(540deg); opacity: 0; }
            }
            .animate-bday-confetti {
              animation-name: bdayConfettiFall;
              animation-timing-function: linear;
              animation-fill-mode: forwards;
            }
          `,
        }}
      />

      {parsed.musicSrc && (
        <audio ref={audioRef} src={parsed.musicSrc} loop preload="none" />
      )}

      {/* Back Button on Catalog Demo */}
      {!isCustomInvitation && (
        <button
          onClick={() => router.back()}
          aria-label="Kembali ke katalog"
          className="fixed top-4 left-4 z-[70] w-10 h-10 rounded-full bg-white/88 hover:bg-white text-slate-800 shadow-lg border border-slate-200/80 backdrop-blur-md flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
      )}

      {/* ════════════════════════════════════════════════════════════════
          COVER LOCKSCREEN
          ════════════════════════════════════════════════════════════════ */}
      {!isOpened && !sec("cover").hidden && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center sm:p-4 overflow-y-auto transition-opacity duration-300 ${
            isOpeningCover ? "opacity-0 scale-[1.02]" : "opacity-100 scale-100"
          }`}
          style={{ backgroundColor: theme.outerBg }}
        >
          <section
            id="cover-section"
            className="relative w-full min-h-[100dvh] sm:min-h-[760px] sm:max-h-[860px] sm:rounded-[36px] overflow-hidden shadow-2xl flex flex-col justify-between text-center bg-cover"
            style={{
              maxWidth: canvasMaxWidth,
              backgroundColor: effCanvasBg,
              backgroundImage: `url(${sec("cover").bgUrl || theme.bgs.cover})`,
              backgroundPosition:
                sec("cover").bgPosition === "top"
                  ? "center top"
                  : sec("cover").bgPosition === "bottom"
                  ? "center bottom"
                  : "center center",
            }}
          >
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ background: getSectionOverlay("cover", theme.coverOverlay) }}
            />
            <DesignerOrnamentsLayer ornaments={sec("cover").ornaments} />

            <div
              className={`absolute inset-3.5 sm:inset-4 rounded-[26px] border pointer-events-none ${theme.coverFrameBorder}`}
            />

            <div
              className={`relative z-10 flex-1 flex flex-col justify-between items-center px-7 pb-10 ${
                sec("cover").paddingY !== undefined
                  ? ""
                  : theme.coverTopPaddingClass || "pt-12"
              }`}
              style={
                sec("cover").paddingY !== undefined || spacingMult !== 1
                  ? {
                      paddingTop:
                        sec("cover").paddingY !== undefined
                          ? `${Math.round((sec("cover").paddingY ?? 48) * spacingMult)}px`
                          : undefined,
                      paddingBottom: `${Math.round(Math.max(32, (sec("cover").paddingY ?? 48) - 8) * spacingMult)}px`,
                    }
                  : undefined
              }
            >
              {/* Top: Badge & Child Name */}
              <div className="w-full flex flex-col items-center">
                {(!theme.hideCoverEyebrow || sec("cover").badgeText || sec("cover").subtitleText) && (
                  <>
                    <span
                      className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] ${theme.badgeClass}`}
                    >
                      <PartyPopper className="w-3 h-3" />
                      {sec("cover").badgeText || "You're Invited"}
                    </span>

                    <p
                      className="mt-5 text-[11px] font-bold uppercase tracking-[0.24em]"
                      style={getBodyStyle("cover", effTextSecondary)}
                    >
                      {sec("cover").subtitleText || "To The Birthday of"}
                    </p>
                  </>
                )}

                <h1
                  className={`${
                    theme.hideCoverEyebrow && !sec("cover").badgeText ? "mt-1" : "mt-2"
                  } font-bold px-2 ${theme.coverTitleSize}`}
                  style={{
                    ...getTitleStyle("cover"),
                    textShadow: "0 2px 12px rgba(255,255,255,0.92)",
                  }}
                >
                  {sec("cover").titleText || parsed.childNickname}
                </h1>

                <SectionDivider accentHex={effAccentHex} />

                <p
                  className="mt-3.5 text-xs font-bold uppercase tracking-[0.14em]"
                  style={{ color: effTextPrimary }}
                >
                  {parsed.eventDateStr}
                </p>
              </div>

              {/* Center: Mini Portrait Medallion */}
              {!sec("cover").hidePhoto && (
                <div className="my-5">
                  <div className={`p-1.5 ${photoShape} ${theme.photoRingClass}`}>
                    <div
                      className={`relative ${photoAspect} overflow-hidden ${photoShape} ${theme.photoFrameClass}`}
                      style={{ width: `${Math.round(126 * effPhotoScale)}px` }}
                    >
                      <Image
                        src={parsed.childPhoto}
                        alt={parsed.childFullName}
                        fill
                        priority
                        sizes="160px"
                        className="object-cover"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Bottom: Guest Card & Open CTA */}
              <div className="w-full max-w-[300px] space-y-3.5">
                <div className={`rounded-2xl px-5 py-3.5 ${theme.guestCardClass}`}>
                  <p
                    className="text-[10px] font-semibold uppercase tracking-[0.18em]"
                    style={{ color: theme.textMuted }}
                  >
                    {sec("cover").extraText || "Kepada Yth. Bapak/Ibu/Sdr/i"}
                  </p>
                  <p
                    className="mt-1.5 text-[15px] font-extrabold tracking-wide truncate"
                    style={{ color: effTextPrimary }}
                  >
                    {guestName}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleOpenInvitation}
                  className={`w-full h-12 px-6 rounded-full text-xs uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2.5 transition-all duration-200 active:scale-[0.98] cursor-pointer ${theme.btnPrimaryClass}`}
                >
                  <PartyPopper className="w-4 h-4" />
                  {sec("cover").buttonText || "Buka Undangan"}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════
          MAIN INVITATION FLOW
          ════════════════════════════════════════════════════════════════ */}
      {(isOpened || sec("cover").hidden) && (
        <main
          className="relative mx-auto min-h-screen shadow-[0_0_60px_rgba(0,0,0,0.22)] overflow-x-clip transition-[max-width] duration-200"
          style={{ maxWidth: canvasMaxWidth, backgroundColor: effCanvasBg }}
        >
          {/* Confetti Burst on Open */}
          {showConfetti && (
            <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
              {Array.from({ length: 28 }).map((_, i) => (
                <span
                  key={i}
                  className="absolute w-2.5 h-2.5 rounded-sm animate-bday-confetti"
                  style={{
                    backgroundColor:
                      theme.confettiColors[i % theme.confettiColors.length],
                    left: `${(i * 19 + 4) % 96}%`,
                    top: "-12px",
                    animationDelay: `${(i % 7) * 0.18}s`,
                    animationDuration: `${2.4 + (i % 5) * 0.45}s`,
                  }}
                />
              ))}
            </div>
          )}

          {/* ─── SECTION 1: PROFIL ULANG TAHUN ───────────────────────── */}
          {!sec("profile").hidden && (
          <section
            id="profile-section"
            className="relative px-6 text-center bg-cover"
            style={getSectionContainerStyle("profile", theme.bgs.profile, 60)}
          >
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ background: getSectionOverlay("profile", theme.sectionOverlay) }}
            />
            <DesignerOrnamentsLayer ornaments={sec("profile").ornaments} />

            <ScrollReveal className="relative z-10 flex flex-col items-center">
              <span
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] ${theme.badgeClass}`}
              >
                <Cake className="w-3.5 h-3.5" />
                {sec("profile").badgeText || "A Day Full of Happiness"}
              </span>

              <p
                className="mt-4 text-[13.5px] leading-[1.75] max-w-[325px]"
                style={getBodyStyle("profile", effTextSecondary)}
              >
                {sec("profile").subtitleText ||
                  "Dengan penuh sukacita, kami mengundang Bapak/Ibu/Saudara/i dan teman-teman tercinta untuk merayakan hari ulang tahun buah hati kami:"}
              </p>

              {/* Framed Portrait */}
              {!sec("profile").hidePhoto && (
                <div className="mt-7 mb-6">
                  <div className={`p-2 ${photoShape} ${theme.photoRingClass}`}>
                    <div
                      className={`relative ${photoAspect} overflow-hidden ${photoShape} ${theme.photoFrameClass}`}
                      style={{ width: `${Math.round(184 * effPhotoScale)}px` }}
                    >
                      <Image
                        src={parsed.childPhoto}
                        alt={parsed.childFullName}
                        fill
                        priority
                        sizes="220px"
                        className="object-cover"
                      />
                    </div>
                  </div>
                </div>
              )}

              <h2
                className={`${sec("profile").hidePhoto ? "mt-6" : ""} font-bold px-2 ${theme.sectionTitleSize}`}
                style={getTitleStyle("profile")}
              >
                {sec("profile").titleText || parsed.childFullName}
              </h2>

              <span
                className={`mt-3 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[11px] font-bold tracking-wider ${theme.badgeClass}`}
              >
                <Sparkles className="w-3 h-3" />
                {parsed.ageBadgeText}
              </span>

              {parsed.childOrder && (
                <p
                  className="mt-3 text-[12px] font-semibold"
                  style={{ color: effTextSecondary }}
                >
                  {parsed.childOrder}
                </p>
              )}

              <p
                className="mt-4 text-[10.5px] uppercase tracking-[0.18em] font-semibold"
                style={{ color: theme.textMuted }}
              >
                {sec("profile").buttonText || "Buah hati tercinta dari"}
              </p>
              <p
                className="mt-1.5 text-[14px] font-bold leading-relaxed max-w-[310px]"
                style={{ color: effTextPrimary }}
              >
                {parsed.parentsName}
              </p>

              <SectionDivider accentHex={effAccentHex} />
            </ScrollReveal>
          </section>
          )}

          {/* ─── SECTION 2: WAKTU & LOKASI ACARA ────────────────────── */}
          {!sec("event").hidden && (
          <section
            id="event-section"
            className="relative px-6 text-center bg-cover"
            style={getSectionContainerStyle("event", theme.bgs.event, 56)}
          >
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ background: getSectionOverlay("event", theme.sectionOverlay) }}
            />
            <DesignerOrnamentsLayer ornaments={sec("event").ornaments} />

            <ScrollReveal className="relative z-10 flex flex-col items-center">
              <span
                className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] ${theme.badgeClass}`}
              >
                <Calendar className="w-3 h-3" />
                {sec("event").badgeText || "Save The Date"}
              </span>

              <h2
                className={`mt-3 font-bold ${theme.sectionTitleSize}`}
                style={getTitleStyle("event")}
              >
                {sec("event").titleText || "Birthday Party"}
              </h2>

              <SectionDivider accentHex={effAccentHex} />

              <div className={`mt-7 w-full rounded-[28px] p-6 space-y-5 ${theme.cardClass}`}>
                <div className="space-y-3.5">
                  <div className={`rounded-2xl px-4 py-3.5 flex items-center gap-3.5 text-left ${theme.innerSurfaceClass}`}>
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: `${effAccentHex}1F`,
                        color: effHeadingColor,
                      }}
                    >
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p
                        className="text-[10px] font-bold uppercase tracking-[0.16em]"
                        style={{ color: theme.textMuted }}
                      >
                        Hari &amp; Tanggal
                      </p>
                      <p
                        className="mt-0.5 text-[14px] font-extrabold leading-snug"
                        style={getBodyStyle("event", effTextPrimary)}
                      >
                        {parsed.eventDateStr}
                      </p>
                    </div>
                  </div>

                  <div className={`rounded-2xl px-4 py-3.5 flex items-center gap-3.5 text-left ${theme.innerSurfaceClass}`}>
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: `${effAccentHex}1F`,
                        color: effHeadingColor,
                      }}
                    >
                      <Clock className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p
                        className="text-[10px] font-bold uppercase tracking-[0.16em]"
                        style={{ color: theme.textMuted }}
                      >
                        Waktu Acara
                      </p>
                      <p
                        className="mt-0.5 text-[14px] font-extrabold leading-snug"
                        style={getBodyStyle("event", effTextPrimary)}
                      >
                        {parsed.eventTimeStr}
                      </p>
                    </div>
                  </div>

                  <div className={`rounded-2xl px-4 py-3.5 flex items-start gap-3.5 text-left ${theme.innerSurfaceClass}`}>
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                      style={{
                        backgroundColor: `${effAccentHex}1F`,
                        color: effHeadingColor,
                      }}
                    >
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p
                        className="text-[10px] font-bold uppercase tracking-[0.16em]"
                        style={{ color: theme.textMuted }}
                      >
                        Lokasi Acara
                      </p>
                      <p
                        className="mt-0.5 text-[13.5px] font-semibold leading-[1.6]"
                        style={getBodyStyle("event", effTextPrimary)}
                      >
                        {parsed.eventLocationStr}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Countdown Timer */}
                {!sec("event").hideCountdown && (
                  <div className="pt-1">
                    <p
                      className="text-[10px] font-bold uppercase tracking-[0.2em] mb-3"
                      style={{ color: theme.textMuted }}
                    >
                      {sec("event").subtitleText || "Menuju Hari Pesta"}
                    </p>
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { val: timeLeft.days, label: "Hari" },
                        { val: timeLeft.hours, label: "Jam" },
                        { val: timeLeft.minutes, label: "Menit" },
                        { val: timeLeft.seconds, label: "Detik" },
                      ].map((box) => (
                        <div
                          key={box.label}
                          className={`rounded-2xl py-3 px-1 text-center ${theme.countdownBoxClass}`}
                        >
                          <span
                            className={`block text-[22px] font-extrabold leading-none tabular-nums ${theme.countdownValueClass}`}
                          >
                            {String(box.val).padStart(2, "0")}
                          </span>
                          <span
                            className={`block mt-1.5 text-[9px] font-bold uppercase tracking-wider ${theme.countdownLabelClass}`}
                          >
                            {box.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <a
                    href={parsed.mapsOpenUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`h-11 px-4 rounded-xl text-[12px] inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${theme.btnPrimaryClass}`}
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    {sec("event").buttonText || "Lihat Lokasi"}
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      downloadWeddingIcs({
                        title: `Birthday Party ${parsed.childFullName}`,
                        location: parsed.eventLocationStr,
                        dateStr: parsed.rawEventDate,
                        timeStr: invitationData?.event_time || "10:00",
                        filename: `birthday-${parsed.childNickname}`,
                      })
                    }
                    className={`h-11 px-4 rounded-xl text-[12px] font-bold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer ${theme.btnSecondaryClass}`}
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    {sec("event").extraText || "Save The Date"}
                  </button>
                </div>
              </div>
            </ScrollReveal>
          </section>
          )}

          {/* ─── SECTION 3: PETA LOKASI ──────────────────────────────── */}
          {!sec("maps").hidden && (
          <section
            id="maps-section"
            className="relative px-6 text-center bg-cover"
            style={getSectionContainerStyle("maps", theme.bgs.maps, 56)}
          >
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ background: getSectionOverlay("maps", theme.sectionOverlay) }}
            />
            <DesignerOrnamentsLayer ornaments={sec("maps").ornaments} />

            <ScrollReveal className="relative z-10 flex flex-col items-center">
              <span
                className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] ${theme.badgeClass}`}
              >
                <MapPin className="w-3 h-3" />
                {sec("maps").badgeText || "Google Maps"}
              </span>

              <h2
                className={`mt-3 font-bold ${theme.sectionTitleSize}`}
                style={getTitleStyle("maps")}
              >
                {sec("maps").titleText || "Petunjuk Arah"}
              </h2>

              <SectionDivider accentHex={effAccentHex} />

              <div className={`mt-7 w-full rounded-[28px] p-4 space-y-4 ${theme.cardClass}`}>
                <div className="w-full aspect-[4/3] rounded-2xl overflow-hidden border border-black/10 shadow-inner bg-slate-200">
                  <iframe
                    src={parsed.mapsEmbedUrl}
                    title="Peta Lokasi Acara Ulang Tahun"
                    width="100%"
                    height="100%"
                    loading="lazy"
                    style={{ border: 0 }}
                    allowFullScreen
                  />
                </div>

                <p
                  className="text-[12.5px] leading-[1.65] px-2"
                  style={getBodyStyle("maps", effTextSecondary)}
                >
                  {sec("maps").subtitleText ||
                    "Ketuk tombol di bawah untuk membuka petunjuk arah langsung menuju lokasi pesta melalui Google Maps."}
                </p>

                <a
                  href={parsed.mapsOpenUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`w-full h-11 px-5 rounded-xl text-[12px] inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${theme.btnPrimaryClass}`}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {sec("maps").buttonText || "Buka di Google Maps"}
                </a>
              </div>
            </ScrollReveal>
          </section>
          )}

          {/* ─── SECTION 4: ACTIVITIES & HIGHLIGHTS ─────────────────── */}
          {!sec("activities").hidden && parsed.showActivities && (
            <section
              id="activities-section"
              className="relative px-6 text-center bg-cover"
              style={getSectionContainerStyle("activities", theme.bgs.activities, 56)}
            >
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: getSectionOverlay("activities", theme.sectionOverlay) }}
              />
              <DesignerOrnamentsLayer ornaments={sec("activities").ornaments} />

              <ScrollReveal className="relative z-10 flex flex-col items-center">
                <span
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] ${theme.badgeClass}`}
                >
                  <Sparkles className="w-3 h-3" />
                  {sec("activities").badgeText || "Highlights"}
                </span>

                <h2
                  className={`mt-3 font-bold ${theme.sectionTitleSize}`}
                  style={getTitleStyle("activities")}
                >
                  {sec("activities").titleText || "Activities & Rundown"}
                </h2>

                <SectionDivider accentHex={effAccentHex} />

                {sec("activities").subtitleText && (
                  <p
                    className="mt-3.5 text-[13px] leading-[1.68] max-w-[310px]"
                    style={getBodyStyle("activities", effTextSecondary)}
                  >
                    {sec("activities").subtitleText}
                  </p>
                )}

                <div className={`mt-7 w-full rounded-[28px] p-6 space-y-5 ${theme.cardClass}`}>
                  {parsed.activitiesPhoto && (
                    <div className="flex justify-center">
                      <div
                        className={`relative w-[156px] aspect-square rounded-[24px] overflow-hidden ${theme.photoFrameClass}`}
                      >
                        <Image
                          src={parsed.activitiesPhoto}
                          alt="Activities Highlight"
                          fill
                          sizes="160px"
                          className="object-cover"
                        />
                      </div>
                    </div>
                  )}

                  {parsed.scheduleLines.length > 0 && (
                    <div className="relative pl-6 space-y-4 text-left">
                      <span
                        className={`absolute left-[7px] top-2 bottom-2 w-[2px] rounded-full ${theme.timelineLineClass}`}
                      />
                      {parsed.scheduleLines.map((line, idx) => {
                        let timeLabel = "";
                        let descLabel = line;
                        const m =
                          line.match(/^\[(.*?)\]\s*(.*)$/) ||
                          line.match(
                            /^([0-9.:\-\s]+(?:WIB|WITA|WIT)?)\s*[:\-–]\s*(.*)$/i
                          );
                        if (m) {
                          timeLabel = m[1].trim();
                          descLabel = m[2].trim();
                        }
                        return (
                          <div key={idx} className="relative">
                            <span
                              className={`absolute -left-[22px] top-1.5 w-3 h-3 rounded-full ${theme.timelineDotClass}`}
                            />
                            <div className={`rounded-2xl px-4 py-3 ${theme.innerSurfaceClass}`}>
                              {timeLabel && (
                                <span
                                  className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider mb-1.5 ${theme.scheduleTimeClass}`}
                                >
                                  {timeLabel}
                                </span>
                              )}
                              <p
                                className="text-[13.5px] font-semibold leading-[1.55]"
                                style={getBodyStyle("activities", effTextPrimary)}
                              >
                                {descLabel}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </ScrollReveal>
            </section>
          )}

          {/* ─── SECTION 5: GALERI FOTO & VIDEO ─────────────────────── */}
          {!sec("gallery").hidden && (parsed.galleryList.length > 0 || parsed.showVideo) && (
            <section
              id="gallery-section"
              className="relative px-6 text-center bg-cover"
              style={getSectionContainerStyle("gallery", theme.bgs.gallery, 56, theme.galleryBg)}
            >
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: getSectionOverlay("gallery", theme.sectionOverlay) }}
              />
              <DesignerOrnamentsLayer ornaments={sec("gallery").ornaments} />

              <ScrollReveal className="relative z-10 flex flex-col items-center">
                <span
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] ${theme.badgeClass}`}
                >
                  <Camera className="w-3 h-3" />
                  {sec("gallery").badgeText || "Sweet Moments"}
                </span>

                <h2
                  className={`mt-3 font-bold ${theme.sectionTitleSize}`}
                  style={getTitleStyle("gallery")}
                >
                  {sec("gallery").titleText || "Galeri Foto"}
                </h2>

                <SectionDivider accentHex={effAccentHex} />

                {sec("gallery").subtitleText && (
                  <p
                    className="mt-3.5 text-[13px] leading-[1.68] max-w-[310px]"
                    style={getBodyStyle("gallery", effTextSecondary)}
                  >
                    {sec("gallery").subtitleText}
                  </p>
                )}

                {parsed.galleryList.length > 0 && (
                  <div className="mt-7 w-full grid grid-cols-2 gap-3">
                    {parsed.galleryList.map((imgUrl, idx) => {
                      const tile = getSymmetricalGalleryTile(
                        idx,
                        parsed.galleryList.length
                      );
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setLightboxIdx(idx)}
                          className={`group relative overflow-hidden rounded-2xl border-2 border-white shadow-md cursor-zoom-in focus:outline-none ${tile.colSpan} ${tile.aspectClass}`}
                        >
                          <Image
                            src={imgUrl}
                            alt={`Galeri Ulang Tahun ${parsed.childNickname} ${idx + 1}`}
                            fill
                            sizes="(max-width: 430px) 50vw, 210px"
                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}

                {parsed.showVideo && parsed.ytId && (
                  <div className={`mt-6 w-full rounded-[24px] p-4 space-y-3 ${theme.cardClass}`}>
                    <div className="flex items-center justify-center gap-2">
                      <Video className="w-4 h-4" style={{ color: effHeadingColor }} />
                      <h3
                        className="text-sm font-bold"
                        style={{ color: effTextPrimary }}
                      >
                        Momen Spesial {parsed.childNickname}
                      </h3>
                    </div>
                    <div className="w-full aspect-video rounded-xl overflow-hidden border border-white shadow-md">
                      <iframe
                        src={`https://www.youtube.com/embed/${parsed.ytId}?rel=0&modestbranding=1`}
                        title={`Video Ulang Tahun ${parsed.childNickname}`}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="w-full h-full"
                        style={{ border: 0 }}
                      />
                    </div>
                  </div>
                )}
              </ScrollReveal>
            </section>
          )}

          {/* ─── SECTION 6: UCAPAN & DOA (RSVP) ─────────────────────── */}
          {!sec("rsvp").hidden && (
          <section
            id="rsvp-section"
            className="relative px-6 text-center bg-cover"
            style={getSectionContainerStyle("rsvp", theme.bgs.rsvp, 56)}
          >
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ background: getSectionOverlay("rsvp", theme.sectionOverlay) }}
            />
            <DesignerOrnamentsLayer ornaments={sec("rsvp").ornaments} />

            <ScrollReveal className="relative z-10 flex flex-col items-center">
              <span
                className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] ${theme.badgeClass}`}
              >
                <MessageCircle className="w-3 h-3" />
                {sec("rsvp").badgeText || "RSVP & Wishes"}
              </span>

              <h2
                className={`mt-3 font-bold ${theme.sectionTitleSize}`}
                style={getTitleStyle("rsvp")}
              >
                {sec("rsvp").titleText || "Greetings & Prayers"}
              </h2>

              <SectionDivider accentHex={effAccentHex} />

              <p
                className="mt-3.5 text-[13px] leading-[1.68] max-w-[310px]"
                style={getBodyStyle("rsvp", effTextSecondary)}
              >
                {sec("rsvp").subtitleText ||
                  `Berikan ucapan ulang tahun dan konfirmasi kehadiran Anda untuk pesta ${parsed.childNickname}.`}
              </p>

              <div className={`mt-6 w-full rounded-[28px] p-5 sm:p-6 text-left ${theme.cardClass}`}>
                <form onSubmit={handleSubmitRsvp} className="space-y-4">
                  <div>
                    <label
                      htmlFor="bday-rsvp-name"
                      className="block text-[11px] font-bold uppercase tracking-[0.14em] mb-1.5"
                      style={{ color: effTextSecondary }}
                    >
                      Nama Anda
                    </label>
                    <input
                      id="bday-rsvp-name"
                      type="text"
                      required
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="Tuliskan nama lengkap Anda..."
                      className={`w-full h-11 px-3.5 rounded-xl text-[13px] font-medium outline-none transition-all ${theme.inputClass}`}
                    />
                  </div>

                  <div>
                    <span
                      className="block text-[11px] font-bold uppercase tracking-[0.14em] mb-1.5"
                      style={{ color: effTextSecondary }}
                    >
                      Konfirmasi Kehadiran
                    </span>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(["Hadir", "Tidak Hadir"] as const).map((status) => {
                        const active = formRsvp === status;
                        return (
                          <button
                            key={status}
                            type="button"
                            onClick={() => setFormRsvp(status)}
                            className={`h-10 px-3 rounded-xl text-[12px] border inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                              active ? theme.rsvpActiveClass : theme.rsvpInactiveClass
                            }`}
                          >
                            {status === "Hadir" ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <X className="w-3.5 h-3.5" />
                            )}
                            {status === "Hadir" ? "Siap Hadir" : "Berhalangan"}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="bday-rsvp-msg"
                      className="block text-[11px] font-bold uppercase tracking-[0.14em] mb-1.5"
                      style={{ color: effTextSecondary }}
                    >
                      Ucapan &amp; Doa
                    </label>
                    <textarea
                      id="bday-rsvp-msg"
                      required
                      rows={3}
                      value={formComment}
                      onChange={(e) => setFormComment(e.target.value)}
                      placeholder="Tuliskan ucapan selamat ulang tahun..."
                      className={`w-full p-3.5 rounded-xl text-[13px] font-medium leading-relaxed resize-none outline-none transition-all ${theme.inputClass}`}
                    />
                  </div>

                  {submitFeedback && (
                    <p
                      className="text-[12px] font-semibold text-center px-3 py-2 rounded-xl"
                      style={{
                        backgroundColor: `${effAccentHex}1A`,
                        color: effHeadingColor,
                      }}
                    >
                      {submitFeedback}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`w-full h-11 px-5 rounded-xl text-[12px] uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer disabled:opacity-60 ${theme.btnPrimaryClass}`}
                  >
                    <Send className="w-3.5 h-3.5" />
                    {isSubmitting ? "Mengirim..." : sec("rsvp").buttonText || "Kirim Ucapan"}
                  </button>
                </form>

                {/* Wishes List */}
                <div className="mt-6 pt-5 border-t border-black/10">
                  <div className="flex items-center justify-between mb-3.5">
                    <h3
                      className="text-[11px] font-extrabold uppercase tracking-[0.16em]"
                      style={{ color: effTextSecondary }}
                    >
                      Buku Ucapan
                    </h3>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${theme.badgeClass}`}
                    >
                      {comments.length} Ucapan
                    </span>
                  </div>

                  {comments.length === 0 ? (
                    <p
                      className="text-center text-xs py-5 opacity-75"
                      style={{ color: theme.textMuted }}
                    >
                      Jadilah yang pertama memberikan ucapan ulang tahun untuk{" "}
                      {parsed.childNickname}!
                    </p>
                  ) : (
                    <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                      {comments.map((c) => {
                        const attending = isAttendingRsvp(c.rsvp_status);
                        return (
                          <div
                            key={c.id}
                            className={`rounded-2xl p-3.5 flex gap-3 ${theme.commentCardClass}`}
                          >
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${theme.commentAvatarClass}`}
                            >
                              {(c.name || "?").charAt(0).toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className="text-[12.5px] font-extrabold truncate"
                                  style={{ color: effTextPrimary }}
                                >
                                  {c.name}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase shrink-0 ${
                                    attending
                                      ? "bg-emerald-100 text-emerald-700"
                                      : "bg-rose-100 text-rose-700"
                                  }`}
                                >
                                  {attending ? "Hadir" : "Berhalangan"}
                                </span>
                              </div>
                              <p
                                className="mt-1.5 text-[12.5px] leading-[1.6] break-words"
                                style={{ color: effTextSecondary }}
                              >
                                {c.comment}
                              </p>
                              <span
                                className="block mt-1.5 text-[10px]"
                                style={{ color: theme.textMuted }}
                              >
                                {formatRelativeTime(c.created_at)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </ScrollReveal>
          </section>
          )}

          {/* ─── SECTION 7: AMPLOP DIGITAL / BIRTHDAY GIFT ───────────── */}
          {!sec("envelope").hidden && parsed.showEnvelope && (
            <section
              id="envelope-section"
              className="relative px-6 text-center bg-cover"
              style={getSectionContainerStyle("envelope", theme.bgs.envelope, 56)}
            >
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: getSectionOverlay("envelope", theme.sectionOverlay) }}
              />
              <DesignerOrnamentsLayer ornaments={sec("envelope").ornaments} />

              <ScrollReveal className="relative z-10 flex flex-col items-center">
                <span
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] ${theme.badgeClass}`}
                >
                  <Gift className="w-3 h-3" />
                  {sec("envelope").badgeText || "Birthday Gift"}
                </span>

                <h2
                  className={`mt-3 font-bold ${theme.sectionTitleSize}`}
                  style={getTitleStyle("envelope")}
                >
                  {sec("envelope").titleText || "Amplop Digital"}
                </h2>

                <SectionDivider accentHex={effAccentHex} />

                <p
                  className="mt-3.5 text-[13px] leading-[1.72] max-w-[320px]"
                  style={getBodyStyle("envelope", effTextSecondary)}
                >
                  {sec("envelope").subtitleText ||
                    "Kehadiran dan doa Anda adalah hadiah terindah bagi kami. Apabila berkenan berbagi tanda kasih, dapat dikirimkan melalui:"}
                </p>

                <div className={`mt-6 w-full rounded-[28px] p-5 space-y-3.5 ${theme.cardClass}`}>
                  {parsed.bankAccounts.map((acc, idx) => {
                    const key = `bank-${idx}`;
                    const isCopied = copiedKey === key;
                    return (
                      <div
                        key={key}
                        className={`rounded-2xl p-4 flex items-center gap-3.5 text-left ${theme.bankCardClass}`}
                      >
                        <div
                          className={`w-11 h-11 rounded-xl flex items-center justify-center font-extrabold text-[10px] uppercase shrink-0 ${theme.bankIconClass}`}
                        >
                          {acc.bankName.replace(/^bank\s+/i, "").slice(0, 4)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p
                            className="text-[10px] font-bold uppercase tracking-[0.14em] truncate"
                            style={{ color: theme.textMuted }}
                          >
                            {acc.bankName}
                          </p>
                          <p
                            className="mt-0.5 text-[15px] font-extrabold tracking-wider tabular-nums truncate"
                            style={{ color: effTextPrimary }}
                          >
                            {acc.accountNumber}
                          </p>
                          {acc.recipientName && (
                            <p
                              className="mt-0.5 text-[11px] font-semibold truncate"
                              style={{ color: effTextSecondary }}
                            >
                              a.n. {acc.recipientName}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopy(key, acc.accountNumber)}
                          className={`h-8 px-3 rounded-lg text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1 shrink-0 transition-all active:scale-95 cursor-pointer ${theme.copyBtnClass}`}
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3 h-3" />
                              Tersalin
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              Salin
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}

                  {parsed.legacyBankText && (
                    <div
                      className={`rounded-2xl p-4 text-left space-y-2.5 ${theme.bankCardClass}`}
                    >
                      <p
                        className="text-[10px] font-bold uppercase tracking-[0.14em]"
                        style={{ color: theme.textMuted }}
                      >
                        Informasi Rekening / E-Wallet
                      </p>
                      <p
                        className="text-[13px] font-bold whitespace-pre-line leading-relaxed"
                        style={{ color: effTextPrimary }}
                      >
                        {parsed.legacyBankText}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleCopy("legacy-bank", parsed.legacyBankText)}
                        className={`h-8 px-3 rounded-lg text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer ${theme.copyBtnClass}`}
                      >
                        {copiedKey === "legacy-bank" ? (
                          <>
                            <Check className="w-3 h-3" />
                            Tersalin
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            Salin Rekening
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {parsed.giftAddress && (
                    <div
                      className={`rounded-2xl p-4 text-left space-y-2.5 ${theme.bankCardClass}`}
                    >
                      <p
                        className="text-[10px] font-bold uppercase tracking-[0.14em]"
                        style={{ color: theme.textMuted }}
                      >
                        Alamat Pengiriman Kado
                      </p>
                      <p
                        className="text-[13px] font-medium whitespace-pre-line leading-relaxed"
                        style={{ color: effTextPrimary }}
                      >
                        {parsed.giftAddress}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleCopy("gift-addr", parsed.giftAddress)}
                        className={`h-8 px-3 rounded-lg text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer ${theme.copyBtnClass}`}
                      >
                        {copiedKey === "gift-addr" ? (
                          <>
                            <Check className="w-3 h-3" />
                            Tersalin
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            Salin Alamat
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </ScrollReveal>
            </section>
          )}

          {/* ─── SECTION 8: CHECK-IN QR BARCODE ─────────────────────── */}
          {!sec("checkin").hidden && parsed.showCheckin && (
            <section
              id="checkin-section"
              className="relative px-6 text-center bg-cover"
              style={getSectionContainerStyle("checkin", theme.bgs.checkin, 56)}
            >
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: getSectionOverlay("checkin", theme.sectionOverlay) }}
              />
              <DesignerOrnamentsLayer ornaments={sec("checkin").ornaments} />

              <ScrollReveal className="relative z-10 flex flex-col items-center">
                <span
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] ${theme.badgeClass}`}
                >
                  <QrCode className="w-3 h-3" />
                  {sec("checkin").badgeText || "Party Pass"}
                </span>

                <h2
                  className={`mt-3 font-bold ${theme.sectionTitleSize}`}
                  style={getTitleStyle("checkin")}
                >
                  {sec("checkin").titleText || "Barcode Kehadiran"}
                </h2>

                <SectionDivider accentHex={effAccentHex} />

                <p
                  className="mt-3.5 text-[13px] leading-[1.68] max-w-[300px]"
                  style={getBodyStyle("checkin", effTextSecondary)}
                >
                  {sec("checkin").subtitleText ||
                    "Tunjukkan barcode ini kepada panitia saat tiba di lokasi pesta."}
                </p>

                <div
                  className={`mt-6 w-full max-w-[260px] rounded-[28px] p-5 flex flex-col items-center gap-3.5 ${theme.cardClass}`}
                >
                  <div className="w-44 h-44 rounded-2xl bg-white p-2.5 shadow-sm border border-slate-200/80">
                    <Image
                      src={parsed.qrCodeUrl}
                      alt="Check-in QR Code"
                      width={176}
                      height={176}
                      unoptimized
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="text-center">
                    <p
                      className="text-[10px] font-bold uppercase tracking-[0.18em]"
                      style={{ color: theme.textMuted }}
                    >
                      Nama Tamu
                    </p>
                    <p
                      className="mt-0.5 text-[14px] font-extrabold"
                      style={{ color: effTextPrimary }}
                    >
                      {guestName}
                    </p>
                  </div>
                </div>
              </ScrollReveal>
            </section>
          )}

          {/* ─── SECTION 9: TURUT MENGUNDANG ─────────────────────────── */}
          {!sec("turut").hidden && parsed.invitedGuests.length > 0 && (
            <section
              id="turut-section"
              className="relative px-6 text-center bg-cover"
              style={getSectionContainerStyle("turut", theme.bgs.turut, 56)}
            >
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: getSectionOverlay("turut", theme.sectionOverlay) }}
              />
              <DesignerOrnamentsLayer ornaments={sec("turut").ornaments} />

              <ScrollReveal className="relative z-10 flex flex-col items-center">
                <span
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] ${theme.badgeClass}`}
                >
                  <Users className="w-3 h-3" />
                  {sec("turut").badgeText || "Keluarga Besar"}
                </span>

                <h2
                  className={`mt-3 font-bold ${theme.sectionTitleSize}`}
                  style={getTitleStyle("turut")}
                >
                  {sec("turut").titleText || "Turut Mengundang"}
                </h2>

                <SectionDivider accentHex={effAccentHex} />

                {sec("turut").subtitleText && (
                  <p
                    className="mt-3.5 text-[13px] leading-[1.68] max-w-[310px]"
                    style={getBodyStyle("turut", effTextSecondary)}
                  >
                    {sec("turut").subtitleText}
                  </p>
                )}

                <div className={`mt-6 w-full rounded-[28px] p-6 space-y-2.5 ${theme.cardClass}`}>
                  {parsed.invitedGuests.map((name, idx) => (
                    <p
                      key={idx}
                      className="text-[13.5px] font-semibold leading-relaxed"
                      style={getBodyStyle("turut", effTextPrimary)}
                    >
                      {name}
                    </p>
                  ))}
                </div>
              </ScrollReveal>
            </section>
          )}

          {/* ─── SECTION 10: PENUTUP & FOOTER ───────────────────────── */}
          {!sec("closing").hidden && (
          <section
            id="closing-section"
            className="relative px-6 text-center bg-cover"
            style={getSectionContainerStyle("closing", theme.bgs.closing, 56)}
          >
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ background: getSectionOverlay("closing", theme.coverOverlay) }}
            />
            <DesignerOrnamentsLayer ornaments={sec("closing").ornaments} />

            <ScrollReveal className="relative z-10 flex flex-col items-center">
              {!sec("closing").hidePhoto && (
                <div className={`p-1.5 ${photoShape} ${theme.photoRingClass}`}>
                  <div
                    className={`relative ${photoAspect} overflow-hidden ${photoShape} ${theme.photoFrameClass}`}
                    style={{ width: `${Math.round(112 * effPhotoScale)}px` }}
                  >
                    <Image
                      src={parsed.childPhoto}
                      alt={parsed.childFullName}
                      fill
                      sizes="140px"
                      className="object-cover"
                    />
                  </div>
                </div>
              )}

              <div className={`${sec("closing").hidePhoto ? "mt-0" : "mt-6"} w-full rounded-[26px] px-6 py-5 ${theme.cardClass}`}>
                <h3
                  className={`font-bold ${theme.sectionTitleSize}`}
                  style={getTitleStyle("closing")}
                >
                  {sec("closing").titleText || "Hope to see you there!"}
                </h3>

                <p
                  className="mt-3 text-[13px] leading-[1.75]"
                  style={getBodyStyle("closing", effTextSecondary)}
                >
                  {sec("closing").subtitleText ||
                    `Merupakan kebahagiaan besar bagi kami apabila Bapak/Ibu, kerabat, dan sahabat berkenan hadir memeriahkan hari ulang tahun ${parsed.childNickname}.`}
                </p>

                <div className="mt-5 pt-4 border-t border-black/10 space-y-1.5">
                  <p
                    className="text-[10px] font-bold uppercase tracking-[0.2em]"
                    style={{ color: theme.textMuted }}
                  >
                    {sec("closing").badgeText || "With Love"}
                  </p>
                  <p
                    className="text-[14.5px] font-extrabold leading-snug"
                    style={{ color: effTextPrimary }}
                  >
                    {parsed.childNickname} &amp; Keluarga
                  </p>
                  <p
                    className="text-[12px] font-medium"
                    style={{ color: effTextSecondary }}
                  >
                    {parsed.parentsName}
                  </p>
                </div>
              </div>

              <div className="mt-8 w-full">
                <InvitationBrandFooter
                  branding={invitationData?.branding || null}
                  variant="wedding"
                />
              </div>
            </ScrollReveal>
          </section>
          )}

          {/* ─── FLOATING UTILITY CONTROLS ──────────────────────────── */}
          <div className="fixed bottom-[84px] right-4 z-40 flex flex-col gap-2.5">
            {parsed.musicSrc && (
              <button
                type="button"
                onClick={toggleAudio}
                aria-label={isPlaying ? "Jeda Musik" : "Putar Musik"}
                title={isPlaying ? "Jeda Musik" : "Putar Musik"}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all active:scale-95 cursor-pointer ${
                  isPlaying ? theme.floatingBtnActiveClass : theme.floatingBtnClass
                }`}
              >
                <Disc3
                  className={`w-4 h-4 ${
                    isPlaying ? "animate-[spin_3s_linear_infinite]" : ""
                  }`}
                />
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsAutoScrolling((v) => !v)}
              aria-label="Auto Scroll"
              title={isAutoScrolling ? "Hentikan Auto Scroll" : "Auto Scroll"}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all active:scale-95 cursor-pointer ${
                isAutoScrolling
                  ? theme.floatingBtnActiveClass
                  : theme.floatingBtnClass
              }`}
            >
              <ArrowDown
                className={`w-4 h-4 ${isAutoScrolling ? "animate-bounce" : ""}`}
              />
            </button>

            {parsed.showCheckin && (
              <button
                type="button"
                onClick={() => setShowQrModal(true)}
                aria-label="Barcode Check-in"
                title="Barcode Check-in"
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all active:scale-95 cursor-pointer ${theme.floatingBtnClass}`}
              >
                <QrCode className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* ─── STICKY BOTTOM NAVIGATION DOCK ─────────────────────── */}
          <nav
            aria-label="Navigasi Undangan"
            className="fixed bottom-3.5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-28px)] max-w-[402px]"
          >
            <div
              className={`rounded-full px-2 py-1.5 flex items-center justify-around gap-1 ${theme.dockClass}`}
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => scrollToSection(item.id)}
                    className={`flex-1 py-1.5 px-1 rounded-full flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
                      isActive ? theme.dockActiveClass : theme.dockInactiveClass
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="text-[9px] font-bold tracking-wide leading-none">
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        </main>
      )}

      {/* ─── GALLERY LIGHTBOX MODAL ─────────────────────────────────── */}
      {lightboxIdx !== null && parsed.galleryList[lightboxIdx] && (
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

          {parsed.galleryList.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx(
                    (lightboxIdx - 1 + parsed.galleryList.length) %
                      parsed.galleryList.length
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
                  setLightboxIdx((lightboxIdx + 1) % parsed.galleryList.length);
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
              src={parsed.galleryList[lightboxIdx]}
              alt={`Foto ${lightboxIdx + 1}`}
              fill
              sizes="420px"
              className="object-contain rounded-2xl"
            />
          </div>

          <span className="absolute bottom-6 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-white/15 text-white text-xs font-bold">
            {lightboxIdx + 1} / {parsed.galleryList.length}
          </span>
        </div>
      )}

      {/* ─── QR CHECK-IN MODAL ──────────────────────────────────────── */}
      {showQrModal && (
        <div
          className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm flex items-center justify-center p-5"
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
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Barcode Kehadiran
              </h3>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                Tunjukkan QR ini kepada penerima tamu saat tiba di lokasi pesta.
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
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              {guestName}
            </p>
          </div>
        </div>
      )}

      {/* ─── MODERN VISUAL DESIGNER (ADMIN ONLY, LAZY LOADED) ───────── */}
      {isAdminDesigner && (
        <ModernVisualDesigner
          themeId={themeId}
          isCustomInvitation={isCustomInvitation}
          invitationType="Birthday"
          config={visualConfig}
          onChange={setVisualConfig}
          defaults={{
            themeLabel: theme.label,
            headingColor: theme.headingColor,
            accentColor: theme.accentHex,
            textPrimary: theme.textPrimary,
            textSecondary: theme.textSecondary,
            canvasBg: theme.canvasBg,
            photoShape: "rounded",
            sectionBgs: theme.bgs,
            musicUrl:
              invitationData?.music ||
              invitationData?.music_url ||
              theme.defaultMusic,
          }}
          previewWidth={previewWidth}
          onPreviewWidthChange={setPreviewWidth}
          isOpened={isOpened}
          onToggleCover={setIsOpened}
          onScrollToSection={scrollToSection}
        />
      )}
    </div>
  );
}
