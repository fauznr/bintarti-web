"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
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
  MailOpen,
  MapPin,
  MessageCircle,
  Navigation,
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
import type { KhitanThemeSpec } from "./khitanThemes";

interface KhitanInvitationViewProps {
  theme: KhitanThemeSpec;
  invitationData?: any;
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

const DEMO_KHITAN_COMMENTS: CommentItem[] = [
  {
    id: 1,
    name: "Om Hermawan & Tante Dewi",
    comment:
      "Selamat atas khitanannya Saka Niskala! Semoga tumbuh menjadi anak yang sholeh, berbakti kepada orang tua, serta berguna bagi agama, nusa, dan bangsa. Aamiin.",
    rsvp_status: "Hadir",
    created_at: "2 jam yang lalu",
  },
  {
    id: 2,
    name: "Uwak Syamsudin",
    comment:
      "Alhamdulillah, selamat atas walimatul khitan untuk ananda Saka. Semoga lekas sembuh dan tumbuh menjadi anak yang cerdas serta tangguh.",
    rsvp_status: "Hadir",
    created_at: "5 jam yang lalu",
  },
  {
    id: 3,
    name: "Tante Fitriani",
    comment:
      "Barakallah untuk ananda Saka. Semoga kelak menjadi penyejuk hati orang tua. Mohon maaf belum bisa hadir langsung karena di luar kota, doa terbaik selalu menyertai.",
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
  if (!raw) return "09:00 WIB - Selesai";
  const trimmed = String(raw).trim();
  if (/^\d{2}:\d{2}$/.test(trimmed)) return `${trimmed} WIB`;
  if (/^\d{2}:\d{2}:\d{2}$/.test(trimmed)) return `${trimmed.slice(0, 5)} WIB`;
  return trimmed;
}

function getPhotoShapeClass(shape: KhitanThemeSpec["photoFrameShape"]): string {
  if (shape === "arch") return "rounded-t-[999px] rounded-b-[22px]";
  if (shape === "cyber") return "rounded-[20px]";
  return "rounded-[28px]";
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

/** Aesthetic ornamental section divider matched to each theme */
function SectionDivider({ theme }: { theme: KhitanThemeSpec }) {
  const lineColor = theme.isDark ? `${theme.accentHex}55` : `${theme.accentHex}45`;
  return (
    <div className="flex items-center justify-center gap-3 w-40 mx-auto mt-3">
      <span className="h-[1px] flex-1" style={{ backgroundColor: lineColor }} />
      {theme.dividerStyle === "diamond" && (
        <span
          className="w-2 h-2 rotate-45 shrink-0"
          style={{ backgroundColor: theme.accentHex }}
        />
      )}
      {theme.dividerStyle === "ornate" && (
        <span className="flex items-center gap-1.5 shrink-0">
          <span
            className="w-1 h-1 rounded-full opacity-70"
            style={{ backgroundColor: theme.accentHex }}
          />
          <span
            className="w-2 h-2 rotate-45"
            style={{ backgroundColor: theme.accentHex }}
          />
          <span
            className="w-1 h-1 rounded-full opacity-70"
            style={{ backgroundColor: theme.accentHex }}
          />
        </span>
      )}
      {theme.dividerStyle === "sparkle" && (
        <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: theme.accentHex }} />
      )}
      {theme.dividerStyle === "tech" && (
        <span className="flex items-center gap-1 shrink-0">
          <span className="w-4 h-[3px] rounded-full bg-sky-400" />
          <span className="w-1.5 h-1.5 rounded-full bg-[#D8FF57]" />
          <span className="w-4 h-[3px] rounded-full bg-sky-400" />
        </span>
      )}
      <span className="h-[1px] flex-1" style={{ backgroundColor: lineColor }} />
    </div>
  );
}

export default function KhitanInvitationView({
  theme,
  invitationData,
  guestName,
  themeId,
  isCustomInvitation,
}: KhitanInvitationViewProps) {
  const router = useRouter();
  const [isOpened, setIsOpened] = useState(false);
  const [isOpeningCover, setIsOpeningCover] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isAutoScrolling, setIsAutoScrolling] = useState(false);
  const [activeNav, setActiveNav] = useState("profile");
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [showQrModal, setShowQrModal] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // RSVP & Comments state
  const [comments, setComments] = useState<CommentItem[]>(() =>
    isCustomInvitation ? [] : DEMO_KHITAN_COMMENTS
  );
  const [formName, setFormName] = useState(
    guestName && guestName !== "Tamu Undangan" ? guestName : ""
  );
  const [formRsvp, setFormRsvp] = useState<"Hadir" | "Tidak Hadir">("Hadir");
  const [formComment, setFormComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitFeedback, setSubmitFeedback] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Sync guestName into RSVP input when resolved from URL
  useEffect(() => {
    if (guestName && guestName !== "Tamu Undangan" && !formName) {
      setFormName(guestName);
    }
  }, [guestName, formName]);

