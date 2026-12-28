import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { ArrowLeft, ArrowUpRight, Clock, HelpCircle, MessageCircle, ShieldCheck, Smartphone } from "lucide-react";
import { templates } from "../../data/katalog";
import { katalogFaqs, WA_ORDER_LINK } from "../../data/landing";
import MobileNavMenu from "../components/MobileNavMenu";
import FaqAccordion from "../components/FaqAccordion";
import KatalogClient from "./KatalogClient";
import "../synthai-landing.css";

export const metadata: Metadata = {
  title: "Katalog Tema Undangan Digital — Bintarti",
  description:
    "Jelajahi 28+ pilihan tema undangan digital untuk Pernikahan, Khitanan, Ulang Tahun, dan Aqiqah. Lihat demo langsung dan pesan dengan mudah di Bintarti.",
  keywords: [
    "katalog undangan digital",
    "tema undangan pernikahan",
    "tema undangan khitanan",
    "tema undangan ulang tahun",
    "demo undangan online bintarti",
  ],
  alternates: {
    canonical: "https://bintarti.store/katalog",
    types: {
      "text/markdown": "https://bintarti.store/llms.txt",
    },
  },
  openGraph: {
    title: "Katalog Tema Undangan Digital — Bintarti",
    description:
      "Pilih dari 28+ desain undangan digital modern untuk Pernikahan, Khitanan, dan Ulang Tahun. Bisa coba demo live sebelum memesan.",
    url: "https://bintarti.store/katalog",
    siteName: "Bintarti Undangan Digital",
    locale: "id_ID",
    type: "website",
    images: [
      {
        url: "https://bintarti.store/logo.png",
        width: 512,
        height: 512,
        alt: "Katalog Tema Undangan Digital Bintarti",
      },
    ],
  },
};

const mobileLinks = [
  { href: "/", label: "Beranda" },
  { href: "/formulir", label: "Formulir Pesanan" },
  { href: "/cek-undangan", label: "Cek & Kelola Undangan" },
  { href: "/#paket", label: "Paket Regular & PRO" },
];

