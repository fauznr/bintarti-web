export type DesignerSectionKey =
  | "cover"
  | "profile"
  | "event"
  | "maps"
  | "activities"
  | "gallery"
  | "rsvp"
  | "envelope"
  | "checkin"
  | "turut"
  | "closing";

export type PhotoShapeKey = "arch" | "rounded" | "circle" | "cyber";
export type SpacingModeKey = "compact" | "normal" | "spacious";
export type BgPositionKey = "center" | "top" | "bottom";

export interface ModernOrnament {
  id: string;
  url: string;
  x: number; // 0..100 (%)
  y: number; // 0..100 (%)
  scale: number; // 0.3..2.5
  opacity: number; // 0.1..1.0
  flipX?: boolean;
}

export interface ModernSectionOverride {
  hidden?: boolean;
  badgeText?: string;
  titleText?: string;
  subtitleText?: string;
  bgUrl?: string;
  bgPosition?: BgPositionKey;
  overlayOpacity?: number; // 0..95 (%)
  paddingY?: number; // 24..96 (px)
  titleScale?: number; // 0.75..1.45
  bodyScale?: number; // 0.85..1.35
  ornaments?: ModernOrnament[];
}

export interface ModernGlobalOverride {
  displayFont?: string;
  bodyFont?: string;
  headingColor?: string;
  accentColor?: string;
  textPrimary?: string;
  textSecondary?: string;
  canvasBg?: string;
  photoShape?: PhotoShapeKey;
  photoScale?: number; // 0.75..1.35
  spacingMode?: SpacingModeKey;
  musicUrl?: string;
}

export interface ModernVisualConfig {
  modernVisualDesignerV1: true;
  global?: ModernGlobalOverride;
  sections?: Partial<Record<DesignerSectionKey, ModernSectionOverride>>;
}

export interface DesignerFontOption {
  key: string;
  label: string;
  css: string;
  category: "display" | "body" | "both";
}

export const DESIGNER_FONT_OPTIONS: DesignerFontOption[] = [
  {
    key: "Playfair",
    label: "Playfair Display (Elegan Serif)",
    css: "var(--font-playfair-display), Georgia, serif",
    category: "both",
  },
  {
    key: "Karla",
    label: "Karla (Modern Clean Sans)",
    css: "var(--font-karla), system-ui, -apple-system, sans-serif",
    category: "both",
  },
  {
    key: "Bree",
    label: "Bree Serif (Hangat & Rapi)",
    css: "var(--font-bree-serif), Georgia, serif",
    category: "both",
  },
  {
    key: "Atma",
    label: "Atma (Ceria & Ramah)",
    css: "var(--font-atma), 'Atma', cursive",
    category: "both",
  },
  {
    key: "Averia",
    label: "Averia Gruesa (Klasik Ceria)",
    css: "var(--font-averia), 'Averia Gruesa Libre', sans-serif",
    category: "both",
  },
  {
    key: "ArefRuqaa",
    label: "Aref Ruqaa (Kaligrafi Islami)",
    css: "var(--font-aref-ruqaa), Georgia, serif",
    category: "display",
  },
  {
    key: "Cookie",
    label: "Cookie (Script Manis)",
    css: "var(--font-cookie), cursive",
    category: "display",
  },
  {
    key: "Beth",
    label: "Beth Ellen (Handwriting Lembut)",
    css: "var(--font-beth-ellen), cursive",
    category: "display",
  },
  {
    key: "Bungee",
    label: "Bungee (Bold Gaming)",
    css: "var(--font-bungee), sans-serif",
    category: "display",
  },
  {
    key: "BungeeInline",
    label: "Bungee Inline (Bold Konstruksi)",
    css: "var(--font-bungee-inline), sans-serif",
    category: "display",
  },
  {
    key: "Sans",
    label: "System Sans-Serif",
    css: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
    category: "body",
  },
];

