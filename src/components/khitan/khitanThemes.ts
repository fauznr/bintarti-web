export type KhitanThemeKey =
  | "khitan-1"
  | "khitan-2"
  | "khitan-3"
  | "khitan-4"
  | "khitan-5"
  | "khitan-6"
  | "khitan-7"
  | "khitan-8"
  | "aqiqah-1";

export interface KhitanThemeSpec {
  id: KhitanThemeKey;
  label: string;
  eventMode?: "khitan" | "aqiqah";
  isDark: boolean;
  defaultMusic: string;
  bgCover: string;
  bgSection: string;
  bgEvent: string;
  coverOverlay: string;
  sectionOverlay: string;
  eventOverlay: string;
  outerBg: string;
  canvasBg: string;
  accentHex: string;
  displayFont: string;
  bodyFont: string;
  coverTitleSize: string;
  sectionTitleSize: string;
  photoFrameShape: "arch" | "rounded" | "cyber";
  dividerStyle: "diamond" | "ornate" | "sparkle" | "tech";
  // Text colors
  headingColor: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  // Surfaces & controls
  coverFrameBorder: string;
  badgeClass: string;
  cardClass: string;
  innerSurfaceClass: string;
  guestCardClass: string;
  photoFrameClass: string;
  photoRingClass: string;
  btnPrimaryClass: string;
  btnSecondaryClass: string;
  countdownBoxClass: string;
  countdownValueClass: string;
  countdownLabelClass: string;
  timelineLineClass: string;
  timelineDotClass: string;
  scheduleTimeClass: string;
  inputClass: string;
  rsvpActiveClass: string;
  rsvpInactiveClass: string;
  commentCardClass: string;
  commentAvatarClass: string;
  bankCardClass: string;
  bankIconClass: string;
  copyBtnClass: string;
  dockClass: string;
  dockActiveClass: string;
  dockInactiveClass: string;
  floatingBtnClass: string;
  floatingBtnActiveClass: string;
}

const FONT_PLAYFAIR = "var(--font-playfair-display), Georgia, serif";
const FONT_BREE = "var(--font-bree-serif), Georgia, serif";
const FONT_ATMA = "'Atma', var(--font-atma), cursive";
const FONT_BUNGEE = "var(--font-bungee), sans-serif";
const FONT_AREF = "var(--font-aref-ruqaa), Georgia, serif";
const FONT_KARLA = "var(--font-karla), system-ui, -apple-system, sans-serif";

const MUSIC_ROYAL =
  "https://drive.google.com/file/d/1EuOb9geiZmSm67HnGW-akSFCN3dBnl7I/view?usp=drive_link";
const MUSIC_TRADITIONAL =
  "https://drive.google.com/file/d/17m_VVU8mZ63uw_CIYgrL0ZgwP2WNVa2a/view?usp=drive_link";
const MUSIC_ISLAMIC =
  "https://drive.google.com/file/d/1yaYjvOQ27LKDgzAXS9JOcE5uviqXelzi/view?usp=drive_link";

