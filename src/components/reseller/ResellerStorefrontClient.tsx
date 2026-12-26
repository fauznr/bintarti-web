"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Check,
  ChevronDown,
  ExternalLink,
  FileText,
  Menu,
  MessageCircle,
  Search,
  Sparkles,
  Store,
  X,
  ArrowRight,
  Clock,
  Smartphone,
  QrCode,
  HeartHandshake,
  Star,
  Quote,
} from "lucide-react";
import { templates, type Template } from "@/data/katalog";
import type { ResellerStorefront } from "@/utils/branding";
import {
  DEFAULT_STOREFRONT_FAQS,
  DEFAULT_STOREFRONT_PRO_FEATURES,
  DEFAULT_STOREFRONT_REGULAR_FEATURES,
  type LandingTheme,
} from "@/utils/storefront";
import { formatRupiah, getWhatsAppLink } from "@/components/admin/types";
import { rememberActiveBrand } from "@/components/BrandedLoader";

interface ResellerStorefrontClientProps {
  storefront: ResellerStorefront;
  overrideTheme?: LandingTheme;
  isPreviewMode?: boolean;
}

type CategoryFilter = "Semua" | "Wedding" | "Khitan" | "Birthday" | "Aqiqah";

const CATEGORY_TABS: { id: CategoryFilter; label: string }[] = [
  { id: "Semua", label: "Semua Tema" },
  { id: "Wedding", label: "Pernikahan" },
  { id: "Khitan", label: "Khitanan" },
  { id: "Birthday", label: "Ulang Tahun" },
  { id: "Aqiqah", label: "Aqiqah & Custom" },
];

function normalizeInstagramHref(raw: string): { label: string; href: string } | null {
  const val = (raw || "").trim();
  if (!val) return null;
  if (/^https?:\/\//i.test(val)) {
    const cleanHandle = val
      .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
      .replace(/\/.*$/, "")
      .trim();
    return {
      label: cleanHandle ? `@${cleanHandle}` : "Instagram",
      href: val,
    };
  }
  const handle = val.replace(/^@+/, "").replace(/\/.*$/, "").trim();
  if (!handle) return null;
  return {
    label: `@${handle}`,
    href: `https://instagram.com/${encodeURIComponent(handle)}`,
  };
}

interface ThemeTokens {
  pageBg: string;
  textPrimary: string;
  textMuted: string;
  navBg: string;
  navBorder: string;
  displayFont: string;
  heroSection: string;
  heroBadge: string;
  heroTitle: string;
  primaryBtn: string;
  secondaryBtn: string;
  sectionAltBg: string;
  cardBg: string;
  cardBorder: string;
  cardRadius: string;
  chipActive: string;
  chipIdle: string;
  proCardBg: string;
  proCardText: string;
  proBadge: string;
  accentText: string;
  accentSoftBg: string;
  footerBg: string;
  footerText: string;
  waFloatBg: string;
}

