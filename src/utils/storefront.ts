export type LandingPlan = "standard" | "landing_subdomain" | "landing_domain";
export type LandingTheme = "minimalist" | "luxury" | "friendly";

export interface LandingPlanOption {
  id: LandingPlan;
  label: string;
  shortLabel: string;
  tagline: string;
  recommendedPrice: string;
  features: string[];
}

export const LANDING_PLANS: LandingPlanOption[] = [
  {
    id: "standard",
    label: "Paket 1: Reseller Standar",
    shortLabel: "Standar",
    tagline: "Portal pembuat undangan + white-label footer undangan klien",
    recommendedPrice: "Gratis / Modal per Order",
    features: [
      "Akses penuh portal /reseller (Wedding, Khitan, Aqiqah, Birthday)",
      "White-label nama brand, logo & footer di setiap undangan klien",
      "Tanpa landing page toko khusus",
    ],
  },
  {
    id: "landing_subdomain",
    label: "Paket 2: Add-On Landing Page (Tanpa Domain)",
    shortLabel: "LP Subdomain",
    tagline: "Website katalog white-label langsung aktif di /toko/slug & slug.bintarti.store",
    recommendedPrice: "Rp 149.000 / tahun",
    features: [
      "Link toko aktif instan: bintarti.store/toko/[slug] & [slug].bintarti.store",
      "Pilih 3 tema landing page profesional (Minimalist, Luxury, Friendly)",
      "Katalog tema otomatis ter-update + tombol pesan langsung ke WA reseller",
      "Atur harga jual sendiri (Reguler & PRO) — tanpa logo Bintarti",
    ],
  },
  {
    id: "landing_domain",
    label: "Paket 3: Add-On Landing Page + Custom Domain",
    shortLabel: "LP + Domain",
    tagline: "Website katalog menggunakan domain pribadi reseller (contoh: namabrand.com)",
    recommendedPrice: "Rp 349.000 / tahun",
    features: [
      "Semua fitur Paket 2 (3 tema landing page & katalog live white-label)",
      "Custom domain pribadi reseller (contoh: brandanda.com / .my.id)",
      "SSL HTTPS otomatis & routing white-label penuh",
      "Kredibilitas maksimal untuk jualan via Instagram, TikTok & Google Ads",
    ],
  },
];

export interface LandingThemeOption {
  id: LandingTheme;
  name: string;
  subtitle: string;
  description: string;
  swatchBg: string;
  swatchAccent: string;
  swatchText: string;
  bestFor: string;
}

export const LANDING_THEMES: LandingThemeOption[] = [
  {
    id: "minimalist",
    name: "Minimalist Clean",
    subtitle: "Modern & Profesional",
    description:
      "Tampilan putih bersih beraksen slate gelap dengan fokus kuat pada katalog tema dan daftar harga yang jelas.",
    swatchBg: "#FFFFFF",
    swatchAccent: "#0F172A",
    swatchText: "#334155",
    bestFor: "Cocok untuk semua kategori acara",
  },
  {
    id: "luxury",
    name: "Editorial Luxury",
    subtitle: "Elegan & Berkelas",
    description:
      "Nuansa krem hangat, charcoal, dan aksen emas dengan tipografi serif editorial. Sangat kuat untuk pasar Wedding.",
    swatchBg: "#FAF7F2",
    swatchAccent: "#B0894F",
    swatchText: "#1C1917",
    bestFor: "Ideal untuk reseller fokus Pernikahan",
  },
  {
    id: "friendly",
    name: "Warm & Friendly",
    subtitle: "Ramah & Cerah",
    description:
      "Palet hijau zamrud lembut dan aksen hangat yang ramah di mata. Menarik untuk pasar keluarga & acara anak.",
    swatchBg: "#F8FAF9",
    swatchAccent: "#047857",
    swatchText: "#1E293B",
    bestFor: "Cocok untuk Khitan, Aqiqah, Ultah & All-Rounder",
  },
];