export const DESIGNER_SECTION_META: Array<{
  key: DesignerSectionKey;
  label: string;
  shortLabel: string;
}> = [
  { key: "cover", label: "Cover / Sampul", shortLabel: "Cover" },
  { key: "profile", label: "Profil Anak", shortLabel: "Profil" },
  { key: "event", label: "Waktu & Lokasi", shortLabel: "Acara" },
  { key: "maps", label: "Peta Google Maps", shortLabel: "Maps" },
  { key: "activities", label: "Rangkaian Acara", shortLabel: "Rundown" },
  { key: "gallery", label: "Galeri & Video", shortLabel: "Galeri" },
  { key: "rsvp", label: "Ucapan & RSVP", shortLabel: "RSVP" },
  { key: "envelope", label: "Amplop Digital", shortLabel: "Amplop" },
  { key: "checkin", label: "Barcode Check-In", shortLabel: "Barcode" },
  { key: "turut", label: "Turut Mengundang", shortLabel: "Turut" },
  { key: "closing", label: "Penutup & Footer", shortLabel: "Penutup" },
];

export function resolveDesignerFontCss(
  fontKey: string | undefined,
  fallbackCss: string
): string {
  if (!fontKey) return fallbackCss;
  const found = DESIGNER_FONT_OPTIONS.find((f) => f.key === fontKey);
  return found ? found.css : fallbackCss;
}

export function resolvePhotoShapeClass(
  shape: PhotoShapeKey | undefined,
  fallback: PhotoShapeKey = "rounded"
): string {
  const s = shape || fallback;
  if (s === "arch") return "rounded-t-[999px] rounded-b-[22px]";
  if (s === "circle") return "rounded-full";
  if (s === "cyber") return "rounded-[18px]";
  return "rounded-[28px]";
}

export function buildDynamicOverlay(
  defaultOverlay: string,
  canvasBg: string,
  overrideOpacity?: number
): string {
  if (overrideOpacity === undefined || overrideOpacity === null) {
    return defaultOverlay;
  }
  const pct = Math.max(0, Math.min(95, Number(overrideOpacity)));
  if (pct <= 0) return "none";
  const alpha = (pct / 100).toFixed(2);
  // Convert hex canvasBg to rgba if valid 6-char hex
  const hex = (canvasBg || "").trim().replace("#", "");
  if (/^[0-9a-fA-F]{6}$/.test(hex)) {
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return `rgba(255, 255, 255, ${alpha})`;
}

export function getSpacingMultiplier(mode?: SpacingModeKey): number {
  if (mode === "compact") return 0.78;
  if (mode === "spacious") return 1.24;
  return 1;
}

/**
 * Extracts a ModernVisualConfig from a DB layout_config column (string or object).
 * Strictly ignores legacy ClassicThemePreview configs that do NOT have modernVisualDesignerV1 === true.
 */
export function extractModernVisualConfig(
  raw: unknown
): ModernVisualConfig | null {
  if (!raw) return null;
  let parsed: any = raw;
  if (typeof raw === "string") {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!parsed || typeof parsed !== "object") return null;
  if (parsed.modernVisualDesignerV1 !== true) return null;
  return parsed as ModernVisualConfig;
}

/**
 * Merges a global template visual config with a per-invitation custom visual config.
 */
export function mergeModernVisualConfigs(
  baseConfig: ModernVisualConfig | null,
  customConfig: ModernVisualConfig | null
): ModernVisualConfig {
  const mergedGlobal: ModernGlobalOverride = {
    ...(baseConfig?.global || {}),
    ...(customConfig?.global || {}),
  };

  const mergedSections: Partial<
    Record<DesignerSectionKey, ModernSectionOverride>
  > = {};

  for (const { key } of DESIGNER_SECTION_META) {
    const baseSec = baseConfig?.sections?.[key];
    const customSec = customConfig?.sections?.[key];
    if (baseSec || customSec) {
      mergedSections[key] = {
        ...(baseSec || {}),
        ...(customSec || {}),
      };
    }
  }

  return {
    modernVisualDesignerV1: true,
    global: mergedGlobal,
    sections: mergedSections,
  };
}

export function createEmptyModernVisualConfig(): ModernVisualConfig {
  return {
    modernVisualDesignerV1: true,
    global: {},
    sections: {},
  };
}