const THEME_TOKENS: Record<LandingTheme, ThemeTokens> = {
  minimalist: {
    pageBg: "bg-white text-slate-900",
    textPrimary: "text-slate-900",
    textMuted: "text-slate-500",
    navBg: "bg-white/90 backdrop-blur-md",
    navBorder: "border-slate-200/80",
    displayFont: "font-accent tracking-tight",
    heroSection: "bg-white",
    heroBadge: "bg-slate-100 text-slate-700 border border-slate-200",
    heroTitle: "text-slate-950",
    primaryBtn: "bg-slate-950 hover:bg-slate-800 text-white",
    secondaryBtn: "bg-white hover:bg-slate-50 text-slate-800 border border-slate-300",
    sectionAltBg: "bg-slate-50/80 border-y border-slate-200/70",
    cardBg: "bg-white",
    cardBorder: "border-slate-200/80",
    cardRadius: "rounded-2xl",
    chipActive: "bg-slate-950 text-white border-slate-950",
    chipIdle: "bg-white text-slate-600 border-slate-200 hover:border-slate-400",
    proCardBg: "bg-slate-950 border-slate-900",
    proCardText: "text-white",
    proBadge: "bg-white text-slate-950",
    accentText: "text-slate-900",
    accentSoftBg: "bg-slate-100 text-slate-800",
    footerBg: "bg-slate-950 border-t border-slate-900",
    footerText: "text-slate-300",
    waFloatBg: "bg-emerald-600 hover:bg-emerald-700 text-white",
  },
  luxury: {
    pageBg: "bg-[#FAF7F2] text-[#1C1917]",
    textPrimary: "text-[#1C1917]",
    textMuted: "text-[#6B6258]",
    navBg: "bg-[#FAF7F2]/92 backdrop-blur-md",
    navBorder: "border-[#E6DDD0]",
    displayFont: "font-[family-name:var(--font-cormorant-garamond)] tracking-normal",
    heroSection: "bg-[#FAF7F2]",
    heroBadge: "bg-[#F2EAE0] text-[#8A6234] border border-[#E2D3BE]",
    heroTitle: "text-[#1C1917]",
    primaryBtn: "bg-[#1C1917] hover:bg-[#2F2A26] text-[#FAF7F2]",
    secondaryBtn: "bg-transparent hover:bg-[#F2EAE0] text-[#1C1917] border border-[#C9B79C]",
    sectionAltBg: "bg-[#F4EEE5] border-y border-[#E6DDD0]",
    cardBg: "bg-white",
    cardBorder: "border-[#E6DDD0]",
    cardRadius: "rounded-xl",
    chipActive: "bg-[#1C1917] text-[#FAF7F2] border-[#1C1917]",
    chipIdle: "bg-white/80 text-[#574F46] border-[#DDD2C2] hover:border-[#A67C46]",
    proCardBg: "bg-[#1C1917] border-[#3B332C]",
    proCardText: "text-[#FAF7F2]",
    proBadge: "bg-[#C8A165] text-[#1C1917]",
    accentText: "text-[#9A7039]",
    accentSoftBg: "bg-[#F2EAE0] text-[#8A6234]",
    footerBg: "bg-[#181512] border-t border-[#2E2822]",
    footerText: "text-[#C9BFB2]",
    waFloatBg: "bg-[#1C1917] hover:bg-[#332D28] text-[#FAF7F2] border border-[#C8A165]/50",
  },
  friendly: {
    pageBg: "bg-[#F7FAF8] text-slate-900",
    textPrimary: "text-slate-900",
    textMuted: "text-slate-600",
    navBg: "bg-white/90 backdrop-blur-md",
    navBorder: "border-emerald-100",
    displayFont: "font-accent tracking-tight",
    heroSection: "bg-gradient-to-b from-emerald-50/70 via-[#F7FAF8] to-[#F7FAF8]",
    heroBadge: "bg-emerald-100/80 text-emerald-800 border border-emerald-200",
    heroTitle: "text-slate-900",
    primaryBtn: "bg-emerald-700 hover:bg-emerald-800 text-white",
    secondaryBtn: "bg-white hover:bg-emerald-50 text-emerald-900 border border-emerald-200",
    sectionAltBg: "bg-white border-y border-emerald-100",
    cardBg: "bg-white",
    cardBorder: "border-emerald-100",
    cardRadius: "rounded-3xl",
    chipActive: "bg-emerald-700 text-white border-emerald-700",
    chipIdle: "bg-white text-slate-600 border-emerald-200/80 hover:border-emerald-400",
    proCardBg: "bg-emerald-900 border-emerald-800",
    proCardText: "text-white",
    proBadge: "bg-amber-300 text-emerald-950",
    accentText: "text-emerald-700",
    accentSoftBg: "bg-emerald-50 text-emerald-800",
    footerBg: "bg-emerald-950 border-t border-emerald-900",
    footerText: "text-emerald-100/80",
    waFloatBg: "bg-emerald-600 hover:bg-emerald-700 text-white",
  },
};