export const RESERVED_LANDING_SLUGS = new Set([
  "www",
  "admin",
  "reseller",
  "api",
  "toko",
  "katalog",
  "formulir",
  "demo",
  "cek-undangan",
  "checkin",
  "sandbox-tema",
  "bintarti",
  "app",
  "mail",
  "login",
  "register",
  "dashboard",
  "blog",
  "help",
  "support",
  "static",
  "assets",
  "public",
  "cdn",
  "status",
  "billing",
  "invoice",
  "order",
  "store",
  "shop",
]);

export function normalizeLandingPlan(val: unknown): LandingPlan {
  if (val === "landing_subdomain" || val === "landing_domain") return val;
  return "standard";
}

export function normalizeLandingTheme(val: unknown): LandingTheme {
  if (val === "luxury" || val === "friendly") return val;
  return "minimalist";
}

export function slugifyBrandName(brandName: string): string {
  const cleaned = brandName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32);

  if (cleaned.length < 3 || RESERVED_LANDING_SLUGS.has(cleaned)) {
    return "";
  }
  return cleaned;
}

export function sanitizeLandingSlug(raw: unknown): {
  valid: boolean;
  value: string;
  error?: string;
} {
  const value = String(raw ?? "")
    .trim()
    .toLowerCase();

  if (!value) {
    return { valid: true, value: "" };
  }

  if (value.length < 3 || value.length > 40) {
    return {
      valid: false,
      value,
      error: "Slug toko harus terdiri dari 3 hingga 40 karakter.",
    };
  }

  if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(value)) {
    return {
      valid: false,
      value,
      error:
        "Slug toko hanya boleh berisi huruf kecil, angka, dan tanda hubung (-), serta tidak boleh diawali/diakhiri tanda hubung.",
    };
  }

  if (RESERVED_LANDING_SLUGS.has(value)) {
    return {
      valid: false,
      value,
      error: `Slug "${value}" dicadangkan oleh sistem. Gunakan nama lain.`,
    };
  }

  return { valid: true, value };
}

export function sanitizeCustomDomain(raw: unknown): {
  valid: boolean;
  value: string;
  error?: string;
} {
  let value = String(raw ?? "")
    .trim()
    .toLowerCase();

  if (!value) {
    return { valid: true, value: "" };
  }

  // Strip protocol, path, query, port, and leading www.
  value = value
    .replace(/^https?:\/\//, "")
    .split("/")[0]
    .split("?")[0]
    .split("#")[0]
    .split(":")[0]
    .replace(/^www\./, "")
    .replace(/\.+$/, "");

  if (
    value === "bintarti.store" ||
    value.endsWith(".bintarti.store") ||
    value.endsWith(".vercel.app") ||
    value === "localhost"
  ) {
    return {
      valid: false,
      value,
      error: "Custom domain harus berupa domain milik reseller sendiri (bukan bintarti.store).",
    };
  }

  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(value)) {
    return {
      valid: false,
      value,
      error: "Format custom domain tidak valid. Contoh: brandanda.com atau undangan.brandanda.id",
    };
  }

  return { valid: true, value };
}

export function isLandingExpired(expiresAt?: string | null): boolean {
  if (!expiresAt) return false;
  const parsed = new Date(expiresAt);
  if (isNaN(parsed.getTime())) return false;
  return parsed.getTime() < Date.now();
}

export function isStorefrontLive(input: {
  status?: string | null;
  landingPlan?: LandingPlan | string | null;
  landingActive?: boolean | null;
  landingExpiresAt?: string | null;
  landingSlug?: string | null;
}): boolean {
  if (input.status !== "active") return false;
  const plan = normalizeLandingPlan(input.landingPlan);
  if (plan === "standard") return false;
  if (!input.landingActive) return false;
  if (!input.landingSlug?.trim()) return false;
  if (isLandingExpired(input.landingExpiresAt)) return false;
  return true;
}

export const PRIMARY_SITE_ORIGIN = "https://bintarti.store";

/**
 * Returns the canonical HTTPS origin for a reseller's public ecosystem:
 * - Active Paket 3 with verified custom domain -> https://<customDomain>
 * - Active Paket 2 or Paket 3 with slug -> https://<slug>.bintarti.store
 * - Paket 1 / inactive / expired -> https://bintarti.store
 * Accepts either camelCase or snake_case reseller records.
 */