  // Load real comments for custom invitations
  useEffect(() => {
    if (!isCustomInvitation || !themeId) return;
    let cancelled = false;
    fetch(`/api/comments?invitationId=${encodeURIComponent(themeId)}`)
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
  }, [isCustomInvitation, themeId]);

  // Derived invitation data with clean Khitan defaults
  const parsed = useMemo(() => {
    const childFullName =
      invitationData?.full_name?.trim() || "Saka Niskala Mahendra";
    const childNickname =
      invitationData?.nickname?.trim() ||
      childFullName.split(" ")[0] ||
      "Saka";
    const childOrder =
      invitationData?.child_order?.trim() ||
      (isCustomInvitation ? "" : "Putra Pertama");
    const parentsName =
      invitationData?.parents_name?.trim() ||
      "Bapak Adrian Mahendra & Ibu Natasha Salsabila";

    const rawEventDate = invitationData?.event_date || "2026-08-16";
    const eventDateStr = safeFormatIndonesianDate(
      rawEventDate,
      "Minggu, 16 Agustus 2026"
    );
    const eventTimeStr = formatFriendlyTime(
      invitationData?.event_time || "09:00 WIB - Selesai"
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
      invitationData?.child_photo_url?.trim() ||
      `/templates/${theme.id}/kid.png`;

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
    const demoGallery = [
      `/templates/${theme.id}/gallery-1.jpg`,
      `/templates/${theme.id}/gallery-2.jpg`,
      `/templates/${theme.id}/gallery-3.jpg`,
      `/templates/${theme.id}/gallery-4.jpg`,
    ];
    const galleryList =
      customGallery.length > 0
        ? customGallery
        : isCustomInvitation
        ? []
        : demoGallery;

    // YouTube video
    const ytId = parseYoutubeEmbedId(invitationData?.video_link);
    const showVideo = isCustomInvitation
      ? Boolean(ytId)
      : false;

    // Schedule / Rangkaian Acara
    const scheduleLines: string[] = invitationData?.schedule
      ? String(invitationData.schedule)
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean)
      : isCustomInvitation
      ? []
      : [
          "08:00 WIB - Pembukaan & Pembacaan Ayat Suci Al-Qur'an",
          "08:45 WIB - Sambutan Keluarga & Prosesi Doa Bersama",
          "09:30 WIB - Prosesi Adat Sungkeman & Tasyakuran",
          "10:30 WIB - Ramah Tamah & Sesi Foto Keluarga",
        ];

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
          recipientName: "Adrian Mahendra",
        },
        {
          bankName: "Bank Mandiri",
          accountNumber: "1300 0987 6543 2",
          recipientName: "Natasha Salsabila",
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
          "Keluarga Besar Bapak H. Hendra Pratama",
          "Keluarga Besar Bapak H. Sunaryo",
          "Keluarga Besar Bapak Djohan Setiabudi",
        ];

    const showCheckin = !isCustomInvitation || Boolean(invitationData?.is_pro);
    const musicSrc = parseWeddingAudioUrl(
      invitationData?.music || invitationData?.music_url || theme.defaultMusic
    );

    const baseOrigin =
      invitationData?.branding?.baseOrigin ||
      (typeof window !== "undefined" ? window.location.origin : "https://bintarti.store");

    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=6&data=${encodeURIComponent(
      `${baseOrigin}/checkin?id=${encodeURIComponent(themeId)}&code=${encodeURIComponent(
        safeEncodeGuestCode(guestName)
      )}&type=Khitan`
    )}`;

    return {
      childFullName,
      childNickname,
      childOrder,
      parentsName,
      rawEventDate,
      eventDateStr,
      eventTimeStr,
      eventLocationStr,
      mapsOpenUrl,
      mapsEmbedUrl,
      childPhoto,
      galleryList,
      ytId,
      showVideo,
      scheduleLines,
      bankAccounts,
      legacyBankText,
      giftAddress,
      showEnvelope,
      invitedGuests,
      showCheckin,
      musicSrc,
      qrCodeUrl,
    };
  }, [invitationData, theme.id, theme.defaultMusic, isCustomInvitation, themeId, guestName]);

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

  // Active section observer for sticky bottom dock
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
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    }, 320);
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
            invitation_id: themeId,
            name: cleanName,
            rsvp_status: formRsvp,
            comment: cleanMsg,
          }),
        });
        if (res.ok) {
          const saved = await res.json().catch(() => null);
          const nextItem: CommentItem = {
            id: saved?.id || Date.now(),
            name: cleanName,
            rsvp_status: formRsvp,
            comment: cleanMsg,
            created_at: new Date().toISOString(),
          };
          setComments((prev) => [nextItem, ...prev]);
          setFormComment("");
          setSubmitFeedback("Terima kasih, ucapan & doa Anda telah tersimpan.");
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
        setSubmitFeedback("Terima kasih atas ucapan & doa restu Anda.");
      }
    } catch {
      setSubmitFeedback("Koneksi bermasalah. Silakan coba kembali.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const navItems = useMemo(() => {
    const items = [
      { id: "profile", label: "Profil", icon: User },
      { id: "event", label: "Acara", icon: Calendar },
      { id: "maps", label: "Lokasi", icon: MapPin },
    ];
    if (parsed.galleryList.length > 0 || parsed.showVideo) {
      items.push({ id: "gallery", label: "Galeri", icon: Camera });
    }
    items.push({ id: "rsvp", label: "Ucapan", icon: MessageCircle });
    if (parsed.showEnvelope) {
      items.push({ id: "envelope", label: "Kado", icon: Gift });
    }
    return items;
  }, [parsed.galleryList.length, parsed.showVideo, parsed.showEnvelope]);

  const photoShape = getPhotoShapeClass(theme.photoFrameShape);

  return (
    <div
      className="min-h-screen w-full antialiased selection:bg-amber-300/30"
      style={{
        backgroundColor: theme.outerBg,
        color: theme.textPrimary,
        fontFamily: theme.bodyFont,
      }}
    >
      {/* Audio element */}
      {parsed.musicSrc && (
        <audio ref={audioRef} src={parsed.musicSrc} loop preload="none" />
      )}

      {/* Back Button on Catalog Demo */}
      {!isCustomInvitation && (
        <button
          onClick={() => router.back()}
          aria-label="Kembali ke katalog"
          className="fixed top-4 left-4 z-[70] w-10 h-10 rounded-full bg-white/85 hover:bg-white text-slate-800 shadow-lg border border-slate-200/80 backdrop-blur-md flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
      )}

      {/* ════════════════════════════════════════════════════════════════
          COVER LOCKSCREEN
          ════════════════════════════════════════════════════════════════ */}
      {!isOpened && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center sm:p-4 overflow-y-auto transition-opacity duration-300 ${
            isOpeningCover ? "opacity-0 scale-[1.02]" : "opacity-100 scale-100"
          }`}
          style={{ backgroundColor: theme.outerBg }}
        >
          <section
            id="cover-section"
            className="relative w-full max-w-[430px] min-h-[100dvh] sm:min-h-[760px] sm:max-h-[860px] sm:rounded-[36px] overflow-hidden shadow-2xl flex flex-col justify-between text-center bg-cover bg-center"
            style={{
              backgroundColor: theme.canvasBg,
              backgroundImage: `url(${theme.bgCover})`,
            }}
          >
            {/* Atmospheric Scrim Overlay */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ background: theme.coverOverlay }}
            />

            {/* Delicate Architectural Inner Frame */}
            <div
              className={`absolute inset-3.5 sm:inset-4 rounded-[26px] border pointer-events-none ${theme.coverFrameBorder}`}
            />

            {/* Cover Content */}
            <div className="relative z-10 flex-1 flex flex-col justify-between items-center px-7 pt-14 pb-11">
              {/* Top: Badge & Title Block */}
              <div className="w-full flex flex-col items-center">
                <span
                  className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-[0.22em] ${theme.badgeClass}`}
                >
                  <Sparkles className="w-3 h-3" />
                  Walimatul Khitan
                </span>

                <p
                  className="mt-6 text-[11px] font-bold uppercase tracking-[0.26em]"
                  style={{ color: theme.textSecondary }}
                >
                  Undangan Khitanan
                </p>

                <h1
                  className={`mt-2.5 font-bold px-2 ${theme.coverTitleSize}`}
                  style={{
                    fontFamily: theme.displayFont,
                    color: theme.headingColor,
                    textShadow: theme.isDark
                      ? "0 4px 18px rgba(0,0,0,0.45)"
                      : "0 2px 10px rgba(255,255,255,0.85)",
                  }}
                >
                  {parsed.childNickname}
                </h1>

                <SectionDivider theme={theme} />

                <p
                  className="mt-4 text-xs font-bold uppercase tracking-[0.16em]"
                  style={{ color: theme.textPrimary }}
                >
                  {parsed.eventDateStr}
                </p>
              </div>

              {/* Center: Optional Mini Portrait Medallion on Cover */}
              <div className="my-6">
                <div className={`p-1.5 ${photoShape} ${theme.photoRingClass}`}>
                  <div
                    className={`relative w-[124px] sm:w-[134px] aspect-[3/4] overflow-hidden ${photoShape} ${theme.photoFrameClass}`}
                  >
                    <Image
                      src={parsed.childPhoto}
                      alt={parsed.childFullName}
                      fill
                      priority
                      sizes="140px"
                      className="object-cover"
                    />
                  </div>
                </div>
              </div>

              {/* Bottom: Guest Card & CTA */}
              <div className="w-full max-w-[300px] space-y-4">
                <div className={`rounded-2xl px-5 py-3.5 ${theme.guestCardClass}`}>
                  <p
                    className="text-[10px] font-semibold uppercase tracking-[0.18em]"
                    style={{ color: theme.textMuted }}
                  >
                    Kepada Yth. Bapak/Ibu/Saudara/i
                  </p>
                  <p
                    className="mt-1.5 text-[15px] font-extrabold tracking-wide truncate"
                    style={{ color: theme.textPrimary }}
                  >
                    {guestName}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleOpenInvitation}
                  className={`w-full h-12 px-6 rounded-full text-xs uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2.5 transition-all duration-200 active:scale-[0.98] cursor-pointer ${theme.btnPrimaryClass}`}
                >
                  <MailOpen className="w-4 h-4" />
                  Buka Undangan
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════
          MAIN INVITATION FLOW (SINGLE UNIFIED MOBILE CANVAS)
          ════════════════════════════════════════════════════════════════ */}
      {isOpened && (
        <main
          className="relative max-w-[430px] mx-auto min-h-screen shadow-[0_0_60px_rgba(0,0,0,0.28)] overflow-x-clip"
          style={{ backgroundColor: theme.canvasBg }}
        >
          {/* ─── SECTION 1: PROFIL PUTRA ─────────────────────────────── */}
          <section
            id="profile-section"
            className="relative px-6 pt-16 pb-14 text-center bg-cover bg-center"
            style={{ backgroundImage: `url(${theme.bgSection})` }}
          >
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ background: theme.sectionOverlay }}
            />

            <ScrollReveal className="relative z-10 flex flex-col items-center">
              <p
                className="text-[20px] sm:text-[22px] font-semibold leading-relaxed"
                style={{
                  fontFamily: "Georgia, serif",
                  color: theme.headingColor,
                }}
              >
                بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيم
              </p>

              <p
                className="mt-3 text-[11px] font-bold uppercase tracking-[0.2em]"
                style={{ color: theme.textMuted }}
              >
                Assalamu&apos;alaikum Warahmatullahi Wabarakatuh
              </p>

              <p
                className="mt-3.5 text-[13.5px] leading-[1.78] max-w-[330px]"
                style={{ color: theme.textSecondary }}
              >
                Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud
                menyelenggarakan tasyakuran Walimatul Khitan putra tercinta kami:
              </p>

              {/* Framed Portrait */}
              <div className="mt-8 mb-6">
                <div className={`p-2 ${photoShape} ${theme.photoRingClass}`}>
                  <div
                    className={`relative w-[178px] sm:w-[190px] aspect-[3/4] overflow-hidden ${photoShape} ${theme.photoFrameClass}`}
                  >
                    <Image
                      src={parsed.childPhoto}
                      alt={parsed.childFullName}
                      fill
                      priority
                      sizes="200px"
                      className="object-cover"
                    />
                  </div>
                </div>
              </div>

              <h2
                className={`font-bold px-2 ${theme.sectionTitleSize}`}
                style={{
                  fontFamily: theme.displayFont,
                  color: theme.headingColor,
                }}
              >
                {parsed.childFullName}
              </h2>

              {parsed.childOrder && (
                <span
                  className={`mt-3 inline-flex items-center px-4 py-1 rounded-full text-[11px] font-bold tracking-wider ${theme.badgeClass}`}
                >
                  {parsed.childOrder}
                </span>
              )}

              <p
                className="mt-4 text-[11px] uppercase tracking-[0.18em] font-semibold"
                style={{ color: theme.textMuted }}
              >
                Putra tercinta dari
              </p>
              <p
                className="mt-1.5 text-[14px] font-bold leading-relaxed max-w-[310px]"
                style={{ color: theme.textPrimary }}
              >
                {parsed.parentsName}
              </p>

              <SectionDivider theme={theme} />
            </ScrollReveal>
          </section>

          {/* ─── SECTION 2: WAKTU & LOKASI ACARA ────────────────────── */}
          <section
            id="event-section"
            className="relative px-6 py-14 text-center bg-cover bg-center"
            style={{ backgroundImage: `url(${theme.bgEvent})` }}
          >
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ background: theme.eventOverlay }}
            />

            <ScrollReveal className="relative z-10 flex flex-col items-center">
              <span
                className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] ${theme.badgeClass}`}
              >
                <Calendar className="w-3 h-3" />
                Save The Date
              </span>

              <h2
                className={`mt-3 font-bold ${theme.sectionTitleSize}`}
                style={{
                  fontFamily: theme.displayFont,
                  color: theme.headingColor,
                }}
              >
                Walimatul Khitan
              </h2>

              <SectionDivider theme={theme} />

              {/* Unified Event Card */}
              <div className={`mt-7 w-full rounded-[28px] p-6 space-y-5 ${theme.cardClass}`}>
                {/* Date & Time Blocks */}
                <div className="space-y-3.5">
                  <div className={`rounded-2xl px-4 py-3.5 flex items-center gap-3.5 text-left ${theme.innerSurfaceClass}`}>
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: `${theme.accentHex}22`,
                        color: theme.headingColor,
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
                        style={{ color: theme.textPrimary }}
                      >
                        {parsed.eventDateStr}
                      </p>
                    </div>
                  </div>

                  <div className={`rounded-2xl px-4 py-3.5 flex items-center gap-3.5 text-left ${theme.innerSurfaceClass}`}>
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: `${theme.accentHex}22`,
                        color: theme.headingColor,
                      }}
                    >
                      <Clock className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p
                        className="text-[10px] font-bold uppercase tracking-[0.16em]"
                        style={{ color: theme.textMuted }}
                      >
                        Waktu Pelaksanaan
                      </p>
                      <p
                        className="mt-0.5 text-[14px] font-extrabold leading-snug"
                        style={{ color: theme.textPrimary }}
                      >
                        {parsed.eventTimeStr}
                      </p>
                    </div>
                  </div>

                  <div className={`rounded-2xl px-4 py-3.5 flex items-start gap-3.5 text-left ${theme.innerSurfaceClass}`}>
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                      style={{
                        backgroundColor: `${theme.accentHex}22`,
                        color: theme.headingColor,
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
                        style={{ color: theme.textPrimary }}
                      >
                        {parsed.eventLocationStr}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Countdown Timer */}
                <div className="pt-1">
                  <p
                    className="text-[10px] font-bold uppercase tracking-[0.2em] mb-3"
                    style={{ color: theme.textMuted }}
                  >
                    Menuju Hari Bahagia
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

                {/* Action Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <a
                    href={parsed.mapsOpenUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`h-11 px-4 rounded-xl text-[12px] inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${theme.btnPrimaryClass}`}
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    Lihat Lokasi
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      downloadWeddingIcs({
                        title: `Walimatul Khitan ${parsed.childFullName}`,
                        location: parsed.eventLocationStr,
                        dateStr: parsed.rawEventDate,
                        timeStr: invitationData?.event_time || "09:00",
                        filename: `khitan-${parsed.childNickname}`,
                      })
                    }
                    className={`h-11 px-4 rounded-xl text-[12px] font-bold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer ${theme.btnSecondaryClass}`}
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    Simpan Tanggal
                  </button>
                </div>
              </div>
            </ScrollReveal>
          </section>

          {/* ─── SECTION 3: PETA LOKASI ──────────────────────────────── */}
          <section
            id="maps-section"
            className="relative px-6 py-14 text-center bg-cover bg-center"
            style={{ backgroundImage: `url(${theme.bgSection})` }}
          >
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ background: theme.sectionOverlay }}
            />

            <ScrollReveal className="relative z-10 flex flex-col items-center">
              <span
                className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] ${theme.badgeClass}`}
              >
                <MapPin className="w-3 h-3" />
                Google Maps
              </span>

              <h2
                className={`mt-3 font-bold ${theme.sectionTitleSize}`}
                style={{
                  fontFamily: theme.displayFont,
                  color: theme.headingColor,
                }}
              >
                Petunjuk Arah
              </h2>

              <SectionDivider theme={theme} />

              <div className={`mt-7 w-full rounded-[28px] p-4 space-y-4 ${theme.cardClass}`}>
                <div className="w-full aspect-[4/3] rounded-2xl overflow-hidden border border-white/20 shadow-inner bg-slate-200">
                  <iframe
                    src={parsed.mapsEmbedUrl}
                    title="Peta Lokasi Acara Khitan"
                    width="100%"
                    height="100%"
                    loading="lazy"
                    style={{ border: 0 }}
                    allowFullScreen
                  />
                </div>

                <p
                  className="text-[12.5px] leading-[1.65] px-2"
                  style={{ color: theme.textSecondary }}
                >
                  Ketuk tombol di bawah ini untuk membuka navigasi langsung menuju
                  lokasi acara melalui Google Maps.
                </p>

                <a
                  href={parsed.mapsOpenUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`w-full h-11 px-5 rounded-xl text-[12px] inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${theme.btnPrimaryClass}`}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Buka di Google Maps
                </a>
              </div>
            </ScrollReveal>
          </section>

          {/* ─── SECTION 4: RANGKAIAN ACARA (TIMELINE) ──────────────── */}
          {parsed.scheduleLines.length > 0 && (
            <section
              id="activities-section"
              className="relative px-6 py-14 text-center bg-cover bg-center"
              style={{ backgroundImage: `url(${theme.bgEvent})` }}
            >
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: theme.eventOverlay }}
              />

              <ScrollReveal className="relative z-10 flex flex-col items-center">
                <span
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] ${theme.badgeClass}`}
                >
                  <Clock className="w-3 h-3" />
                  Susunan Acara
                </span>

                <h2
                  className={`mt-3 font-bold ${theme.sectionTitleSize}`}
                  style={{
                    fontFamily: theme.displayFont,
                    color: theme.headingColor,
                  }}
                >
                  Rangkaian Acara
                </h2>

                <SectionDivider theme={theme} />

                <div className={`mt-7 w-full rounded-[28px] p-6 text-left ${theme.cardClass}`}>
                  <div className="relative pl-6 space-y-5">
                    <span
                      className={`absolute left-[7px] top-2 bottom-2 w-[2px] rounded-full ${theme.timelineLineClass}`}
                    />
                    {parsed.scheduleLines.map((line, idx) => {
                      let timeLabel = "";
                      let descLabel = line;
                      const m =
                        line.match(/^\[(.*?)\]\s*(.*)$/) ||
                        line.match(/^([0-9.:\-\s]+(?:WIB|WITA|WIT)?)\s*[:\-–]\s*(.*)$/i);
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
                              style={{ color: theme.textPrimary }}
                            >
                              {descLabel}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </ScrollReveal>
            </section>
          )}

          {/* ─── SECTION 5: GALERI FOTO & VIDEO ─────────────────────── */}
          {(parsed.galleryList.length > 0 || parsed.showVideo) && (
            <section
              id="gallery-section"
              className="relative px-6 py-14 text-center bg-cover bg-center"
              style={{ backgroundImage: `url(${theme.bgSection})` }}
            >
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: theme.sectionOverlay }}
              />

              <ScrollReveal className="relative z-10 flex flex-col items-center">
                <span
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] ${theme.badgeClass}`}
                >
                  <Camera className="w-3 h-3" />
                  Momen Bahagia
                </span>

                <h2
                  className={`mt-3 font-bold ${theme.sectionTitleSize}`}
                  style={{
                    fontFamily: theme.displayFont,
                    color: theme.headingColor,
                  }}
                >
                  Galeri Foto
                </h2>

                <SectionDivider theme={theme} />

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
                          className={`group relative overflow-hidden rounded-2xl border-2 border-white/25 shadow-md cursor-zoom-in focus:outline-none ${tile.colSpan} ${tile.aspectClass}`}
                        >
                          <Image
                            src={imgUrl}
                            alt={`Galeri Khitan ${parsed.childNickname} ${idx + 1}`}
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
                      <Video className="w-4 h-4" style={{ color: theme.headingColor }} />
                      <h3
                        className="text-sm font-bold"
                        style={{ color: theme.textPrimary }}
                      >
                        Video Momen {parsed.childNickname}
                      </h3>
                    </div>
                    <div className="w-full aspect-video rounded-xl overflow-hidden border border-white/20 shadow-md">
                      <iframe
                        src={`https://www.youtube.com/embed/${parsed.ytId}?rel=0&modestbranding=1`}
                        title={`Video Khitan ${parsed.childNickname}`}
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

          {/* ─── SECTION 6: UCAPAN & DOA RESTU (RSVP) ───────────────── */}
          <section
            id="rsvp-section"
            className="relative px-6 py-14 text-center bg-cover bg-center"
            style={{ backgroundImage: `url(${theme.bgEvent})` }}
          >
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ background: theme.eventOverlay }}
            />

            <ScrollReveal className="relative z-10 flex flex-col items-center">
              <span
                className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] ${theme.badgeClass}`}
              >
                <MessageCircle className="w-3 h-3" />
                RSVP &amp; Doa
              </span>

              <h2
                className={`mt-3 font-bold ${theme.sectionTitleSize}`}
                style={{
                  fontFamily: theme.displayFont,
                  color: theme.headingColor,
                }}
              >
                Ucapan &amp; Doa Restu
              </h2>

              <SectionDivider theme={theme} />

              <p
                className="mt-3.5 text-[13px] leading-[1.68] max-w-[310px]"
                style={{ color: theme.textSecondary }}
              >
                Kirimkan doa terbaik serta konfirmasi kehadiran Anda untuk
                ananda {parsed.childNickname}.
              </p>

              {/* Form Card */}
              <div className={`mt-6 w-full rounded-[28px] p-5 sm:p-6 text-left ${theme.cardClass}`}>
                <form onSubmit={handleSubmitRsvp} className="space-y-4">
                  <div>
                    <label
                      htmlFor="khitan-rsvp-name"
                      className="block text-[11px] font-bold uppercase tracking-[0.14em] mb-1.5"
                      style={{ color: theme.textSecondary }}
                    >
                      Nama Anda
                    </label>
                    <input
                      id="khitan-rsvp-name"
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
                      style={{ color: theme.textSecondary }}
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
                            {status === "Hadir" ? "InsyaAllah Hadir" : "Berhalangan"}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="khitan-rsvp-msg"
                      className="block text-[11px] font-bold uppercase tracking-[0.14em] mb-1.5"
                      style={{ color: theme.textSecondary }}
                    >
                      Ucapan &amp; Doa
                    </label>
                    <textarea
                      id="khitan-rsvp-msg"
                      required
                      rows={3}
                      value={formComment}
                      onChange={(e) => setFormComment(e.target.value)}
                      placeholder="Tuliskan doa terbaik untuk ananda..."
                      className={`w-full p-3.5 rounded-xl text-[13px] font-medium leading-relaxed resize-none outline-none transition-all ${theme.inputClass}`}
                    />
                  </div>

                  {submitFeedback && (
                    <p
                      className="text-[12px] font-semibold text-center px-3 py-2 rounded-xl"
                      style={{
                        backgroundColor: `${theme.accentHex}1F`,
                        color: theme.headingColor,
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
                    {isSubmitting ? "Mengirim..." : "Kirim Ucapan"}
                  </button>
                </form>

                {/* Wishes List */}
                <div className="mt-6 pt-5 border-t border-current/10">
                  <div className="flex items-center justify-between mb-3.5">
                    <h3
                      className="text-[11px] font-extrabold uppercase tracking-[0.16em]"
                      style={{ color: theme.textSecondary }}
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
                      Jadilah yang pertama menuliskan doa restu untuk ananda{" "}
                      {parsed.childNickname}.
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
                                  style={{ color: theme.textPrimary }}
                                >
                                  {c.name}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase shrink-0 ${
                                    attending
                                      ? "bg-emerald-500/15 text-emerald-500"
                                      : "bg-rose-500/15 text-rose-400"
                                  }`}
                                >
                                  {attending ? "Hadir" : "Berhalangan"}
                                </span>
                              </div>
                              <p
                                className="mt-1.5 text-[12.5px] leading-[1.6] break-words"
                                style={{ color: theme.textSecondary }}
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

          {/* ─── SECTION 7: AMPLOP DIGITAL ───────────────────────────── */}
          {parsed.showEnvelope && (
            <section
              id="envelope-section"
              className="relative px-6 py-14 text-center bg-cover bg-center"
              style={{ backgroundImage: `url(${theme.bgSection})` }}
            >
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: theme.sectionOverlay }}
              />

              <ScrollReveal className="relative z-10 flex flex-col items-center">
                <span
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] ${theme.badgeClass}`}
                >
                  <Gift className="w-3 h-3" />
                  Tanda Kasih
                </span>

                <h2
                  className={`mt-3 font-bold ${theme.sectionTitleSize}`}
                  style={{
                    fontFamily: theme.displayFont,
                    color: theme.headingColor,
                  }}
                >
                  Amplop Digital
                </h2>

                <SectionDivider theme={theme} />

                <p
                  className="mt-3.5 text-[13px] leading-[1.72] max-w-[320px]"
                  style={{ color: theme.textSecondary }}
                >
                  Doa restu Bapak/Ibu/Saudara/i merupakan karunia terindah bagi
                  kami. Namun apabila berkenan memberikan tanda kasih, dapat
                  disalurkan melalui:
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
                            style={{ color: theme.textPrimary }}
                          >
                            {acc.accountNumber}
                          </p>
                          {acc.recipientName && (
                            <p
                              className="mt-0.5 text-[11px] font-semibold truncate"
                              style={{ color: theme.textSecondary }}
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
                        style={{ color: theme.textPrimary }}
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
                        style={{ color: theme.textPrimary }}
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
          {parsed.showCheckin && (
            <section
              id="checkin-section"
              className="relative px-6 py-14 text-center bg-cover bg-center"
              style={{ backgroundImage: `url(${theme.bgEvent})` }}
            >
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: theme.eventOverlay }}
              />

              <ScrollReveal className="relative z-10 flex flex-col items-center">
                <span
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] ${theme.badgeClass}`}
                >
                  <QrCode className="w-3 h-3" />
                  Akses Masuk
                </span>

                <h2
                  className={`mt-3 font-bold ${theme.sectionTitleSize}`}
                  style={{
                    fontFamily: theme.displayFont,
                    color: theme.headingColor,
                  }}
                >
                  Barcode Kehadiran
                </h2>

                <SectionDivider theme={theme} />

                <p
                  className="mt-3.5 text-[13px] leading-[1.68] max-w-[300px]"
                  style={{ color: theme.textSecondary }}
                >
                  Tunjukkan kode QR berikut kepada penerima tamu saat tiba di
                  lokasi acara.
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
                      style={{ color: theme.textPrimary }}
                    >
                      {guestName}
                    </p>
                  </div>
                </div>
              </ScrollReveal>
            </section>
          )}

          {/* ─── SECTION 9: TURUT MENGUNDANG ─────────────────────────── */}
          {parsed.invitedGuests.length > 0 && (
            <section
              id="turut-section"
              className="relative px-6 py-14 text-center bg-cover bg-center"
              style={{ backgroundImage: `url(${theme.bgSection})` }}
            >
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: theme.sectionOverlay }}
              />

              <ScrollReveal className="relative z-10 flex flex-col items-center">
                <span
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.2em] ${theme.badgeClass}`}
                >
                  <Users className="w-3 h-3" />
                  Keluarga Besar
                </span>

                <h2
                  className={`mt-3 font-bold ${theme.sectionTitleSize}`}
                  style={{
                    fontFamily: theme.displayFont,
                    color: theme.headingColor,
                  }}
                >
                  Turut Mengundang
                </h2>

                <SectionDivider theme={theme} />

                <div className={`mt-6 w-full rounded-[28px] p-6 space-y-2.5 ${theme.cardClass}`}>
                  {parsed.invitedGuests.map((name, idx) => (
                    <p
                      key={idx}
                      className="text-[13.5px] font-semibold leading-relaxed"
                      style={{ color: theme.textPrimary }}
                    >
                      {name}
                    </p>
                  ))}
                </div>
              </ScrollReveal>
            </section>
          )}

          {/* ─── SECTION 10: PENUTUP & FOOTER ───────────────────────── */}
          <section
            id="closing-section"
            className="relative px-6 pt-14 pb-28 text-center bg-cover bg-center"
            style={{ backgroundImage: `url(${theme.bgCover})` }}
          >
            <div
              className="absolute inset-0 pointer-events-none"
              style={{ background: theme.coverOverlay }}
            />

            <ScrollReveal className="relative z-10 flex flex-col items-center">
              <div className={`p-1.5 ${photoShape} ${theme.photoRingClass}`}>
                <div
                  className={`relative w-[112px] aspect-[3/4] overflow-hidden ${photoShape} ${theme.photoFrameClass}`}
                >
                  <Image
                    src={parsed.childPhoto}
                    alt={parsed.childFullName}
                    fill
                    sizes="120px"
                    className="object-cover"
                  />
                </div>
              </div>

              <div className={`mt-6 w-full rounded-[26px] px-6 py-5 ${theme.cardClass}`}>
                <p
                  className="text-[13px] leading-[1.78]"
                  style={{ color: theme.textSecondary }}
                >
                  Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila
                  Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu
                  kepada putra kami. Atas kehadiran dan doa restunya kami
                  ucapkan terima kasih.
                </p>

                <div className="mt-5 pt-4 border-t border-current/10 space-y-1.5">
                  <p
                    className="text-[10px] font-bold uppercase tracking-[0.2em]"
                    style={{ color: theme.textMuted }}
                  >
                    Kami Yang Berbahagia
                  </p>
                  <p
                    className="text-[14.5px] font-extrabold leading-snug"
                    style={{ color: theme.textPrimary }}
                  >
                    {parsed.parentsName.startsWith("Kel.")
                      ? parsed.parentsName
                      : `Kel. ${parsed.parentsName}`}
                  </p>
                </div>
              </div>

              <p
                className="mt-6 text-[20px] sm:text-[22px] font-bold"
                style={{
                  fontFamily: theme.displayFont,
                  color: theme.headingColor,
                }}
              >
                Wassalamu&apos;alaikum Wr. Wb.
              </p>

              <div className="mt-8 w-full">
                <InvitationBrandFooter
                  branding={invitationData?.branding || null}
                  variant="wedding"
                />
              </div>
            </ScrollReveal>
          </section>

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
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              {guestName}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