export const KHITAN_THEMES: Record<KhitanThemeKey, KhitanThemeSpec> = {
  "khitan-1": {
    id: "khitan-1",
    label: "Royal Nusantara",
    isDark: true,
    defaultMusic: MUSIC_ROYAL,
    bgCover: "/templates/khitan-1/bg-children.jpg",
    bgSection: "/templates/khitan-1/bg-pattern.jpg",
    bgEvent: "/templates/khitan-1/bg-leaves.jpg",
    coverOverlay:
      "linear-gradient(180deg, rgba(7,21,48,0.68) 0%, rgba(7,21,48,0.42) 48%, rgba(7,21,48,0.62) 78%, rgba(7,21,48,0.82) 100%)",
    sectionOverlay:
      "linear-gradient(180deg, rgba(7,21,48,0.64) 0%, rgba(7,21,48,0.52) 50%, rgba(7,21,48,0.72) 100%)",
    eventOverlay:
      "linear-gradient(180deg, rgba(7,21,48,0.58) 0%, rgba(7,21,48,0.46) 55%, rgba(7,21,48,0.72) 100%)",
    outerBg: "#040D1E",
    canvasBg: "#071530",
    accentHex: "#F5C451",
    displayFont: FONT_PLAYFAIR,
    bodyFont: FONT_KARLA,
    coverTitleSize: "text-[42px] sm:text-[46px] leading-[1.12]",
    sectionTitleSize: "text-[28px] sm:text-[31px] leading-[1.2]",
    photoFrameShape: "arch",
    dividerStyle: "diamond",
    headingColor: "#F5C451",
    textPrimary: "#F8FAFC",
    textSecondary: "#DCE6F8",
    textMuted: "#A5B8D8",
    coverFrameBorder: "border-amber-300/25",
    badgeClass:
      "bg-white/[0.12] text-amber-200 backdrop-blur-xl backdrop-saturate-150 shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),0_4px_14px_rgba(2,8,24,0.24)]",
    cardClass:
      "bg-gradient-to-br from-white/[0.14] via-[#1B3A7A]/[0.16] to-white/[0.03] backdrop-blur-2xl backdrop-saturate-150 shadow-[inset_0_1px_1px_rgba(255,255,255,0.34),inset_0_-1px_1px_rgba(255,255,255,0.06),0_18px_44px_rgba(2,8,24,0.42)]",
    innerSurfaceClass:
      "bg-gradient-to-br from-white/[0.11] to-white/[0.03] backdrop-blur-xl shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.22),0_4px_16px_rgba(2,8,24,0.18)]",
    guestCardClass:
      "bg-gradient-to-br from-white/[0.16] via-white/[0.07] to-white/[0.03] backdrop-blur-2xl backdrop-saturate-150 shadow-[inset_0_1px_1px_rgba(255,255,255,0.36),0_16px_38px_rgba(2,8,24,0.42)]",
    photoFrameClass: "border-[3px] border-[#F5C451]/85 shadow-[0_14px_34px_rgba(0,0,0,0.45)]",
    photoRingClass: "border border-amber-200/35",
    btnPrimaryClass:
      "bg-gradient-to-r from-[#D99B26] via-[#F2BE49] to-[#D99B26] text-[#071530] hover:brightness-105 shadow-[0_8px_22px_rgba(245,196,81,0.3)] font-extrabold",
    btnSecondaryClass:
      "bg-white/[0.12] hover:bg-white/[0.18] text-amber-100 backdrop-blur-xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),0_6px_18px_rgba(2,8,24,0.24)]",
    countdownBoxClass:
      "bg-gradient-to-b from-white/[0.15] to-white/[0.04] backdrop-blur-xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),0_8px_20px_rgba(2,8,24,0.24)]",
    countdownValueClass: "text-[#F5C451]",
    countdownLabelClass: "text-blue-100/85",
    timelineLineClass: "bg-amber-300/30",
    timelineDotClass: "bg-[#F5C451] ring-4 ring-[#F5C451]/20",
    scheduleTimeClass:
      "bg-amber-400/18 text-amber-200 backdrop-blur-md shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.2)]",
    inputClass:
      "bg-white/[0.09] backdrop-blur-md shadow-[inset_0_1px_1px_rgba(255,255,255,0.20)] text-white placeholder:text-slate-300/75 focus:bg-white/[0.14] focus:ring-2 focus:ring-[#F5C451]/45",
    rsvpActiveClass:
      "bg-[#F5C451] border-[#F5C451] text-[#071530] font-extrabold shadow-sm",
    rsvpInactiveClass:
      "bg-white/[0.09] border-transparent text-blue-100 hover:bg-white/[0.15] backdrop-blur-md shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.18)]",
    commentCardClass:
      "bg-gradient-to-br from-white/[0.11] to-white/[0.03] backdrop-blur-lg shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.20),0_6px_18px_rgba(2,8,24,0.18)]",
    commentAvatarClass:
      "bg-amber-400/20 text-[#F5C451] backdrop-blur-md shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.25)]",
    bankCardClass:
      "bg-gradient-to-br from-white/[0.13] to-white/[0.04] backdrop-blur-xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.26),0_8px_22px_rgba(2,8,24,0.22)]",
    bankIconClass: "bg-[#F5C451] text-[#071530]",
    copyBtnClass:
      "bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 backdrop-blur-md shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.25)]",
    dockClass:
      "bg-gradient-to-b from-white/[0.16] to-white/[0.07] backdrop-blur-2xl backdrop-saturate-150 shadow-[inset_0_1px_1px_rgba(255,255,255,0.36),0_14px_34px_rgba(2,8,24,0.48)]",
    dockActiveClass: "bg-[#F5C451] text-[#071530]",
    dockInactiveClass: "text-blue-100/80 hover:text-white",
    floatingBtnClass:
      "bg-gradient-to-br from-white/[0.18] to-white/[0.06] text-amber-200 backdrop-blur-2xl backdrop-saturate-150 shadow-[inset_0_1px_1px_rgba(255,255,255,0.34),0_8px_22px_rgba(2,8,24,0.38)]",
    floatingBtnActiveClass:
      "bg-[#F5C451] text-[#071530] shadow-lg",
  },

  "khitan-2": {
    id: "khitan-2",
    label: "Klasik Jawa",
    isDark: false,
    defaultMusic: MUSIC_TRADITIONAL,
    bgCover: "/templates/khitan-2/bg-cover.jpg",
    bgSection: "/templates/khitan-2/bg-sections.jpg",
    bgEvent: "/templates/khitan-2/bg-corners.jpg",
    coverOverlay:
      "linear-gradient(180deg, rgba(242,237,228,0.35) 0%, rgba(245,240,231,0.78) 28%, rgba(245,240,231,0.82) 70%, rgba(242,237,228,0.58) 100%)",
    sectionOverlay:
      "linear-gradient(180deg, rgba(245,240,231,0.68) 0%, rgba(245,240,231,0.78) 50%, rgba(245,240,231,0.72) 100%)",
    eventOverlay:
      "linear-gradient(180deg, rgba(245,240,231,0.72) 0%, rgba(245,240,231,0.80) 50%, rgba(245,240,231,0.72) 100%)",
    outerBg: "#E6DDD0",
    canvasBg: "#F2EDE4",
    accentHex: "#6B4423",
    displayFont: FONT_PLAYFAIR,
    bodyFont: FONT_KARLA,
    coverTitleSize: "text-[42px] sm:text-[46px] leading-[1.12]",
    sectionTitleSize: "text-[28px] sm:text-[31px] leading-[1.2]",
    photoFrameShape: "arch",
    dividerStyle: "ornate",
    headingColor: "#5C361B",
    textPrimary: "#362013",
    textSecondary: "#5A3F2D",
    textMuted: "#7A5E4B",
    coverFrameBorder: "border-[#8C6239]/35",
    badgeClass:
      "bg-[#EADAC5]/90 text-[#4F2F18] border border-[#8C6239]/35",
    cardClass:
      "bg-white/86 border border-[#C7B094]/65 shadow-[0_10px_30px_rgba(92,61,46,0.10)] backdrop-blur-md",
    innerSurfaceClass: "bg-[#FBF8F3]/90 border border-[#D8C4AA]/60",
    guestCardClass:
      "bg-white/88 border border-[#C7B094]/70 backdrop-blur-md shadow-md",
    photoFrameClass: "border-[3px] border-[#8C6239]/75 shadow-[0_14px_30px_rgba(92,61,46,0.18)]",
    photoRingClass: "border border-[#8C6239]/35",
    btnPrimaryClass:
      "bg-gradient-to-r from-[#5C3D2E] to-[#7D5432] hover:from-[#4A3024] hover:to-[#694527] text-[#FFFBF5] shadow-[0_8px_20px_rgba(92,61,46,0.28)] font-bold",
    btnSecondaryClass:
      "bg-[#F5ECE0] hover:bg-[#EADBC8] text-[#4F2F18] border border-[#8C6239]/40",
    countdownBoxClass:
      "bg-[#FAF5EC] border border-[#D4BEA1]/80",
    countdownValueClass: "text-[#5C361B]",
    countdownLabelClass: "text-[#7A5E4B]",
    timelineLineClass: "bg-[#8C6239]/30",
    timelineDotClass: "bg-[#7A512E] ring-4 ring-[#8C6239]/20",
    scheduleTimeClass:
      "bg-[#5C3D2E] text-[#FDF7EE]",
    inputClass:
      "bg-white border border-[#D4BEA1] text-[#362013] placeholder:text-[#9A806E] focus:border-[#7A512E] focus:ring-2 focus:ring-[#8C6239]/20",
    rsvpActiveClass:
      "bg-[#5C3D2E] border-[#5C3D2E] text-white font-bold shadow-sm",
    rsvpInactiveClass:
      "bg-white border-[#D4BEA1] text-[#5A3F2D] hover:bg-[#FAF5EC]",
    commentCardClass:
      "bg-[#FBF8F3]/95 border border-[#DFCEB8]",
    commentAvatarClass: "bg-[#EADAC5] text-[#4F2F18]",
    bankCardClass:
      "bg-[#FAF5EC] border border-[#D4BEA1]/80",
    bankIconClass: "bg-[#5C3D2E] text-[#FDF7EE]",
    copyBtnClass:
      "bg-[#5C3D2E] hover:bg-[#462D22] text-white",
    dockClass:
      "bg-[#FFFDF9]/94 border border-[#D4BEA1]/80 shadow-[0_10px_28px_rgba(92,61,46,0.16)] backdrop-blur-xl",
    dockActiveClass: "bg-[#5C3D2E] text-white",
    dockInactiveClass: "text-[#6E5240] hover:text-[#362013]",
    floatingBtnClass:
      "bg-white/92 border border-[#D4BEA1] text-[#5C3D2E] shadow-md backdrop-blur-md",
    floatingBtnActiveClass:
      "bg-[#5C3D2E] border-[#5C3D2E] text-white shadow-md",
  },

  "khitan-3": {
    id: "khitan-3",
    label: "Islamic Emerald",
    isDark: true,
    defaultMusic: MUSIC_ISLAMIC,
    bgCover: "/templates/khitan-3/bg-cover.jpg",
    bgSection: "/templates/khitan-3/bg-corners.jpg",
    bgEvent: "/templates/khitan-3/bg-corners.jpg",
    coverOverlay:
      "linear-gradient(180deg, rgba(8,60,69,0.58) 0%, rgba(9,68,78,0.68) 45%, rgba(7,52,60,0.86) 100%)",
    sectionOverlay:
      "linear-gradient(180deg, rgba(10,69,79,0.74) 0%, rgba(11,76,87,0.72) 50%, rgba(8,56,64,0.82) 100%)",
    eventOverlay:
      "linear-gradient(180deg, rgba(10,69,79,0.70) 0%, rgba(11,76,87,0.72) 50%, rgba(8,56,64,0.82) 100%)",
    outerBg: "#06363F",
    canvasBg: "#0B525D",
    accentHex: "#F3D88C",
    displayFont: FONT_BREE,
    bodyFont: FONT_KARLA,
    coverTitleSize: "text-[40px] sm:text-[44px] leading-[1.15]",
    sectionTitleSize: "text-[27px] sm:text-[30px] leading-[1.22]",
    photoFrameShape: "arch",
    dividerStyle: "ornate",
    headingColor: "#F5DC8E",
    textPrimary: "#FFFFFF",
    textSecondary: "#E0F4F6",
    textMuted: "#B0DBE0",
    coverFrameBorder: "border-[#F3D88C]/35",
    badgeClass:
      "bg-teal-950/65 text-[#F5DC8E] border border-[#F3D88C]/45 backdrop-blur-sm",
    cardClass:
      "bg-[#083F48]/78 border border-[#F3D88C]/30 shadow-[0_12px_34px_rgba(0,0,0,0.28)] backdrop-blur-md",
    innerSurfaceClass: "bg-[#06323A]/72 border border-[#F3D88C]/22",
    guestCardClass:
      "bg-[#06323A]/75 border border-[#F3D88C]/40 backdrop-blur-md shadow-lg",
    photoFrameClass: "border-[3px] border-[#F3D88C]/85 shadow-[0_14px_32px_rgba(0,0,0,0.35)]",
    photoRingClass: "border border-[#F3D88C]/40",
    btnPrimaryClass:
      "bg-gradient-to-r from-[#D8B55B] via-[#F3D88C] to-[#D8B55B] text-[#073A42] hover:brightness-105 shadow-[0_8px_22px_rgba(243,216,140,0.28)] font-extrabold",
    btnSecondaryClass:
      "bg-[#0B5561]/90 hover:bg-[#0E6674] text-[#FFF9E6] border border-[#F3D88C]/45",
    countdownBoxClass:
      "bg-[#06323A]/85 border border-[#F3D88C]/35",
    countdownValueClass: "text-[#F5DC8E]",
    countdownLabelClass: "text-teal-100/80",
    timelineLineClass: "bg-[#F3D88C]/35",
    timelineDotClass: "bg-[#F5DC8E] ring-4 ring-[#F3D88C]/20",
    scheduleTimeClass:
      "bg-[#F3D88C]/18 text-[#F5DC8E] border border-[#F3D88C]/40",
    inputClass:
      "bg-[#06323A]/80 border border-[#F3D88C]/30 text-white placeholder:text-teal-200/55 focus:border-[#F5DC8E] focus:ring-2 focus:ring-[#F5DC8E]/25",
    rsvpActiveClass:
      "bg-[#F3D88C] border-[#F3D88C] text-[#073A42] font-extrabold shadow-sm",
    rsvpInactiveClass:
      "bg-[#06323A]/70 border-[#F3D88C]/25 text-teal-50 hover:bg-[#0A4752]",
    commentCardClass:
      "bg-[#06323A]/75 border border-[#F3D88C]/22",
    commentAvatarClass: "bg-[#F3D88C]/20 text-[#F5DC8E] border border-[#F3D88C]/35",
    bankCardClass:
      "bg-[#06323A]/82 border border-[#F3D88C]/28",
    bankIconClass: "bg-[#F3D88C] text-[#073A42]",
    copyBtnClass:
      "bg-[#F3D88C]/20 hover:bg-[#F3D88C]/30 text-[#F5DC8E] border border-[#F3D88C]/40",
    dockClass:
      "bg-[#073C45]/94 border border-[#F3D88C]/35 shadow-[0_10px_28px_rgba(0,0,0,0.40)] backdrop-blur-xl",
    dockActiveClass: "bg-[#F3D88C] text-[#073A42]",
    dockInactiveClass: "text-teal-100/80 hover:text-white",
    floatingBtnClass:
      "bg-[#083F48]/92 border border-[#F3D88C]/40 text-[#F5DC8E] shadow-lg backdrop-blur-md",
    floatingBtnActiveClass:
      "bg-[#F3D88C] border-[#F3D88C] text-[#073A42] shadow-lg",
  },

  "khitan-4": {
    id: "khitan-4",
    label: "Ceria Langit Biru",
    isDark: false,
    defaultMusic: MUSIC_ISLAMIC,
    bgCover: "/templates/khitan-4/bg-cover.jpg",
    bgSection: "/templates/khitan-4/bg-sections.jpg",
    bgEvent: "/templates/khitan-4/bg-corners.jpg",
    coverOverlay:
      "linear-gradient(180deg, rgba(220,239,252,0.58) 0%, rgba(235,246,255,0.72) 50%, rgba(220,239,252,0.68) 100%)",
    sectionOverlay:
      "linear-gradient(180deg, rgba(232,244,255,0.72) 0%, rgba(240,248,255,0.80) 50%, rgba(232,244,255,0.74) 100%)",
    eventOverlay:
      "linear-gradient(180deg, rgba(232,244,255,0.66) 0%, rgba(240,248,255,0.76) 55%, rgba(232,244,255,0.72) 100%)",
    outerBg: "#CBE4F8",
    canvasBg: "#DCEFFC",
    accentHex: "#1D4ED8",
    displayFont: FONT_ATMA,
    bodyFont: FONT_KARLA,
    coverTitleSize: "text-[42px] sm:text-[46px] leading-[1.12]",
    sectionTitleSize: "text-[28px] sm:text-[32px] leading-[1.18]",
    photoFrameShape: "rounded",
    dividerStyle: "sparkle",
    headingColor: "#1D4ED8",
    textPrimary: "#0F295C",
    textSecondary: "#2F4B7C",
    textMuted: "#5471A0",
    coverFrameBorder: "border-blue-300/60",
    badgeClass:
      "bg-white/92 text-[#1D4ED8] border border-blue-200 shadow-xs",
    cardClass:
      "bg-white/88 border border-blue-200/80 shadow-[0_12px_32px_rgba(37,99,235,0.10)] backdrop-blur-md",
    innerSurfaceClass: "bg-blue-50/85 border border-blue-200/70",
    guestCardClass:
      "bg-white/90 border border-blue-200/90 backdrop-blur-md shadow-md",
    photoFrameClass: "border-[4px] border-white shadow-[0_14px_30px_rgba(37,99,235,0.18)]",
    photoRingClass: "border-2 border-blue-300/60",
    btnPrimaryClass:
      "bg-gradient-to-r from-[#1D4ED8] to-[#3B82F6] hover:from-[#1E40AF] hover:to-[#2563EB] text-white shadow-[0_8px_22px_rgba(37,99,235,0.30)] font-bold",
    btnSecondaryClass:
      "bg-blue-50 hover:bg-blue-100 text-[#1D4ED8] border border-blue-200",
    countdownBoxClass:
      "bg-blue-50/90 border border-blue-200/80",
    countdownValueClass: "text-[#1D4ED8]",
    countdownLabelClass: "text-[#4D6A9C]",
    timelineLineClass: "bg-blue-300/60",
    timelineDotClass: "bg-[#2563EB] ring-4 ring-blue-200",
    scheduleTimeClass:
      "bg-[#2563EB] text-white",
    inputClass:
      "bg-white border border-blue-200 text-[#0F295C] placeholder:text-slate-400 focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20",
    rsvpActiveClass:
      "bg-[#2563EB] border-[#2563EB] text-white font-bold shadow-sm",
    rsvpInactiveClass:
      "bg-white border-blue-200 text-[#2F4B7C] hover:bg-blue-50",
    commentCardClass:
      "bg-blue-50/65 border border-blue-100",
    commentAvatarClass: "bg-blue-100 text-[#1D4ED8]",
    bankCardClass:
      "bg-blue-50/85 border border-blue-200/80",
    bankIconClass: "bg-[#2563EB] text-white",
    copyBtnClass:
      "bg-[#2563EB] hover:bg-[#1D4ED8] text-white",
    dockClass:
      "bg-white/95 border border-blue-200/90 shadow-[0_10px_28px_rgba(37,99,235,0.16)] backdrop-blur-xl",
    dockActiveClass: "bg-[#2563EB] text-white",
    dockInactiveClass: "text-[#4D6A9C] hover:text-[#0F295C]",
    floatingBtnClass:
      "bg-white/95 border border-blue-200 text-[#1D4ED8] shadow-md backdrop-blur-md",
    floatingBtnActiveClass:
      "bg-[#2563EB] border-[#2563EB] text-white shadow-md",
  },

  "khitan-5": {
    id: "khitan-5",
    label: "Cyber Neon Gaming",
    isDark: true,
    defaultMusic: MUSIC_ROYAL,
    bgCover: "/templates/khitan-5/bg-cover.jpg",
    bgSection: "/templates/khitan-5/bg-sections.jpg",
    bgEvent: "/templates/khitan-5/bg-corners.jpg",
    coverOverlay:
      "linear-gradient(180deg, rgba(2,6,23,0.68) 0%, rgba(2,6,23,0.52) 48%, rgba(2,6,23,0.82) 100%)",
    sectionOverlay:
      "linear-gradient(180deg, rgba(2,6,23,0.72) 0%, rgba(2,6,23,0.64) 50%, rgba(2,6,23,0.78) 100%)",
    eventOverlay:
      "linear-gradient(180deg, rgba(2,6,23,0.70) 0%, rgba(2,6,23,0.60) 55%, rgba(2,6,23,0.82) 100%)",
    outerBg: "#01040F",
    canvasBg: "#020617",
    accentHex: "#D8FF57",
    displayFont: FONT_BUNGEE,
    bodyFont: FONT_KARLA,
    coverTitleSize: "text-[30px] sm:text-[34px] leading-[1.2] tracking-wide",
    sectionTitleSize: "text-[21px] sm:text-[24px] leading-[1.25] tracking-wide",
    photoFrameShape: "cyber",
    dividerStyle: "tech",
    headingColor: "#D8FF57",
    textPrimary: "#F8FAFC",
    textSecondary: "#CBD5E1",
    textMuted: "#94A3B8",
    coverFrameBorder: "border-sky-400/35",
    badgeClass:
      "bg-sky-500/15 text-sky-300 border border-sky-400/45 backdrop-blur-sm",
    cardClass:
      "bg-slate-900/82 border border-sky-400/30 shadow-[0_12px_36px_rgba(14,165,233,0.14)] backdrop-blur-md",
    innerSurfaceClass: "bg-slate-950/80 border border-sky-400/25",
    guestCardClass:
      "bg-slate-900/85 border border-sky-400/40 backdrop-blur-md shadow-[0_0_24px_rgba(56,189,248,0.16)]",
    photoFrameClass:
      "border-2 border-sky-400/85 shadow-[0_0_28px_rgba(56,189,248,0.28)]",
    photoRingClass: "border border-[#D8FF57]/40",
    btnPrimaryClass:
      "bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#38BDF8] hover:brightness-110 text-slate-950 font-extrabold shadow-[0_8px_24px_rgba(56,189,248,0.32)]",
    btnSecondaryClass:
      "bg-slate-900/90 hover:bg-slate-800 text-sky-200 border border-sky-400/45",
    countdownBoxClass:
      "bg-slate-950/90 border border-sky-400/35",
    countdownValueClass: "text-[#D8FF57]",
    countdownLabelClass: "text-sky-300/80",
    timelineLineClass: "bg-sky-400/35",
    timelineDotClass: "bg-[#D8FF57] ring-4 ring-sky-400/25",
    scheduleTimeClass:
      "bg-sky-500/20 text-sky-200 border border-sky-400/40",
    inputClass:
      "bg-slate-950/85 border border-sky-400/30 text-white placeholder:text-slate-400 focus:border-[#D8FF57] focus:ring-2 focus:ring-[#D8FF57]/20",
    rsvpActiveClass:
      "bg-[#D8FF57] border-[#D8FF57] text-slate-950 font-extrabold shadow-sm",
    rsvpInactiveClass:
      "bg-slate-950/75 border-sky-400/25 text-slate-200 hover:bg-slate-900",
    commentCardClass:
      "bg-slate-950/80 border border-sky-400/22",
    commentAvatarClass: "bg-sky-500/20 text-[#D8FF57] border border-sky-400/40",
    bankCardClass:
      "bg-slate-950/85 border border-sky-400/30",
    bankIconClass: "bg-[#38BDF8] text-slate-950",
    copyBtnClass:
      "bg-[#D8FF57] hover:bg-[#c8f042] text-slate-950 font-extrabold",
    dockClass:
      "bg-slate-950/94 border border-sky-400/35 shadow-[0_10px_30px_rgba(0,0,0,0.55)] backdrop-blur-xl",
    dockActiveClass: "bg-[#D8FF57] text-slate-950",
    dockInactiveClass: "text-sky-200/75 hover:text-white",
    floatingBtnClass:
      "bg-slate-900/92 border border-sky-400/45 text-sky-300 shadow-lg backdrop-blur-md",
    floatingBtnActiveClass:
      "bg-[#D8FF57] border-[#D8FF57] text-slate-950 shadow-lg",
  },

  "khitan-6": {
    id: "khitan-6",
    label: "Batik Parang Elegan",
    isDark: true,
    defaultMusic: MUSIC_TRADITIONAL,
    bgCover: "/templates/khitan-6/bg-cover.jpg",
    bgSection: "/templates/khitan-6/bg-sections.jpg",
    bgEvent: "/templates/khitan-6/bg-corners.jpg",
    coverOverlay:
      "linear-gradient(180deg, rgba(19,15,10,0.62) 0%, rgba(19,15,10,0.56) 50%, rgba(19,15,10,0.84) 100%)",
    sectionOverlay:
      "linear-gradient(180deg, rgba(19,15,10,0.72) 0%, rgba(19,15,10,0.66) 50%, rgba(19,15,10,0.80) 100%)",
    eventOverlay:
      "linear-gradient(180deg, rgba(19,15,10,0.70) 0%, rgba(19,15,10,0.62) 55%, rgba(19,15,10,0.80) 100%)",
    outerBg: "#0B0805",
    canvasBg: "#130F0A",
    accentHex: "#E0B462",
    displayFont: FONT_AREF,
    bodyFont: FONT_KARLA,
    coverTitleSize: "text-[42px] sm:text-[46px] leading-[1.15]",
    sectionTitleSize: "text-[29px] sm:text-[32px] leading-[1.22]",
    photoFrameShape: "arch",
    dividerStyle: "diamond",
    headingColor: "#E4BA6B",
    textPrimary: "#F6F0E6",
    textSecondary: "#DFD4C0",
    textMuted: "#B7A68C",
    coverFrameBorder: "border-[#E0B462]/35",
    badgeClass:
      "bg-[#281E12]/85 text-[#E8C882] border border-[#E0B462]/40 backdrop-blur-sm",
    cardClass:
      "bg-[#1C150E]/82 border border-[#E0B462]/28 shadow-[0_14px_38px_rgba(0,0,0,0.50)] backdrop-blur-md",
    innerSurfaceClass: "bg-[#140F09]/80 border border-[#E0B462]/22",
    guestCardClass:
      "bg-[#1A130C]/82 border border-[#E0B462]/38 backdrop-blur-md shadow-lg",
    photoFrameClass: "border-[3px] border-[#E0B462]/80 shadow-[0_14px_34px_rgba(0,0,0,0.55)]",
    photoRingClass: "border border-[#E0B462]/35",
    btnPrimaryClass:
      "bg-gradient-to-r from-[#B8893E] via-[#DFB361] to-[#B8893E] text-[#1A130C] hover:brightness-105 shadow-[0_8px_24px_rgba(224,180,98,0.28)] font-extrabold",
    btnSecondaryClass:
      "bg-[#2A2014]/90 hover:bg-[#382B1B] text-[#F5E7CE] border border-[#E0B462]/40",
    countdownBoxClass:
      "bg-[#140F09]/88 border border-[#E0B462]/32",
    countdownValueClass: "text-[#E8C882]",
    countdownLabelClass: "text-[#CBBBA0]",
    timelineLineClass: "bg-[#E0B462]/30",
    timelineDotClass: "bg-[#E0B462] ring-4 ring-[#E0B462]/20",
    scheduleTimeClass:
      "bg-[#E0B462]/18 text-[#E8C882] border border-[#E0B462]/38",
    inputClass:
      "bg-[#140F09]/85 border border-[#E0B462]/28 text-[#F6F0E6] placeholder:text-[#9A8971] focus:border-[#E0B462] focus:ring-2 focus:ring-[#E0B462]/25",
    rsvpActiveClass:
      "bg-[#E0B462] border-[#E0B462] text-[#1A130C] font-extrabold shadow-sm",
    rsvpInactiveClass:
      "bg-[#140F09]/75 border-[#E0B462]/25 text-[#DFD4C0] hover:bg-[#241B11]",
    commentCardClass:
      "bg-[#140F09]/80 border border-[#E0B462]/22",
    commentAvatarClass: "bg-[#E0B462]/20 text-[#E8C882] border border-[#E0B462]/35",
    bankCardClass:
      "bg-[#140F09]/85 border border-[#E0B462]/28",
    bankIconClass: "bg-[#E0B462] text-[#1A130C]",
    copyBtnClass:
      "bg-[#E0B462]/20 hover:bg-[#E0B462]/30 text-[#E8C882] border border-[#E0B462]/40",
    dockClass:
      "bg-[#18120B]/95 border border-[#E0B462]/32 shadow-[0_10px_30px_rgba(0,0,0,0.55)] backdrop-blur-xl",
    dockActiveClass: "bg-[#E0B462] text-[#1A130C]",
    dockInactiveClass: "text-[#DFD4C0]/75 hover:text-[#F6F0E6]",
    floatingBtnClass:
      "bg-[#1C150E]/92 border border-[#E0B462]/40 text-[#E8C882] shadow-lg backdrop-blur-md",
    floatingBtnActiveClass:
      "bg-[#E0B462] border-[#E0B462] text-[#1A130C] shadow-lg",
  },

  "khitan-7": {
    id: "khitan-7",
    label: "Tropis Pantai Ceria",
    isDark: false,
    defaultMusic: MUSIC_ISLAMIC,
    bgCover: "/templates/khitan-7/bg-cover.jpg",
    bgSection: "/templates/khitan-7/bg-sections.jpg",
    bgEvent: "/templates/khitan-7/bg-corners.jpg",
    coverOverlay:
      "linear-gradient(180deg, rgba(255,247,237,0.45) 0%, rgba(255,255,255,0.72) 48%, rgba(224,242,254,0.72) 100%)",
    sectionOverlay:
      "linear-gradient(180deg, rgba(224,242,254,0.60) 0%, rgba(240,249,255,0.72) 50%, rgba(224,242,254,0.65) 100%)",
    eventOverlay:
      "linear-gradient(180deg, rgba(255,247,237,0.55) 0%, rgba(255,255,255,0.74) 50%, rgba(224,242,254,0.72) 100%)",
    outerBg: "#CBEAFE",
    canvasBg: "#E0F2FE",
    accentHex: "#EA580C",
    displayFont: FONT_ATMA,
    bodyFont: FONT_KARLA,
    coverTitleSize: "text-[42px] sm:text-[46px] leading-[1.12]",
    sectionTitleSize: "text-[28px] sm:text-[32px] leading-[1.18]",
    photoFrameShape: "rounded",
    dividerStyle: "sparkle",
    headingColor: "#EA580C",
    textPrimary: "#0C4A6E",
    textSecondary: "#155E75",
    textMuted: "#3B7A94",
    coverFrameBorder: "border-white/75",
    badgeClass:
      "bg-white/92 text-[#C2410C] border border-orange-200 shadow-xs",
    cardClass:
      "bg-white/90 border border-white/90 shadow-[0_12px_34px_rgba(12,74,110,0.14)] backdrop-blur-md",
    innerSurfaceClass: "bg-sky-50/90 border border-sky-200/75",
    guestCardClass:
      "bg-white/92 border border-orange-200/80 backdrop-blur-md shadow-md",
    photoFrameClass: "border-[4px] border-white shadow-[0_14px_30px_rgba(12,74,110,0.20)]",
    photoRingClass: "border-2 border-orange-300/70",
    btnPrimaryClass:
      "bg-gradient-to-r from-[#EA580C] to-[#F97316] hover:from-[#C2410C] hover:to-[#EA580C] text-white shadow-[0_8px_22px_rgba(234,88,12,0.32)] font-bold",
    btnSecondaryClass:
      "bg-sky-50 hover:bg-sky-100 text-[#0C4A6E] border border-sky-200",
    countdownBoxClass:
      "bg-orange-50/90 border border-orange-200/80",
    countdownValueClass: "text-[#EA580C]",
    countdownLabelClass: "text-[#0C4A6E]/80",
    timelineLineClass: "bg-orange-300/65",
    timelineDotClass: "bg-[#EA580C] ring-4 ring-orange-200",
    scheduleTimeClass:
      "bg-[#EA580C] text-white",
    inputClass:
      "bg-white border border-sky-200 text-[#0C4A6E] placeholder:text-slate-400 focus:border-[#EA580C] focus:ring-2 focus:ring-orange-500/20",
    rsvpActiveClass:
      "bg-[#EA580C] border-[#EA580C] text-white font-bold shadow-sm",
    rsvpInactiveClass:
      "bg-white border-sky-200 text-[#155E75] hover:bg-sky-50",
    commentCardClass:
      "bg-sky-50/75 border border-sky-100",
    commentAvatarClass: "bg-orange-100 text-[#C2410C]",
    bankCardClass:
      "bg-sky-50/90 border border-sky-200/80",
    bankIconClass: "bg-[#EA580C] text-white",
    copyBtnClass:
      "bg-[#EA580C] hover:bg-[#C2410C] text-white",
    dockClass:
      "bg-white/95 border border-sky-200/90 shadow-[0_10px_28px_rgba(12,74,110,0.18)] backdrop-blur-xl",
    dockActiveClass: "bg-[#EA580C] text-white",
    dockInactiveClass: "text-[#155E75] hover:text-[#0C4A6E]",
    floatingBtnClass:
      "bg-white/95 border border-orange-200 text-[#EA580C] shadow-md backdrop-blur-md",
    floatingBtnActiveClass:
      "bg-[#EA580C] border-[#EA580C] text-white shadow-md",
  },

  "khitan-8": {
    id: "khitan-8",
    label: "Minimalis Islami",
    isDark: false,
    defaultMusic: MUSIC_ISLAMIC,
    bgCover: "/templates/khitan-8/bg-cover.jpg",
    bgSection: "/templates/khitan-8/bg-sections.jpg",
    bgEvent: "/templates/khitan-8/bg-corners.jpg",
    coverOverlay:
      "linear-gradient(180deg, rgba(244,247,247,0.52) 0%, rgba(248,250,250,0.72) 50%, rgba(244,247,247,0.68) 100%)",
    sectionOverlay:
      "linear-gradient(180deg, rgba(245,248,248,0.66) 0%, rgba(249,251,251,0.78) 50%, rgba(245,248,248,0.70) 100%)",
    eventOverlay:
      "linear-gradient(180deg, rgba(245,248,248,0.66) 0%, rgba(249,251,251,0.78) 50%, rgba(245,248,248,0.70) 100%)",
    outerBg: "#E5ECEB",
    canvasBg: "#F3F6F6",
    accentHex: "#0F766E",
    displayFont: FONT_AREF,
    bodyFont: FONT_KARLA,
    coverTitleSize: "text-[42px] sm:text-[46px] leading-[1.15]",
    sectionTitleSize: "text-[29px] sm:text-[32px] leading-[1.22]",
    photoFrameShape: "arch",
    dividerStyle: "ornate",
    headingColor: "#0F766E",
    textPrimary: "#1F2937",
    textSecondary: "#475569",
    textMuted: "#64748B",
    coverFrameBorder: "border-teal-700/20",
    badgeClass:
      "bg-teal-50/95 text-[#0F766E] border border-teal-200/90",
    cardClass:
      "bg-white/90 border border-slate-200/85 shadow-[0_10px_30px_rgba(15,118,110,0.08)] backdrop-blur-md",
    innerSurfaceClass: "bg-teal-50/55 border border-teal-200/60",
    guestCardClass:
      "bg-white/92 border border-teal-200/80 backdrop-blur-md shadow-sm",
    photoFrameClass: "border-[3px] border-[#0F766E]/60 shadow-[0_14px_30px_rgba(15,118,110,0.14)]",
    photoRingClass: "border border-teal-600/25",
    btnPrimaryClass:
      "bg-gradient-to-r from-[#0F766E] to-[#14B8A6] hover:from-[#0D5F59] hover:to-[#0F766E] text-white shadow-[0_8px_22px_rgba(15,118,110,0.26)] font-bold",
    btnSecondaryClass:
      "bg-teal-50 hover:bg-teal-100 text-[#0F766E] border border-teal-200",
    countdownBoxClass:
      "bg-teal-50/75 border border-teal-200/75",
    countdownValueClass: "text-[#0F766E]",
    countdownLabelClass: "text-slate-500",
    timelineLineClass: "bg-teal-300/60",
    timelineDotClass: "bg-[#0F766E] ring-4 ring-teal-100",
    scheduleTimeClass:
      "bg-[#0F766E] text-white",
    inputClass:
      "bg-white border border-slate-200 text-[#1F2937] placeholder:text-slate-400 focus:border-[#0F766E] focus:ring-2 focus:ring-teal-500/20",
    rsvpActiveClass:
      "bg-[#0F766E] border-[#0F766E] text-white font-bold shadow-sm",
    rsvpInactiveClass:
      "bg-white border-slate-200 text-slate-600 hover:bg-teal-50/60",
    commentCardClass:
      "bg-slate-50/90 border border-slate-200/75",
    commentAvatarClass: "bg-teal-100 text-[#0F766E]",
    bankCardClass:
      "bg-teal-50/60 border border-teal-200/70",
    bankIconClass: "bg-[#0F766E] text-white",
    copyBtnClass:
      "bg-[#0F766E] hover:bg-[#0D5F59] text-white",
    dockClass:
      "bg-white/95 border border-slate-200/90 shadow-[0_10px_28px_rgba(15,23,42,0.12)] backdrop-blur-xl",
    dockActiveClass: "bg-[#0F766E] text-white",
    dockInactiveClass: "text-slate-500 hover:text-slate-900",
    floatingBtnClass:
      "bg-white/95 border border-teal-200 text-[#0F766E] shadow-md backdrop-blur-md",
    floatingBtnActiveClass:
      "bg-[#0F766E] border-[#0F766E] text-white shadow-md",
  },

  "aqiqah-1": {
    id: "aqiqah-1",
    label: "Aqiqah Baby Blue",
    eventMode: "aqiqah",
    isDark: false,
    defaultMusic: MUSIC_ISLAMIC,
    bgCover: "/templates/aqiqah-1/bg-cover.jpg",
    bgSection: "/templates/aqiqah-1/bg-sections.jpg",
    bgEvent: "/templates/aqiqah-1/bg-corners.jpg",
    coverOverlay:
      "linear-gradient(180deg, rgba(240,249,255,0.38) 0%, rgba(240,249,255,0.68) 48%, rgba(224,242,254,0.45) 100%)",
    sectionOverlay:
      "linear-gradient(180deg, rgba(240,249,255,0.45) 0%, rgba(255,255,255,0.68) 50%, rgba(240,249,255,0.52) 100%)",
    eventOverlay:
      "linear-gradient(180deg, rgba(240,249,255,0.55) 0%, rgba(248,252,255,0.75) 50%, rgba(240,249,255,0.58) 100%)",
    outerBg: "#D6EEFC",
    canvasBg: "#F0F9FF",
    accentHex: "#0284C7",
    displayFont: FONT_PLAYFAIR,
    bodyFont: FONT_KARLA,
    coverTitleSize: "text-[42px] sm:text-[46px] leading-[1.12]",
    sectionTitleSize: "text-[28px] sm:text-[31px] leading-[1.2]",
    photoFrameShape: "arch",
    dividerStyle: "sparkle",
    headingColor: "#0369A1",
    textPrimary: "#0C4A6E",
    textSecondary: "#1E587A",
    textMuted: "#4B809E",
    coverFrameBorder: "border-sky-300/60",
    badgeClass:
      "bg-white/92 text-[#0284C7] border border-sky-200/90 shadow-xs",
    cardClass:
      "bg-white/92 border border-sky-200/80 shadow-[0_12px_32px_rgba(2,132,199,0.10)] backdrop-blur-md",
    innerSurfaceClass: "bg-sky-50/80 border border-sky-200/70",
    guestCardClass:
      "bg-white/92 border border-sky-200/90 backdrop-blur-md shadow-md",
    photoFrameClass:
      "border-[4px] border-white shadow-[0_14px_30px_rgba(2,132,199,0.16)]",
    photoRingClass: "border-2 border-sky-300/70",
    btnPrimaryClass:
      "bg-gradient-to-r from-[#0284C7] to-[#38BDF8] hover:from-[#0369A1] hover:to-[#0284C7] text-white shadow-[0_8px_22px_rgba(2,132,199,0.28)] font-bold",
    btnSecondaryClass:
      "bg-sky-50 hover:bg-sky-100 text-[#0369A1] border border-sky-200",
    countdownBoxClass: "bg-sky-50/95 border border-sky-200/80",
    countdownValueClass: "text-[#0284C7]",
    countdownLabelClass: "text-[#1E587A]",
    timelineLineClass: "bg-sky-300/70",
    timelineDotClass: "bg-[#0284C7] ring-4 ring-sky-200",
    scheduleTimeClass: "bg-[#0284C7] text-white",
    inputClass:
      "bg-white border border-sky-200 text-[#0C4A6E] placeholder:text-slate-400 focus:border-[#0284C7] focus:ring-2 focus:ring-sky-500/20",
    rsvpActiveClass:
      "bg-[#0284C7] border-[#0284C7] text-white font-bold shadow-sm",
    rsvpInactiveClass:
      "bg-white border-sky-200 text-[#1E587A] hover:bg-sky-50",
    commentCardClass: "bg-sky-50/70 border border-sky-100",
    commentAvatarClass: "bg-sky-100 text-[#0369A1]",
    bankCardClass: "bg-sky-50/85 border border-sky-200/80",
    bankIconClass: "bg-[#0284C7] text-white",
    copyBtnClass: "bg-[#0284C7] hover:bg-[#0369A1] text-white",
    dockClass:
      "bg-white/95 border border-sky-200/90 shadow-[0_10px_28px_rgba(2,132,199,0.16)] backdrop-blur-xl",
    dockActiveClass: "bg-gradient-to-r from-[#0284C7] to-[#38BDF8] text-white",
    dockInactiveClass: "text-[#1E587A]/75 hover:text-[#0284C7]",
    floatingBtnClass:
      "bg-white/95 border border-sky-200 text-[#0284C7] shadow-md backdrop-blur-md",
    floatingBtnActiveClass:
      "bg-[#0284C7] border-[#0284C7] text-white shadow-md",
  },
};

export function normalizeKhitanTheme(rawTheme?: string | null): KhitanThemeKey {
  const normalized = (rawTheme || "khitan-1").toLowerCase().trim().replace(/\s+/g, "-");
  if (normalized in KHITAN_THEMES) {
    return normalized as KhitanThemeKey;
  }
  if (normalized.includes("aqiqah")) {
    return "aqiqah-1";
  }
  return "khitan-1";
}