export function getResellerBaseOrigin(
  input?: {
    status?: string | null;
    landingPlan?: LandingPlan | string | null;
    landing_plan?: LandingPlan | string | null;
    landingActive?: boolean | null;
    landing_active?: boolean | null;
    landingExpiresAt?: string | null;
    landing_expires_at?: string | null;
    landingSlug?: string | null;
    landing_slug?: string | null;
    customDomain?: string | null;
    custom_domain?: string | null;
    customDomainVerified?: boolean | null;
    custom_domain_verified?: boolean | null;
  } | null
): string {
  if (!input) return PRIMARY_SITE_ORIGIN;

  const status = input.status ?? "active";
  const landingPlan = input.landingPlan ?? input.landing_plan;
  const landingActive = input.landingActive ?? input.landing_active;
  const landingExpiresAt = input.landingExpiresAt ?? input.landing_expires_at;
  const landingSlug = (input.landingSlug ?? input.landing_slug ?? "").trim().toLowerCase();
  const customDomain = (input.customDomain ?? input.custom_domain ?? "")
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/.*$/, "");
  const customDomainVerified = Boolean(
    input.customDomainVerified ?? input.custom_domain_verified
  );

  if (
    !isStorefrontLive({
      status,
      landingPlan,
      landingActive,
      landingExpiresAt,
      landingSlug,
    })
  ) {
    return PRIMARY_SITE_ORIGIN;
  }

  const plan = normalizeLandingPlan(landingPlan);
  if (plan === "landing_domain" && customDomain && customDomainVerified) {
    return `https://${customDomain}`;
  }

  if (landingSlug) {
    return `https://${landingSlug}.bintarti.store`;
  }

  return PRIMARY_SITE_ORIGIN;
}

/**
 * Rewrites an existing bintarti.store invitation URL to the reseller's active
 * subdomain/custom domain origin, or builds a clean URL from fallbackPath.
 */