export default function ResellerStorefrontClient({
  storefront,
  overrideTheme,
  isPreviewMode = false,
}: ResellerStorefrontClientProps) {
  const pathname = usePathname();
  const [clientPreviewTheme, setClientPreviewTheme] = useState<LandingTheme | undefined>(
    overrideTheme
  );

  useEffect(() => {
    if (overrideTheme || typeof window === "undefined") return;
    const raw = new URLSearchParams(window.location.search).get("previewTheme");
    if (raw === "minimalist" || raw === "luxury" || raw === "friendly") {
      setClientPreviewTheme(raw);
    }
  }, [overrideTheme]);

  const effectiveOverride = overrideTheme || clientPreviewTheme;
  const showPreviewBanner =
    isPreviewMode || Boolean(effectiveOverride && effectiveOverride !== storefront.landingTheme);
  const themeKey: LandingTheme = effectiveOverride || storefront.landingTheme || "minimalist";
  const t = THEME_TOKENS[themeKey];
  const isLuxury = themeKey === "luxury";

  const orderBasePath = pathname?.startsWith("/toko/")
    ? `/toko/${encodeURIComponent(storefront.slug)}/pesan`
    : "/pesan";

  const buildOrderFormHref = (opts?: { type?: string; theme?: string; pro?: boolean }) => {
    const sp = new URLSearchParams();
    if (opts?.type) sp.set("type", opts.type);
    if (opts?.theme) sp.set("theme", opts.theme);
    if (opts?.pro !== undefined) sp.set("pro", opts.pro ? "1" : "0");
    const qs = sp.toString();
    return qs ? `${orderBasePath}?${qs}` : orderBasePath;
  };

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>("Semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const cfg = storefront.storefrontConfig || {};
  const pricingCfg = cfg.pricing || {};
  const regularName = pricingCfg.regularName || "Paket Reguler";
  const regularStrikePrice =
    pricingCfg.regularStrikePrice && pricingCfg.regularStrikePrice > storefront.sellPriceRegular
      ? pricingCfg.regularStrikePrice
      : null;
  const regularDiscountPct = regularStrikePrice
    ? Math.round(((regularStrikePrice - storefront.sellPriceRegular) / regularStrikePrice) * 100)
    : 0;
  const regularDesc =
    pricingCfg.regularDesc ||
    "Cocok untuk kebutuhan undangan digital lengkap, rapi, dan siap dibagikan ke seluruh tamu.";
  const regularFeatures =
    pricingCfg.regularFeatures && pricingCfg.regularFeatures.length > 0
      ? pricingCfg.regularFeatures
      : DEFAULT_STOREFRONT_REGULAR_FEATURES;

  const proName = pricingCfg.proName || "Paket PRO";
  const proBadge = pricingCfg.proBadge || "Paling Diminati";
  const proStrikePrice =
    pricingCfg.proStrikePrice && pricingCfg.proStrikePrice > storefront.sellPricePro
      ? pricingCfg.proStrikePrice
      : null;
  const proDiscountPct = proStrikePrice
    ? Math.round(((proStrikePrice - storefront.sellPricePro) / proStrikePrice) * 100)
    : 0;
  const proDesc =
    pricingCfg.proDesc ||
    "Semua fitur Paket Reguler ditambah sistem buku tamu digital berbasis QR Code untuk kelancaran acara di lokasi.";
  const proFeatures =
    pricingCfg.proFeatures && pricingCfg.proFeatures.length > 0
      ? pricingCfg.proFeatures
      : DEFAULT_STOREFRONT_PRO_FEATURES;

  const testimonials = cfg.testimonials || [];
  const showTestimonials = cfg.showTestimonials !== false && testimonials.length > 0;
  const testimonialsTitle = cfg.testimonialsTitle || "Apa Kata Pelanggan Kami?";

  const faqs = cfg.faqs && cfg.faqs.length > 0 ? cfg.faqs : DEFAULT_STOREFRONT_FAQS;

  useEffect(() => {
    if (isPreviewMode) return;
    rememberActiveBrand({
      brandName: storefront.brandName,
      logoUrl: storefront.logoUrl,
      isWhiteLabel: true,
      slug: storefront.slug,
    });
  }, [isPreviewMode, storefront.brandName, storefront.logoUrl, storefront.slug]);

  const instagram = normalizeInstagramHref(storefront.instagram);

  const defaultHeadline = isLuxury
    ? `Undangan Digital Berkelas untuk Momen Istimewa Anda`
    : themeKey === "friendly"
    ? `Buat Undangan Digital Cantik & Praktis Tanpa Ribet`
    : `Undangan Digital Modern, Rapi, dan Siap Dibagikan`;

  const defaultSubheadline = `${storefront.brandName} membantu Anda menyiapkan undangan website untuk Pernikahan, Khitanan, Aqiqah, dan Ulang Tahun dengan tampilan rapi di semua perangkat serta layanan cepat via WhatsApp.`;

  const heroHeadline = storefront.headline || defaultHeadline;
  const heroSubheadline = storefront.subheadline || defaultSubheadline;

  const showcaseTemplates = useMemo(() => {
    const picks = [
      templates.find((x) => x.name === "Wedding 12"),
      templates.find((x) => x.name === "Wedding 11"),
      templates.find((x) => x.name === "Wedding 10"),
      templates.find((x) => x.name === "Khitan 1"),
    ].filter(Boolean) as Template[];
    return picks;
  }, []);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return templates.filter((item) => {
      const catMatch =
        selectedCategory === "Semua"
          ? true
          : selectedCategory === "Aqiqah"
          ? item.category === "Aqiqah" || item.category === "Custom"
          : item.category === selectedCategory;

      const queryMatch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);

      return catMatch && queryMatch;
    });
  }, [selectedCategory, searchQuery]);

  const buildOrderWaLink = (customMessage: string) => {
    if (!storefront.whatsapp) return "#harga";
    return getWhatsAppLink(storefront.whatsapp, customMessage);
  };

  const buildDemoHref = (demoUrl?: string) => {
    if (!demoUrl) return "";
    const slugSegment = demoUrl.replace(/^\/+/, "");
    return `/${encodeURIComponent(slugSegment)}?ref=${encodeURIComponent(storefront.slug)}`;
  };

  const generalWaHref = buildOrderWaLink(
    `Halo ${storefront.brandName}, saya tertarik membuat undangan digital. Boleh konsultasi pilihan tema dan paketnya?`
  );

  return (
    <div className={`min-h-screen flex flex-col font-sans ${t.pageBg}`}>
      {/* Preview Banner when opened with ?previewTheme=... */}
      {showPreviewBanner && (
        <div className="bg-slate-900 text-white text-[11px] font-semibold px-4 py-2 text-center">
          Mode Pratinjau Tema:{" "}
          <span className="uppercase tracking-wider font-extrabold text-amber-300">
            {themeKey}
          </span>{" "}
          — Pilih dan simpan tema di Portal Reseller agar tampil permanen untuk pelanggan Anda.
        </div>
      )}

      {/* STICKY NAVBAR */}
      <header className={`sticky top-0 z-40 border-b ${t.navBg} ${t.navBorder}`}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a href="#" className="flex items-center gap-2.5 min-w-0">
            {storefront.logoUrl ? (
              <img
                src={storefront.logoUrl}
                alt={storefront.brandName}
                className="h-8 w-auto max-w-[130px] object-contain shrink-0"
              />
            ) : (
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${t.accentSoftBg}`}
              >
                <Store className="w-4 h-4" />
              </div>
            )}
            <span
              className={`font-bold truncate ${
                isLuxury ? "text-xl " + t.displayFont : "text-base font-accent"
              } ${t.textPrimary}`}
            >
              {storefront.brandName}
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-xs font-semibold">
            <a href="#katalog" className={`${t.textMuted} hover:opacity-100 transition-opacity`}>
              Katalog Tema
            </a>
            <a href="#harga" className={`${t.textMuted} hover:opacity-100 transition-opacity`}>
              Daftar Harga
            </a>
            <a href="#cara-pesan" className={`${t.textMuted} hover:opacity-100 transition-opacity`}>
              Cara Pesan
            </a>
            {showTestimonials && (
              <a href="#testimoni" className={`${t.textMuted} hover:opacity-100 transition-opacity`}>
                Testimoni
              </a>
            )}
            <a href="#faq" className={`${t.textMuted} hover:opacity-100 transition-opacity`}>
              FAQ
            </a>
            <a
              href="/cek-undangan"
              className={`${t.textMuted} hover:opacity-100 transition-opacity`}
            >
              Cek Undangan
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {storefront.whatsapp && (
              <a
                href={generalWaHref}
                target="_blank"
                rel="noopener noreferrer"
                className={`hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold transition-colors ${
                  themeKey === "friendly" ? "rounded-full" : "rounded-xl"
                } ${t.primaryBtn}`}
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Pesan via WhatsApp
              </a>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className={`md:hidden p-2 rounded-xl border ${t.cardBorder} ${t.textPrimary}`}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className={`md:hidden border-t px-4 py-4 space-y-2 ${t.navBg} ${t.navBorder}`}>
            {[
              { href: "#katalog", label: "Katalog Tema" },
              { href: "#harga", label: "Daftar Harga" },
              { href: "#cara-pesan", label: "Cara Pesan" },
              ...(showTestimonials ? [{ href: "#testimoni", label: "Testimoni" }] : []),
              { href: "#faq", label: "Pertanyaan Umum" },
              { href: "/cek-undangan", label: "Cek & Kelola Undangan" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`block px-3 py-2 rounded-xl text-sm font-semibold ${t.textPrimary}`}
              >
                {item.label}
              </a>
            ))}
            {storefront.whatsapp && (
              <a
                href={generalWaHref}
                target="_blank"
                rel="noopener noreferrer"
                className={`mt-2 w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-xs font-bold rounded-xl ${t.primaryBtn}`}
              >
                <MessageCircle className="w-4 h-4" /> Konsultasi via WhatsApp
              </a>
            )}
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className={`py-14 sm:py-20 lg:py-24 ${t.heroSection}`}>
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            {isLuxury ? (
              /* Luxury Centered Editorial Hero */
              <div className="max-w-3xl mx-auto text-center">
                <span
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-semibold uppercase tracking-[0.18em] ${t.heroBadge}`}
                >
                  Undangan Digital • {storefront.brandName}
                </span>
                <h1
                  className={`mt-6 text-4xl sm:text-5xl lg:text-[58px] font-semibold leading-[1.08] ${t.displayFont} ${t.heroTitle}`}
                >
                  {heroHeadline}
                </h1>
                <p
                  className={`mt-5 text-sm sm:text-base leading-relaxed max-w-2xl mx-auto ${t.textMuted}`}
                >
                  {heroSubheadline}
                </p>
                <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
                  <a
                    href="#katalog"
                    className={`w-full sm:w-auto px-7 py-3.5 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors ${t.primaryBtn}`}
                  >
                    Jelajahi Katalog Tema <ArrowRight className="w-4 h-4" />
                  </a>
                  {storefront.whatsapp && (
                    <a
                      href={generalWaHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`w-full sm:w-auto px-7 py-3.5 rounded-xl text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors ${t.secondaryBtn}`}
                    >
                      <MessageCircle className="w-4 h-4" /> Hubungi Kami
                    </a>
                  )}
                </div>

                {/* Luxury 4-frame editorial preview strip */}
                <div className="mt-12 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                  {showcaseTemplates.map((tpl, idx) => (
                    <a
                      key={tpl.id}
                      href={tpl.demoUrl ? buildDemoHref(tpl.demoUrl) : "#katalog"}
                      target={tpl.demoUrl ? "_blank" : undefined}
                      rel={tpl.demoUrl ? "noopener noreferrer" : undefined}
                      className="group relative aspect-[3/4] rounded-t-full rounded-b-xl overflow-hidden border border-[#E2D6C5] bg-white shadow-xs"
                    >
                      {tpl.previewImage && (
                        <Image
                          src={tpl.previewImage}
                          alt={tpl.name}
                          fill
                          sizes="(max-width: 640px) 46vw, 240px"
                          priority={idx < 2}
                          className="object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      )}
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-3 text-left">
                        <p className="text-[10px] uppercase tracking-widest text-amber-200 font-semibold">
                          {tpl.category}
                        </p>
                        <p className="text-xs font-bold text-white">{tpl.name}</p>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            ) : (
              /* Minimalist & Friendly Split Hero */
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                <div className="lg:col-span-6 space-y-6">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold ${t.heroBadge}`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Layanan Resmi {storefront.brandName}
                  </span>
                  <h1
                    className={`text-3xl sm:text-4xl lg:text-5xl font-black leading-[1.12] ${t.displayFont} ${t.heroTitle}`}
                  >
                    {heroHeadline}
                  </h1>
                  <p className={`text-sm sm:text-base leading-relaxed max-w-xl ${t.textMuted}`}>
                    {heroSubheadline}
                  </p>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                    <a
                      href="#katalog"
                      className={`px-6 py-3.5 text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors ${
                        themeKey === "friendly" ? "rounded-full" : "rounded-xl"
                      } ${t.primaryBtn}`}
                    >
                      Lihat {templates.length} Pilihan Tema <ArrowRight className="w-4 h-4" />
                    </a>
                    {storefront.whatsapp && (
                      <a
                        href={generalWaHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`px-6 py-3.5 text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors ${
                          themeKey === "friendly" ? "rounded-full" : "rounded-xl"
                        } ${t.secondaryBtn}`}
                      >
                        <MessageCircle className="w-4 h-4" /> Konsultasi WhatsApp
                      </a>
                    )}
                  </div>

                  {/* Quick Highlight Pills */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3">
                    {[
                      { icon: Clock, label: "Proses Cepat" },
                      { icon: Smartphone, label: "Rapi di Semua HP" },
                      { icon: QrCode, label: "Opsi QR Check-in" },
                      { icon: HeartHandshake, label: "Dibantu Penuh" },
                    ].map((feat) => (
                      <div
                        key={feat.label}
                        className={`flex items-center gap-2 px-3 py-2.5 border text-[11px] font-bold ${t.cardBg} ${t.cardBorder} ${
                          themeKey === "friendly" ? "rounded-2xl" : "rounded-xl"
                        }`}
                      >
                        <feat.icon className={`w-3.5 h-3.5 shrink-0 ${t.accentText}`} />
                        <span className="truncate">{feat.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right Showcase Collage */}
                <div className="lg:col-span-6">
                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    {showcaseTemplates.map((tpl, idx) => (
                      <a
                        key={tpl.id}
                        href={tpl.demoUrl ? buildDemoHref(tpl.demoUrl) : "#katalog"}
                        target={tpl.demoUrl ? "_blank" : undefined}
                        rel={tpl.demoUrl ? "noopener noreferrer" : undefined}
                        className={`group relative aspect-[4/5] overflow-hidden border shadow-xs ${t.cardBorder} ${t.cardRadius} ${
                          idx % 2 === 1 ? "sm:translate-y-4" : ""
                        }`}
                      >
                        {tpl.previewImage && (
                          <Image
                            src={tpl.previewImage}
                            alt={tpl.name}
                            fill
                            sizes="(max-width: 640px) 46vw, 280px"
                            priority={idx < 2}
                            className="object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        )}
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-3.5">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-white/80">
                            {tpl.category}
                          </span>
                          <p className="text-xs sm:text-sm font-bold text-white">{tpl.name}</p>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* CATALOG SECTION */}
        <section id="katalog" className={`py-14 sm:py-20 ${t.sectionAltBg}`}>
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <p
                  className={`text-[11px] font-extrabold uppercase tracking-[0.18em] ${t.accentText}`}
                >
                  Katalog Lengkap
                </p>
                <h2
                  className={`mt-1.5 text-2xl sm:text-4xl font-bold ${t.displayFont} ${t.textPrimary}`}
                >
                  Pilih Tema Sesuai Acara Anda
                </h2>
                <p className={`mt-1.5 text-xs sm:text-sm max-w-xl ${t.textMuted}`}>
                  Coba langsung demo interaktifnya, lalu klik pesan untuk kami proses dengan foto
                  dan detail acara Anda.
                </p>
              </div>

              {/* Search */}
              <div className="relative w-full md:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama tema (mis. Wedding 1)..."
                  className={`w-full pl-10 pr-9 py-2.5 text-xs border bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 ${t.cardBorder} ${
                    themeKey === "friendly" ? "rounded-full" : "rounded-xl"
                  }`}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              {CATEGORY_TABS.map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-4 py-2 text-xs font-bold border whitespace-nowrap transition-colors cursor-pointer ${
                      themeKey === "friendly" ? "rounded-full" : "rounded-xl"
                    } ${active ? t.chipActive : t.chipIdle}`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {/* Template Cards Grid */}
            {filteredTemplates.length === 0 ? (
              <div
                className={`p-12 text-center border ${t.cardBg} ${t.cardBorder} ${t.cardRadius}`}
              >
                <p className={`text-sm font-bold ${t.textPrimary}`}>Tema tidak ditemukan</p>
                <p className={`text-xs mt-1 ${t.textMuted}`}>
                  Coba kata kunci lain atau pilih kategori &ldquo;Semua Tema&rdquo;.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredTemplates.map((tpl) => {
                  const demoHref = buildDemoHref(tpl.demoUrl);
                  const isCustomConsult =
                    tpl.category === "Custom" || tpl.name.toLowerCase().startsWith("custom ");
                  const orderHref = isCustomConsult
                    ? buildOrderWaLink(
                        `Halo ${storefront.brandName}, saya tertarik konsultasi pembuatan undangan custom *${tpl.name}* (${tpl.category}). Boleh info detailnya?`
                      )
                    : buildOrderFormHref({ type: tpl.category, theme: tpl.name });

                  return (
                    <article
                      key={tpl.id}
                      className={`group overflow-hidden border flex flex-col transition-shadow hover:shadow-md ${t.cardBg} ${t.cardBorder} ${t.cardRadius}`}
                    >
                      <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                        {tpl.previewImage ? (
                          <Image
                            src={tpl.previewImage}
                            alt={tpl.name}
                            fill
                            sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 31vw"
                            className="object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <div
                            className={`w-full h-full flex flex-col items-center justify-center p-6 text-center ${tpl.bgColor} ${tpl.textColor}`}
                          >
                            <span className="text-[10px] font-bold uppercase tracking-widest opacity-75">
                              {tpl.category}
                            </span>
                            <p className="text-lg font-bold mt-1">{tpl.name}</p>
                          </div>
                        )}
                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-white/95 text-slate-800 shadow-xs">
                          {tpl.category}
                        </span>
                        {tpl.isNew && (
                          <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-slate-900 text-white shadow-xs">
                            Baru
                          </span>
                        )}
                      </div>

                      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className={`text-base font-bold ${t.textPrimary}`}>{tpl.name}</h3>
                            {tpl.isNew && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase tracking-wider">
                                Baru
                              </span>
                            )}
                          </div>
                          <p className={`text-xs mt-1.5 leading-relaxed line-clamp-2 ${t.textMuted}`}>
                            {tpl.description}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                          {demoHref && (
                            <a
                              href={demoHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`flex-1 py-2.5 px-3 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                                themeKey === "friendly" ? "rounded-full" : "rounded-xl"
                              } ${t.secondaryBtn}`}
                            >
                              <ExternalLink className="w-3.5 h-3.5" /> Demo
                            </a>
                          )}
                          <a
                            href={orderHref}
                            target={isCustomConsult && storefront.whatsapp ? "_blank" : undefined}
                            rel={
                              isCustomConsult && storefront.whatsapp
                                ? "noopener noreferrer"
                                : undefined
                            }
                            className={`flex-1 py-2.5 px-3 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                              themeKey === "friendly" ? "rounded-full" : "rounded-xl"
                            } ${t.primaryBtn}`}
                          >
                            {isCustomConsult ? (
                              <>
                                <MessageCircle className="w-3.5 h-3.5" /> Konsultasi
                              </>
                            ) : (
                              <>
                                <FileText className="w-3.5 h-3.5" /> Pesan
                              </>
                            )}
                          </a>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* PRICING SECTION */}
        <section id="harga" className="py-14 sm:py-20">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-10">
            <div className="text-center max-w-2xl mx-auto">
              <p
                className={`text-[11px] font-extrabold uppercase tracking-[0.18em] ${t.accentText}`}
              >
                Pilihan Paket Transparan
              </p>
              <h2
                className={`mt-1.5 text-2xl sm:text-4xl font-bold ${t.displayFont} ${t.textPrimary}`}
              >
                Daftar Harga Undangan Digital
              </h2>
              <p className={`mt-2 text-xs sm:text-sm ${t.textMuted}`}>
                Sekali bayar tanpa biaya tersembunyi. Pilih paket sesuai kebutuhan acara Anda.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Regular Package */}
              <div
                className={`p-6 sm:p-8 border flex flex-col justify-between gap-6 ${t.cardBg} ${t.cardBorder} ${t.cardRadius}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span
                      className={`inline-block px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${t.accentSoftBg}`}
                    >
                      {regularName}
                    </span>
                    {regularDiscountPct > 0 && (
                      <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-extrabold uppercase">
                        Hemat {regularDiscountPct}%
                      </span>
                    )}
                  </div>
                  <div className="mt-4">
                    {regularStrikePrice && (
                      <p className={`text-sm font-bold line-through opacity-60 ${t.textMuted}`}>
                        {formatRupiah(regularStrikePrice)}
                      </p>
                    )}
                    <div className="flex items-baseline gap-1.5">
                      <span className={`text-3xl sm:text-4xl font-black ${t.textPrimary}`}>
                        {formatRupiah(storefront.sellPriceRegular)}
                      </span>
                      <span className={`text-xs font-semibold ${t.textMuted}`}>/ acara</span>
                    </div>
                  </div>
                  <p className={`text-xs mt-2 leading-relaxed ${t.textMuted}`}>{regularDesc}</p>

                  <ul className="mt-6 space-y-3 text-xs">
                    {regularFeatures.map((feat, idx) => (
                      <li key={`${idx}-${feat}`} className="flex items-start gap-2.5">
                        <Check className={`w-4 h-4 shrink-0 mt-0.5 ${t.accentText}`} />
                        <span className={t.textPrimary}>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href={buildOrderFormHref({ pro: false })}
                  className={`w-full py-3.5 text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors ${
                    themeKey === "friendly" ? "rounded-full" : "rounded-xl"
                  } ${t.secondaryBtn}`}
                >
                  <FileText className="w-4 h-4" /> Pesan {regularName}
                </a>
              </div>

              {/* PRO Package */}
              <div
                className={`p-6 sm:p-8 border flex flex-col justify-between gap-6 shadow-lg ${t.proCardBg} ${t.proCardText} ${t.cardRadius}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span
                      className={`inline-block px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${t.proBadge}`}
                    >
                      {proName} • {proBadge}
                    </span>
                    {proDiscountPct > 0 && (
                      <span className="px-2.5 py-1 rounded-full bg-amber-300/20 text-amber-200 border border-amber-300/40 text-[10px] font-extrabold uppercase">
                        Hemat {proDiscountPct}%
                      </span>
                    )}
                  </div>
                  <div className="mt-4">
                    {proStrikePrice && (
                      <p className="text-sm font-bold line-through opacity-60">
                        {formatRupiah(proStrikePrice)}
                      </p>
                    )}
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-3xl sm:text-4xl font-black">
                        {formatRupiah(storefront.sellPricePro)}
                      </span>
                      <span className="text-xs font-semibold opacity-70">/ acara</span>
                    </div>
                  </div>
                  <p className="text-xs mt-2 leading-relaxed opacity-80">{proDesc}</p>

                  <ul className="mt-6 space-y-3 text-xs">
                    {proFeatures.map((feat, idx) => (
                      <li key={`${idx}-${feat}`} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
                        <span className="opacity-95">{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href={buildOrderFormHref({ pro: true })}
                  className={`w-full py-3.5 text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors ${
                    themeKey === "friendly" ? "rounded-full" : "rounded-xl"
                  } ${
                    themeKey === "luxury"
                      ? "bg-[#C8A165] hover:bg-[#B89052] text-[#1C1917]"
                      : themeKey === "friendly"
                      ? "bg-amber-300 hover:bg-amber-200 text-emerald-950"
                      : "bg-white hover:bg-slate-100 text-slate-950"
                  }`}
                >
                  <FileText className="w-4 h-4" /> Pesan {proName}
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* HOW TO ORDER */}
        <section id="cara-pesan" className={`py-14 sm:py-20 ${t.sectionAltBg}`}>
          <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-10">
            <div className="text-center max-w-xl mx-auto">
              <p
                className={`text-[11px] font-extrabold uppercase tracking-[0.18em] ${t.accentText}`}
              >
                Alur Sederhana
              </p>
              <h2
                className={`mt-1.5 text-2xl sm:text-4xl font-bold ${t.displayFont} ${t.textPrimary}`}
              >
                3 Langkah Mudah Pemesanan
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                {
                  step: "01",
                  title: "Pilih Tema & Paket",
                  desc: "Telusuri katalog tema di atas, buka demonya, lalu tentukan paket Reguler atau PRO yang sesuai.",
                },
                {
                  step: "02",
                  title: "Isi Formulir & Konfirmasi WA",
                  desc: "Lengkapi data acara dan foto langsung lewat formulir online, lalu konfirmasi pembayaran ke WhatsApp kami.",
                },
                {
                  step: "03",
                  title: "Undangan Siap Disebar",
                  desc: "Kami buatkan undangan Anda dengan rapi, kirimkan link final beserta panel kirim nama tamu.",
                },
              ].map((s) => (
                <div
                  key={s.step}
                  className={`p-6 border space-y-3 ${t.cardBg} ${t.cardBorder} ${t.cardRadius}`}
                >
                  <span
                    className={`inline-flex items-center justify-center w-9 h-9 rounded-xl text-xs font-black ${t.accentSoftBg}`}
                  >
                    {s.step}
                  </span>
                  <h3 className={`text-base font-bold ${t.textPrimary}`}>{s.title}</h3>
                  <p className={`text-xs leading-relaxed ${t.textMuted}`}>{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* TESTIMONIALS (WHEN ENABLED & POPULATED BY RESELLER) */}
        {showTestimonials && (
          <section id="testimoni" className="py-14 sm:py-20">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
              <div className="text-center max-w-xl mx-auto">
                <p
                  className={`text-[11px] font-extrabold uppercase tracking-[0.18em] ${t.accentText}`}
                >
                  Ulasan Klien
                </p>
                <h2
                  className={`mt-1.5 text-2xl sm:text-4xl font-bold ${t.displayFont} ${t.textPrimary}`}
                >
                  {testimonialsTitle}
                </h2>
              </div>

              <div
                className={`grid grid-cols-1 ${
                  testimonials.length === 1
                    ? "max-w-xl mx-auto"
                    : testimonials.length === 2
                    ? "md:grid-cols-2 max-w-4xl mx-auto"
                    : "md:grid-cols-3"
                } gap-5`}
              >
                {testimonials.map((item) => (
                  <article
                    key={item.id}
                    className={`p-6 border flex flex-col justify-between gap-5 ${t.cardBg} ${t.cardBorder} ${t.cardRadius}`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: 5 }).map((_, starIdx) => (
                            <Star
                              key={starIdx}
                              className={`w-3.5 h-3.5 ${
                                starIdx < (item.rating || 5)
                                  ? "text-amber-500 fill-amber-400"
                                  : "text-slate-300"
                              }`}
                            />
                          ))}
                        </div>
                        <Quote className={`w-4 h-4 opacity-30 ${t.accentText}`} />
                      </div>
                      <p className={`text-xs sm:text-[13px] leading-relaxed ${t.textPrimary}`}>
                        &ldquo;{item.quote}&rdquo;
                      </p>
                    </div>

                    <div className="pt-3 border-t border-current/10 flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${t.accentSoftBg}`}
                      >
                        {(item.name || "K").charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className={`text-xs font-bold truncate ${t.textPrimary}`}>
                          {item.name}
                        </p>
                        {item.event && (
                          <p className={`text-[11px] truncate ${t.textMuted}`}>{item.event}</p>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* FAQ */}
        <section id="faq" className={`py-14 sm:py-20 ${showTestimonials ? t.sectionAltBg : ""}`}>
          <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="text-center">
              <p
                className={`text-[11px] font-extrabold uppercase tracking-[0.18em] ${t.accentText}`}
              >
                Informasi Tambahan
              </p>
              <h2
                className={`mt-1.5 text-2xl sm:text-4xl font-bold ${t.displayFont} ${t.textPrimary}`}
              >
                Pertanyaan yang Sering Diajukan
              </h2>
            </div>

            <div className="space-y-3">
              {faqs.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={item.id || `${idx}-${item.q}`}
                    className={`border overflow-hidden ${t.cardBg} ${t.cardBorder} ${t.cardRadius}`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                    >
                      <span className={`text-xs sm:text-sm font-bold ${t.textPrimary}`}>
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform ${t.textMuted} ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className={`px-5 pb-4 text-xs leading-relaxed ${t.textMuted}`}>
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* WHITE-LABEL FOOTER */}
      <footer className={`py-10 ${t.footerBg} ${t.footerText}`}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-3 text-center sm:text-left">
            {storefront.logoUrl && (
              <img
                src={storefront.logoUrl}
                alt={storefront.brandName}
                className="h-8 w-auto max-w-[120px] object-contain brightness-110"
              />
            )}
            <div>
              <p className="text-sm font-bold text-white">{storefront.brandName}</p>
              {!storefront.hideBrandFooter && (
                <p className="text-[11px] opacity-75 mt-0.5">{storefront.footerText}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap justify-center">
            {instagram && (
              <a
                href={instagram.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition-colors"
              >
                <svg
                  className="w-3.5 h-3.5 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>{" "}
                {instagram.label}
              </a>
            )}
            {storefront.whatsapp && (
              <a
                href={generalWaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" /> WhatsApp Admin
              </a>
            )}
          </div>
        </div>
      </footer>

      {/* FLOATING WHATSAPP CTA */}
      {storefront.whatsapp && (
        <a
          href={generalWaHref}
          target="_blank"
          rel="noopener noreferrer"
          className={`fixed bottom-5 right-5 z-40 px-4 py-3 rounded-full shadow-lg text-xs font-bold inline-flex items-center gap-2 transition-transform hover:scale-105 ${t.waFloatBg}`}
          aria-label={`Hubungi ${storefront.brandName} via WhatsApp`}
        >
          <MessageCircle className="w-4 h-4" />
          <span className="hidden sm:inline">Chat {storefront.brandName}</span>
        </a>
      )}
    </div>
  );
}
