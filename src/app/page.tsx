import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import {
  ArrowUpRight,
  Check,
  MessageCircle,
  Star,
  Clock,
  ShieldCheck,
  Smartphone,
  Layers,
  QrCode,
  Send,
  MapPin,
  Wallet,
  FileText,
  Play,
  Compass,
  HelpCircle,
  Award,
} from "lucide-react";
import {
  features,
  orderSteps,
  regularPackageFeatures,
  proPackageFeatures,
  testimonials,
  faqs,
  WA_ORDER_LINK,
  WA_PRO_LINK,
} from "../data/landing";
import { templates } from "../data/katalog";
import MobileNavMenu from "./components/MobileNavMenu";
import FaqAccordion from "./components/FaqAccordion";
import ThemeShowcase from "./components/ThemeShowcase";
import HeroPhoneShowcase from "./components/HeroPhoneShowcase";
import {
  ScrollReveal,
  StickyFeatureStack,
  ScrollStepTimeline,
  type StickyPillarItem,
} from "./components/LandingScrollEffects";
import "./synthai-landing.css";

export const metadata: Metadata = {
  title: "Bintarti — Undangan Digital Premium & Buku Tamu QR Code",
  description:
    "Jasa undangan digital berkelas untuk Pernikahan, Khitanan, Ulang Tahun, dan Aqiqah. Lengkap dengan panel kelola tamu, kirim WhatsApp personal, RSVP real-time, dan scanner QR penerima tamu.",
  keywords: [
    "undangan digital",
    "undangan pernikahan digital",
    "undangan khitanan digital",
    "undangan ulang tahun digital",
    "buku tamu qr code",
    "scanner tamu undangan",
    "jasa undangan digital bandung",
    "rsvp undangan online",
  ],
  alternates: {
    canonical: "https://bintarti.store",
  },
  openGraph: {
    title: "Bintarti — Undangan Digital Premium & Buku Tamu QR Code",
    description:
      "Undangan digital elegan lengkap dengan panel kelola tamu, kirim WhatsApp personal, RSVP real-time, dan scanner QR Code penerima tamu.",
    url: "https://bintarti.store",
    siteName: "Bintarti Undangan Digital",
    locale: "id_ID",
    type: "website",
  },
};

const mobileLinks = [
  { href: "/katalog", label: "Katalog Tema" },
  { href: "#fitur", label: "Fitur Lengkap", isHash: true },
  { href: "#paket", label: "Paket Regular & PRO", isHash: true },
  { href: "#cara-pesan", label: "Cara Pesan", isHash: true },
  { href: "/formulir", label: "Formulir Pesanan" },
  { href: "/cek-undangan", label: "Cek & Kelola Undangan" },
  { href: "#faq", label: "FAQ", isHash: true },
];

const STICKY_PILLARS: StickyPillarItem[] = [
  {
    bg: "bg-[#EEECFF]",
    eyebrow: "MANAJEMEN TAMU MANDIRI",
    title: "Sebar link undangan personal tanpa repot ketik ulang",
    desc: "Tambahkan ratusan nama tamu sekaligus di panel mandiri Anda. Pilih dari 5 gaya bahasa pesan WhatsApp dan kirim undangan dengan nama tamu otomatis dalam satu klik.",
    bullets: [
      "Nama tamu otomatis terpasang di link undangan",
      "5 template redaksi WA (Formal, Santai, Islami, Nasrani, Universal)",
      "Pantau status siapa saja yang sudah dikirim",
    ],
    badge: "Termasuk di Paket Regular & PRO",
    iconKey: "users",
    metricValue: "Unlimited",
    metricLabel: "Link nama tamu personal",
  },
  {
    bg: "bg-[#EEF2FF]",
    eyebrow: "BUKU TAMU QR CODE (PRO)",
    title: "Check-in cepat di pintu masuk cukup pakai kamera HP",
    desc: "Setiap tamu memiliki QR Code unik di undangannya. Petugas penerima tamu cukup memindai melalui browser HP dengan PIN keamanan — tanpa instal aplikasi, anti-duplikasi, dan langsung masuk rekap PDF.",
    bullets: [
      "Scanner QR langsung di browser HP petugas",
      "PIN keamanan khusus panitia penerima tamu",
      "Statistik kehadiran real-time & cetak laporan PDF",
    ],
    badge: "Fitur Unggulan Paket PRO",
    iconKey: "qr",
    metricValue: "< 2 Detik",
    metricLabel: "Kecepatan scan per tamu",
  },
  {
    bg: "bg-[#F5F0FF]",
    eyebrow: "ESTETIKA & PENGALAMAN TAMU",
    title: "Desain responsif, musik latar, galeri HD, hingga amplop digital",
    desc: "Seluruh tema dirancang ringan dan halus dibuka di iPhone maupun Android. Dilengkapi navigasi Google Maps, pengingat kalender, musik latar terkurasi, serta salin nomor rekening sekali klik.",
    bullets: [
      "28+ tema pilihan siap demo (Wedding, Khitan, Ultah, Aqiqah)",
      "Musik latar kustom, galeri foto HD & video YouTube",
      "Revisi data gratis & masa aktif 3 bulan setelah acara",
    ],
    badge: "Selesai 1×24 Jam",
    iconKey: "music",
    metricValue: "28+ Tema",
    metricLabel: "Siap pilih & custom",
  },
];

const INTEGRATION_LEFT = [
  { label: "WhatsApp", icon: Send, tint: "text-[#6F65E8] bg-[#EEECFF]" },
  { label: "Google Maps", icon: MapPin, tint: "text-indigo-600 bg-indigo-50" },
  { label: "QR Scanner", icon: QrCode, tint: "text-[#6F65E8] bg-[#EEECFF]" },
];