export function rewriteUrlToOrigin(
  rawUrl: string | null | undefined,
  baseOrigin: string | null | undefined,
  fallbackPath: string
): string {
  const origin = (baseOrigin || PRIMARY_SITE_ORIGIN).replace(/\/+$/, "");
  const normalizedFallback = fallbackPath.startsWith("/") ? fallbackPath : `/${fallbackPath}`;
  const trimmed = String(rawUrl || "").trim();

  if (!trimmed) {
    return `${origin}${normalizedFallback}`;
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    // Rewrite primary bintarti.store or another *.bintarti.store host to the reseller's current active origin
    if (
      host === "bintarti.store" ||
      host === "www.bintarti.store" ||
      host.endsWith(".bintarti.store")
    ) {
      return `${origin}${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
    // If custom domain changed, rewrite to current active origin when origin is non-default
    if (origin !== PRIMARY_SITE_ORIGIN && parsed.origin !== origin) {
      return `${origin}${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
    return trimmed;
  } catch {
    if (trimmed.startsWith("/")) {
      return `${origin}${trimmed}`;
    }
    return `${origin}${normalizedFallback}`;
  }
}

export function isPrimaryHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().split(":")[0];
  return (
    !host ||
    host === "bintarti.store" ||
    host === "www.bintarti.store" ||
    host === "localhost" ||
    host === "127.0.0.1" ||
    host.endsWith(".vercel.app")
  );
}

export function getLandingPlanBadge(plan?: LandingPlan | string | null): {
  label: string;
  className: string;
} {
  const p = normalizeLandingPlan(plan);
  if (p === "landing_domain") {
    return {
      label: "LP + Domain",
      className: "bg-indigo-50 text-indigo-700 border border-indigo-200",
    };
  }
  if (p === "landing_subdomain") {
    return {
      label: "LP Subdomain",
      className: "bg-sky-50 text-sky-700 border border-sky-200",
    };
  }
  return {
    label: "Standar",
    className: "bg-slate-100 text-slate-600 border border-slate-200",
  };
}

// ══════════════════════════════════════════════════════════════════════
// STOREFRONT CUSTOMIZATION CONFIG (Pricing, Promo Strike, Testimonials, FAQ)
// ══════════════════════════════════════════════════════════════════════

export interface StorefrontTestimonial {
  id: string;
  name: string;
  event: string;
  quote: string;
  rating: number; // 1..5
}

export interface StorefrontFaqItem {
  id: string;
  q: string;
  a: string;
}

export interface StorefrontPackageOverride {
  regularName?: string;
  regularStrikePrice?: number;
  regularDesc?: string;
  regularFeatures?: string[];
  proName?: string;
  proBadge?: string;
  proStrikePrice?: number;
  proDesc?: string;
  proFeatures?: string[];
}

export interface StorefrontConfig {
  pricing?: StorefrontPackageOverride;
  showTestimonials?: boolean;
  testimonialsTitle?: string;
  testimonials?: StorefrontTestimonial[];
  faqs?: StorefrontFaqItem[];
}

export const DEFAULT_STOREFRONT_REGULAR_FEATURES: string[] = [
  "Bebas pilih semua tema di katalog",
  "Nama tamu personal tak terbatas (Custom Nama Tamu)",
  "Galeri foto, musik latar, hitung mundur & peta lokasi",
  "Amplop digital (rekening bank / e-wallet) & alamat kado",
  "Buku tamu ucapan & konfirmasi kehadiran (RSVP)",
  "Panel kelola tamu & revisi data acara",
];

export const DEFAULT_STOREFRONT_PRO_FEATURES: string[] = [
  "Semua fitur lengkap di Paket Reguler",
  "QR Code unik otomatis di setiap undangan tamu",
  "Aplikasi Scanner Penerima Tamu (cukup pakai HP panitia)",
  "PIN akses panitia agar data kehadiran tetap aman",
  "Laporan kehadiran tamu real-time di hari-H",
  "Prioritas pengerjaan & bantuan teknis penuh",
];

export const DEFAULT_STOREFRONT_FAQS: StorefrontFaqItem[] = [
  {
    id: "faq-1",
    q: "Berapa lama proses pembuatan undangan digital?",
    a: "Setelah data acara dan foto kami terima lengkap via WhatsApp, undangan digital umumnya selesai dan siap dibagikan dalam hitungan jam (maksimal 1×24 jam).",
  },
  {
    id: "faq-2",
    q: "Apakah bisa mengirim nama tamu yang berbeda-beda?",
    a: "Bisa. Anda akan mendapatkan panel khusus untuk membuat link undangan dengan nama masing-masing tamu secara tak terbatas dan langsung dibagikan lewat WhatsApp.",
  },
  {
    id: "faq-3",
    q: "Apakah masih bisa revisi setelah undangan jadi?",
    a: "Bisa. Jika ada perubahan jam, lokasi, susunan acara, atau penggantian foto sebelum hari-H, Anda cukup menghubungi admin kami via WhatsApp.",
  },
  {
    id: "faq-4",
    q: "Apa perbedaan paket Reguler dan PRO?",
    a: "Paket Reguler sudah lengkap untuk kebutuhan undangan digital (galeri, musik, peta, amplop digital, RSVP & ucapan). Paket PRO menambahkan fitur QR Code tamu, scanner penerima tamu, serta laporan kehadiran real-time di hari-H.",
  },
];

export const SAMPLE_STOREFRONT_TESTIMONIALS: StorefrontTestimonial[] = [
  {
    id: "testi-1",
    name: "Rizky & Aulia",
    event: "Pernikahan • Paket PRO",
    quote:
      "Undangan digitalnya rapi banget dan cepat selesai! Fitur QR Check-in bikin meja penerima tamu jauh lebih tertib dan modern.",
    rating: 5,
  },
  {
    id: "testi-2",
    name: "Bapak Adrian & Ibu Natasha",
    event: "Walimatul Khitan",
    quote:
      "Adminnya ramah dan responsif banget waktu minta revisi jam acara. Keluarga besar puas dengan tampilan undangannya.",
    rating: 5,
  },
  {
    id: "testi-3",
    name: "Ibu Sari Dewi",
    event: "Ulang Tahun Anak",
    quote:
      "Tema ulang tahunnya lucu-lucu, tamu gampang konfirmasi kehadiran dan kirim ucapan. Recommended banget!",
    rating: 5,
  },
];

function parseOptionalPrice(val: unknown): number | undefined {
  if (val === null || val === undefined || val === "") return undefined;
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return undefined;
  return Math.round(n);
}

function sanitizeFeatureList(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const cleaned = raw
    .map((x) => String(x ?? "").trim().slice(0, 140))
    .filter(Boolean)
    .slice(0, 10);
  return cleaned.length > 0 ? cleaned : undefined;
}

export function sanitizeStorefrontConfig(raw: unknown): StorefrontConfig {
  if (!raw) return {};
  let obj: any = raw;
  if (typeof raw === "string") {
    try {
      obj = JSON.parse(raw);
    } catch {
      return {};
    }
  }
  if (!obj || typeof obj !== "object") return {};

  const result: StorefrontConfig = {};

  if (obj.pricing && typeof obj.pricing === "object") {
    const p = obj.pricing;
    const pricing: StorefrontPackageOverride = {};
    const regularName = String(p.regularName ?? "").trim().slice(0, 60);
    if (regularName) pricing.regularName = regularName;
    const regularStrike = parseOptionalPrice(p.regularStrikePrice);
    if (regularStrike) pricing.regularStrikePrice = regularStrike;
    const regularDesc = String(p.regularDesc ?? "").trim().slice(0, 220);
    if (regularDesc) pricing.regularDesc = regularDesc;
    const regularFeatures = sanitizeFeatureList(p.regularFeatures);
    if (regularFeatures) pricing.regularFeatures = regularFeatures;

    const proName = String(p.proName ?? "").trim().slice(0, 60);
    if (proName) pricing.proName = proName;
    const proBadge = String(p.proBadge ?? "").trim().slice(0, 40);
    if (proBadge) pricing.proBadge = proBadge;
    const proStrike = parseOptionalPrice(p.proStrikePrice);
    if (proStrike) pricing.proStrikePrice = proStrike;
    const proDesc = String(p.proDesc ?? "").trim().slice(0, 220);
    if (proDesc) pricing.proDesc = proDesc;
    const proFeatures = sanitizeFeatureList(p.proFeatures);
    if (proFeatures) pricing.proFeatures = proFeatures;

    if (Object.keys(pricing).length > 0) {
      result.pricing = pricing;
    }
  }

  if (typeof obj.showTestimonials === "boolean") {
    result.showTestimonials = obj.showTestimonials;
  }

  const testimonialsTitle = String(obj.testimonialsTitle ?? "").trim().slice(0, 80);
  if (testimonialsTitle) {
    result.testimonialsTitle = testimonialsTitle;
  }

  if (Array.isArray(obj.testimonials)) {
    const items: StorefrontTestimonial[] = obj.testimonials
      .map((item: any, idx: number) => ({
        id: String(item?.id || `testi-${idx + 1}`).slice(0, 40),
        name: String(item?.name ?? "").trim().slice(0, 80),
        event: String(item?.event ?? "").trim().slice(0, 80),
        quote: String(item?.quote ?? "").trim().slice(0, 320),
        rating: Math.max(1, Math.min(5, Math.round(Number(item?.rating ?? 5) || 5))),
      }))
      .filter((t: StorefrontTestimonial) => t.name && t.quote)
      .slice(0, 8);
    result.testimonials = items;
  }

  if (Array.isArray(obj.faqs)) {
    const faqs: StorefrontFaqItem[] = obj.faqs
      .map((item: any, idx: number) => ({
        id: String(item?.id || `faq-${idx + 1}`).slice(0, 40),
        q: String(item?.q ?? "").trim().slice(0, 180),
        a: String(item?.a ?? "").trim().slice(0, 500),
      }))
      .filter((f: StorefrontFaqItem) => f.q && f.a)
      .slice(0, 10);
    result.faqs = faqs;
  }

  return result;
}
