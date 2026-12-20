import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { templates } from "../../data/katalog";
import { WA_ORDER_LINK } from "../../data/landing";
import MobileNavMenu from "../components/MobileNavMenu";
import KatalogClient from "./KatalogClient";

export const metadata: Metadata = {
  title: "Katalog Tema Undangan Digital — Bintarti",
  description:
    "Jelajahi 25+ pilihan tema undangan digital untuk Pernikahan, Khitanan, Ulang Tahun, dan Aqiqah. Lihat demo langsung dan pesan dengan mudah di Bintarti.",
  keywords: [
    "katalog undangan digital",
    "tema undangan pernikahan",
    "tema undangan khitanan",
    "tema undangan ulang tahun",
    "demo undangan online bintarti",
  ],
  alternates: {
    canonical: "https://bintarti.store/katalog",
  },
  openGraph: {
    title: "Katalog Tema Undangan Digital — Bintarti",
    description:
      "Pilih dari 25+ desain undangan digital modern untuk Pernikahan, Khitanan, dan Ulang Tahun. Bisa coba demo live sebelum memesan.",
    url: "https://bintarti.store/katalog",
    siteName: "Bintarti Undangan Digital",
    locale: "id_ID",
    type: "website",
  },
};

const mobileLinks = [
  { href: "/", label: "Beranda" },
  { href: "/formulir", label: "Formulir Pesanan" },
  { href: "/cek-undangan", label: "Cek & Kelola Undangan" },
  { href: "/#paket", label: "Paket Regular & PRO" },
];

export default function KatalogPage() {
  const readyCount = templates.filter((t) => t.category !== "Aqiqah").length;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Katalog Tema Undangan Digital Bintarti",
    url: "https://bintarti.store/katalog",
    description:
      "Koleksi desain undangan digital modern untuk Pernikahan, Khitanan, Ulang Tahun, dan Aqiqah.",
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-slate-900 selection:text-white flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Sticky Header — matching Landing Page */}
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-sm border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl overflow-hidden border border-slate-200 flex items-center justify-center bg-white p-0.5">
              <Image
                src="/logo.png"
                alt="Bintarti"
                width={36}
                height={36}
                className="w-full h-full object-contain"
                priority
              />
            </div>
            <div className="leading-tight">
              <span className="text-base font-extrabold text-slate-950 font-accent block">
                Bintarti
              </span>
              <span className="text-[10px] font-semibold text-slate-500 block">
                Undangan Digital
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <Link
              href="/"
              className="hover:text-slate-950 transition-colors inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Beranda
            </Link>
            <Link href="/formulir" className="hover:text-slate-950 transition-colors">
              Formulir Pesanan
            </Link>
            <Link href="/cek-undangan" className="hover:text-slate-950 transition-colors">
              Cek Undangan
            </Link>
            <Link href="/#paket" className="hover:text-slate-950 transition-colors">
              Paket
            </Link>
          </nav>

          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <a
              href={WA_ORDER_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors"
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

      {/* Main Content */}
      <main id="main-content" className="flex-1">
        {/* Compact Clean Hero */}
        <section className="py-10 sm:py-14 bg-slate-50/70 border-b border-slate-200/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Koleksi Desain • {readyCount} Tema Siap Pakai
              </p>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-950 tracking-tight mt-2 font-accent">
                Katalog Tema Undangan Digital
              </h1>
              <p className="text-sm sm:text-base text-slate-600 mt-2.5 leading-relaxed">
                Coba pratinjau langsung tiap desain sebelum memesan. Klik{" "}
                <strong className="text-slate-900">Pesan</strong> pada tema pilihan Anda untuk
                langsung mengisi formulir dengan tema otomatis terpilih.
              </p>
            </div>
          </div>
        </section>

        {/* Interactive Filter & Grid */}
        <section className="py-8 sm:py-12 max-w-7xl mx-auto px-4 sm:px-6">
          <KatalogClient templates={templates} />
        </section>
      </main>

      {/* Footer — matching Landing Page */}
      <footer className="bg-slate-50 border-t border-slate-200 py-12 text-slate-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg overflow-hidden border border-slate-200 bg-white p-0.5 flex items-center justify-center">
                <Image
                  src="/logo.png"
                  alt="Bintarti"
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
                <Link href="/" className="hover:text-slate-950 transition-colors">
                  Beranda Utama
                </Link>
              </li>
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
          <span>
            &copy; {new Date().getFullYear()} Bintarti Undangan Digital. All rights reserved.
          </span>
          <span>Dirancang cepat dan nyaman diakses di seluruh perangkat.</span>
        </div>
      </footer>

      {/* Subtle Floating WhatsApp Button */}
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
