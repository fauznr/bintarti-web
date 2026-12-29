"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Globe,
  MessageCircle,
  Minus,
  Pause,
  Play,
  Plus,
  QrCode,
  Search,
  Send,
  Wallet,
  X,
  Check,
  Music,
  BarChart3,
  Store,
  Users,
} from "lucide-react";
import type { Template } from "../../data/katalog";
import {
  type FAQItem,
  type OrderStep,
  WA_ORDER_LINK,
  WA_PRO_LINK,
} from "../../data/landing";

interface SquarespaceSandboxClientProps {
  showcaseTemplates: Template[];
  orderSteps: OrderStep[];
  faqs: FAQItem[];
}

interface FeatureSlide {
  id: string;
  tabLabel: string;
  title: string;
  desc: string;
  bgImage: string;
  href: string;
  mockupType: "wedding" | "qr" | "whatsapp" | "rsvp" | "gift" | "events";
}

const FEATURE_SLIDES: FeatureSlide[] = [
  {
    id: "pernikahan",
    tabLabel: "Pernikahan",
    title: "Desain editorial kelas butik",
    desc: "Koleksi tema sinematik modern untuk akad, pemberkatan, dan resepsi yang halus dibuka di iPhone maupun Android.",
    bgImage: "/sandbox-sqsp/feature-travertine.jpg",
    href: "/katalog?kategori=Wedding",
    mockupType: "wedding",
  },
  {
    id: "qr",
    tabLabel: "Buku Tamu QR",
    title: "Check-in cepat di pintu masuk",
    desc: "Setiap tamu mendapat QR Code unik. Petugas cukup memindai lewat browser HP ber-PIN tanpa instal aplikasi.",
    bgImage: "/sandbox-sqsp/feature-reception.jpg",
    href: "/checkin/scan",
    mockupType: "qr",
  },
  {
    id: "whatsapp",
    tabLabel: "Kirim WhatsApp",
    title: "Sebar nama tamu sekali klik",
    desc: "Tambahkan ratusan daftar tamu sekaligus, pilih 5 gaya bahasa pesan, dan kirim link personal otomatis via WhatsApp.",
    bgImage: "/sandbox-sqsp/feature-plaster.jpg",
    href: "/cek-undangan",
    mockupType: "whatsapp",
  },
  {
    id: "rsvp",
    tabLabel: "RSVP & Ucapan",
    title: "Pantau kehadiran real-time",
    desc: "Ucapan doa restu dan konfirmasi jumlah tamu masuk langsung ke panel Anda untuk dimoderasi kapan saja.",
    bgImage: "/sandbox-sqsp/feature-travertine.jpg",
    href: "/cek-undangan",
    mockupType: "rsvp",
  },
  {
    id: "amplop",
    tabLabel: "Amplop Digital",
    title: "Terima tanda kasih tanpa repot",
    desc: "Tampilkan rekening bank, e-wallet dengan tombol salin satu klik, serta alamat pengiriman kado fisik secara elegan.",
    bgImage: "/sandbox-sqsp/feature-reception.jpg",
    href: "/formulir",
    mockupType: "gift",
  },
  {
    id: "acara",
    tabLabel: "Khitan & Ultah",
    title: "Hadir untuk setiap momen",
    desc: "Tersedia koleksi lengkap untuk Khitanan, Ulang Tahun anak, Aqiqah, hingga permintaan desain custom sesuai acara.",
    bgImage: "/sandbox-sqsp/feature-plaster.jpg",
    href: "/katalog?kategori=Khitan",
    mockupType: "events",
  },
];

const PLATFORM_CARDS: Array<{
  id: string;
  title: string;
  desc: string;
  image?: string;
  href: string;
  badge: string;
  icon: typeof Users;
}> = [
  {
    id: "guest-panel",
    title: "Panel Kelola Tamu",
    desc: "Buat link undangan personal tanpa batas dan pantau status kirim untuk ratusan tamu.",
    image: "/sandbox-sqsp/platform-guest-panel.jpg",
    href: "/cek-undangan",
    badge: "Unlimited Tamu",
    icon: Users,
  },
  {
    id: "qr-scanner",
    title: "Scanner QR Ber-PIN",
    desc: "Check-in tamu kurang dari 2 detik langsung di browser HP petugas dengan anti-duplikasi.",
    image: "/sandbox-sqsp/platform-qr-scanner.jpg",
    href: "/checkin/scan",
    badge: "Paket PRO",
    icon: QrCode,
  },
  {
    id: "music-gallery",
    title: "Musik & Galeri HD",
    desc: "Lagu latar terkurasi atau pilihan sendiri, galeri foto responsif, dan integrasi video YouTube.",
    image: "/sandbox-sqsp/platform-music-gallery.jpg",
    href: "/katalog",
    badge: "HD & Ringan",
    icon: Music,
  },
  {
    id: "analytics-pdf",
    title: "Statistik & Laporan PDF",
    desc: "Grafik persentase hadir real-time, riwayat jam kedatangan, dan ekspor laporan PDF siap cetak.",
    href: "/cek-undangan",
    badge: "Rekap Otomatis",
    icon: BarChart3,
  },
  {
    id: "white-label",
    title: "Kemitraan Reseller",
    desc: "Buka bisnis undangan digital dengan website katalog, subdomain, atau domain pribadi Anda sendiri.",
    image: "/sandbox-sqsp/platform-reseller.jpg",
    href: "/reseller",
    badge: "White-Label",
    icon: Store,
  },
];

const NAV_MENUS = [
  {
    id: "layanan",
    label: "Layanan",
    items: [
      { label: "Katalog Tema Lengkap", desc: "28+ desain siap demo live", href: "/katalog" },
      { label: "Formulir Pesanan", desc: "Isi data acara secara online", href: "/formulir" },
      { label: "Panel Kelola Tamu", desc: "Cek status & kirim link WA", href: "/cek-undangan" },
      { label: "Scanner Buku Tamu QR", desc: "Presensi resepsi ber-PIN", href: "/checkin/scan" },
    ],
  },
  {
    id: "kategori",
    label: "Kategori",
    items: [
      { label: "Undangan Pernikahan", desc: "Wedding 1–12 termasuk seri sinematik", href: "/katalog?kategori=Wedding" },
      { label: "Undangan Khitanan", desc: "8 tema modern, islami & adat", href: "/katalog?kategori=Khitan" },
      { label: "Undangan Ulang Tahun", desc: "8 tema ceria 3D & otonan", href: "/katalog?kategori=Birthday" },
      { label: "Desain Custom", desc: "Konsultasi tema khusus via WA", href: WA_ORDER_LINK, external: true },
    ],
  },
  {
    id: "panduan",
    label: "Panduan",
    items: [
      { label: "Cara Memesan", desc: "4 langkah mudah selesai 1×24 jam", href: "#sqsp-how-to" },
      { label: "Paket Regular vs PRO", desc: "Bandingkan fitur & buku tamu QR", href: "#mulai-sekarang" },
      { label: "Pertanyaan Umum (FAQ)", desc: "Jawaban cepat seputar revisi & masa aktif", href: "#sqsp-faq" },
      { label: "Portal Mitra Reseller", desc: "Kelola katalog white-label", href: "/reseller" },
    ],
  },
];

const CLIENT_AVATARS = [
  { src: "/sandbox-sqsp/avatar-1.jpg", alt: "Klien Pernikahan Bintarti 1" },
  { src: "/sandbox-sqsp/avatar-2.jpg", alt: "Klien Pernikahan Bintarti 2" },
  { src: "/wedding11-thumb.jpg", alt: "Klien Pernikahan Bintarti 3" },
  { src: "/wedding12-thumb.jpg", alt: "Klien Pernikahan Bintarti 4" },
  { src: "/wedding9-thumb.jpg", alt: "Klien Pernikahan Bintarti 5" },
];