const INTEGRATION_RIGHT = [
  { label: "Amplop Digital", icon: Wallet, tint: "text-violet-600 bg-violet-50" },
  { label: "YouTube & Musik", icon: Play, tint: "text-[#6F65E8] bg-[#EEECFF]" },
  { label: "Laporan PDF", icon: FileText, tint: "text-indigo-600 bg-indigo-50" },
];

export default function Home() {
  const weddingThemes = templates.filter((t) => t.category === "Wedding").slice(0, 4);
  const khitanThemes = templates.filter((t) => t.category === "Khitan" && t.demoUrl).slice(0, 4);
  const birthdayThemes = templates
    .filter((t) => t.category === "Birthday" && t.demoUrl)
    .slice(0, 4);

  const featuredTestimonial = testimonials[0];
  const otherTestimonials = testimonials.slice(1);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfessionalService",
        name: "Bintarti Undangan Digital",
        url: "https://bintarti.store",
        logo: "https://bintarti.store/logo.png",
        description:
          "Jasa pembuatan undangan digital untuk Pernikahan, Khitanan, Ulang Tahun, dan Aqiqah dilengkapi sistem buku tamu QR Code dan RSVP real-time.",
        telephone: "+62-851-5857-3677",
        email: "support@bintarti.com",
        address: {
          "@type": "PostalAddress",
          addressLocality: "Bandung",
          addressRegion: "Jawa Barat",
          addressCountry: "ID",
        },
        openingHours: "Mo-Su 08:00-21:00",
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: f.answer,
          },
        })),
      },
    ],
  };

  return (
    <div className="synthai-landing min-h-screen bg-[#F9FAFB] text-[#1F2937] antialiased overflow-x-clip selection:bg-[#6F65E8] selection:text-white">
      {/* Same DM Sans + Plus Jakarta Sans font family as /admin */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300..800;1,9..40,300..700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
      />

      {/* Structured Data for Google SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Floating Glass Pill Navbar (Landing Page Bintarti — Unchanged) */}
      <header className="fixed top-3 sm:top-4 inset-x-0 z-40 px-3 sm:px-6 pointer-events-none">
        <div className="relative pointer-events-auto max-w-6xl mx-auto h-14 sm:h-[60px] px-3 sm:px-4 rounded-2xl sm:rounded-full bg-white/85 backdrop-blur-xl border border-slate-200/85 shadow-[0_12px_32px_-12px_rgba(15,23,42,0.14)] flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0 pl-0.5">
            <div className="w-9 h-9 rounded-full overflow-hidden border border-slate-200/90 flex items-center justify-center bg-white p-0.5 shadow-2xs">
              <Image
                src="/logo.png"
                alt="Logo Bintarti"
                width={36}
                height={36}
                className="w-full h-full object-contain"
                priority
              />
            </div>
            <div className="flex flex-col">
              <span className="text-[15px] font-extrabold tracking-tight text-slate-950 font-accent leading-none">
                Bintarti
              </span>
              <span className="text-[10px] text-slate-500 font-semibold mt-0.5">
                Undangan Digital
              </span>
            </div>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-1 lg:gap-1.5 text-xs font-semibold text-slate-600"
          >
            <Link
              href="/katalog"
              className="px-3 py-1.5 rounded-full hover:bg-slate-100/90 hover:text-slate-950 transition-colors"
            >
              Katalog
            </Link>
            <a
              href="#fitur"
              className="px-3 py-1.5 rounded-full hover:bg-slate-100/90 hover:text-slate-950 transition-colors"
            >
              Fitur
            </a>
            <a
              href="#paket"
              className="px-3 py-1.5 rounded-full hover:bg-slate-100/90 hover:text-slate-950 transition-colors"
            >
              Paket
            </a>
            <a
              href="#cara-pesan"
              className="px-3 py-1.5 rounded-full hover:bg-slate-100/90 hover:text-slate-950 transition-colors"
            >
              Cara Pesan
            </a>
            <Link
              href="/formulir"
              className="px-3 py-1.5 rounded-full hover:bg-slate-100/90 hover:text-slate-950 transition-colors"
            >
              Formulir
            </Link>
            <Link
              href="/cek-undangan"
              className="px-3 py-1.5 rounded-full hover:bg-slate-100/90 hover:text-slate-950 transition-colors"
            >
              Cek Undangan
            </Link>
          </nav>

          <div className="hidden md:flex items-center gap-2 shrink-0">
            <Link
              href="/formulir"
              className="px-3.5 py-2 rounded-full border border-gray-200/90 bg-white/80 hover:bg-[#EEECFF]/60 hover:border-[#BDB8F4] text-gray-800 font-semibold text-xs transition-colors"
            >
              Isi Formulir
            </Link>
            <a
              href={WA_ORDER_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-full bg-[#6F65E8] hover:bg-[#5E54D8] text-white font-semibold text-xs shadow-xs transition-colors"
            >
              Pesan via WA
            </a>
          </div>

          <MobileNavMenu
            links={mobileLinks}
            ctaHref={WA_ORDER_LINK}
            ctaLabel="Pesan via WhatsApp"
            floating
          />
        </div>
      </header>

      {/* SynthAI Outer Bento Frame: p-3 canvas with 12px (space-y-3) section card rhythm */}
      <div className="p-2.5 sm:p-3 space-y-3">
        <main id="main-content" className="space-y-3">
          {/* ==============================================================
              1. HERO CARD — SynthAI Iridescent Pastel Surface
              ============================================================== */}
          <section className="synthai-hero-surface rounded-xl relative overflow-hidden">
            <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-24 pb-12 sm:pt-28 sm:pb-16 lg:pt-36 lg:pb-24 relative z-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                {/* Left Copy Column */}
                <div className="lg:col-span-6 space-y-6">
                  <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium uppercase tracking-[0.12em] text-[#6F65E8]">
                    <span>Undangan Digital &amp; Buku Tamu QR</span>
                  </div>

                  <h1 className="text-4xl sm:text-5xl xl:text-[60px] font-medium tracking-[-0.03em] text-[#1F2937] leading-[1.04]">
                    Undangan digital berkelas, siap dibagikan dalam 24 jam.
                  </h1>

                  <p className="text-base sm:text-lg text-[#6B7280] leading-relaxed max-w-xl font-normal">
                    Dirancang rapi untuk <span className="text-[#1F2937] font-medium">Pernikahan</span>,{" "}
                    <span className="text-[#1F2937] font-medium">Khitanan</span>,{" "}
                    <span className="text-[#1F2937] font-medium">Ulang Tahun</span>, hingga acara
                    custom. Lengkap dengan panel kelola tamu mandiri, kirim WhatsApp sekali klik,
                    RSVP real-time, serta scanner QR di hari-H.
                  </p>

                  {/* Neoxa-Harmonized Button Pair */}
                  <div className="flex flex-col sm:flex-row gap-3 pt-1">
                    <Link
                      href="/katalog"
                      className="px-5 py-3.5 rounded-lg bg-[#6F65E8] hover:bg-[#5E54D8] text-white font-medium text-xs sm:text-sm uppercase tracking-[0.06em] inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      Lihat Katalog Tema
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                    <a
                      href={WA_ORDER_LINK}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-5 py-3.5 rounded-lg bg-white hover:bg-[#EEECFF]/60 text-[#1F2937] font-medium text-xs sm:text-sm uppercase tracking-[0.06em] border border-[#BDB8F4] hover:border-[#6F65E8] inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      Konsultasi via WA
                    </a>
                  </div>

                  {/* Quick Utility Link */}
                  <div>
                    <Link
                      href="/cek-undangan"
                      className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#6B7280] hover:text-[#6F65E8] transition-colors"
                    >
                      Sudah memesan? Kelola daftar tamu &amp; cek status undangan
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                  {/* Grounded KPI Strip */}
                  <div className="pt-6 border-t border-[#6F65E8]/12 grid grid-cols-3 gap-3 sm:gap-4 max-w-lg">
                    <div>
                      <p className="text-lg sm:text-3xl font-medium tracking-tight text-[#1F2937] tabular-nums whitespace-nowrap">
                        1×24 Jam
                      </p>
                      <p className="text-[11px] sm:text-xs text-[#6B7280] mt-0.5">Pengerjaan cepat</p>
                    </div>
                    <div>
                      <p className="text-lg sm:text-3xl font-medium tracking-tight text-[#6F65E8] tabular-nums whitespace-nowrap">
                        28+ Tema
                      </p>
                      <p className="text-[11px] sm:text-xs text-[#6B7280] mt-0.5">Siap pilih &amp; custom</p>
                    </div>
                    <div>
                      <p className="text-lg sm:text-3xl font-medium tracking-tight text-[#1F2937] whitespace-nowrap">
                        Gratis
                      </p>
                      <p className="text-[11px] sm:text-xs text-[#6B7280] mt-0.5">Revisi fleksibel</p>
                    </div>
                  </div>
                </div>

                {/* Right Live Dual 3D iPhone Showcase (LCP Priority Preserved) */}
                <div className="lg:col-span-6">
                  <HeroPhoneShowcase />
                </div>
              </div>
            </div>
          </section>

          {/* ==============================================================
              2. MARQUEE FEATURE BAR — Icon + Title Scrolling Smoothly Left
              ============================================================== */}
          <section className="bg-white rounded-xl py-5 sm:py-7 px-4 sm:px-8">
            <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center gap-4 lg:gap-8">
              <p className="text-xs sm:text-sm font-medium text-[#6B7280] shrink-0 lg:max-w-[220px] leading-snug">
                Solusi undangan digital lengkap untuk setiap momen spesial
              </p>

              <div className="relative flex-1 overflow-hidden synthai-marquee-mask">
                <div className="synthai-marquee-track gap-3">
                  {[...features, ...features].map((feat, idx) => {
                    const IconComp = feat.icon;
                    return (
                      <div
                        key={`${feat.title}-${idx}`}
                        className="pl-2 pr-4 py-2 rounded-full bg-[#F9FAFB] border border-gray-200/80 text-xs sm:text-sm font-medium text-[#1F2937] whitespace-nowrap inline-flex items-center gap-2.5 shrink-0"
                      >
                        <span className="w-7 h-7 rounded-full bg-[#EEECFF] text-[#6F65E8] flex items-center justify-center shrink-0">
                          <IconComp className="w-3.5 h-3.5" />
                        </span>
                        <span>{feat.title}</span>
                        {feat.tag && (
                          <span className="px-2 py-0.5 rounded-full bg-[#6F65E8] text-white text-[9.5px] font-medium uppercase tracking-wider">
                            {feat.tag}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* ==============================================================
              3. INTERACTIVE THEME SHOWCASE CARD
              ============================================================== */}
          <section id="katalog" className="scroll-mt-24 bg-white rounded-xl px-4 sm:px-8 py-14 lg:py-24">
            <div className="max-w-7xl mx-auto">
              <ScrollReveal className="max-w-2xl mb-10 sm:mb-12">
                <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium uppercase tracking-[0.12em] text-[#6F65E8] mb-3.5">
                  <Layers className="w-4 h-4 shrink-0" />
                  <span>Koleksi Desain</span>
                </div>
                <h2 className="text-3xl sm:text-4xl lg:text-[48px] font-medium tracking-[-0.03em] text-[#1F2937] leading-[1.12]">
                  Pilih tema sesuai karakter acara Anda
                </h2>
                <p className="text-base sm:text-lg text-[#6B7280] mt-3 leading-relaxed">
                  Setiap desain bisa langsung dicoba sebelum memesan. Tersedia untuk Pernikahan,
                  Khitanan, Ulang Tahun, Aqiqah, hingga permintaan desain custom.
                </p>
              </ScrollReveal>

              <ScrollReveal delay={80}>
                <ThemeShowcase
                  weddingThemes={weddingThemes}
                  khitanThemes={khitanThemes}
                  birthdayThemes={birthdayThemes}
                />
              </ScrollReveal>
            </div>
          </section>

          {/* ==============================================================
              4. PLATFORM CAPABILITIES — Mixed-Tone Editorial + Sticky Pastel Trio
              ============================================================== */}
          <section id="fitur" className="scroll-mt-24 bg-white rounded-xl px-4 sm:px-8 py-14 lg:py-24">
            <div className="max-w-7xl mx-auto space-y-12 lg:space-y-16">
              {/* Centered Editorial Mixed-Tone Statement */}
              <ScrollReveal className="max-w-4xl mx-auto text-center space-y-4">
                <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium uppercase tracking-[0.12em] text-[#6F65E8]">
                  <Layers className="w-4 h-4 shrink-0" />
                  <span>Fitur Platform</span>
                </div>
                <h2 className="text-2xl sm:text-4xl lg:text-[44px] font-medium tracking-[-0.03em] leading-[1.18] text-gray-400">
                  Bukan sekadar tautan biasa.{" "}
                  <span className="text-[#1F2937]">Kelola daftar tamu</span>,{" "}
                  <span className="text-[#1F2937]">kirim WhatsApp personal</span>, pantau{" "}
                  <span className="text-[#1F2937]">RSVP real-time</span>, hingga{" "}
                  <span className="text-[#6F65E8]">scan QR di hari-H</span> — semua rapi dalam
                  satu platform.
                </h2>
              </ScrollReveal>

              {/* 3 Sticky Stacking Pastel Cards — Mobile & Desktop */}
              <StickyFeatureStack pillars={STICKY_PILLARS} />
            </div>
          </section>

          {/* ==============================================================
              5. PACKAGES COMPARISON (REGULAR vs PRO)
              ============================================================== */}
          <section id="paket" className="scroll-mt-24 bg-white rounded-xl px-4 sm:px-8 py-14 lg:py-24">
            <div className="max-w-5xl mx-auto">
              <ScrollReveal className="text-center max-w-2xl mx-auto mb-12">
                <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium uppercase tracking-[0.12em] text-[#6F65E8] mb-3.5">
                  <Award className="w-4 h-4 shrink-0" />
                  <span>Pilihan Paket</span>
                </div>
                <h2 className="text-3xl sm:text-4xl lg:text-[48px] font-medium tracking-[-0.03em] text-[#1F2937] leading-[1.12]">
                  Sesuaikan dengan kebutuhan acara Anda
                </h2>
                <p className="text-base sm:text-lg text-[#6B7280] mt-3 leading-relaxed">
                  Kedua paket sudah mendapatkan desain penuh, panel kelola tamu mandiri, dan bebas
                  revisi data. Upgrade ke PRO untuk sistem buku tamu QR Code di lokasi acara.
                </p>
              </ScrollReveal>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
                {/* Regular Package */}
                <ScrollReveal className="h-full">
                  <div className="h-full bg-[#F9FAFB] rounded-2xl border border-gray-200 p-7 sm:p-9 flex flex-col justify-between">
                    <div>
                      <span className="inline-flex items-center px-3 py-1 rounded-full bg-white border border-gray-200 text-[#1F2937] text-xs font-medium uppercase tracking-wider">
                        Paket Regular
                      </span>
                      <h3 className="text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#1F2937] mt-5">
                        Undangan Digital Lengkap
                      </h3>
                      <p className="text-sm text-[#6B7280] mt-2 leading-relaxed">
                        Ideal untuk acara keluarga, syukuran, dan resepsi yang fokus pada penyebaran
                        undangan rapi lewat WhatsApp.
                      </p>

                      <ul className="mt-6 pt-6 border-t border-gray-200/80 space-y-3 text-sm text-gray-700">
                        {regularPackageFeatures.map((item) => (
                          <li key={item} className="flex items-start gap-2.5">
                            <span className="w-5 h-5 rounded-full bg-[#EEECFF] flex items-center justify-center shrink-0 mt-0.5">
                              <Check className="w-3 h-3 text-[#6F65E8]" />
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-8 pt-6 border-t border-gray-200/80 flex flex-col sm:flex-row gap-2.5">
                      <Link
                        href="/formulir"
                        className="flex-1 py-3 px-4 rounded-lg bg-[#6F65E8] hover:bg-[#5E54D8] text-white font-medium text-xs uppercase tracking-[0.06em] text-center inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        Pesan Formulir <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                      <a
                        href={WA_ORDER_LINK}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 py-3 px-4 rounded-lg border border-[#BDB8F4] bg-white hover:bg-[#EEECFF]/60 hover:border-[#6F65E8] text-[#1F2937] font-medium text-xs uppercase tracking-[0.06em] text-center transition-colors"
                      >
                        Tanya via WA
                      </a>
                    </div>
                  </div>
                </ScrollReveal>

                {/* PRO Package — Neoxa Violet Featured Card */}
                <ScrollReveal delay={100} className="h-full">
                  <div className="h-full bg-[#EEECFF]/65 rounded-2xl border-2 border-[#6F65E8] p-7 sm:p-9 flex flex-col justify-between relative">
                    <div>
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#6F65E8] text-white text-xs font-medium uppercase tracking-wider">
                          Paket PRO
                        </span>
                        <span className="inline-flex items-center px-3 py-1 rounded-full bg-white text-[#6F65E8] text-xs font-medium border border-[#BDB8F4]">
                          Rekomendasi Resepsi
                        </span>
                      </div>
                      <h3 className="text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#1F2937] mt-5">
                        Undangan + Buku Tamu QR Code
                      </h3>
                      <p className="text-sm text-[#4B5563] mt-2 leading-relaxed">
                        Solusi profesional untuk mencatat kehadiran tamu secara digital di pintu
                        masuk dengan kamera HP penerima tamu.
                      </p>

                      <ul className="mt-6 pt-6 border-t border-[#6F65E8]/15 space-y-3 text-sm text-[#1F2937]">
                        {proPackageFeatures.map((item) => (
                          <li key={item} className="flex items-start gap-2.5">
                            <span className="w-5 h-5 rounded-full bg-[#6F65E8] text-white flex items-center justify-center shrink-0 mt-0.5">
                              <Check className="w-3 h-3" />
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-8 pt-6 border-t border-[#6F65E8]/15 flex flex-col sm:flex-row gap-2.5">
                      <a
                        href={WA_PRO_LINK}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 py-3 px-4 rounded-lg bg-[#6F65E8] hover:bg-[#5E54D8] text-white font-medium text-xs uppercase tracking-[0.06em] text-center inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        Pesan PRO via WA <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                      <Link
                        href="/formulir"
                        className="flex-1 py-3 px-4 rounded-lg border border-[#BDB8F4] bg-white hover:bg-[#EEECFF]/60 hover:border-[#6F65E8] text-[#1F2937] font-medium text-xs uppercase tracking-[0.06em] text-center transition-colors"
                      >
                        Isi Formulir
                      </Link>
                    </div>
                  </div>
                </ScrollReveal>
              </div>
            </div>
          </section>

          {/* ==============================================================
              6. HOW TO ORDER — 50/50 Sticky Split + Scroll-Filled Timeline
              ============================================================== */}
          <section id="cara-pesan" className="scroll-mt-24 bg-white rounded-xl px-4 sm:px-8 py-14 lg:py-24">
            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              {/* Left Sticky Intro */}
              <ScrollReveal className="lg:col-span-5 lg:sticky lg:top-28 space-y-5">
                <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium uppercase tracking-[0.12em] text-[#6F65E8]">
                  <Compass className="w-4 h-4 shrink-0" />
                  <span>Alur Pemesanan</span>
                </div>
                <h2 className="text-3xl sm:text-4xl lg:text-[48px] font-medium tracking-[-0.03em] text-[#1F2937] leading-[1.12]">
                  Empat langkah mudah hingga siap sebar
                </h2>
                <p className="text-base text-[#6B7280] leading-relaxed">
                  Proses sederhana dan transparan. Anda cukup memilih desain favorit dan mengirim
                  data acara — tim kami langsung mengerjakannya dengan rapi.
                </p>
                <div className="pt-2">
                  <Link
                    href="/formulir"
                    className="px-5 py-3.5 rounded-lg bg-[#6F65E8] hover:bg-[#5E54D8] text-white font-medium text-xs sm:text-sm uppercase tracking-[0.06em] inline-flex items-center gap-2 transition-colors"
                  >
                    Isi Formulir Sekarang
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                </div>
              </ScrollReveal>

              {/* Right Scroll-Filled Vertical Stepper Timeline (Mobile & Desktop) */}
              <div className="lg:col-span-7">
                <ScrollStepTimeline steps={orderSteps} />
              </div>
            </div>
          </section>

          {/* ==============================================================
              7. ECOSYSTEM HUB — Floating Integration Tiles
              ============================================================== */}
          <section className="bg-white rounded-xl px-4 sm:px-8 py-14 lg:py-24 overflow-hidden">
            <ScrollReveal className="max-w-7xl mx-auto">
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-center">
                {/* Left Symmetrical Floating Tiles (Desktop) */}
                <div className="hidden xl:flex xl:col-span-3 flex-col items-center gap-8 relative">
                  <div className="flex items-center gap-8">
                    {INTEGRATION_LEFT.slice(0, 2).map((item) => {
                      const IconComp = item.icon;
                      return (
                        <div key={item.label} className="flex flex-col items-center gap-2.5">
                          <div className="w-20 h-20 rounded-xl bg-white border border-gray-200/80 synthai-tile-shadow flex items-center justify-center">
                            <span className={`w-11 h-11 rounded-lg flex items-center justify-center ${item.tint}`}>
                              <IconComp className="w-5 h-5" />
                            </span>
                          </div>
                          <span className="h-7 px-3 rounded-full bg-white border border-gray-200/90 text-xs font-medium text-[#1F2937] inline-flex items-center">
                            {item.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex flex-col items-center gap-2.5 translate-x-10">
                    {(() => {
                      const item = INTEGRATION_LEFT[2];
                      const IconComp = item.icon;
                      return (
                        <>
                          <div className="w-20 h-20 rounded-xl bg-white border border-gray-200/80 synthai-tile-shadow flex items-center justify-center">
                            <span className={`w-11 h-11 rounded-lg flex items-center justify-center ${item.tint}`}>
                              <IconComp className="w-5 h-5" />
                            </span>
                          </div>
                          <span className="h-7 px-3 rounded-full bg-white border border-gray-200/90 text-xs font-medium text-[#1F2937] inline-flex items-center">
                            {item.label}
                          </span>
                        </>
                      );
                    })()}
                  </div>
                </div>

                {/* Center Editorial Message */}
                <div className="xl:col-span-6 text-center space-y-5 max-w-xl mx-auto">
                  <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium uppercase tracking-[0.12em] text-[#6F65E8]">
                    <Compass className="w-4 h-4 shrink-0" />
                    <span>Ekosistem Terintegrasi</span>
                  </div>
                  <h2 className="text-3xl sm:text-4xl lg:text-[46px] font-medium tracking-[-0.03em] text-[#1F2937] leading-[1.12]">
                    Terhubung dengan layanan yang tamu Anda pakai sehari-hari
                  </h2>
                  <p className="text-base text-[#6B7280] leading-relaxed">
                    Dari kirim pesan WhatsApp personal, petunjuk arah Google Maps, video YouTube,
                    amplop digital, hingga ekspor rekap kehadiran PDF — semuanya berjalan mulus
                    tanpa aplikasi tambahan.
                  </p>
                  <div className="pt-1">
                    <Link
                      href="/katalog"
                      className="px-5 py-3.5 rounded-lg bg-[#6F65E8] hover:bg-[#5E54D8] text-white font-medium text-xs sm:text-sm uppercase tracking-[0.06em] inline-flex items-center gap-2 transition-colors"
                    >
                      Jelajahi Katalog Tema
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>

                {/* Right Symmetrical Floating Tiles (Desktop) */}
                <div className="hidden xl:flex xl:col-span-3 flex-col items-center gap-8 relative">
                  <div className="flex items-center gap-8">
                    {INTEGRATION_RIGHT.slice(0, 2).map((item) => {
                      const IconComp = item.icon;
                      return (
                        <div key={item.label} className="flex flex-col items-center gap-2.5">
                          <div className="w-20 h-20 rounded-xl bg-white border border-gray-200/80 synthai-tile-shadow flex items-center justify-center">
                            <span className={`w-11 h-11 rounded-lg flex items-center justify-center ${item.tint}`}>
                              <IconComp className="w-5 h-5" />
                            </span>
                          </div>
                          <span className="h-7 px-3 rounded-full bg-white border border-gray-200/90 text-xs font-medium text-[#1F2937] inline-flex items-center">
                            {item.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex flex-col items-center gap-2.5 -translate-x-10">
                    {(() => {
                      const item = INTEGRATION_RIGHT[2];
                      const IconComp = item.icon;
                      return (
                        <>
                          <div className="w-20 h-20 rounded-xl bg-white border border-gray-200/80 synthai-tile-shadow flex items-center justify-center">
                            <span className={`w-11 h-11 rounded-lg flex items-center justify-center ${item.tint}`}>
                              <IconComp className="w-5 h-5" />
                            </span>
                          </div>
                          <span className="h-7 px-3 rounded-full bg-white border border-gray-200/90 text-xs font-medium text-[#1F2937] inline-flex items-center">
                            {item.label}
                          </span>
                        </>
                      );
                    })()}
                  </div>
                </div>

                {/* Mobile & Tablet Grid of Tiles (< xl) */}
                <div className="xl:hidden grid grid-cols-3 sm:grid-cols-6 gap-4 pt-2">
                  {[...INTEGRATION_LEFT, ...INTEGRATION_RIGHT].map((item) => {
                    const IconComp = item.icon;
                    return (
                      <div key={item.label} className="flex flex-col items-center gap-2">
                        <div className="w-16 h-16 rounded-xl bg-white border border-gray-200/80 synthai-tile-shadow flex items-center justify-center">
                          <span className={`w-9 h-9 rounded-lg flex items-center justify-center ${item.tint}`}>
                            <IconComp className="w-4 h-4" />
                          </span>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-white border border-gray-200/90 text-[11px] font-medium text-[#1F2937] text-center whitespace-nowrap">
                          {item.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </ScrollReveal>
          </section>

          {/* ==============================================================
              8. TESTIMONIALS BENTO — Neoxa Violet Featured + Neutral Grid
              ============================================================== */}
          <section id="testimoni" className="bg-white rounded-xl px-4 sm:px-8 py-14 lg:py-24">
            <div className="max-w-7xl mx-auto">
              <ScrollReveal className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
                <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium uppercase tracking-[0.12em] text-[#6F65E8] mb-3.5">
                  <Star className="w-4 h-4 shrink-0" />
                  <span>Ulasan Klien</span>
                </div>
                <h2 className="text-3xl sm:text-4xl lg:text-[48px] font-medium tracking-[-0.03em] text-[#1F2937] leading-[1.12]">
                  Dipercaya untuk berbagai momen penting
                </h2>
              </ScrollReveal>

              {/* 12-Col Bento Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Featured Soft-Violet Quote Card (8 cols) */}
                {featuredTestimonial && (
                  <ScrollReveal className="lg:col-span-8">
                    <figure className="h-full bg-[#EEECFF] rounded-3xl p-7 sm:p-10 lg:p-12 flex flex-col justify-between gap-8">
                      <div className="space-y-5">
                        <div className="flex items-center gap-1 text-[#6F65E8]" aria-label="Rating 5 dari 5">
                          {Array.from({ length: featuredTestimonial.rating }).map((_, i) => (
                            <Star key={i} className="w-4 h-4 fill-[#6F65E8]" />
                          ))}
                        </div>
                        <blockquote className="text-xl sm:text-2xl lg:text-[26px] font-medium tracking-[-0.02em] text-[#1F2937] leading-[1.35]">
                          &ldquo;{featuredTestimonial.quote}&rdquo;
                        </blockquote>
                      </div>

                      <figcaption className="flex items-center justify-between gap-3 pt-5 border-t border-[#6F65E8]/15">
                        <div className="flex items-center gap-3.5">
                          <div className="w-12 h-12 rounded-full bg-[#6F65E8] text-white text-sm font-medium flex items-center justify-center shrink-0">
                            {featuredTestimonial.initials}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-[#1F2937]">
                              {featuredTestimonial.name}
                            </p>
                            <p className="text-xs text-[#6B7280]">{featuredTestimonial.role}</p>
                          </div>
                        </div>
                        <span className="px-3 py-1 rounded-full bg-white text-[#6F65E8] text-xs font-medium">
                          {featuredTestimonial.event}
                        </span>
                      </figcaption>
                    </figure>
                  </ScrollReveal>
                )}

                {/* Companion Highlight Metric Card (4 cols, Soft Indigo) */}
                <ScrollReveal delay={90} className="lg:col-span-4">
                  <div className="h-full bg-[#EEF2FF] rounded-3xl p-7 sm:p-9 flex flex-col justify-between gap-6">
                    <div className="space-y-2">
                      <span className="inline-flex items-center px-3 py-1 rounded-full bg-white text-xs font-medium text-[#6F65E8]">
                        Kepuasan Klien
                      </span>
                      <p className="text-5xl sm:text-6xl font-medium tracking-[-0.03em] text-[#6F65E8] pt-2 tabular-nums">
                        5.0
                      </p>
                      <p className="text-sm text-[#4B5563] leading-relaxed">
                        Rata-rata penilaian klien untuk kecepatan pengerjaan, kerapian desain di HP,
                        dan kemudahan pengelolaan tamu.
                      </p>
                    </div>
                    <div className="pt-5 border-t border-[#6F65E8]/15 flex items-center justify-between text-xs font-medium text-[#1F2937]">
                      <span>Bandung &amp; Seluruh Indonesia</span>
                      <span>1×24 Jam</span>
                    </div>
                  </div>
                </ScrollReveal>

                {/* Row 2: Soft Cool-Gray Quote Cards */}
                {otherTestimonials.map((testi, idx) => (
                  <ScrollReveal key={testi.id} delay={idx * 90} className="lg:col-span-6">
                    <figure className="h-full bg-[#F9FAFB] border border-gray-100 rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6">
                      <div className="space-y-4">
                        <div className="flex items-center gap-0.5 text-[#6F65E8]" aria-label="Rating 5 dari 5">
                          {Array.from({ length: testi.rating }).map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 fill-[#6F65E8]" />
                          ))}
                        </div>
                        <blockquote className="text-sm sm:text-base text-[#1F2937] leading-relaxed">
                          &ldquo;{testi.quote}&rdquo;
                        </blockquote>
                      </div>

                      <figcaption className="flex items-center justify-between gap-3 pt-4 border-t border-gray-200/70">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-full bg-[#6F65E8] text-white text-xs font-medium flex items-center justify-center shrink-0">
                            {testi.initials}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#1F2937] truncate">
                              {testi.name}
                            </p>
                            <p className="text-xs text-[#6B7280] truncate">{testi.role}</p>
                          </div>
                        </div>
                        <span className="px-3 py-1 rounded-full bg-[#EEECFF] text-[#6F65E8] text-xs font-medium shrink-0">
                          {testi.event}
                        </span>
                      </figcaption>
                    </figure>
                  </ScrollReveal>
                ))}
              </div>
            </div>
          </section>

          {/* ==============================================================
              9. FAQ — Asymmetric Split (Sticky Left + Accordion Right)
              ============================================================== */}
          <section id="faq" className="scroll-mt-24 bg-white rounded-xl px-4 sm:px-8 py-14 lg:py-24">
            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              <ScrollReveal className="lg:col-span-5 lg:sticky lg:top-28 space-y-4">
                <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium uppercase tracking-[0.12em] text-[#6F65E8]">
                  <HelpCircle className="w-4 h-4 shrink-0" />
                  <span>Pertanyaan Umum</span>
                </div>
                <h2 className="text-3xl sm:text-4xl lg:text-[48px] font-medium tracking-[-0.03em] text-[#1F2937] leading-[1.12]">
                  Hal yang sering ditanyakan
                </h2>
                <p className="text-base text-[#6B7280] leading-relaxed">
                  Masih ada pertanyaan lain tentang tema, revisi, atau sistem scanner QR? Hubungi
                  tim kami kapan saja.
                </p>
                <div className="pt-2">
                  <a
                    href={WA_ORDER_LINK}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-3 rounded-lg bg-white hover:bg-[#EEECFF]/60 border border-[#BDB8F4] hover:border-[#6F65E8] text-[#1F2937] text-xs font-medium uppercase tracking-[0.06em] inline-flex items-center gap-2 transition-colors"
                  >
                    Tanya Admin via WA
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                </div>
              </ScrollReveal>

              <ScrollReveal delay={80} className="lg:col-span-7">
                <FaqAccordion faqs={faqs} />
              </ScrollReveal>
            </div>
          </section>
        </main>

        {/* ==============================================================
            10. DEEP NEOXA INDIGO-DARK FOOTER FRAME + IRIDESCENT CTA CARD
            ============================================================== */}
        <footer className="bg-[#18162B] rounded-[22px] p-2.5 sm:p-3 text-indigo-200/75">
          {/* Inner Soft Violet Iridescent CTA Card */}
          <section className="synthai-cta-surface rounded-xl px-6 py-14 sm:px-12 sm:py-20 text-center">
            <div className="max-w-2xl mx-auto space-y-6">
              <h2 className="text-3xl sm:text-5xl lg:text-[56px] font-medium tracking-[-0.03em] text-[#1F2937] leading-[1.06]">
                Siapkan undangan digital Anda hari ini
              </h2>
              <p className="text-base sm:text-lg text-[#6B7280] leading-relaxed">
                Konsultasikan tema pilihan Anda bersama tim kami atau langsung isi formulir data
                acara agar segera diproses.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <a
                  href={WA_ORDER_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto px-6 py-3.5 rounded-lg bg-[#6F65E8] hover:bg-[#5E54D8] text-white font-medium text-xs sm:text-sm uppercase tracking-[0.06em] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Hubungi Admin via WA
                </a>
                <Link
                  href="/formulir"
                  className="w-full sm:w-auto px-6 py-3.5 rounded-lg bg-white hover:bg-[#EEECFF]/60 border border-[#BDB8F4] hover:border-[#6F65E8] text-[#1F2937] font-medium text-xs sm:text-sm uppercase tracking-[0.06em] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  Isi Formulir Pesanan
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="pt-6 border-t border-[#6F65E8]/15 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-[#6B7280]">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#6F65E8]" /> Pengerjaan 1×24 Jam
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#6F65E8]" /> Bebas Revisi Data
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-[#6F65E8]" /> Optimal di Semua HP
                </span>
              </div>
            </div>
          </section>

          {/* Dark Footer Body */}
          <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-14 pb-8">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
              <div className="md:col-span-5 space-y-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl overflow-hidden bg-white p-1 flex items-center justify-center">
                    <Image
                      src="/logo.png"
                      alt="Logo Bintarti"
                      width={36}
                      height={36}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <span className="text-lg font-medium tracking-tight text-white">Bintarti</span>
                </div>
                <p className="text-sm text-indigo-200/70 leading-relaxed max-w-sm">
                  Layanan pembuatan undangan digital modern dengan panel kelola tamu mandiri dan
                  sistem buku tamu QR Code untuk acara Pernikahan, Khitanan, Ulang Tahun, dan
                  Aqiqah.
                </p>
              </div>

              <div className="md:col-span-3 space-y-3.5">
                <h3 className="text-xs font-medium uppercase tracking-[0.12em] text-white">
                  Navigasi
                </h3>
                <ul className="space-y-2.5 text-sm">
                  <li>
                    <Link href="/katalog" className="hover:text-white transition-colors">
                      Katalog Tema
                    </Link>
                  </li>
                  <li>
                    <Link href="/formulir" className="hover:text-white transition-colors">
                      Formulir Pesanan
                    </Link>
                  </li>
                  <li>
                    <Link href="/cek-undangan" className="hover:text-white transition-colors">
                      Cek &amp; Kelola Undangan
                    </Link>
                  </li>
                  <li>
                    <a href="#paket" className="hover:text-white transition-colors">
                      Paket Regular &amp; PRO
                    </a>
                  </li>
                  <li>
                    <a href="#faq" className="hover:text-white transition-colors">
                      FAQ
                    </a>
                  </li>
                </ul>
              </div>

              <div className="md:col-span-4 space-y-3.5">
                <h3 className="text-xs font-medium uppercase tracking-[0.12em] text-white">
                  Kontak &amp; Layanan
                </h3>
                <ul className="space-y-2.5 text-sm">
                  <li>
                    WhatsApp:{" "}
                    <a
                      href={WA_ORDER_LINK}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-white hover:text-[#BDB8F4] transition-colors"
                    >
                      +62 851-5857-3677
                    </a>
                  </li>
                  <li>Email: support@bintarti.com</li>
                  <li>Jam Operasional: 08.00 – 21.00 WIB</li>
                  <li>Bandung, Jawa Barat, Indonesia</li>
                </ul>
              </div>
            </div>

            <div className="mt-12 pt-6 pb-8 sm:pb-6 sm:pr-36 border-t border-white/10 text-xs text-indigo-200/50 flex flex-col sm:flex-row items-center justify-between gap-3">
              <span>
                &copy; {new Date().getFullYear()} Bintarti Undangan Digital. All rights reserved.
              </span>
              <span>Dirancang cepat dan nyaman diakses di seluruh perangkat.</span>
            </div>
          </div>
        </footer>
      </div>

      {/* Subtle Floating WhatsApp Button */}
      <a
        href={WA_ORDER_LINK}
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-5 right-5 z-40 h-12 px-4 rounded-full bg-[#6F65E8] hover:bg-[#5E54D8] text-white font-medium text-xs flex items-center gap-2 shadow-lg transition-colors"
        aria-label="Hubungi Bintarti melalui WhatsApp"
      >
        <MessageCircle className="w-5 h-5" />
        <span className="hidden sm:inline">Chat Admin</span>
      </a>
    </div>
  );
}
