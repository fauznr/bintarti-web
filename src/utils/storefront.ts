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
