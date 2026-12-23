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
  buttonText?: string;
  extraText?: string;
  hidePhoto?: boolean;
  hideCountdown?: boolean;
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

export interface SectionFieldControl {
  field: "badgeText" | "titleText" | "subtitleText" | "buttonText" | "extraText";
  label: string;
  placeholder: string;
  multiline?: boolean;
}

export interface SectionEditorSpec {
  description: string;
  fields: SectionFieldControl[];
  hasPhotoControls?: boolean;
  hasCountdownToggle?: boolean;
  hasBodyScale?: boolean;
  paddingLabel?: string;
}

export function getSectionEditorSpec(
  section: DesignerSectionKey,
  invitationType: "Khitan" | "Birthday" | "Aqiqah"
): SectionEditorSpec {
  const isBirthday = invitationType === "Birthday";
  const isAqiqah = invitationType === "Aqiqah";

  switch (section) {
    case "cover":
      return {
        description: "Halaman sampul depan sebelum tamu menekan Buka Undangan.",
        hasPhotoControls: true,
        hasBodyScale: true,
        paddingLabel: "Jarak Atas & Bawah Konten Cover",
        fields: [
          {
            field: "badgeText",
            label: "Badge Atas Sampul",
            placeholder: isBirthday
              ? "You're Invited"
              : isAqiqah
              ? "Tasyakuran Aqiqah"
              : "Walimatul Khitan",
          },
          {
            field: "subtitleText",
            label: "Subjudul Sampul",
            placeholder: isBirthday
              ? "To The Birthday of"
              : isAqiqah
              ? "Undangan Aqiqah"
              : "Undangan Khitanan",
          },
          {
            field: "titleText",
            label: "Nama Utama di Cover (Override)",
            placeholder: "Kosongkan untuk memakai Nama Panggilan anak",
          },
          {
            field: "extraText",
            label: "Label Sapaan Tamu",
            placeholder: "Kepada Yth. Bapak/Ibu/Saudara/i",
          },
          {
            field: "buttonText",
            label: "Teks Tombol Buka",
            placeholder: "Buka Undangan",
          },
        ],
      };

    case "profile":
      return {
        description: "Perkenalan anak, foto portrait utama, dan nama kedua orang tua.",
        hasPhotoControls: true,
        hasBodyScale: true,
        fields: [
          {
            field: "badgeText",
            label: isBirthday ? "Badge Pembuka" : "Lafaz Bismillah / Pembuka",
            placeholder: isBirthday
              ? "A Day Full of Happiness"
              : "بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيم",
          },
          ...(!isBirthday
            ? [
                {
                  field: "extraText" as const,
                  label: "Salam Pembuka",
                  placeholder: "Assalamu'alaikum Warahmatullahi Wabarakatuh",
                },
              ]
            : []),
          {
            field: "subtitleText",
            label: "Paragraf Pembuka",
            placeholder: isBirthday
              ? "Dengan penuh sukacita, kami mengundang Bapak/Ibu/Saudara/i..."
              : isAqiqah
              ? "Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud menyelenggarakan Tasyakuran Aqiqah..."
              : "Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud menyelenggarakan tasyakuran Walimatul Khitan...",
            multiline: true,
          },
          {
            field: "titleText",
            label: "Nama Lengkap Anak (Override)",
            placeholder: "Kosongkan untuk memakai data formulir",
          },
          {
            field: "buttonText",
            label: "Label Keterangan Orang Tua",
            placeholder: isBirthday
              ? "Buah hati tercinta dari"
              : isAqiqah
              ? "Putra / Putri tercinta dari"
              : "Putra tercinta dari",
          },
        ],
      };

    case "event":
      return {
        description: "Kartu detail hari, tanggal, jam, lokasi, hitung mundur, dan tombol aksi.",
        hasCountdownToggle: true,
        hasBodyScale: true,
        fields: [
          {
            field: "badgeText",
            label: "Badge Atas",
            placeholder: "Save The Date",
          },
          {
            field: "titleText",
            label: "Judul Acara",
            placeholder: isBirthday
              ? "Birthday Party"
              : isAqiqah
              ? "Tasyakuran Aqiqah"
              : "Walimatul Khitan",
          },
          {
            field: "subtitleText",
            label: "Label Hitung Mundur",
            placeholder: isBirthday ? "Menuju Hari Pesta" : "Menuju Hari Bahagia",
          },
          {
            field: "buttonText",
            label: "Teks Tombol Lokasi",
            placeholder: "Lihat Lokasi",
          },
          {
            field: "extraText",
            label: "Teks Tombol Kalender",
            placeholder: isBirthday ? "Save The Date" : "Simpan Tanggal",
          },
        ],
      };

    case "maps":
      return {
        description: "Embed peta Google Maps dan tombol arah navigasi langsung.",
        hasBodyScale: true,
        fields: [
          {
            field: "badgeText",
            label: "Badge Atas",
            placeholder: "Google Maps",
          },
          {
            field: "titleText",
            label: "Judul Seksi",
            placeholder: "Petunjuk Arah",
          },
          {
            field: "subtitleText",
            label: "Keterangan di Bawah Peta",
            placeholder: "Ketuk tombol di bawah ini untuk membuka navigasi langsung menuju lokasi acara...",
            multiline: true,
          },
          {
            field: "buttonText",
            label: "Teks Tombol Google Maps",
            placeholder: "Buka di Google Maps",
          },
        ],
      };

    case "activities":
      return {
        description: isBirthday
          ? "Foto highlight aktivitas serta timeline susunan acara pesta."
          : "Timeline susunan / rangkaian acara.",
        hasBodyScale: true,
        fields: [
          {
            field: "badgeText",
            label: "Badge Atas",
            placeholder: isBirthday ? "Highlights" : "Susunan Acara",
          },
          {
            field: "titleText",
            label: "Judul Seksi",
            placeholder: isBirthday ? "Activities & Rundown" : "Rangkaian Acara",
          },
          {
            field: "subtitleText",
            label: "Catatan / Subjudul Tambahan (Opsional)",
            placeholder: "Contoh: Mohon hadir tepat waktu sesuai jadwal berikut",
            multiline: true,
          },
        ],
      };

    case "gallery":
      return {
        description: "Grid foto simetris, Lightbox layar penuh, dan video YouTube (jika ada).",
        hasBodyScale: true,
        fields: [
          {
            field: "badgeText",
            label: "Badge Atas",
            placeholder: isBirthday ? "Sweet Moments" : "Momen Bahagia",
          },
          {
            field: "titleText",
            label: "Judul Galeri",
            placeholder: "Galeri Foto",
          },
          {
            field: "subtitleText",
            label: "Subjudul Galeri (Opsional)",
            placeholder: "Contoh: Ketuk foto untuk melihat tampilan layar penuh",
            multiline: true,
          },
        ],
      };

    case "rsvp":
      return {
        description: "Formulir konfirmasi kehadiran dan daftar Buku Ucapan tamu.",
        hasBodyScale: true,
        fields: [
          {
            field: "badgeText",
            label: "Badge Atas",
            placeholder: isBirthday ? "RSVP & Wishes" : "RSVP & Doa",
          },
          {
            field: "titleText",
            label: "Judul Seksi",
            placeholder: isBirthday ? "Greetings & Prayers" : "Ucapan & Doa Restu",
          },
          {
            field: "subtitleText",
            label: "Kalimat Ajakan Ucapan",
            placeholder: isBirthday
              ? "Berikan ucapan ulang tahun dan konfirmasi kehadiran Anda..."
              : "Kirimkan doa terbaik serta konfirmasi kehadiran Anda...",
            multiline: true,
          },
          {
            field: "buttonText",
            label: "Teks Tombol Kirim",
            placeholder: "Kirim Ucapan",
          },
        ],
      };

    case "envelope":
      return {
        description: "Kartu rekening transfer, e-wallet, dan alamat pengiriman kado.",
        hasBodyScale: true,
        fields: [
          {
            field: "badgeText",
            label: "Badge Atas",
            placeholder: isBirthday ? "Birthday Gift" : "Tanda Kasih",
          },
          {
            field: "titleText",
            label: "Judul Seksi",
            placeholder: "Amplop Digital",
          },
          {
            field: "subtitleText",
            label: "Kalimat Pengantar Tanda Kasih",
            placeholder: "Doa restu Bapak/Ibu/Saudara/i merupakan karunia terindah bagi kami...",
            multiline: true,
          },
        ],
      };

    case "checkin":
      return {
        description: "Kartu QR Code Check-in tamu (aktif pada demo dan paket PRO).",
        hasBodyScale: true,
        fields: [
          {
            field: "badgeText",
            label: "Badge Atas",
            placeholder: isBirthday ? "Party Pass" : "Akses Masuk",
          },
          {
            field: "titleText",
            label: "Judul Seksi",
            placeholder: "Barcode Kehadiran",
          },
          {
            field: "subtitleText",
            label: "Instruksi Scan QR",
            placeholder: "Tunjukkan kode QR berikut kepada penerima tamu saat tiba di lokasi acara.",
            multiline: true,
          },
        ],
      };

    case "turut":
      return {
        description: "Daftar keluarga besar atau kerabat yang turut mengundang.",
        hasBodyScale: true,
        fields: [
          {
            field: "badgeText",
            label: "Badge Atas",
            placeholder: "Keluarga Besar",
          },
          {
            field: "titleText",
            label: "Judul Seksi",
            placeholder: "Turut Mengundang",
          },
          {
            field: "subtitleText",
            label: "Catatan Singkat (Opsional)",
            placeholder: "Contoh: Keluarga besar yang turut berbahagia",
            multiline: true,
          },
        ],
      };

    case "closing":
    default:
      return {
        description: "Foto penutup, ucapan terima kasih, nama keluarga, dan salam penutup.",
        hasPhotoControls: true,
        hasBodyScale: true,
        fields: [
          {
            field: "subtitleText",
            label: "Paragraf Ucapan Terima Kasih",
            placeholder: isBirthday
              ? "Merupakan kebahagiaan besar bagi kami apabila Bapak/Ibu, kerabat, dan sahabat berkenan hadir..."
              : "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir...",
            multiline: true,
          },
          {
            field: "badgeText",
            label: "Label Nama Keluarga",
            placeholder: isBirthday ? "With Love" : "Kami Yang Berbahagia",
          },
          {
            field: "titleText",
            label: isBirthday ? "Judul Penutup" : "Salam Penutup",
            placeholder: isBirthday
              ? "Hope to see you there!"
              : "Wassalamu'alaikum Wr. Wb.",
          },
        ],
      };
  }
}

export function createEmptyModernVisualConfig(): ModernVisualConfig {
  return {
    modernVisualDesignerV1: true,
    global: {},
    sections: {},
  };
}