const FOOTER_GROUPS = [
  {
    id: "layanan",
    title: "Layanan",
    links: [
      { label: "Undangan Pernikahan", href: "/katalog?kategori=Wedding" },
      { label: "Undangan Khitanan", href: "/katalog?kategori=Khitan" },
      { label: "Undangan Ulang Tahun", href: "/katalog?kategori=Birthday" },
      { label: "Buku Tamu QR Code (PRO)", href: "#mulai-sekarang" },
      { label: "Desain Custom", href: WA_ORDER_LINK, external: true },
    ],
  },
  {
    id: "tema",
    title: "Tema Populer",
    links: [
      { label: "Wedding 12 — Velvet Mono", href: "/wedding-12" },
      { label: "Wedding 11 — Azure Mist", href: "/wedding-11" },
      { label: "Wedding 10 — Noir Horizon", href: "/wedding-10" },
      { label: "Wedding 9 — Golden Bloom", href: "/wedding-9" },
      { label: "Semua Katalog Tema", href: "/katalog" },
    ],
  },
  {
    id: "platform",
    title: "Platform",
    links: [
      { label: "Formulir Pesanan", href: "/formulir" },
      { label: "Cek & Kelola Undangan", href: "/cek-undangan" },
      { label: "Scanner Penerima Tamu", href: "/checkin/scan" },
      { label: "Portal Mitra Reseller", href: "/reseller" },
      { label: "Beranda Utama (Aktif)", href: "/" },
    ],
  },
  {
    id: "kontak",
    title: "Kontak & Bantuan",
    links: [
      { label: "WhatsApp: +62 851-5857-3677", href: WA_ORDER_LINK, external: true },
      { label: "Email: support@bintarti.com", href: "mailto:support@bintarti.com" },
      { label: "Setiap Hari, 08.00 – 21.00 WIB", href: "#sqsp-support" },
      { label: "Bandung, Jawa Barat, Indonesia", href: "#sqsp-support" },
    ],
  },
];

/** Minimalist geometric particle dot sphere (mirrors Squarespace bottom conversion globe) */
function CelestialParticleSphere() {
  const dots = useMemo(() => {
    const pts: Array<{ cx: number; cy: number; r: number; op: number }> = [];
    const rings = 15;
    const center = 240;
    const maxR = 195;
    for (let ring = 1; ring <= rings; ring++) {
      const phi = (ring / (rings + 1)) * Math.PI;
      const ringRadius = Math.sin(phi) * maxR;
      const y = center - Math.cos(phi) * maxR;
      const count = Math.max(8, Math.round((ringRadius / maxR) * 44));
      for (let i = 0; i < count; i++) {
        const theta = (i / count) * Math.PI * 2;
        const x = center + Math.cos(theta) * ringRadius;
        const z = Math.sin(theta);
        if (z > -0.35) {
          const depth = (z + 0.35) / 1.35;
          pts.push({
            cx: Number(x.toFixed(1)),
            cy: Number((y + z * 8).toFixed(1)),
            r: Number((0.9 + depth * 1.45).toFixed(2)),
            op: Number((0.12 + depth * 0.62).toFixed(2)),
          });
        }
      }
    }
    return pts;
  }, []);

  return (
    <svg
      viewBox="0 0 480 480"
      aria-hidden="true"
      className="w-[340px] h-[340px] sm:w-[460px] sm:h-[460px] pointer-events-none select-none sqsp-sphere-spin opacity-65"
    >
      <defs>
        <radialGradient id="sqspSphereHalo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0.04" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="240" cy="240" r="225" fill="url(#sqspSphereHalo)" />
      {dots.map((d, i) => (
        <circle key={i} cx={d.cx} cy={d.cy} r={d.r} fill="#ffffff" opacity={d.op} />
      ))}
    </svg>
  );
}