export default function KatalogPage() {
  const readyTemplates = templates.filter((t) => t.category !== "Aqiqah");
  const readyCount = readyTemplates.length;
  const weddingCount = templates.filter((t) => t.category === "Wedding").length;
  const khitanCount = templates.filter((t) => t.category === "Khitan").length;
  const birthdayCount = templates.filter((t) => t.category === "Birthday").length;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": "https://bintarti.store/katalog#collection",
        name: "Katalog Tema Undangan Digital Bintarti",
        url: "https://bintarti.store/katalog",
        inLanguage: "id-ID",
        description:
          "Koleksi lengkap 28+ tema undangan digital modern untuk Pernikahan (termasuk seri sinematik Wedding 9–12), Khitanan, Ulang Tahun, Aqiqah, dan Custom siap coba demo live.",
        isPartOf: { "@id": "https://bintarti.store/#website" },
        about: { "@id": "https://bintarti.store/#organization" },
        speakable: {
          "@type": "SpeakableSpecification",
          cssSelector: [".aeo-speakable"],
        },
        mainEntity: {
          "@type": "ItemList",
          name: "Daftar Tema Undangan Digital Bintarti",
          numberOfItems: readyTemplates.length,
          itemListElement: readyTemplates.map((tpl, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            item: {
              "@type": "CreativeWork",
              name: `${tpl.name} (${tpl.category})`,
              description: tpl.description,
              genre: tpl.category,
              ...(tpl.previewImage
                ? { image: `https://bintarti.store${tpl.previewImage}` }
                : {}),
              url: tpl.demoUrl
                ? `https://bintarti.store${tpl.demoUrl}`
                : `https://bintarti.store/katalog?kategori=${encodeURIComponent(tpl.category)}`,
            },
          })),
        },
      },
      {
        "@type": "BreadcrumbList",
        "@id": "https://bintarti.store/katalog#breadcrumb",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Beranda",
            item: "https://bintarti.store",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Katalog Tema",
            item: "https://bintarti.store/katalog",
          },
        ],
      },
      {
        "@type": "FAQPage",
        "@id": "https://bintarti.store/katalog#faq",
        mainEntity: katalogFaqs.map((f) => ({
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
    <div className="synthai-landing min-h-screen bg-[#F5F5F5] text-[#171717] antialiased overflow-x-clip flex flex-col selection:bg-black selection:text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Floating Glass Pill Navbar — Identical to Bintarti Landing Page */}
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
              <span className="text-[15px] font-semibold tracking-tight text-slate-950 leading-none">
                Bintarti
              </span>
              <span className="text-[10px] text-slate-500 font-medium mt-0.5">
                Undangan Digital
              </span>
            </div>
          </Link>

          <nav
            aria-label="Navigasi katalog"
            className="hidden md:flex items-center gap-1 lg:gap-1.5 text-xs font-medium text-slate-600"
          >
            <Link
              href="/"
              className="px-3 py-1.5 rounded-full hover:bg-slate-100/90 hover:text-slate-950 transition-colors inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Beranda
            </Link>
            <Link
              href="/katalog"
              aria-current="page"
              className="px-3 py-1.5 rounded-full bg-slate-900/6 text-slate-950 font-semibold transition-colors"
            >
              Katalog
            </Link>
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
            <Link
              href="/#paket"
              className="px-3 py-1.5 rounded-full hover:bg-slate-100/90 hover:text-slate-950 transition-colors"
            >
              Paket
            </Link>
          </nav>

          <div className="hidden md:flex items-center gap-2 shrink-0">
            <a
              href={WA_ORDER_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs shadow-xs transition-colors"
            >
              Konsultasi WA
            </a>
          </div>

          <MobileNavMenu
            links={mobileLinks}
            ctaHref={WA_ORDER_LINK}
            ctaLabel="Konsultasi via WhatsApp"
          />
        </div>
      </header>

      {/* SynthAI Outer Bento Frame: p-2.5 sm:p-3 canvas with 12px card rhythm */}
      <div className="p-2.5 sm:p-3 space-y-3 flex-1 flex flex-col">
        <main id="main-content" className="flex-1 space-y-3">
          {/* 1. HERO BENTO CARD — Pastel Iridescent Surface matching Landing Page */}
          <section className="synthai-hero-surface rounded-xl pt-24 pb-8 sm:pt-28 sm:pb-12 px-4 sm:px-8">
            <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-2xl space-y-3">
                <p className="text-xs sm:text-sm font-medium uppercase tracking-[0.14em] text-[#171717]">
                  Koleksi Desain &bull; {readyCount} Tema Siap Pakai
                </p>
                <h1 className="aeo-speakable text-3xl sm:text-4xl lg:text-[48px] font-medium tracking-[-0.03em] text-[#171717] leading-[1.08]">
                  Katalog Tema Undangan Digital
                </h1>
                <p className="aeo-speakable text-sm sm:text-base text-[#737373] leading-relaxed">
                  Coba pratinjau langsung tiap desain sebelum memesan. Klik{" "}
                  <span className="font-medium text-[#171717]">Pesan</span> pada tema pilihan Anda
                  untuk langsung mengisi formulir dengan tema otomatis terpilih.
                </p>
              </div>

              {/* Subtle Pastel Collection Chips */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <span className="px-3.5 py-2 rounded-full bg-white/85 backdrop-blur-md border border-black/6 text-xs font-medium text-[#171717] inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#EBEBFC] ring-1 ring-black/15" />
                  {weddingCount} Pernikahan
                </span>
                <span className="px-3.5 py-2 rounded-full bg-white/85 backdrop-blur-md border border-black/6 text-xs font-medium text-[#171717] inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#EDF4EA] ring-1 ring-black/15" />
                  {khitanCount} Khitanan
                </span>
                <span className="px-3.5 py-2 rounded-full bg-white/85 backdrop-blur-md border border-black/6 text-xs font-medium text-[#171717] inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#F7EFF7] ring-1 ring-black/15" />
                  {birthdayCount} Ulang Tahun
                </span>
              </div>
            </div>
          </section>

          {/* 2. INTERACTIVE FILTER & CATALOG GRID BENTO CARD */}
          <section className="bg-white rounded-xl px-4 sm:px-8 py-8 sm:py-12">
            <div className="max-w-7xl mx-auto">
              <KatalogClient templates={templates} />
            </div>
          </section>

          {/* 2B. AEO CATALOG GUIDE & FAQ BENTO CARD */}
          <section id="panduan-katalog" className="bg-white rounded-xl px-4 sm:px-8 py-12 sm:py-16">
            <div className="max-w-7xl mx-auto space-y-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                <div className="lg:col-span-5 space-y-5">
                  <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium uppercase tracking-[0.12em] text-[#171717]">
                    <HelpCircle className="w-4 h-4 shrink-0" />
                    <span>Panduan Katalog</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl lg:text-[38px] font-medium tracking-[-0.03em] text-[#171717] leading-[1.12]">
                    Ringkasan koleksi &amp; pertanyaan seputar tema
                  </h2>
                  <p className="text-sm sm:text-base text-[#737373] leading-relaxed">
                    Setiap kategori didesain responsif untuk iPhone dan Android, mendukung musik
                    latar, Google Maps, amplop digital, serta opsi buku tamu QR Code (Paket PRO).
                  </p>

                  <dl className="grid grid-cols-2 gap-3 pt-1">
                    <div className="rounded-xl bg-[#EBEBFC]/60 p-3.5">
                      <dt className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#525252]">
                        Pernikahan
                      </dt>
                      <dd className="text-sm font-medium text-[#171717] mt-1">
                        {weddingCount} tema (termasuk seri sinematik 9–12)
                      </dd>
                    </div>
                    <div className="rounded-xl bg-[#EDF4EA]/80 p-3.5">
                      <dt className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#525252]">
                        Khitanan
                      </dt>
                      <dd className="text-sm font-medium text-[#171717] mt-1">
                        {khitanCount} tema modern, islami, adat &amp; custom
                      </dd>
                    </div>
                    <div className="rounded-xl bg-[#F7EFF7]/80 p-3.5">
                      <dt className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#525252]">
                        Ulang Tahun
                      </dt>
                      <dd className="text-sm font-medium text-[#171717] mt-1">
                        {birthdayCount} tema anak, 3D, otonan &amp; custom
                      </dd>
                    </div>
                    <div className="rounded-xl bg-[#FAFAFA] border border-neutral-200/80 p-3.5">
                      <dt className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#525252]">
                        Pengerjaan
                      </dt>
                      <dd className="text-sm font-medium text-[#171717] mt-1">
                        1×24 jam, gratis revisi &amp; aktif 3 bulan
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="lg:col-span-7">
                  <FaqAccordion faqs={katalogFaqs} />
                </div>
              </div>
            </div>
          </section>
        </main>

        {/* 3. SYNTHAI DARK BLACK FOOTER FRAME WITH NESTED PASTEL CTA (Matches Landing Page) */}
        <footer className="bg-black rounded-[22px] p-3 text-neutral-400">
          {/* Nested Pastel Iridescent Custom Request CTA */}
          <section className="synthai-cta-surface rounded-2xl px-5 sm:px-10 py-12 sm:py-16 text-center">
            <div className="max-w-2xl mx-auto space-y-5">
              <p className="text-xs sm:text-sm font-medium uppercase tracking-[0.14em] text-[#171717]">
                Butuh Konsep Khusus?
              </p>
              <h2 className="text-2xl sm:text-4xl lg:text-[42px] font-medium tracking-[-0.03em] text-[#171717] leading-[1.12]">
                Bisa Request Desain Custom Sesuai Tema Acara Anda
              </h2>
              <p className="text-sm sm:text-base text-[#525252] leading-relaxed">
                Ingin menyesuaikan palet warna, ornamen adat, atau susunan sesi undangan?
                Diskusikan langsung kebutuhan Anda bersama tim kami.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <a
                  href="https://wa.me/6285158573677?text=Halo%20Admin%20Bintarti,%20saya%20ingin%20konsultasi%20desain%20undangan%20custom"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto px-6 py-3.5 rounded-lg bg-black hover:bg-[#404040] text-white font-medium text-xs sm:text-sm uppercase tracking-[0.06em] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Konsultasi via WA
                </a>
                <Link
                  href="/formulir"
                  className="w-full sm:w-auto px-6 py-3.5 rounded-lg bg-white hover:bg-[#F5F5F5] border border-[#171717] text-[#171717] font-medium text-xs sm:text-sm uppercase tracking-[0.06em] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  Isi Formulir Pesanan
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="pt-5 border-t border-black/8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-[#737373]">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#171717]" /> Pengerjaan 1×24 Jam
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#171717]" /> Bebas Revisi Data
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-[#171717]" /> Optimal di Semua HP
                </span>
              </div>
            </div>
          </section>

          {/* Dark Footer Body — Identical to Landing Page */}
          <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-12 pb-6">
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
                <p className="text-sm text-neutral-400 leading-relaxed max-w-sm">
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
                    <Link href="/" className="hover:text-white transition-colors">
                      Beranda Utama
                    </Link>
                  </li>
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
                      className="font-medium text-white hover:underline"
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

            <div className="mt-10 pt-6 pb-8 sm:pb-4 sm:pr-36 border-t border-white/10 text-xs text-neutral-500 flex flex-col sm:flex-row items-center justify-between gap-3">
              <span>
                &copy; {new Date().getFullYear()} Bintarti Undangan Digital. All rights reserved.
              </span>
              <span>Dirancang cepat dan nyaman diakses di seluruh perangkat.</span>
            </div>
          </div>
        </footer>
      </div>

      {/* Subtle Floating WhatsApp Button — Matching Landing Page */}
      <a
        href={WA_ORDER_LINK}
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-5 right-5 z-40 h-12 px-4 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs flex items-center gap-2 shadow-lg transition-colors"
        aria-label="Hubungi Bintarti melalui WhatsApp"
      >
        <MessageCircle className="w-5 h-5" />
        <span className="hidden sm:inline">Chat Admin</span>
      </a>
    </div>
  );
}
