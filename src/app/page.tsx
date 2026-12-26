import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  MessageCircle,
  Star,
  Clock,
  ShieldCheck,
  Smartphone,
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

export default function Home() {
  const weddingThemes = templates.filter((t) => t.category === "Wedding").slice(0, 4);
  const khitanThemes = templates.filter((t) => t.category === "Khitan" && t.demoUrl).slice(0, 4);
  const birthdayThemes = templates
    .filter((t) => t.category === "Birthday" && t.demoUrl)
    .slice(0, 4);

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
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-slate-900 selection:text-white">
      {/* Structured Data for Google SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Floating Glass Pill Navbar (Landing Page Bintarti) */}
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
              className="px-3.5 py-2 rounded-full border border-slate-200/90 bg-white/80 hover:bg-slate-50 text-slate-800 font-semibold text-xs transition-colors"
            >
              Isi Formulir
            </Link>
            <a
              href={WA_ORDER_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs shadow-xs transition-colors"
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

      <main id="main-content">
        {/* 1. HERO SECTION — Editorial Split Layout (LCP Optimized) */}
        <section className="border-b border-slate-200/80 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-24 pb-12 sm:pt-28 sm:pb-16 lg:pt-32 lg:pb-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left Copy Column */}
              <div className="lg:col-span-6 space-y-6">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">
                  Undangan Digital &amp; Sistem Buku Tamu QR Code
                </p>

                <h1 className="font-heading text-4xl sm:text-5xl lg:text-[56px] font-semibold tracking-tight text-slate-950 leading-[1.08]">
                  Undangan digital berkelas, siap dibagikan dalam 24 jam.
                </h1>

                <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                  Dirancang rapi untuk <strong>Pernikahan</strong>, <strong>Khitanan</strong>,{" "}
                  <strong>Ulang Tahun</strong>, hingga acara custom. Sudah dilengkapi panel kelola
                  nama tamu mandiri, kirim WhatsApp sekali klik, RSVP real-time, serta scanner QR
                  Code untuk penerima tamu di hari-H.
                </p>

                {/* Primary & Secondary Commercial CTAs */}
                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                  <Link
                    href="/katalog"
                    className="px-6 py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    Lihat Katalog Tema
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <a
                    href={WA_ORDER_LINK}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-900 font-semibold text-sm border border-slate-300 inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    Konsultasi via WhatsApp
                  </a>
                </div>

                {/* Quick Utility Link for Existing Clients */}
                <div className="pt-1">
                  <Link
                    href="/cek-undangan"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-primary transition-colors"
                  >
                    Sudah memesan? Kelola daftar tamu &amp; cek status undangan
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {/* Concrete Grounded Trust Strip */}
                <div className="pt-6 border-t border-slate-200/80 grid grid-cols-3 gap-4 max-w-lg">
                  <div>
                    <p className="text-lg sm:text-xl font-extrabold text-slate-950 font-accent">
                      1×24 Jam
                    </p>
                    <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                      Pengerjaan cepat
                    </p>
                  </div>
                  <div>
                    <p className="text-lg sm:text-xl font-extrabold text-slate-950 font-accent">
                      25+ Tema
                    </p>
                    <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                      Siap pilih &amp; custom
                    </p>
                  </div>
                  <div>
                    <p className="text-lg sm:text-xl font-extrabold text-slate-950 font-accent">
                      Gratis Revisi
                    </p>
                    <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                      Fleksibel ubah data
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Product Showcase (Real Theme Previews, LCP Priority Image) */}
              <div className="lg:col-span-6">
                <div className="bg-slate-50 border border-slate-200/80 rounded-3xl p-4 sm:p-6">
                  <div className="grid grid-cols-12 gap-3 sm:gap-4 items-end">
                    {/* Primary Featured Preview (LCP Element) */}
                    <Link
                      href="/wedding-11"
                      className="col-span-7 group block bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm"
                    >
                      <div className="relative aspect-[3/4] bg-slate-100">
                        <Image
                          src="/wedding11-thumb.jpg"
                          alt="Contoh tampilan undangan pernikahan Wedding 11 Azure Mist Botanical Parallax Bintarti"
                          fill
                          priority
                          fetchPriority="high"
                          quality={75}
                          sizes="(max-width: 768px) 58vw, 340px"
                          className="object-cover object-top group-hover:scale-[1.02] transition-transform duration-500"
                        />
                        <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-slate-900 text-white text-[10px] font-extrabold uppercase tracking-wider shadow-xs">
                          Baru
                        </span>
                      </div>
                      <div className="px-3.5 py-2.5 flex items-center justify-between bg-white border-t border-slate-100">
                        <div>
                          <p className="text-xs font-bold text-slate-900">Wedding 11</p>
                          <p className="text-[10px] text-slate-500">Azure Mist Parallax</p>
                        </div>
                        <span className="text-[11px] font-semibold text-slate-700 group-hover:text-primary inline-flex items-center gap-0.5">
                          Demo <ArrowUpRight className="w-3 h-3" />
                        </span>
                      </div>
                    </Link>

                    {/* Secondary Stacked Previews */}
                    <div className="col-span-5 space-y-3 sm:space-y-4">
                      <Link
                        href="/wedding-10"
                        className="group block bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm"
                      >
                        <div className="relative aspect-[4/3] bg-slate-100">
                          <Image
                            src="/wedding10-thumb.jpg"
                            alt="Contoh tampilan undangan pernikahan Wedding 10 Zen Royal Bintarti"
                            fill
                            quality={70}
                            sizes="(max-width: 768px) 38vw, 220px"
                            className="object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
                          />
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-slate-900 text-white text-[9px] font-extrabold uppercase tracking-wider shadow-xs">
                            Baru
                          </span>
                        </div>
                        <div className="px-3 py-2 flex items-center justify-between bg-white border-t border-slate-100">
                          <span className="text-[11px] font-bold text-slate-900 truncate">
                            Wedding 10
                          </span>
                          <ArrowUpRight className="w-3 h-3 text-slate-500 group-hover:text-primary shrink-0" />
                        </div>
                      </Link>

                      <Link
                        href="/wedding-9"
                        className="group block bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm"
                      >
                        <div className="relative aspect-[4/3] bg-slate-100">
                          <Image
                            src="/wedding9-thumb.jpg"
                            alt="Contoh tampilan undangan pernikahan Wedding 9 Sunny Meadow Bintarti"
                            fill
                            quality={75}
                            sizes="(max-width: 768px) 38vw, 220px"
                            className="object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
                          />
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-slate-900 text-white text-[9px] font-extrabold uppercase tracking-wider shadow-xs">
                            Baru
                          </span>
                        </div>
                        <div className="px-3 py-2 flex items-center justify-between bg-white border-t border-slate-100">
                          <span className="text-[11px] font-bold text-slate-900 truncate">
                            Wedding 9
                          </span>
                          <ArrowUpRight className="w-3 h-3 text-slate-500 group-hover:text-primary shrink-0" />
                        </div>
                      </Link>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200/70 flex items-center justify-between text-[11px] text-slate-500">
                    <span>Klik kartu untuk mencoba demo live</span>
                    <span className="font-semibold text-slate-700">Responsif HP &amp; Laptop</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. INTERACTIVE THEME SHOWCASE */}
        <section id="katalog" className="py-16 sm:py-20 bg-slate-50/70 border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-10">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500 mb-2">
                Koleksi Desain
              </p>
              <h2 className="font-heading text-3xl sm:text-4xl font-semibold text-slate-950 tracking-tight">
                Pilih tema sesuai karakter acara Anda
              </h2>
              <p className="text-sm sm:text-base text-slate-600 mt-2.5 leading-relaxed">
                Setiap desain bisa langsung dicoba sebelum memesan. Tersedia untuk Pernikahan,
                Khitanan, Ulang Tahun, Aqiqah, hingga permintaan desain custom.
              </p>
            </div>

            <ThemeShowcase
              weddingThemes={weddingThemes}
              khitanThemes={khitanThemes}
              birthdayThemes={birthdayThemes}
            />
          </div>
        </section>

        {/* 3. CORE FEATURES SECTION */}
        <section id="fitur" className="scroll-mt-24 py-16 sm:py-20 bg-white border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-12">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500 mb-2">
                Bukan Sekadar Tautan Undangan
              </p>
              <h2 className="font-heading text-3xl sm:text-4xl font-semibold text-slate-950 tracking-tight">
                Fitur lengkap dari sebar undangan hingga check-in tamu
              </h2>
              <p className="text-sm sm:text-base text-slate-600 mt-2.5 leading-relaxed">
                Seluruh alat yang Anda butuhkan untuk mengatur tamu dengan rapi, tanpa perlu instal
                aplikasi tambahan.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-slate-200/80 border border-slate-200/80 rounded-2xl overflow-hidden">
              {features.map((feat) => {
                const IconComp = feat.icon;
                return (
                  <div key={feat.title} className="bg-white p-6 sm:p-7 flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center">
                        <IconComp className="w-5 h-5" />
                      </div>
                      {feat.tag && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-bold uppercase tracking-wider">
                          {feat.tag}
                        </span>
                      )}
                    </div>
                    <h3 className="font-sans text-base font-bold text-slate-900 mt-1">
                      {feat.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{feat.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. PACKAGES COMPARISON (REGULAR vs PRO) */}
        <section id="paket" className="scroll-mt-24 py-16 sm:py-20 bg-slate-50/70 border-b border-slate-200/80">
          <div className="max-w-5xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-12">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500 mb-2">
                Pilihan Paket
              </p>
              <h2 className="font-heading text-3xl sm:text-4xl font-semibold text-slate-950 tracking-tight">
                Sesuaikan dengan kebutuhan acara Anda
              </h2>
              <p className="text-sm sm:text-base text-slate-600 mt-2.5 leading-relaxed">
                Kedua paket sudah mendapatkan desain penuh, panel kelola tamu mandiri, dan bebas
                revisi data. Upgrade ke PRO jika ingin sistem buku tamu QR Code di lokasi acara.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {/* Regular Package */}
              <div className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-8 flex flex-col justify-between">
                <div>
                  <span className="inline-block px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-[11px] font-bold uppercase tracking-wider">
                    Paket Regular
                  </span>
                  <h3 className="font-heading text-2xl sm:text-3xl font-semibold text-slate-950 mt-4">
                    Undangan Digital Lengkap
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                    Ideal untuk acara keluarga, syukuran, dan resepsi yang fokus pada penyebaran
                    undangan rapi lewat WhatsApp.
                  </p>

                  <ul className="mt-6 pt-6 border-t border-slate-100 space-y-3 text-xs sm:text-sm text-slate-700">
                    {regularPackageFeatures.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-slate-900 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row gap-2.5">
                  <Link
                    href="/formulir"
                    className="flex-1 py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs sm:text-sm text-center transition-colors"
                  >
                    Pesan via Formulir
                  </Link>
                  <a
                    href={WA_ORDER_LINK}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-3 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-xs sm:text-sm text-center transition-colors"
                  >
                    Tanya via WA
                  </a>
                </div>
              </div>

              {/* PRO Package */}
              <div className="bg-slate-950 text-white rounded-3xl border border-slate-800 p-7 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-block px-2.5 py-1 rounded-md bg-white/10 text-white text-[11px] font-bold uppercase tracking-wider">
                      Paket PRO
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-400">
                      Direkomendasikan untuk Resepsi
                    </span>
                  </div>
                  <h3 className="font-heading text-2xl sm:text-3xl font-semibold text-white mt-4">
                    Undangan + Buku Tamu QR Code
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
                    Solusi profesional untuk mencatat kehadiran tamu secara digital di pintu masuk
                    dengan kamera HP penerima tamu.
                  </p>

                  <ul className="mt-6 pt-6 border-t border-white/10 space-y-3 text-xs sm:text-sm text-slate-200">
                    {proPackageFeatures.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row gap-2.5">
                  <a
                    href={WA_PRO_LINK}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-3 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-950 font-semibold text-xs sm:text-sm text-center transition-colors"
                  >
                    Pesan Paket PRO via WA
                  </a>
                  <Link
                    href="/formulir"
                    className="flex-1 py-3 px-4 rounded-xl border border-white/20 hover:bg-white/10 text-white font-semibold text-xs sm:text-sm text-center transition-colors"
                  >
                    Isi Formulir
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. HOW TO ORDER (4 STEPS) */}
        <section id="cara-pesan" className="scroll-mt-24 py-16 sm:py-20 bg-white border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-12">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500 mb-2">
                Alur Pemesanan
              </p>
              <h2 className="font-heading text-3xl sm:text-4xl font-semibold text-slate-950 tracking-tight">
                Empat langkah mudah hingga siap sebar
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {orderSteps.map((s) => (
                <div
                  key={s.step}
                  className="border-t-2 border-slate-900 pt-5 flex flex-col gap-2"
                >
                  <span className="font-mono text-xs font-bold text-slate-400">{s.step}</span>
                  <h3 className="font-sans text-base font-bold text-slate-900">{s.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. TESTIMONIALS */}
        <section
          id="testimoni"
          className="py-16 sm:py-20 bg-slate-50/70 border-b border-slate-200/80"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-12">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500 mb-2">
                Ulasan Klien
              </p>
              <h2 className="font-heading text-3xl sm:text-4xl font-semibold text-slate-950 tracking-tight">
                Dipercaya untuk berbagai momen penting
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {testimonials.map((testi) => (
                <figure
                  key={testi.id}
                  className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6"
                >
                  <div className="space-y-4">
                    <div className="flex items-center gap-0.5 text-amber-500" aria-label="Rating 5 dari 5">
                      {Array.from({ length: testi.rating }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-500" />
                      ))}
                    </div>
                    <blockquote className="text-sm text-slate-700 leading-relaxed">
                      &ldquo;{testi.quote}&rdquo;
                    </blockquote>
                  </div>

                  <figcaption className="flex items-center justify-between gap-3 pt-4 border-t border-slate-100">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {testi.initials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{testi.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{testi.role}</p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold shrink-0">
                      {testi.event}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* 7. FAQ SECTION */}
        <section id="faq" className="scroll-mt-24 py-16 sm:py-20 bg-white">
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <div className="mb-10">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500 mb-2">
                Pertanyaan Umum
              </p>
              <h2 className="font-heading text-3xl sm:text-4xl font-semibold text-slate-950 tracking-tight">
                Hal yang sering ditanyakan
              </h2>
            </div>

            <FaqAccordion faqs={faqs} />
          </div>
        </section>

        {/* 8. CLOSING COMMERCIAL CTA */}
        <section className="py-16 sm:py-20 px-4 sm:px-6 bg-white">
          <div className="max-w-6xl mx-auto rounded-3xl bg-slate-950 text-white px-6 py-12 sm:px-12 sm:py-16">
            <div className="max-w-2xl mx-auto text-center space-y-6">
              <h2 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight leading-tight">
                Siapkan undangan digital Anda hari ini
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Konsultasikan tema pilihan Anda bersama tim kami atau langsung isi formulir data
                acara agar segera diproses.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <a
                  href={WA_ORDER_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-white hover:bg-slate-100 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-600" />
                  Hubungi Admin via WhatsApp
                </a>
                <Link
                  href="/formulir"
                  className="w-full sm:w-auto px-7 py-3.5 rounded-xl border border-white/25 hover:bg-white/10 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
                >
                  Isi Formulir Pesanan
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="pt-6 border-t border-white/10 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-300" /> Pengerjaan 1×24 Jam
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-300" /> Bebas Revisi Data
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-slate-300" /> Optimal di Semua HP
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-slate-50 border-t border-slate-200 text-slate-600 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg overflow-hidden border border-slate-200 bg-white p-0.5 flex items-center justify-center">
                <Image
                  src="/logo.png"
                  alt="Logo Bintarti"
                  width={32}
                  height={32}
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="text-base font-extrabold text-slate-950 font-accent">Bintarti</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-sm">
              Layanan pembuatan undangan digital modern dengan panel kelola tamu mandiri dan sistem
              buku tamu QR Code untuk acara Pernikahan, Khitanan, Ulang Tahun, dan Aqiqah.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="font-sans text-xs font-bold uppercase tracking-wider text-slate-900">
              Navigasi
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                <Link href="/katalog" className="hover:text-slate-950 transition-colors">
                  Katalog Tema
                </Link>
              </li>
              <li>
                <Link href="/formulir" className="hover:text-slate-950 transition-colors">
                  Formulir Pesanan
                </Link>
              </li>
              <li>
                <Link href="/cek-undangan" className="hover:text-slate-950 transition-colors">
                  Cek &amp; Kelola Undangan
                </Link>
              </li>
              <li>
                <a href="#paket" className="hover:text-slate-950 transition-colors">
                  Paket Regular &amp; PRO
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-slate-950 transition-colors">
                  FAQ
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="font-sans text-xs font-bold uppercase tracking-wider text-slate-900">
              Kontak &amp; Layanan
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm">
              <li>
                WhatsApp:{" "}
                <a
                  href={WA_ORDER_LINK}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-slate-900 hover:text-primary"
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

        <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-10 pt-6 border-t border-slate-200 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>&copy; {new Date().getFullYear()} Bintarti Undangan Digital. All rights reserved.</span>
          <span>Dirancang cepat dan nyaman diakses di seluruh perangkat.</span>
        </div>
      </footer>

      {/* Subtle Floating WhatsApp Button (No AI-slop ping animation) */}
      <a
        href={WA_ORDER_LINK}
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-5 right-5 z-40 h-12 px-4 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center gap-2 shadow-lg transition-colors"
        aria-label="Hubungi Bintarti melalui WhatsApp"
      >
        <MessageCircle className="w-5 h-5" />
        <span className="hidden sm:inline">Chat Admin</span>
      </a>
    </div>
  );
}