/** Floating UI Mockup rendered inside each #fitur-utama feature slide */
function FeatureFloatingMockup({ type }: { type: FeatureSlide["mockupType"] }) {
  if (type === "wedding") {
    return (
      <div className="relative w-full max-w-[330px] sm:max-w-[380px] mx-auto">
        <div className="rounded-lg bg-white/95 backdrop-blur-md text-black p-4 sm:p-5 shadow-[0_24px_60px_rgba(0,0,0,0.38)] border border-white/80">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-neutral-500 pb-3 border-b border-neutral-200">
            <span>The Wedding of</span>
            <span>19 · 09 · 2027</span>
          </div>
          <div className="py-4 text-center">
            <p className="sqsp-serif text-3xl sm:text-4xl text-black leading-none">
              Damar &amp; Freya
            </p>
            <p className="text-[11px] text-neutral-500 mt-2">
              Taman Kaca Lembah Sutra · Bandung
            </p>
          </div>
          <div className="flex items-center justify-between gap-2 pt-3 border-t border-neutral-200 text-[11px]">
            <span className="text-neutral-500">Kepada Yth. Budi Setiawan</span>
            <span className="px-3 py-1 rounded-[3px] bg-black text-white text-[10px] uppercase tracking-wider font-medium">
              Buka
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (type === "qr") {
    return (
      <div className="relative w-full max-w-[320px] sm:max-w-[360px] mx-auto">
        <div className="rounded-lg bg-black/88 backdrop-blur-md text-white p-5 shadow-[0_24px_60px_rgba(0,0,0,0.55)] border border-white/15">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/12">
            <span className="text-[10px] uppercase tracking-[0.16em] text-neutral-400">
              Scanner Penerima Tamu PRO
            </span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-medium">
              Terverifikasi
            </span>
          </div>
          <div className="py-4 flex items-center gap-4">
            <div className="w-16 h-16 rounded-md bg-white text-black flex items-center justify-center shrink-0">
              <QrCode className="w-11 h-11 stroke-[1.6]" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-white truncate">Bapak Hendra &amp; Keluarga</p>
              <p className="text-xs text-neutral-400 mt-0.5">Check-in · 10:14 WIB · 2 Tamu</p>
              <p className="text-[11px] text-emerald-400 mt-1.5 inline-flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> Tercatat di Laporan PDF
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (type === "whatsapp") {
    return (
      <div className="relative w-full max-w-[330px] sm:max-w-[370px] mx-auto">
        <div className="rounded-lg bg-white/95 backdrop-blur-md text-black p-4 sm:p-5 shadow-[0_24px_60px_rgba(0,0,0,0.35)] border border-white/80 space-y-3">
          <div className="flex items-center justify-between text-[11px] font-medium text-neutral-500">
            <span>Panel Kelola Tamu</span>
            <span className="text-emerald-700">148 Terkirim</span>
          </div>
          <div className="space-y-2">
            {[
              { name: "dr. Laras Prameswari", status: "Terkirim" },
              { name: "Raka Pradipta & Partner", status: "Siap Kirim" },
            ].map((g) => (
              <div
                key={g.name}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-neutral-100 text-xs"
              >
                <span className="font-medium text-black truncate">{g.name}</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black text-white text-[10px] shrink-0">
                  <Send className="w-2.5 h-2.5" /> {g.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (type === "rsvp") {
    return (
      <div className="relative w-full max-w-[330px] sm:max-w-[370px] mx-auto">
        <div className="rounded-lg bg-white/95 backdrop-blur-md text-black p-4 sm:p-5 shadow-[0_24px_60px_rgba(0,0,0,0.35)] space-y-3">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-black">Buku Tamu Real-Time</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-medium text-[10px]">
              Hadir · 2 Orang
            </span>
          </div>
          <p className="text-xs text-neutral-700 leading-relaxed">
            &ldquo;Selamat menempuh hidup baru! Semoga selalu diberkahi kebahagiaan dan ketenteraman
            selamanya.&rdquo;
          </p>
          <p className="text-[11px] text-neutral-400">Nadia &amp; Fajar · Baru saja</p>
        </div>
      </div>
    );
  }

  if (type === "gift") {
    return (
      <div className="relative w-full max-w-[320px] sm:max-w-[360px] mx-auto">
        <div className="rounded-lg bg-black/88 backdrop-blur-md text-white p-5 shadow-[0_24px_60px_rgba(0,0,0,0.5)] border border-white/15 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-[0.16em] text-neutral-400">
              Amplop Digital
            </span>
            <Wallet className="w-4 h-4 text-neutral-300" />
          </div>
          <div>
            <p className="text-lg font-medium tracking-wider tabular-nums text-white">
              8120 4957 31
            </p>
            <p className="text-xs text-neutral-400 mt-0.5">Bank BCA · Damar Pradipta</p>
          </div>
          <div className="pt-2 border-t border-white/12 flex items-center justify-between text-[11px]">
            <span className="text-neutral-400">Salin nomor rekening</span>
            <span className="px-2.5 py-1 rounded-[3px] bg-white text-black text-[10px] font-semibold uppercase tracking-wider">
              Salin
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full max-w-[330px] sm:max-w-[370px] mx-auto">
      <div className="rounded-lg bg-white/95 backdrop-blur-md text-black p-4 sm:p-5 shadow-[0_24px_60px_rgba(0,0,0,0.35)]">
        <p className="text-[10px] uppercase tracking-[0.14em] text-neutral-500 mb-3">
          Semua Kategori Acara
        </p>
        <div className="grid grid-cols-2 gap-2 text-xs font-medium">
          {["Pernikahan (12)", "Khitanan (8)", "Ulang Tahun (8)", "Aqiqah & Custom"].map((c) => (
            <div
              key={c}
              className="px-3 py-2 rounded-md bg-neutral-100 text-black flex items-center justify-between"
            >
              <span>{c}</span>
              <ArrowRight className="w-3 h-3 text-neutral-500" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function SquarespaceSandboxClient({
  showcaseTemplates,
  orderSteps,
  faqs,
}: SquarespaceSandboxClientProps) {
  const router = useRouter();

  // Header & mobile navigation states
  const [scrolled, setScrolled] = useState(false);
  const [showMobileStickyCta, setShowMobileStickyCta] = useState(false);
  const [openDesktopMenu, setOpenDesktopMenu] = useState<string | null>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [mobileMenuExpanded, setMobileMenuExpanded] = useState<string | null>(null);

  // Hero ambient motion pause
  const [heroPaused, setHeroPaused] = useState(false);

  // Section 3: Tabbed feature carousel
  const [activeFeatureIdx, setActiveFeatureIdx] = useState(0);
  const [featurePaused, setFeaturePaused] = useState(false);

  // Section 4: Platform capabilities track
  const [platformIdx, setPlatformIdx] = useState(0);
  const platformTrackRef = useRef<HTMLDivElement | null>(null);

  // Section 6: Theme search input
  const [themeQuery, setThemeQuery] = useState("");

  // Section 9: Stacked hairline accordions
  const [openMainAccordion, setOpenMainAccordion] = useState<string | null>("faq");
  const [openFaqId, setOpenFaqId] = useState<number | null>(faqs[0]?.id ?? null);

  // Section 11: Mobile footer accordions
  const [openFooterGroup, setOpenFooterGroup] = useState<string | null>(null);

  const navRef = useRef<HTMLElement | null>(null);

  // Track scroll for solid black header & mobile sticky bottom CTA bar
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 32);
      const docHeight = document.documentElement.scrollHeight;
      const winH = window.innerHeight;
      const nearBottom = y + winH > docHeight - 620;
      setShowMobileStickyCta(y > 520 && !nearBottom);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close desktop dropdown on click outside / Escape
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDesktopMenu(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenDesktopMenu(null);
        setMobileDrawerOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileDrawerOpen]);

  // Gentle auto-advance on Section 3 Feature Carousel unless paused
  useEffect(() => {
    if (featurePaused) return;
    const id = window.setInterval(() => {
      setActiveFeatureIdx((prev) => (prev + 1) % FEATURE_SLIDES.length);
    }, 6000);
    return () => window.clearInterval(id);
  }, [featurePaused]);

  const scrollPlatformTo = (idx: number) => {
    const clamped = Math.max(0, Math.min(PLATFORM_CARDS.length - 1, idx));
    setPlatformIdx(clamped);
    const track = platformTrackRef.current;
    if (!track) return;
    const card = track.children[clamped] as HTMLElement | undefined;
    if (card) {
      track.scrollTo({ left: card.offsetLeft - 24, behavior: "smooth" });
    }
  };

  const handlePlatformScroll = () => {
    const track = platformTrackRef.current;
    if (!track) return;
    const first = track.firstElementChild as HTMLElement | null;
    const step = first ? first.offsetWidth + 16 : 300;
    const idx = Math.round(track.scrollLeft / Math.max(1, step));
    setPlatformIdx(Math.max(0, Math.min(PLATFORM_CARDS.length - 1, idx)));
  };

  const handleThemeSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = themeQuery.trim();
    router.push(q ? `/katalog?q=${encodeURIComponent(q)}` : "/katalog");
  };

  const heroPreviewCards = useMemo(() => {
    const w12 = showcaseTemplates.find((t) => t.name === "Wedding 12");
    const w9 = showcaseTemplates.find((t) => t.name === "Wedding 9");
    const w11 = showcaseTemplates.find((t) => t.name === "Wedding 11");
    return [w12, w9, w11].filter((t): t is Template => Boolean(t));
  }, [showcaseTemplates]);

  const prevFeatureIdx = (activeFeatureIdx - 1 + FEATURE_SLIDES.length) % FEATURE_SLIDES.length;
  const nextFeatureIdx = (activeFeatureIdx + 1) % FEATURE_SLIDES.length;
  const currentFeature = FEATURE_SLIDES[activeFeatureIdx];
  const prevFeature = FEATURE_SLIDES[prevFeatureIdx];
  const nextFeature = FEATURE_SLIDES[nextFeatureIdx];

  return (
    <div className="sqsp-sandbox min-h-screen bg-black text-white overflow-x-clip selection:bg-white selection:text-black">
      {/* ====================================================================
          0. GLOBAL NAVIGATION (Desktop 80px / Mobile 68px — Transparent -> #000)
          ==================================================================== */}
      <header
        ref={navRef}
        style={{
          backgroundColor: scrolled || openDesktopMenu ? "#000000" : "transparent",
        }}
        className={`fixed top-0 inset-x-0 z-50 border-b transition-[background-color,border-color] duration-150 ${
          scrolled || openDesktopMenu
            ? "bg-black border-white/10"
            : "bg-transparent border-transparent"
        }`}
      >
        <div className="max-w-[1440px] mx-auto h-[68px] lg:h-[80px] px-5 sm:px-8 lg:px-10 flex items-center justify-between gap-6">
          {/* Left Brand Lockup */}
          <Link href="/sandbox-landing" className="flex items-center gap-2.5 shrink-0 group">
            <span className="w-8 h-8 flex items-center justify-center shrink-0">
              <Image
                src="/logo.png"
                alt="Logo Bintarti"
                width={32}
                height={32}
                className="w-full h-full object-contain"
                priority
              />
            </span>
            <span className="hidden lg:inline-block text-[14px] font-semibold tracking-[0.2em] uppercase text-white">
              BINTARTI
            </span>
          </Link>

          {/* Center Desktop Dropdown Triggers */}
          <nav
            aria-label="Navigasi utama sandbox"
            className="hidden lg:flex items-center gap-8 text-[12px] font-medium uppercase tracking-[0.12em]"
          >
            {NAV_MENUS.map((menu) => {
              const isOpen = openDesktopMenu === menu.id;
              return (
                <button
                  key={menu.id}
                  type="button"
                  onClick={() => setOpenDesktopMenu(isOpen ? null : menu.id)}
                  aria-expanded={isOpen}
                  className={`inline-flex items-center gap-1.5 py-2 transition-colors cursor-pointer ${
                    isOpen ? "text-white" : "text-white/85 hover:text-white"
                  }`}
                >
                  <span>{menu.label}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Right Desktop Actions */}
          <div className="hidden lg:flex items-center gap-6 shrink-0">
            <Link
              href="/cek-undangan"
              className="text-[12px] font-medium uppercase tracking-[0.12em] text-white/90 hover:text-white transition-colors"
            >
              Cek Undangan
            </Link>
            <Link href="/formulir" className="sqsp-btn-white h-[48px] px-6">
              Mulai Pesan
            </Link>
          </div>

          {/* Right Mobile 2-Line Minimalist Hamburger */}
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            aria-label="Buka menu navigasi"
            className="lg:hidden w-10 h-10 -mr-2 flex flex-col items-center justify-center gap-[6px] text-white cursor-pointer"
          >
            <span className="w-6 h-[1.5px] bg-white block" />
            <span className="w-6 h-[1.5px] bg-white block" />
          </button>
        </div>

        {/* Desktop Interactive Dropdown Drawer */}
        {openDesktopMenu && (
          <div className="hidden lg:block bg-black border-t border-white/10 border-b border-white/10">
            <div className="max-w-[1440px] mx-auto px-10 py-8">
              {NAV_MENUS.filter((m) => m.id === openDesktopMenu).map((menu) => (
                <div key={menu.id} className="grid grid-cols-4 gap-6">
                  {menu.items.map((item) =>
                    item.external ? (
                      <a
                        key={item.label}
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setOpenDesktopMenu(null)}
                        className="group p-4 rounded-md hover:bg-white/[0.06] transition-colors"
                      >
                        <p className="text-sm font-medium text-white flex items-center justify-between gap-2">
                          <span>{item.label}</span>
                          <ArrowRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                        </p>
                        <p className="text-xs text-[#9E9E9E] mt-1">{item.desc}</p>
                      </a>
                    ) : (
                      <Link
                        key={item.label}
                        href={item.href}
                        onClick={() => setOpenDesktopMenu(null)}
                        className="group p-4 rounded-md hover:bg-white/[0.06] transition-colors"
                      >
                        <p className="text-sm font-medium text-white flex items-center justify-between gap-2">
                          <span>{item.label}</span>
                          <ArrowRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                        </p>
                        <p className="text-xs text-[#9E9E9E] mt-1">{item.desc}</p>
                      </Link>
                    )
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Mobile Full-Viewport Black Navigation Drawer (Exact Squarespace Mobile Drawer) */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-[70] bg-black text-white flex flex-col lg:hidden">
          <div className="h-[68px] px-5 flex items-center justify-between border-b border-[#262626] shrink-0">
            <Link
              href="/sandbox-landing"
              onClick={() => setMobileDrawerOpen(false)}
              className="flex items-center gap-2.5"
            >
              <span className="w-8 h-8 flex items-center justify-center">
                <Image
                  src="/logo.png"
                  alt="Logo Bintarti"
                  width={32}
                  height={32}
                  className="w-full h-full object-contain"
                />
              </span>
              <span className="text-[13px] font-semibold tracking-[0.2em] uppercase">BINTARTI</span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              aria-label="Tutup menu"
              className="w-10 h-10 -mr-2 flex items-center justify-center text-white cursor-pointer"
            >
              <X className="w-6 h-6 stroke-[1.5]" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 divide-y divide-[#2E2E2E]">
            {NAV_MENUS.map((menu) => {
              const expanded = mobileMenuExpanded === menu.id;
              return (
                <div key={menu.id} className="py-4">
                  <button
                    type="button"
                    onClick={() => setMobileMenuExpanded(expanded ? null : menu.id)}
                    aria-expanded={expanded}
                    className="w-full flex items-center justify-between text-left text-[22px] font-normal tracking-[-0.01em] text-white cursor-pointer"
                  >
                    <span>{menu.label}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-white/70 transition-transform duration-200 ${
                        expanded ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  <div className={`sqsp-accordion-grid ${expanded ? "is-open" : ""}`}>
                    <div className="sqsp-accordion-inner">
                      <ul className="pt-4 pb-2 space-y-3.5">
                        {menu.items.map((item) => (
                          <li key={item.label}>
                            {item.external ? (
                              <a
                                href={item.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => setMobileDrawerOpen(false)}
                                className="block text-sm text-[#D4D4D4] hover:text-white"
                              >
                                <span className="font-medium text-white block">{item.label}</span>
                                <span className="text-xs text-[#8E8E8E]">{item.desc}</span>
                              </a>
                            ) : (
                              <Link
                                href={item.href}
                                onClick={() => setMobileDrawerOpen(false)}
                                className="block text-sm text-[#D4D4D4] hover:text-white"
                              >
                                <span className="font-medium text-white block">{item.label}</span>
                                <span className="text-xs text-[#8E8E8E]">{item.desc}</span>
                              </Link>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom-pinned Mobile Action Stack */}
          <div className="p-5 border-t border-[#262626] space-y-2.5 shrink-0 bg-black">
            <Link
              href="/cek-undangan"
              onClick={() => setMobileDrawerOpen(false)}
              className="w-full h-[52px] rounded-[4px] border border-[#3A3A3A] text-white text-[12px] font-semibold uppercase tracking-[0.08em] flex items-center justify-center hover:bg-white/10 transition-colors"
            >
              Cek Undangan
            </Link>
            <Link
              href="/formulir"
              onClick={() => setMobileDrawerOpen(false)}
              className="sqsp-btn-white w-full h-[52px]"
            >
              Mulai Pesan
            </Link>
          </div>
        </div>
      )}

      <main>
        {/* ==================================================================
            1. HERO — Full-Bleed Moody Editorial Photography + 3 Peeking Cards
            ================================================================== */}
        <section
          id="homepage-hero"
          className="relative min-h-[540px] sm:min-h-[640px] lg:min-h-[820px] flex flex-col justify-center lg:justify-between overflow-hidden bg-black pt-[104px] pb-[72px] sm:pt-[140px] sm:pb-[88px] lg:pt-[176px] lg:pb-0"
        >
          {/* Full-Bleed Editorial Background */}
          <div className="absolute inset-0 z-0 overflow-hidden">
            <Image
              src="/sandbox-sqsp/hero-editorial.jpg"
              alt="Bintarti Undangan Digital Editorial"
              fill
              priority
              quality={85}
              sizes="100vw"
              className={`object-cover object-center sqsp-hero-motion ${
                heroPaused ? "is-paused" : ""
              }`}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(0,0,0,0.48) 0%, rgba(0,0,0,0.38) 42%, rgba(0,0,0,0.72) 82%, #000000 100%)",
              }}
            />
          </div>

          {/* Centered Hero Copy Stack */}
          <div className="relative z-10 max-w-[820px] mx-auto px-5 sm:px-8 text-center">
            <h1 className="text-[38px] sm:text-[56px] lg:text-[66px] font-normal tracking-[-0.03em] leading-[1.05] lg:leading-[1.03] text-white">
              Undangan digital
              <br />
              yang terasa nyata
            </h1>

            <div className="mt-6 sm:mt-9 flex flex-col items-center gap-3 sm:gap-3.5">
              <Link href="/formulir" className="sqsp-btn-white h-[54px] sm:h-[60px] px-8 sm:px-10">
                Mulai Pesan
              </Link>
              <p className="text-[13px] text-white/80 font-normal">
                Pengerjaan 1×24 jam. Revisi data gratis.
              </p>
            </div>
          </div>

          {/* Desktop-Only Bottom 3 Overlapping Template Preview Cards (Squarespace signature) */}
          <div className="relative z-10 hidden lg:block max-w-[1160px] w-full mx-auto px-10 mt-14">
            <div className="grid grid-cols-3 gap-6 items-end">
              {heroPreviewCards.map((tpl, idx) => {
                const isCenter = idx === 1;
                return (
                  <Link
                    key={tpl.id}
                    href={tpl.demoUrl || "/katalog"}
                    className={`group relative block rounded-t-xl overflow-hidden border border-b-0 border-white/15 bg-[#111] shadow-[0_-18px_50px_rgba(0,0,0,0.65)] transition-transform duration-500 ${
                      isCenter
                        ? "h-[268px] hover:-translate-y-2 z-20"
                        : "h-[228px] hover:-translate-y-2 z-10 opacity-95"
                    }`}
                  >
                    {tpl.previewImage && (
                      <Image
                        src={tpl.previewImage}
                        alt={tpl.name}
                        fill
                        priority
                        sizes="360px"
                        className="object-cover object-center group-hover:scale-[1.04] transition-transform duration-700"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                    <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-2">
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.16em] text-white/70">
                          {tpl.category}
                        </p>
                        <p className="text-base font-medium text-white">{tpl.name}</p>
                      </div>
                      <span className="w-8 h-8 rounded-full bg-white/15 backdrop-blur-md text-white flex items-center justify-center group-hover:bg-white group-hover:text-black transition-colors shrink-0">
                        <ArrowRight className="w-4 h-4" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Ambient Motion Pause Button (Bottom-Left) */}
          <button
            type="button"
            onClick={() => setHeroPaused((p) => !p)}
            aria-label={heroPaused ? "Putar animasi latar" : "Jeda animasi latar"}
            className="hidden sm:flex absolute bottom-6 left-8 z-20 w-9 h-9 rounded-full bg-black/55 hover:bg-black/80 border border-white/20 text-white items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
          >
            {heroPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
        </section>

        {/* ==================================================================
            2. STATS BAND — Solid #000000 (3 cols Desktop / 2+1 Mobile)
            ================================================================== */}
        <section className="bg-black text-white pt-4 pb-16 sm:pt-16 sm:pb-24 lg:pt-20 px-5 sm:px-8">
          <div className="max-w-[960px] mx-auto text-center">
            <p className="text-[14.5px] sm:text-[17px] text-[#B3B3B3] max-w-[300px] sm:max-w-xl mx-auto leading-relaxed">
              Dipercaya pasangan dan keluarga di seluruh Indonesia untuk merayakan momen paling
              bermakna.
            </p>

            <div className="mt-8 sm:mt-14 grid grid-cols-2 sm:grid-cols-3 gap-y-9 sm:gap-y-10 gap-x-6">
              <div>
                <p className="text-[38px] sm:text-[52px] font-light tracking-[-0.03em] leading-none text-white tabular-nums">
                  28+
                </p>
                <p className="text-xs sm:text-sm text-[#8E8E8E] mt-2.5">Tema Siap Pakai &amp; Custom</p>
              </div>
              <div>
                <p className="text-[38px] sm:text-[52px] font-light tracking-[-0.03em] leading-none text-white tabular-nums">
                  1×24
                </p>
                <p className="text-xs sm:text-sm text-[#8E8E8E] mt-2.5">Jam Pengerjaan Standar</p>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <p className="text-[38px] sm:text-[52px] font-light tracking-[-0.03em] leading-none text-white tabular-nums">
                  100%
                </p>
                <p className="text-xs sm:text-sm text-[#8E8E8E] mt-2.5">Bebas Revisi &amp; Responsif</p>
              </div>
            </div>
          </div>
        </section>

        {/* ==================================================================
            3. TABBED FEATURE PEEK CAROUSEL (#fitur-utama — Solid #FFFFFF)
            ================================================================== */}
        <section id="fitur-utama" className="bg-white text-black py-20 sm:py-28 overflow-hidden">
          <div className="max-w-[1280px] mx-auto px-5 sm:px-8 text-center">
            <h2 className="text-[34px] sm:text-[44px] font-normal tracking-[-0.025em] leading-[1.1] text-black">
              Sempurnakan hari bahagia Anda
            </h2>
            <p className="text-[15px] sm:text-[17px] text-[#555555] mt-3 max-w-xl mx-auto">
              Satu undangan digital elegan dengan fitur lengkap yang tamu Anda gunakan di hari-H.
            </p>

            {/* Horizontal Pill Tab Bar */}
            <div className="mt-8 sm:mt-10 flex justify-start sm:justify-center overflow-x-auto no-scrollbar pb-2 -mx-5 px-5 sm:mx-0 sm:px-0">
              <div className="inline-flex items-center gap-1.5 sm:gap-2" role="tablist">
                {FEATURE_SLIDES.map((slide, idx) => {
                  const active = idx === activeFeatureIdx;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setActiveFeatureIdx(idx);
                        setFeaturePaused(true);
                      }}
                      className={`px-4 py-2 rounded-full text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? "bg-black text-white"
                          : "bg-transparent text-[#555555] md:hover:text-black md:hover:bg-[#F2F2F2]"
                      }`}
                    >
                      {slide.tabLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Horizontal Peek Carousel */}
          <div className="mt-8 sm:mt-12 relative max-w-[1440px] mx-auto px-5 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Left Peeking Card (Desktop) */}
              <button
                type="button"
                onClick={() => setActiveFeatureIdx(prevFeatureIdx)}
                aria-label={`Lihat ${prevFeature.title}`}
                className="hidden lg:block lg:col-span-2 relative rounded-xl overflow-hidden opacity-55 hover:opacity-80 transition-opacity cursor-pointer text-left"
              >
                <Image
                  src={prevFeature.bgImage}
                  alt={prevFeature.title}
                  fill
                  sizes="240px"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-black/45" />
                <div className="absolute top-6 left-5 right-5">
                  <p className="sqsp-serif text-xl text-white line-clamp-2">{prevFeature.title}</p>
                </div>
              </button>

              {/* Center Active Feature Card */}
              <div className="lg:col-span-8 relative min-h-[460px] sm:min-h-[540px] rounded-xl overflow-hidden bg-[#181818] flex flex-col justify-between p-6 sm:p-10 text-left">
                <Image
                  key={currentFeature.id}
                  src={currentFeature.bgImage}
                  alt={currentFeature.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 900px"
                  className="object-cover transition-opacity duration-500"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(0,0,0,0.52) 0%, rgba(0,0,0,0.22) 52%, rgba(0,0,0,0.58) 100%)",
                  }}
                />

                {/* Top-Left Serif Title + Description */}
                <div className="relative z-10 max-w-md">
                  <h3 className="sqsp-serif text-[30px] sm:text-[38px] leading-[1.08] text-white">
                    {currentFeature.title}
                  </h3>
                  <p className="text-[13.5px] sm:text-[15px] text-white/90 mt-2.5 leading-relaxed">
                    {currentFeature.desc}
                  </p>
                </div>

                {/* Center Layered Floating UI Mockup */}
                <div className="relative z-10 my-6 sm:my-8">
                  <FeatureFloatingMockup type={currentFeature.mockupType} />
                </div>

                {/* Bottom Row: Pause Toggle + Clean White Arrow CTA */}
                <div className="relative z-10 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setFeaturePaused((p) => !p)}
                    aria-label={featurePaused ? "Putar otomatis slide" : "Jeda slide"}
                    className="w-9 h-9 rounded-full bg-black/45 hover:bg-black/70 border border-white/25 text-white flex items-center justify-center backdrop-blur-sm transition-colors cursor-pointer"
                  >
                    {featurePaused ? (
                      <Play className="w-3.5 h-3.5" />
                    ) : (
                      <Pause className="w-3.5 h-3.5" />
                    )}
                  </button>

                  <Link
                    href={currentFeature.href}
                    className="inline-flex items-center gap-2 text-sm font-medium text-white hover:opacity-80 transition-opacity"
                  >
                    <span>Selengkapnya</span>
                    <ArrowRight className="w-5 h-5" />
                  </Link>
                </div>
              </div>

              {/* Right Peeking Card (Desktop) */}
              <button
                type="button"
                onClick={() => setActiveFeatureIdx(nextFeatureIdx)}
                aria-label={`Lihat ${nextFeature.title}`}
                className="hidden lg:block lg:col-span-2 relative rounded-xl overflow-hidden opacity-55 hover:opacity-80 transition-opacity cursor-pointer text-left"
              >
                <Image
                  src={nextFeature.bgImage}
                  alt={nextFeature.title}
                  fill
                  sizes="240px"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-black/45" />
                <div className="absolute top-6 left-5 right-5">
                  <p className="sqsp-serif text-xl text-white line-clamp-2">{nextFeature.title}</p>
                </div>
              </button>
            </div>
          </div>
        </section>

        {/* ==================================================================
            4. PLATFORM CAPABILITIES VERTICAL CARDS (#satu-platform — #FFFFFF)
            ================================================================== */}
        <section id="satu-platform" className="bg-white text-black pt-6 pb-20 sm:pb-28">
          <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="max-w-[540px] mb-10 sm:mb-12">
              <h2 className="text-[32px] sm:text-[42px] font-normal tracking-[-0.025em] leading-[1.1] text-black">
                Semua yang Anda butuhkan dalam satu platform
              </h2>
            </div>

            {/* Horizontal Track of Tall 3:4 Dark Portrait Cards */}
            <div
              ref={platformTrackRef}
              onScroll={handlePlatformScroll}
              className="flex gap-4 sm:gap-5 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-5 px-5 sm:mx-0 sm:px-0 pb-2"
            >
              {PLATFORM_CARDS.map((card) => {
                const Icon = card.icon;
                return (
                  <Link
                    key={card.id}
                    href={card.href}
                    className="group relative w-[80vw] sm:w-[310px] lg:w-[320px] aspect-[3/4] shrink-0 snap-start rounded-xl overflow-hidden bg-[#060606] text-white p-6 flex flex-col justify-between"
                  >
                    {card.image ? (
                      <>
                        <Image
                          src={card.image}
                          alt={card.title}
                          fill
                          sizes="320px"
                          className="object-cover object-center opacity-95 group-hover:scale-[1.04] transition-transform duration-700"
                        />
                        <div
                          className="absolute inset-0"
                          style={{
                            background:
                              "linear-gradient(180deg, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.08) 46%, rgba(0,0,0,0.68) 100%)",
                          }}
                        />
                      </>
                    ) : (
                      /* Bespoke Dark-Obsidian Studio Artwork for Statistik & Laporan PDF */
                      <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
                        {/* Dark studio backdrop & honed slate surface horizon */}
                        <div
                          className="absolute inset-0"
                          style={{
                            background:
                              "linear-gradient(180deg, #050505 0%, #070708 44%, #1a1b1e 45%, #121316 70%, #070709 100%)",
                          }}
                        />
                        <div
                          className="absolute inset-0"
                          style={{
                            background:
                              "radial-gradient(ellipse 85% 55% at 78% 58%, rgba(235,226,210,0.14) 0%, rgba(255,255,255,0.03) 45%, transparent 72%)",
                          }}
                        />

                        {/* Sculptural Dark-Glass Analytics & Archival PDF Folio */}
                        <div className="absolute inset-x-6 bottom-[78px] top-[44%] flex items-end justify-center group-hover:scale-[1.03] transition-transform duration-700">
                          {/* Back ivory-edged archival report folio */}
                          <div className="absolute right-1 bottom-2 w-[78%] h-[126px] rounded-[7px] bg-gradient-to-br from-[#232428] to-[#0e0f12] border border-white/12 shadow-[0_18px_40px_rgba(0,0,0,0.8)] rotate-[5deg] overflow-hidden">
                            <div className="absolute inset-y-0 right-0 w-[4px] bg-gradient-to-b from-[#e8e0d2]/75 via-[#c5b9a6]/55 to-[#8e8373]/40" />
                          </div>

                          {/* Front smoked-obsidian glass statistics card */}
                          <div className="relative w-full rounded-[8px] bg-gradient-to-b from-[#17181c]/95 to-[#0b0c0e]/98 border border-white/14 p-4 shadow-[0_24px_50px_rgba(0,0,0,0.9)]">
                            <div className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent" />
                            <div className="flex items-center justify-between text-[9px] uppercase tracking-[0.16em] text-white/50">
                              <span>Rekap Kehadiran</span>
                              <span className="px-1.5 py-0.5 rounded-[3px] bg-white/10 text-[#e8dfd1] font-semibold">
                                PDF
                              </span>
                            </div>

                            {/* Ascending sculptural bars */}
                            <div className="mt-4 h-[68px] flex items-end justify-between gap-2.5 px-1">
                              {[
                                { h: "34%", tone: "from-white/25 to-white/[0.04]" },
                                { h: "52%", tone: "from-white/30 to-white/[0.05]" },
                                { h: "68%", tone: "from-white/35 to-white/[0.06]" },
                                { h: "82%", tone: "from-white/45 to-white/[0.08]" },
                                { h: "100%", tone: "from-[#ebe2d4]/85 via-[#b9ad9b]/45 to-white/10" },
                              ].map((bar, i) => (
                                <div
                                  key={i}
                                  style={{ height: bar.h }}
                                  className={`flex-1 rounded-t-[3px] bg-gradient-to-b ${bar.tone} border-t border-white/30`}
                                />
                              ))}
                            </div>

                            <div className="mt-3 pt-2.5 border-t border-white/10 flex items-baseline justify-between">
                              <span className="text-sm font-medium text-white tabular-nums">
                                94% Hadir
                              </span>
                              <span className="text-[10px] text-white/50 tabular-nums">
                                248 / 264 Tamu
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="relative z-10">
                      <h3 className="text-[22px] font-medium tracking-[-0.015em] text-white">
                        {card.title}
                      </h3>
                      <p className="text-[13px] text-white/80 mt-2 leading-relaxed">{card.desc}</p>
                    </div>

                    <div className="relative z-10 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/14 backdrop-blur-md border border-white/15 text-[11px] font-medium text-white">
                        <Icon className="w-3.5 h-3.5" />
                        {card.badge}
                      </span>
                      <span className="w-9 h-9 rounded-full bg-white/12 group-hover:bg-white group-hover:text-black text-white flex items-center justify-center transition-colors">
                        <ArrowRight className="w-4 h-4" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* Bottom Pagination Dots + Circular Arrow Controls */}
            <div className="mt-8 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                {PLATFORM_CARDS.map((c, idx) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => scrollPlatformTo(idx)}
                    aria-label={`Slide ${c.title}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === platformIdx ? "w-6 bg-black" : "w-2 bg-neutral-300 hover:bg-neutral-400"
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => scrollPlatformTo(platformIdx - 1)}
                  disabled={platformIdx === 0}
                  aria-label="Sebelumnya"
                  className="w-10 h-10 rounded-full border border-neutral-300 hover:border-black disabled:opacity-30 text-black flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollPlatformTo(platformIdx + 1)}
                  disabled={platformIdx === PLATFORM_CARDS.length - 1}
                  aria-label="Berikutnya"
                  className="w-10 h-10 rounded-full border border-neutral-300 hover:border-black disabled:opacity-30 text-black flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ==================================================================
            5. WARM CREAM-TO-BLACK GRADIENT DUAL SHOWCASE (#mulai-sekarang)
            ================================================================== */}
        <section id="mulai-sekarang" className="sqsp-warm-gradient pt-24 pb-20 sm:pt-32 sm:pb-28 px-5 sm:px-8">
          <div className="max-w-[1000px] mx-auto text-center">
            {/* Minimalist 3-dot architectural mark */}
            <div className="inline-flex items-center gap-1.5 mb-5" aria-hidden="true">
              <span className="w-1.5 h-1.5 rounded-full bg-black" />
              <span className="w-1.5 h-1.5 rounded-full bg-black/50" />
              <span className="w-1.5 h-1.5 rounded-full bg-black/25" />
            </div>

            <h2 className="text-[34px] sm:text-[48px] font-normal tracking-[-0.03em] leading-[1.08] text-black max-w-[660px] mx-auto">
              Memulai undangan impian kini jauh lebih mudah
            </h2>
            <p className="text-[15px] sm:text-[17px] text-[#3D3730] mt-3.5">
              Cukup kirim data acara — tim Bintarti merapikan semuanya dalam 24 jam.
            </p>

            {/* 2 Symmetric Solid #000000 Cards */}
            <div className="mt-12 sm:mt-16 grid grid-cols-1 md:grid-cols-2 gap-5 text-left">
              {/* Left Card: Paket Regular */}
              <div className="rounded-xl bg-black text-white p-7 sm:p-9 border border-white/10 flex flex-col justify-between gap-8 shadow-[0_24px_60px_rgba(0,0,0,0.38)]">
                <div className="space-y-5">
                  <span className="inline-block px-2.5 py-1 rounded-[3px] bg-white/12 text-[10px] font-semibold uppercase tracking-[0.14em] text-white">
                    Paket Regular
                  </span>

                  <div className="relative h-44 rounded-lg overflow-hidden border border-white/10">
                    <Image
                      src="/wedding9-thumb.jpg"
                      alt="Paket Regular Undangan Digital"
                      fill
                      sizes="440px"
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                  </div>

                  <div>
                    <h3 className="text-2xl font-medium tracking-[-0.02em] text-white">
                      Undangan Digital Lengkap
                    </h3>
                    <p className="text-sm text-[#A8A8A8] mt-2 leading-relaxed">
                      Pilihan semua tema katalog, link nama tamu tanpa batas, panel kirim WhatsApp,
                      RSVP real-time, musik latar, galeri HD, dan amplop digital.
                    </p>
                  </div>
                </div>

                <Link
                  href="/formulir"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-white hover:opacity-80 transition-opacity pt-4 border-t border-white/12"
                >
                  <span>Mulai dengan Paket Regular</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              {/* Right Card: Paket PRO */}
              <div className="rounded-xl bg-black text-white p-7 sm:p-9 border border-white/10 flex flex-col justify-between gap-8 shadow-[0_24px_60px_rgba(0,0,0,0.38)]">
                <div className="space-y-5">
                  <span className="inline-block px-2.5 py-1 rounded-[3px] bg-white text-black text-[10px] font-semibold uppercase tracking-[0.14em]">
                    Paket PRO · Rekomendasi Resepsi
                  </span>

                  <div className="relative h-44 rounded-lg overflow-hidden border border-white/10">
                    <Image
                      src="/wedding12-thumb.jpg"
                      alt="Paket PRO Buku Tamu QR Code"
                      fill
                      sizes="440px"
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                  </div>

                  <div>
                    <h3 className="text-2xl font-medium tracking-[-0.02em] text-white">
                      Undangan + Buku Tamu QR Code
                    </h3>
                    <p className="text-sm text-[#A8A8A8] mt-2 leading-relaxed">
                      Semua fitur Regular ditambah QR Code unik tiap tamu, Scanner kamera HP
                      ber-PIN untuk penerima tamu, statistik real-time, dan laporan PDF.
                    </p>
                  </div>
                </div>

                <a
                  href={WA_PRO_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-white hover:opacity-80 transition-opacity pt-4 border-t border-white/12"
                >
                  <span>Pesan Paket PRO via WhatsApp</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>

            <p className="text-xs text-white/60 mt-10">
              Masa aktif hingga 3 bulan setelah acara · Bebas revisi data tanpa biaya tambahan
            </p>
          </div>
        </section>

        {/* ==================================================================
            6. THEME SEARCH BAND (#cari-tema — Mirrors Squarespace #your-domain)
            ================================================================== */}
        <section id="cari-tema" className="bg-black text-white py-20 sm:py-24 px-5 sm:px-8">
          <div className="max-w-[660px] mx-auto text-center">
            <h2 className="text-[30px] sm:text-[40px] font-normal tracking-[-0.025em] leading-[1.12] text-white">
              Temukan tema yang tepat
              <br />
              untuk acara Anda
            </h2>

            <form
              onSubmit={handleThemeSearchSubmit}
              className="mt-8 flex items-center bg-[#242424] rounded-[6px] h-[56px] sm:h-[60px] px-4 sm:px-5 border border-white/10 focus-within:border-white/40 transition-colors"
            >
              <Search className="w-5 h-5 text-[#8E8E8E] shrink-0" />
              <input
                type="text"
                value={themeQuery}
                onChange={(e) => setThemeQuery(e.target.value)}
                placeholder="Cari tema wedding, khitan, ultah..."
                className="flex-1 min-w-0 bg-transparent px-3 text-sm sm:text-[15px] text-white placeholder:text-[#8E8E8E] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Cari tema di katalog"
                className="w-9 h-9 rounded-[4px] hover:bg-white/10 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <ArrowRight className="w-5 h-5" />
              </button>
            </form>

            <p className="text-xs sm:text-[13px] text-[#9E9E9E] mt-5">
              Sudah memesan sebelumnya?{" "}
              <Link
                href="/cek-undangan"
                className="text-white underline underline-offset-4 hover:opacity-80"
              >
                Cek status &amp; kelola tamu Anda
              </Link>
            </p>
          </div>
        </section>

        {/* ==================================================================
            7. CUSTOMER SOCIAL PROOF STRIP (5 Overlapping Portraits — #000000)
            ================================================================== */}
        <section className="bg-black text-white py-16 sm:py-20 px-5 sm:px-8">
          <div className="max-w-[680px] mx-auto text-center">
            <div className="flex items-center justify-center -space-x-3">
              {CLIENT_AVATARS.map((av, idx) => (
                <div
                  key={av.src}
                  className="relative w-12 h-12 sm:w-[60px] sm:h-[60px] rounded-full overflow-hidden border-2 border-black bg-[#1A1A1A]"
                  style={{ zIndex: CLIENT_AVATARS.length - idx }}
                >
                  <Image
                    src={av.src}
                    alt={av.alt}
                    fill
                    loading="eager"
                    sizes="64px"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>

            <h2 className="text-[28px] sm:text-[40px] font-normal tracking-[-0.025em] leading-[1.14] text-white mt-7">
              Dipercaya merayakan momen spesial di seluruh Indonesia
            </h2>
          </div>
        </section>

        {/* ==================================================================
            8. EDITORIAL SHOWCASE MOMENT ("Dibuat dengan Bintarti" — #000000)
            ================================================================== */}
        <section
          id="dibuat-dengan-bintarti"
          className="bg-black text-white py-20 sm:py-28 px-5 sm:px-8 overflow-hidden"
        >
          <div className="max-w-[1280px] mx-auto">
            {/* Monumental Serif + Sans Lockup */}
            <div className="text-center mb-12 sm:mb-16">
              <p className="sqsp-serif text-[46px] sm:text-[72px] lg:text-[86px] leading-[0.95] text-white">
                Dibuat dengan
              </p>
              <p className="text-[44px] sm:text-[70px] lg:text-[84px] font-medium tracking-[-0.035em] leading-[0.98] text-white">
                Bintarti
              </p>
            </div>

            {/* Editorial Staggered Live Showcase Grid (Swipeable on Mobile, Staggered on Desktop) */}
            <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-5 px-5 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-6 lg:pb-10">
              {showcaseTemplates.map((tpl, idx) => (
                <Link
                  key={tpl.id}
                  href={tpl.demoUrl || "/katalog"}
                  className={`group relative w-[76vw] max-w-[300px] sm:w-auto sm:max-w-none shrink-0 snap-start rounded-lg overflow-hidden bg-[#121212] border border-white/10 aspect-[4/5] block transition-transform duration-500 ${
                    idx % 3 === 1 ? "lg:translate-y-8" : ""
                  }`}
                >
                  {tpl.previewImage && (
                    <Image
                      src={tpl.previewImage}
                      alt={tpl.name}
                      fill
                      sizes="(max-width: 640px) 76vw, 380px"
                      className="object-cover group-hover:scale-[1.04] transition-transform duration-700"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                  <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-2">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.16em] text-white/65">
                        {tpl.category}
                      </p>
                      <p className="text-lg font-medium text-white">{tpl.name}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-white/90 group-hover:text-white">
                      Demo <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ==================================================================
            9. STACKED HAIRLINE ACCORDION TRIO (#000000, 1px solid #2E2E2E)
            ================================================================== */}
        <section className="bg-black text-white pt-10 pb-20 px-5 sm:px-8 lg:px-10">
          <div className="max-w-[1360px] mx-auto border-t border-[#2E2E2E] divide-y divide-[#2E2E2E]">
            {/* Accordion 1: How to Order */}
            <div id="sqsp-how-to" className="scroll-mt-24">
              <button
                type="button"
                onClick={() =>
                  setOpenMainAccordion(openMainAccordion === "howto" ? null : "howto")
                }
                aria-expanded={openMainAccordion === "howto"}
                className="w-full py-8 sm:py-10 flex items-center justify-between gap-4 text-left cursor-pointer group"
              >
                <h2 className="text-[24px] sm:text-[36px] font-normal tracking-[-0.02em] text-white group-hover:opacity-80 transition-opacity">
                  Cara memesan undangan digital
                </h2>
                <span className="text-white/80 shrink-0">
                  {openMainAccordion === "howto" ? (
                    <Minus className="w-6 h-6 stroke-[1.5]" />
                  ) : (
                    <Plus className="w-6 h-6 stroke-[1.5]" />
                  )}
                </span>
              </button>

              <div className={`sqsp-accordion-grid ${openMainAccordion === "howto" ? "is-open" : ""}`}>
                <div className="sqsp-accordion-inner">
                  <div className="pb-10 lg:pl-[38%] grid grid-cols-1 sm:grid-cols-2 gap-8">
                    {orderSteps.map((st) => (
                      <div key={st.step} className="space-y-2 border-t border-[#242424] pt-4">
                        <span className="text-xs font-mono text-[#8E8E8E]">{st.step}</span>
                        <h3 className="text-base font-medium text-white">{st.title}</h3>
                        <p className="text-sm text-[#9E9E9E] leading-relaxed">{st.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Accordion 2: FAQ (Right-half 50% nested sub-accordion on Desktop) */}
            <div id="sqsp-faq" className="scroll-mt-24">
              <button
                type="button"
                onClick={() => setOpenMainAccordion(openMainAccordion === "faq" ? null : "faq")}
                aria-expanded={openMainAccordion === "faq"}
                className="w-full py-8 sm:py-10 flex items-center justify-between gap-4 text-left cursor-pointer group"
              >
                <h2 className="text-[24px] sm:text-[36px] font-normal tracking-[-0.02em] text-white group-hover:opacity-80 transition-opacity">
                  Pertanyaan yang sering diajukan
                </h2>
                <span className="text-white/80 shrink-0">
                  {openMainAccordion === "faq" ? (
                    <Minus className="w-6 h-6 stroke-[1.5]" />
                  ) : (
                    <Plus className="w-6 h-6 stroke-[1.5]" />
                  )}
                </span>
              </button>

              <div className={`sqsp-accordion-grid ${openMainAccordion === "faq" ? "is-open" : ""}`}>
                <div className="sqsp-accordion-inner">
                  <div className="pb-10 lg:ml-auto lg:w-1/2 divide-y divide-[#242424] border-t border-[#242424]">
                    {faqs.slice(0, 6).map((faq) => {
                      const isOpen = openFaqId === faq.id;
                      return (
                        <div key={faq.id}>
                          <button
                            type="button"
                            onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                            aria-expanded={isOpen}
                            className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                          >
                            <span className="text-sm sm:text-base font-medium text-white">
                              {faq.question}
                            </span>
                            <span className="text-[#8E8E8E] shrink-0">
                              {isOpen ? (
                                <Minus className="w-4 h-4" />
                              ) : (
                                <Plus className="w-4 h-4" />
                              )}
                            </span>
                          </button>
                          <div className={`sqsp-accordion-grid ${isOpen ? "is-open" : ""}`}>
                            <div className="sqsp-accordion-inner">
                              <p className="pb-5 text-sm text-[#9E9E9E] leading-relaxed">
                                {faq.answer}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Accordion 3: Support & Consultation */}
            <div id="sqsp-support" className="scroll-mt-24 border-b border-[#2E2E2E]">
              <button
                type="button"
                onClick={() =>
                  setOpenMainAccordion(openMainAccordion === "support" ? null : "support")
                }
                aria-expanded={openMainAccordion === "support"}
                className="w-full py-8 sm:py-10 flex items-center justify-between gap-4 text-left cursor-pointer group"
              >
                <h2 className="text-[24px] sm:text-[36px] font-normal tracking-[-0.02em] text-white group-hover:opacity-80 transition-opacity">
                  Dukungan &amp; Konsultasi
                </h2>
                <span className="text-white/80 shrink-0">
                  {openMainAccordion === "support" ? (
                    <Minus className="w-6 h-6 stroke-[1.5]" />
                  ) : (
                    <Plus className="w-6 h-6 stroke-[1.5]" />
                  )}
                </span>
              </button>

              <div
                className={`sqsp-accordion-grid ${
                  openMainAccordion === "support" ? "is-open" : ""
                }`}
              >
                <div className="sqsp-accordion-inner">
                  <div className="pb-10 lg:ml-auto lg:w-1/2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <a
                      href={WA_ORDER_LINK}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-5 rounded-md border border-[#2E2E2E] hover:border-white/40 transition-colors flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-white">Konsultasi WhatsApp</p>
                        <p className="text-xs text-[#8E8E8E] mt-1">Setiap hari, 08.00 – 21.00 WIB</p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-white shrink-0" />
                    </a>

                    <Link
                      href="/katalog"
                      className="p-5 rounded-md border border-[#2E2E2E] hover:border-white/40 transition-colors flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-white">Jelajahi Katalog</p>
                        <p className="text-xs text-[#8E8E8E] mt-1">Coba 28+ tema demo langsung</p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-white shrink-0" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================================================================
            10. BOTTOM CONVERSION BAND — Celestial Dot Sphere (#000000)
            ================================================================== */}
        <section
          id="konversi"
          className="relative bg-black text-white min-h-[560px] sm:min-h-[680px] flex items-center justify-center px-5 sm:px-8 overflow-hidden"
        >
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <CelestialParticleSphere />
          </div>

          <div className="relative z-10 max-w-[660px] mx-auto text-center space-y-6">
            <h2 className="text-[36px] sm:text-[58px] font-normal tracking-[-0.03em] leading-[1.06] text-white">
              Wujudkan undangan
              <br />
              digital Anda hari ini
            </h2>
            <p className="text-[14px] sm:text-[15px] text-[#A1A1A1]">
              Pengerjaan 1×24 jam. Revisi data gratis kapan saja.
            </p>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link href="/formulir" className="sqsp-btn-white h-[56px] sm:h-[60px] px-10 w-full sm:w-auto">
                Mulai Pesan
              </Link>
              <a
                href={WA_ORDER_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="h-[56px] sm:h-[60px] px-8 w-full sm:w-auto rounded-[4px] border border-white/25 hover:border-white text-white text-[12.5px] font-semibold uppercase tracking-[0.08em] inline-flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Chat Admin WA
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* ====================================================================
          11. EDITORIAL FOOTER (#000000 — Desktop 4-Col / Mobile Accordions)
          ==================================================================== */}
      <footer className="bg-black text-[#8E8E8E] border-t border-[#262626] pt-14 pb-24 lg:pb-12 px-5 sm:px-8 lg:px-10">
        <div className="max-w-[1360px] mx-auto">
          {/* Desktop Multi-Column Directory */}
          <div className="hidden lg:grid lg:grid-cols-12 gap-10 pb-16">
            <div className="lg:col-span-4 flex flex-col justify-between gap-8">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 flex items-center justify-center">
                    <Image
                      src="/logo.png"
                      alt="Logo Bintarti"
                      width={32}
                      height={32}
                      className="w-full h-full object-contain"
                    />
                  </span>
                  <span className="text-[13px] font-semibold tracking-[0.2em] uppercase text-white">
                    BINTARTI
                  </span>
                </div>
                <p className="text-xl font-normal text-white tracking-[-0.02em] mt-5 max-w-xs leading-snug">
                  Undangan digital yang terasa nyata.
                </p>
              </div>

              <div>
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 text-xs font-medium text-[#A1A1A1] hover:text-white transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Kembali ke Beranda Utama (Aktif)
                </Link>
              </div>
            </div>

            <div className="lg:col-span-8 grid grid-cols-4 gap-8">
              {FOOTER_GROUPS.map((group) => (
                <div key={group.id}>
                  <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white mb-4">
                    {group.title}
                  </h3>
                  <ul className="space-y-2.5 text-[13px]">
                    {group.links.map((lk) => (
                      <li key={lk.label}>
                        {lk.external ? (
                          <a
                            href={lk.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-white transition-colors"
                          >
                            {lk.label}
                          </a>
                        ) : (
                          <Link href={lk.href} className="hover:text-white transition-colors">
                            {lk.label}
                          </Link>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* Mobile Stacked Accordion Directory (Exact Squarespace Mobile Footer) */}
          <div className="lg:hidden divide-y divide-[#262626] border-b border-[#262626] mb-10">
            {FOOTER_GROUPS.map((group) => {
              const isOpen = openFooterGroup === group.id;
              return (
                <div key={group.id}>
                  <button
                    type="button"
                    onClick={() => setOpenFooterGroup(isOpen ? null : group.id)}
                    aria-expanded={isOpen}
                    className="w-full py-4 flex items-center justify-between text-left text-sm font-medium text-white cursor-pointer"
                  >
                    <span>{group.title}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#8E8E8E] transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  <div className={`sqsp-accordion-grid ${isOpen ? "is-open" : ""}`}>
                    <div className="sqsp-accordion-inner">
                      <ul className="pb-4 space-y-2.5 text-xs">
                        {group.links.map((lk) => (
                          <li key={lk.label}>
                            {lk.external ? (
                              <a
                                href={lk.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="hover:text-white transition-colors"
                              >
                                {lk.label}
                              </a>
                            ) : (
                              <Link href={lk.href} className="hover:text-white transition-colors">
                                {lk.label}
                              </Link>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Mobile Centered Tagline + Dark Pill Selectors */}
          <div className="lg:hidden text-center space-y-5 mb-10">
            <p className="text-lg font-normal text-white">Undangan digital yang terasa nyata.</p>
            <div className="flex items-center justify-center gap-2.5">
              <span className="px-3.5 py-2 rounded-[6px] bg-[#1A1A1A] text-white text-xs inline-flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" /> Indonesia
              </span>
              <span className="px-3.5 py-2 rounded-[6px] bg-[#1A1A1A] text-white text-xs">
                Rp IDR
              </span>
            </div>
            <div>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs text-[#A1A1A1] hover:text-white"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Beranda Utama
              </Link>
            </div>
          </div>

          {/* Bottom Legal & Locale Hairline Bar */}
          <div className="pt-6 border-t border-[#262626] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
            <div className="hidden lg:flex items-center gap-4 text-white/80">
              <span className="inline-flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" /> Indonesia (ID)
              </span>
              <span className="text-[#444]">·</span>
              <span>Rp IDR</span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
              <Link href="/katalog" className="hover:text-white transition-colors">
                Katalog
              </Link>
              <Link href="/formulir" className="hover:text-white transition-colors">
                Formulir
              </Link>
              <Link href="/cek-undangan" className="hover:text-white transition-colors">
                Cek Undangan
              </Link>
              <span>&copy; {new Date().getFullYear()} Bintarti Undangan Digital. Sandbox Preview.</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile-Only Sticky Bottom CTA Bar (Floating Transparent Wrapper) */}
      <div
        className={`lg:hidden fixed bottom-0 inset-x-0 z-40 bg-transparent pointer-events-none px-4 pt-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] transition-transform duration-300 ${
          showMobileStickyCta ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <Link
          href="/formulir"
          className="sqsp-btn-black pointer-events-auto w-full h-[48px] border border-white/15 shadow-[0_10px_28px_rgba(0,0,0,0.32)]"
        >
          Mulai Pesan Sekarang
        </Link>
      </div>
    </div>
  );
}
