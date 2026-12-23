export type BirthdayThemeKey =
  | "birthday-1"
  | "birthday-2"
  | "birthday-3"
  | "birthday-4"
  | "birthday-5"
  | "birthday-6"
  | "birthday-7"
  | "birthday-8";

export interface BirthdaySectionBgs {
  cover: string;
  profile: string;
  event: string;
  maps: string;
  activities: string;
  gallery: string;
  rsvp: string;
  envelope: string;
  checkin: string;
  turut: string;
  closing: string;
}

export interface BirthdayThemeSpec {
  id: BirthdayThemeKey;
  label: string;
  defaultMusic: string;
  bgs: BirthdaySectionBgs;
  coverOverlay: string;
  sectionOverlay: string;
  outerBg: string;
  canvasBg: string;
  galleryBg: string;
  accentHex: string;
  confettiColors: string[];
  // Official catalog typography
  displayFont: string;
  bodyFont: string;
  coverTitleSize: string;
  sectionTitleSize: string;
  hideCoverEyebrow?: boolean;
  coverTopPaddingClass?: string;
  // Demo defaults
  demoChildFullName: string;
  demoChildNickname: string;
  demoAge: string;
  demoParents: string;
  demoChildPhoto: string;
  demoActivitiesPhoto: string;
  demoGallery: string[];
  // Colors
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

const FONT_ATMA = "var(--font-atma), 'Atma', cursive";
const FONT_AVERIA = "var(--font-averia), 'Averia Gruesa Libre', sans-serif";
const FONT_BREE = "var(--font-bree-serif), Georgia, serif";
const FONT_COOKIE = "var(--font-cookie), cursive";
const FONT_BETH = "var(--font-beth-ellen), cursive";
const FONT_BUNGEE = "var(--font-bungee), sans-serif";
const FONT_BUNGEE_INLINE = "var(--font-bungee-inline), sans-serif";
const FONT_KARLA = "var(--font-karla), system-ui, -apple-system, sans-serif";

const DEFAULT_BIRTHDAY_MUSIC =
  "https://drive.google.com/file/d/1dtuutyBPZnthZq-T5vDvARRjBiEjVGuQ/view?usp=drive_link";

export const BIRTHDAY_THEMES: Record<BirthdayThemeKey, BirthdayThemeSpec> = {
  // 1. SWEET SUNNY PARTY — Sky Blue, Sunny Yellow, Pink Magenta (#E91E63) + Atma / Averia
  "birthday-1": {
    id: "birthday-1",
    label: "Sweet Sunny Party",
    defaultMusic: DEFAULT_BIRTHDAY_MUSIC,
    bgs: {
      cover: "/templates/birthday-1/bg-cover.jpg",
      profile: "/templates/birthday-1/bg-profile.jpg",
      event: "/templates/birthday-1/bg-event.jpg",
      maps: "/templates/birthday-1/bg-event.jpg",
      activities: "/templates/birthday-1/bg-event.jpg",
      gallery: "/templates/birthday-1/bg-profile.jpg",
      rsvp: "/templates/birthday-1/bg-event.jpg",
      envelope: "/templates/birthday-1/bg-profile.jpg",
      checkin: "/templates/birthday-1/bg-event.jpg",
      turut: "/templates/birthday-1/bg-profile.jpg",
      closing: "/templates/birthday-1/bg-cover.jpg",
    },
    coverOverlay:
      "linear-gradient(180deg, rgba(255,250,230,0.45) 0%, rgba(255,248,214,0.68) 48%, rgba(255,248,220,0.52) 100%)",
    sectionOverlay:
      "linear-gradient(180deg, rgba(224,242,254,0.58) 0%, rgba(248,252,255,0.74) 50%, rgba(224,242,254,0.62) 100%)",
    outerBg: "#BBDDF6",
    canvasBg: "#CBE5F8",
    galleryBg: "#FFF7CC",
    accentHex: "#E91E63",
    confettiColors: ["#FF69B4", "#BA55D3", "#FFD700", "#00BFFF", "#7FFF00"],
    displayFont: FONT_ATMA,
    bodyFont: FONT_AVERIA,
    coverTitleSize: "text-[44px] sm:text-[48px] leading-[1.1]",
    sectionTitleSize: "text-[30px] sm:text-[34px] leading-[1.18]",
    demoChildFullName: "Kanaya Almirha",
    demoChildNickname: "Kanaya",
    demoAge: "5",
    demoParents: "Bapak Hendra Pratama & Ibu Sari Dewi",
    demoChildPhoto: "/templates/birthday-1/kid-1.jpg",
    demoActivitiesPhoto: "/templates/birthday-1/kid-2.jpg",
    demoGallery: [
      "/templates/birthday-1/kid-1.jpg",
      "/templates/birthday-1/kid-2.jpg",
      "/templates/birthday-1/kid-3.jpg",
    ],
    headingColor: "#E91E63",
    textPrimary: "#1E4D2B",
    textSecondary: "#355E42",
    textMuted: "#5A7D65",
    coverFrameBorder: "border-white/70",
    badgeClass:
      "bg-purple-100/95 text-purple-700 border border-purple-200/80 shadow-xs",
    cardClass:
      "bg-white/90 border border-white/90 shadow-[0_12px_34px_rgba(233,30,99,0.12)] backdrop-blur-md",
    innerSurfaceClass: "bg-pink-50/75 border border-pink-200/65",
    guestCardClass:
      "bg-white/90 border border-pink-200/80 backdrop-blur-md shadow-md",
    photoFrameClass:
      "border-[4px] border-white shadow-[0_14px_32px_rgba(233,30,99,0.18)]",
    photoRingClass: "border-2 border-pink-300/70",
    btnPrimaryClass:
      "bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white shadow-[0_8px_22px_rgba(233,30,99,0.32)] font-bold",
    btnSecondaryClass:
      "bg-pink-50 hover:bg-pink-100 text-[#C2185B] border border-pink-200",
    countdownBoxClass: "bg-amber-50/95 border border-amber-200/80",
    countdownValueClass: "text-[#E91E63]",
    countdownLabelClass: "text-[#1E4D2B]/75",
    timelineLineClass: "bg-pink-300/70",
    timelineDotClass: "bg-[#E91E63] ring-4 ring-pink-200",
    scheduleTimeClass: "bg-[#E91E63] text-white",
    inputClass:
      "bg-white border border-pink-200 text-[#1E4D2B] placeholder:text-slate-400 focus:border-[#E91E63] focus:ring-2 focus:ring-pink-500/20",
    rsvpActiveClass:
      "bg-[#E91E63] border-[#E91E63] text-white font-bold shadow-sm",
    rsvpInactiveClass:
      "bg-white border-pink-200 text-[#355E42] hover:bg-pink-50",
    commentCardClass: "bg-pink-50/60 border border-pink-100",
    commentAvatarClass: "bg-pink-100 text-[#E91E63]",
    bankCardClass: "bg-pink-50/75 border border-pink-200/75",
    bankIconClass: "bg-[#E91E63] text-white",
    copyBtnClass: "bg-[#E91E63] hover:bg-pink-600 text-white",
    dockClass:
      "bg-white/95 border border-pink-200/80 shadow-[0_10px_28px_rgba(233,30,99,0.16)] backdrop-blur-xl",
    dockActiveClass: "bg-gradient-to-r from-pink-500 to-purple-500 text-white",
    dockInactiveClass: "text-slate-500 hover:text-[#E91E63]",
    floatingBtnClass:
      "bg-white/95 border border-pink-200 text-[#E91E63] shadow-md backdrop-blur-md",
    floatingBtnActiveClass:
      "bg-[#E91E63] border-[#E91E63] text-white shadow-md",
  },

  // 2. SAFARI JUNGLE FRIENDS — Cream Parchment & Emerald Green (#059669) + Atma / Averia
  "birthday-2": {
    id: "birthday-2",
    label: "Safari Jungle Friends",
    defaultMusic: DEFAULT_BIRTHDAY_MUSIC,
    bgs: {
      cover: "/templates/birthday-2/bg-cover.jpg",
      profile: "/templates/birthday-2/bg-profile.jpg",
      event: "/templates/birthday-2/bg-event.jpg",
      maps: "/templates/birthday-2/bg-maps.jpg",
      activities: "/templates/birthday-2/bg-activities.jpg",
      gallery: "/templates/birthday-2/bg-plain.jpg",
      rsvp: "/templates/birthday-2/bg-rsvp.jpg",
      envelope: "/templates/birthday-2/bg-envelope.jpg",
      checkin: "/templates/birthday-2/bg-checkin.jpg",
      turut: "/templates/birthday-2/bg-turut.jpg",
      closing: "/templates/birthday-2/bg-closing.jpg",
    },
    coverOverlay:
      "linear-gradient(180deg, rgba(247,245,240,0.45) 0%, rgba(247,245,240,0.72) 48%, rgba(247,245,240,0.48) 100%)",
    sectionOverlay:
      "linear-gradient(180deg, rgba(247,245,240,0.62) 0%, rgba(249,247,243,0.76) 50%, rgba(247,245,240,0.66) 100%)",
    outerBg: "#E8E3D8",
    canvasBg: "#F7F5F0",
    galleryBg: "#EFEBE4",
    accentHex: "#059669",
    confettiColors: ["#10B981", "#059669", "#34D399", "#F59E0B", "#A7F3D0"],
    displayFont: FONT_ATMA,
    bodyFont: FONT_AVERIA,
    coverTitleSize: "text-[44px] sm:text-[48px] leading-[1.1]",
    sectionTitleSize: "text-[30px] sm:text-[34px] leading-[1.18]",
    demoChildFullName: "Kanaya Almirha",
    demoChildNickname: "Kanaya",
    demoAge: "5",
    demoParents: "Bapak Hendra Pratama & Ibu Sari Dewi",
    demoChildPhoto: "/templates/birthday-2/kid-1.jpg",
    demoActivitiesPhoto: "/templates/birthday-2/kid-2.jpg",
    demoGallery: [
      "/templates/birthday-2/kid-1.jpg",
      "/templates/birthday-2/kid-2.jpg",
      "/templates/birthday-2/kid-3.jpg",
    ],
    headingColor: "#059669",
    textPrimary: "#2D3E2B",
    textSecondary: "#455B43",
    textMuted: "#6B8068",
    coverFrameBorder: "border-emerald-700/20",
    badgeClass:
      "bg-emerald-100/95 text-emerald-800 border border-emerald-200/80 shadow-xs",
    cardClass:
      "bg-white/90 border border-emerald-200/70 shadow-[0_12px_32px_rgba(5,150,105,0.10)] backdrop-blur-md",
    innerSurfaceClass: "bg-emerald-50/75 border border-emerald-200/65",
    guestCardClass:
      "bg-white/92 border border-emerald-200/80 backdrop-blur-md shadow-md",
    photoFrameClass:
      "border-[4px] border-white shadow-[0_14px_30px_rgba(5,150,105,0.16)]",
    photoRingClass: "border-2 border-emerald-300/70",
    btnPrimaryClass:
      "bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-[0_8px_22px_rgba(5,150,105,0.28)] font-bold",
    btnSecondaryClass:
      "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200",
    countdownBoxClass: "bg-emerald-50/90 border border-emerald-200/80",
    countdownValueClass: "text-[#059669]",
    countdownLabelClass: "text-[#455B43]",
    timelineLineClass: "bg-emerald-300/70",
    timelineDotClass: "bg-[#059669] ring-4 ring-emerald-200",
    scheduleTimeClass: "bg-[#059669] text-white",
    inputClass:
      "bg-white border border-emerald-200 text-[#2D3E2B] placeholder:text-slate-400 focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/20",
    rsvpActiveClass:
      "bg-[#059669] border-[#059669] text-white font-bold shadow-sm",
    rsvpInactiveClass:
      "bg-white border-emerald-200 text-[#455B43] hover:bg-emerald-50",
    commentCardClass: "bg-emerald-50/55 border border-emerald-100",
    commentAvatarClass: "bg-emerald-100 text-emerald-800",
    bankCardClass: "bg-emerald-50/75 border border-emerald-200/75",
    bankIconClass: "bg-[#059669] text-white",
    copyBtnClass: "bg-[#059669] hover:bg-emerald-700 text-white",
    dockClass:
      "bg-white/95 border border-emerald-200/80 shadow-[0_10px_28px_rgba(5,150,105,0.14)] backdrop-blur-xl",
    dockActiveClass: "bg-[#059669] text-white",
    dockInactiveClass: "text-[#455B43] hover:text-[#059669]",
    floatingBtnClass:
      "bg-white/95 border border-emerald-200 text-[#059669] shadow-md backdrop-blur-md",
    floatingBtnActiveClass:
      "bg-[#059669] border-[#059669] text-white shadow-md",
  },

  // 3. SPACE ROCKET ADVENTURE — Warm Amber Orange (#D97706) & Sky Blue (#E0F2FE) + Atma / Averia
  "birthday-3": {
    id: "birthday-3",
    label: "Space Rocket Adventure",
    defaultMusic: DEFAULT_BIRTHDAY_MUSIC,
    bgs: {
      cover: "/templates/birthday-3/bg-cover.jpg",
      profile: "/templates/birthday-3/bg-profile.jpg",
      event: "/templates/birthday-3/bg-event.jpg",
      maps: "/templates/birthday-3/bg-maps.jpg",
      activities: "/templates/birthday-3/bg-activities.jpg",
      gallery: "/templates/birthday-3/bg-plain.jpg",
      rsvp: "/templates/birthday-3/bg-rsvp.jpg",
      envelope: "/templates/birthday-3/bg-envelope.jpg",
      checkin: "/templates/birthday-3/bg-checkin.jpg",
      turut: "/templates/birthday-3/bg-turut.jpg",
      closing: "/templates/birthday-3/bg-closing.jpg",
    },
    coverOverlay:
      "linear-gradient(180deg, rgba(255,245,220,0.48) 0%, rgba(255,248,232,0.70) 50%, rgba(255,242,212,0.52) 100%)",
    sectionOverlay:
      "linear-gradient(180deg, rgba(224,242,254,0.62) 0%, rgba(241,248,255,0.78) 50%, rgba(224,242,254,0.66) 100%)",
    outerBg: "#C9E4F7",
    canvasBg: "#E0F2FE",
    galleryBg: "#D7E8F5",
    accentHex: "#D97706",
    confettiColors: ["#F59E0B", "#D97706", "#3B82F6", "#60A5FA", "#8B5CF6"],
    displayFont: FONT_ATMA,
    bodyFont: FONT_AVERIA,
    coverTitleSize: "text-[44px] sm:text-[48px] leading-[1.1]",
    sectionTitleSize: "text-[30px] sm:text-[34px] leading-[1.18]",
    demoChildFullName: "Kanaya Almirha",
    demoChildNickname: "Kanaya",
    demoAge: "5",
    demoParents: "Bapak Hendra Pratama & Ibu Sari Dewi",
    demoChildPhoto: "/templates/birthday-2/kid-1.jpg",
    demoActivitiesPhoto: "/templates/birthday-2/kid-2.jpg",
    demoGallery: [
      "/templates/birthday-2/kid-1.jpg",
      "/templates/birthday-2/kid-2.jpg",
      "/templates/birthday-2/kid-3.jpg",
    ],
    headingColor: "#C2410C",
    textPrimary: "#1E293B",
    textSecondary: "#334155",
    textMuted: "#64748B",
    coverFrameBorder: "border-amber-600/25",
    badgeClass:
      "bg-amber-100/95 text-amber-900 border border-amber-300/80 shadow-xs",
    cardClass:
      "bg-white/90 border border-amber-200/80 shadow-[0_12px_32px_rgba(217,119,6,0.12)] backdrop-blur-md",
    innerSurfaceClass: "bg-amber-50/75 border border-amber-200/70",
    guestCardClass:
      "bg-white/92 border border-amber-300/80 backdrop-blur-md shadow-md",
    photoFrameClass:
      "border-[4px] border-white shadow-[0_14px_30px_rgba(217,119,6,0.18)]",
    photoRingClass: "border-2 border-amber-300/80",
    btnPrimaryClass:
      "bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-[0_8px_22px_rgba(217,119,6,0.32)] font-bold",
    btnSecondaryClass:
      "bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200",
    countdownBoxClass: "bg-amber-50/95 border border-amber-200/80",
    countdownValueClass: "text-[#D97706]",
    countdownLabelClass: "text-slate-600",
    timelineLineClass: "bg-amber-300/75",
    timelineDotClass: "bg-[#D97706] ring-4 ring-amber-200",
    scheduleTimeClass: "bg-[#D97706] text-white",
    inputClass:
      "bg-white border border-amber-200 text-slate-900 placeholder:text-slate-400 focus:border-[#D97706] focus:ring-2 focus:ring-amber-500/20",
    rsvpActiveClass:
      "bg-[#D97706] border-[#D97706] text-white font-bold shadow-sm",
    rsvpInactiveClass:
      "bg-white border-amber-200 text-slate-700 hover:bg-amber-50",
    commentCardClass: "bg-amber-50/60 border border-amber-100",
    commentAvatarClass: "bg-amber-100 text-amber-800",
    bankCardClass: "bg-amber-50/80 border border-amber-200/75",
    bankIconClass: "bg-[#D97706] text-white",
    copyBtnClass: "bg-[#D97706] hover:bg-amber-700 text-white",
    dockClass:
      "bg-white/95 border border-amber-200/80 shadow-[0_10px_28px_rgba(217,119,6,0.16)] backdrop-blur-xl",
    dockActiveClass: "bg-gradient-to-r from-amber-500 to-orange-500 text-white",
    dockInactiveClass: "text-slate-600 hover:text-[#D97706]",
    floatingBtnClass:
      "bg-white/95 border border-amber-200 text-[#D97706] shadow-md backdrop-blur-md",
    floatingBtnActiveClass:
      "bg-[#D97706] border-[#D97706] text-white shadow-md",
  },

  // 4. NEON MUSIC BASH — Lime Green, Turquoise Cyan (#00B5C5) & Deep Pine (#064E3B) + Atma / Averia
  "birthday-4": {
    id: "birthday-4",
    label: "Music Pop Bash",
    defaultMusic: DEFAULT_BIRTHDAY_MUSIC,
    bgs: {
      cover: "/templates/birthday-4/bg-cover.jpg",
      profile: "/templates/birthday-4/bg-profile.jpg",
      event: "/templates/birthday-4/bg-event.jpg",
      maps: "/templates/birthday-4/bg-maps.jpg",
      activities: "/templates/birthday-4/bg-activities.jpg",
      gallery: "/templates/birthday-4/bg-plain.jpg",
      rsvp: "/templates/birthday-4/bg-rsvp.jpg",
      envelope: "/templates/birthday-4/bg-envelope.jpg",
      checkin: "/templates/birthday-4/bg-checkin.jpg",
      turut: "/templates/birthday-4/bg-turut.jpg",
      closing: "/templates/birthday-4/bg-closing.jpg",
    },
    coverOverlay:
      "linear-gradient(180deg, rgba(255,255,255,0.0) 0%, rgba(255,255,255,0.18) 38%, rgba(236,253,245,0.72) 64%, rgba(236,253,245,0.45) 100%)",
    sectionOverlay:
      "linear-gradient(180deg, rgba(236,253,245,0.68) 0%, rgba(244,254,249,0.82) 50%, rgba(236,253,245,0.70) 100%)",
    outerBg: "#D7F5E5",
    canvasBg: "#ECFDF5",
    galleryBg: "#DDF7F9",
    accentHex: "#00B5C5",
    confettiColors: ["#84CC16", "#10B981", "#00B5C5", "#EC4899", "#F59E0B"],
    displayFont: FONT_ATMA,
    bodyFont: FONT_AVERIA,
    coverTitleSize: "text-[42px] sm:text-[46px] leading-[1.1]",
    sectionTitleSize: "text-[30px] sm:text-[34px] leading-[1.18]",
    hideCoverEyebrow: true,
    coverTopPaddingClass: "pt-[42%] sm:pt-[40%]",
    demoChildFullName: "Kanaya Almirha",
    demoChildNickname: "Kanaya",
    demoAge: "5",
    demoParents: "Bapak Hendra Pratama & Ibu Sari Dewi",
    demoChildPhoto: "/templates/birthday-2/kid-1.jpg",
    demoActivitiesPhoto: "/templates/birthday-2/kid-2.jpg",
    demoGallery: [
      "/templates/birthday-2/kid-1.jpg",
      "/templates/birthday-2/kid-2.jpg",
      "/templates/birthday-2/kid-3.jpg",
    ],
    headingColor: "#0097A7",
    textPrimary: "#064E3B",
    textSecondary: "#1B6B56",
    textMuted: "#4B8675",
    coverFrameBorder: "border-white/50",
    badgeClass:
      "bg-lime-100/95 text-lime-900 border border-lime-300/80 shadow-xs",
    cardClass:
      "bg-white/92 border border-lime-200/85 shadow-[0_12px_32px_rgba(0,181,197,0.14)] backdrop-blur-md",
    innerSurfaceClass: "bg-lime-50/75 border border-lime-200/70",
    guestCardClass:
      "bg-white/94 border border-lime-300/80 backdrop-blur-md shadow-md",
    photoFrameClass:
      "border-[4px] border-white shadow-[0_14px_30px_rgba(0,181,197,0.20)]",
    photoRingClass: "border-2 border-lime-400/75",
    btnPrimaryClass:
      "bg-gradient-to-r from-lime-500 to-emerald-600 hover:from-lime-600 hover:to-emerald-700 text-white shadow-[0_8px_22px_rgba(16,185,129,0.32)] font-bold",
    btnSecondaryClass:
      "bg-lime-50 hover:bg-lime-100 text-emerald-800 border border-lime-300",
    countdownBoxClass: "bg-lime-50/95 border border-lime-200/85",
    countdownValueClass: "text-[#0097A7]",
    countdownLabelClass: "text-[#064E3B]/75",
    timelineLineClass: "bg-lime-400/70",
    timelineDotClass: "bg-lime-600 ring-4 ring-lime-200",
    scheduleTimeClass: "bg-lime-600 text-white",
    inputClass:
      "bg-white border border-lime-300 text-[#064E3B] placeholder:text-slate-400 focus:border-lime-600 focus:ring-2 focus:ring-lime-500/20",
    rsvpActiveClass:
      "bg-lime-600 border-lime-600 text-white font-bold shadow-sm",
    rsvpInactiveClass:
      "bg-white border-lime-200 text-[#1B6B56] hover:bg-lime-50",
    commentCardClass: "bg-lime-50/60 border border-lime-100",
    commentAvatarClass: "bg-lime-100 text-lime-800",
    bankCardClass: "bg-lime-50/80 border border-lime-200/80",
    bankIconClass: "bg-lime-600 text-white",
    copyBtnClass: "bg-lime-600 hover:bg-lime-700 text-white",
    dockClass:
      "bg-white/95 border border-lime-200/90 shadow-[0_10px_28px_rgba(16,185,129,0.16)] backdrop-blur-xl",
    dockActiveClass: "bg-gradient-to-r from-lime-500 to-emerald-600 text-white",
    dockInactiveClass: "text-emerald-800/70 hover:text-emerald-950",
    floatingBtnClass:
      "bg-white/95 border border-lime-300 text-emerald-700 shadow-md backdrop-blur-md",
    floatingBtnActiveClass:
      "bg-lime-600 border-lime-600 text-white shadow-md",
  },

  // 5. BALINESE OTONAN / HERITAGE — Warm Ivory (#FFFBEB), Heritage Brown (#593316) & Amber Gold (#D97706) + Averia
  "birthday-5": {
    id: "birthday-5",
    label: "Balinese Heritage",
    defaultMusic: DEFAULT_BIRTHDAY_MUSIC,
    bgs: {
      cover: "/templates/birthday-5/bg-cover.jpg",
      profile: "/templates/birthday-5/bg-profile.jpg",
      event: "/templates/birthday-5/bg-plain.jpg",
      maps: "/templates/birthday-5/bg-plain.jpg",
      activities: "/templates/birthday-5/bg-plain.jpg",
      gallery: "/templates/birthday-5/bg-plain.jpg",
      rsvp: "/templates/birthday-5/bg-plain.jpg",
      envelope: "/templates/birthday-5/bg-plain.jpg",
      checkin: "/templates/birthday-5/bg-plain.jpg",
      turut: "/templates/birthday-5/bg-plain.jpg",
      closing: "/templates/birthday-5/bg-cover.jpg",
    },
    coverOverlay:
      "linear-gradient(180deg, rgba(255,251,235,0.45) 0%, rgba(255,251,235,0.74) 48%, rgba(255,251,235,0.48) 100%)",
    sectionOverlay:
      "linear-gradient(180deg, rgba(255,251,235,0.68) 0%, rgba(255,252,240,0.82) 50%, rgba(255,251,235,0.72) 100%)",
    outerBg: "#F7ECCD",
    canvasBg: "#FFFBEB",
    galleryBg: "#FEF3C7",
    accentHex: "#B45309",
    confettiColors: ["#D97706", "#F59E0B", "#B45309", "#FDE68A", "#78350F"],
    displayFont: FONT_AVERIA,
    bodyFont: FONT_AVERIA,
    coverTitleSize: "text-[40px] sm:text-[44px] leading-[1.15]",
    sectionTitleSize: "text-[28px] sm:text-[31px] leading-[1.2]",
    demoChildFullName: "Putu Gede Satria Wijaya",
    demoChildNickname: "Satria",
    demoAge: "5",
    demoParents: "Bapak Made Wijaya & Ibu Ni Luh Sari",
    demoChildPhoto: "/templates/birthday-5/kid-1.jpg",
    demoActivitiesPhoto: "/templates/birthday-5/kid-2.jpg",
    demoGallery: [
      "/templates/birthday-5/kid-1.jpg",
      "/templates/birthday-5/kid-2.jpg",
      "/templates/birthday-5/kid-3.jpg",
    ],
    headingColor: "#593316",
    textPrimary: "#451A03",
    textSecondary: "#6B3F1D",
    textMuted: "#8C6239",
    coverFrameBorder: "border-amber-700/25",
    badgeClass:
      "bg-amber-100/95 text-amber-900 border border-amber-300/80 shadow-xs",
    cardClass:
      "bg-white/90 border border-amber-300/65 shadow-[0_12px_32px_rgba(120,53,15,0.10)] backdrop-blur-md",
    innerSurfaceClass: "bg-amber-50/80 border border-amber-200/75",
    guestCardClass:
      "bg-white/92 border border-amber-300/75 backdrop-blur-md shadow-md",
    photoFrameClass:
      "border-[4px] border-amber-100 shadow-[0_14px_30px_rgba(120,53,15,0.16)]",
    photoRingClass: "border-2 border-amber-400/60",
    btnPrimaryClass:
      "bg-gradient-to-r from-amber-600 to-yellow-600 hover:from-amber-700 hover:to-yellow-700 text-white shadow-[0_8px_22px_rgba(180,83,9,0.28)] font-bold",
    btnSecondaryClass:
      "bg-amber-50 hover:bg-amber-100 text-[#593316] border border-amber-300",
    countdownBoxClass: "bg-amber-50/95 border border-amber-300/70",
    countdownValueClass: "text-[#78350F]",
    countdownLabelClass: "text-[#8C6239]",
    timelineLineClass: "bg-amber-400/60",
    timelineDotClass: "bg-amber-700 ring-4 ring-amber-200",
    scheduleTimeClass: "bg-amber-700 text-amber-50",
    inputClass:
      "bg-white border border-amber-300 text-[#451A03] placeholder:text-amber-800/45 focus:border-amber-600 focus:ring-2 focus:ring-amber-500/20",
    rsvpActiveClass:
      "bg-amber-700 border-amber-700 text-white font-bold shadow-sm",
    rsvpInactiveClass:
      "bg-white border-amber-200 text-[#6B3F1D] hover:bg-amber-50",
    commentCardClass: "bg-amber-50/65 border border-amber-200/70",
    commentAvatarClass: "bg-amber-100 text-amber-900",
    bankCardClass: "bg-amber-50/85 border border-amber-200/80",
    bankIconClass: "bg-amber-700 text-white",
    copyBtnClass: "bg-amber-700 hover:bg-amber-800 text-white",
    dockClass:
      "bg-[#FFFDF7]/95 border border-amber-300/75 shadow-[0_10px_28px_rgba(120,53,15,0.16)] backdrop-blur-xl",
    dockActiveClass: "bg-amber-700 text-white",
    dockInactiveClass: "text-[#6B3F1D] hover:text-[#451A03]",
    floatingBtnClass:
      "bg-white/95 border border-amber-300 text-amber-800 shadow-md backdrop-blur-md",
    floatingBtnActiveClass:
      "bg-amber-700 border-amber-700 text-white shadow-md",
  },

  // 6. SWEET PINK BALLOONS & RIBBONS — Blush Pink (#FDF2F8), Berry Pink (#DB2777) + Cookie / Bree Serif
  "birthday-6": {
    id: "birthday-6",
    label: "Sweet Pink Balloons",
    defaultMusic: DEFAULT_BIRTHDAY_MUSIC,
    bgs: {
      cover: "/templates/birthday-6/bg-cover.jpg",
      profile: "/templates/birthday-6/bg-profile.jpg",
      event: "/templates/birthday-6/bg-plain.jpg",
      maps: "/templates/birthday-6/bg-plain.jpg",
      activities: "/templates/birthday-6/bg-plain.jpg",
      gallery: "/templates/birthday-6/bg-plain.jpg",
      rsvp: "/templates/birthday-6/bg-plain.jpg",
      envelope: "/templates/birthday-6/bg-plain.jpg",
      checkin: "/templates/birthday-6/bg-plain.jpg",
      turut: "/templates/birthday-6/bg-plain.jpg",
      closing: "/templates/birthday-6/bg-cover.jpg",
    },
    coverOverlay:
      "linear-gradient(180deg, rgba(253,242,248,0.42) 0%, rgba(255,245,250,0.68) 48%, rgba(253,242,248,0.50) 100%)",
    sectionOverlay:
      "linear-gradient(180deg, rgba(253,242,248,0.65) 0%, rgba(255,248,252,0.80) 50%, rgba(253,242,248,0.70) 100%)",
    outerBg: "#F9D6E6",
    canvasBg: "#FDF2F8",
    galleryBg: "#FCE7F3",
    accentHex: "#DB2777",
    confettiColors: ["#EC4899", "#F472B6", "#DB2777", "#FBCFE8", "#FB7185"],
    displayFont: FONT_COOKIE,
    bodyFont: FONT_BREE,
    coverTitleSize: "text-[54px] sm:text-[60px] leading-[1.06]",
    sectionTitleSize: "text-[38px] sm:text-[42px] leading-[1.12]",
    demoChildFullName: "Kanaya Almirha",
    demoChildNickname: "Kanaya",
    demoAge: "5",
    demoParents: "Bapak Hendra Pratama & Ibu Sari Dewi",
    demoChildPhoto: "/templates/birthday-6/kid-1.jpg",
    demoActivitiesPhoto: "/templates/birthday-6/kid-2.jpg",
    demoGallery: [
      "/templates/birthday-6/kid-1.jpg",
      "/templates/birthday-6/kid-2.jpg",
      "/templates/birthday-6/kid-3.jpg",
    ],
    headingColor: "#BE185D",
    textPrimary: "#4C0519",
    textSecondary: "#7A2040",
    textMuted: "#9D4B68",
    coverFrameBorder: "border-pink-300/60",
    badgeClass:
      "bg-pink-100/95 text-pink-700 border border-pink-200/90 shadow-xs",
    cardClass:
      "bg-white/90 border border-pink-200/80 shadow-[0_12px_32px_rgba(219,39,119,0.12)] backdrop-blur-md",
    innerSurfaceClass: "bg-pink-50/75 border border-pink-200/65",
    guestCardClass:
      "bg-white/92 border border-pink-200/90 backdrop-blur-md shadow-md",
    photoFrameClass:
      "border-[4px] border-white shadow-[0_14px_32px_rgba(219,39,119,0.18)]",
    photoRingClass: "border-2 border-pink-300/75",
    btnPrimaryClass:
      "bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white shadow-[0_8px_22px_rgba(219,39,119,0.32)] font-bold",
    btnSecondaryClass:
      "bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200",
    countdownBoxClass: "bg-pink-50/90 border border-pink-200/80",
    countdownValueClass: "text-[#DB2777]",
    countdownLabelClass: "text-[#7A2040]",
    timelineLineClass: "bg-pink-300/70",
    timelineDotClass: "bg-pink-600 ring-4 ring-pink-200",
    scheduleTimeClass: "bg-pink-600 text-white",
    inputClass:
      "bg-white border border-pink-200 text-[#4C0519] placeholder:text-pink-400 focus:border-pink-500 focus:ring-2 focus:ring-pink-500/20",
    rsvpActiveClass:
      "bg-pink-600 border-pink-600 text-white font-bold shadow-sm",
    rsvpInactiveClass:
      "bg-white border-pink-200 text-[#7A2040] hover:bg-pink-50",
    commentCardClass: "bg-pink-50/60 border border-pink-100",
    commentAvatarClass: "bg-pink-100 text-pink-700",
    bankCardClass: "bg-pink-50/80 border border-pink-200/75",
    bankIconClass: "bg-pink-600 text-white",
    copyBtnClass: "bg-pink-600 hover:bg-pink-700 text-white",
    dockClass:
      "bg-white/95 border border-pink-200/85 shadow-[0_10px_28px_rgba(219,39,119,0.16)] backdrop-blur-xl",
    dockActiveClass: "bg-gradient-to-r from-pink-500 to-rose-500 text-white",
    dockInactiveClass: "text-[#7A2040]/75 hover:text-[#DB2777]",
    floatingBtnClass:
      "bg-white/95 border border-pink-200 text-pink-600 shadow-md backdrop-blur-md",
    floatingBtnActiveClass:
      "bg-pink-600 border-pink-600 text-white shadow-md",
  },

  // 7. PASTEL WATERCOLOR BALLOONS — Soft Lilac (#F6F5F9), Lavender Purple (#7B68B1) + Beth Ellen / Bree Serif
  "birthday-7": {
    id: "birthday-7",
    label: "Pastel Watercolor Balloons",
    defaultMusic: DEFAULT_BIRTHDAY_MUSIC,
    bgs: {
      cover: "/templates/birthday-7/bg-cover.jpg",
      profile: "/templates/birthday-7/bg-profile.jpg",
      event: "/templates/birthday-7/bg-plain.jpg",
      maps: "/templates/birthday-7/bg-frame.jpg",
      activities: "/templates/birthday-7/bg-activities.jpg",
      gallery: "/templates/birthday-7/bg-plain.jpg",
      rsvp: "/templates/birthday-7/bg-frame.jpg",
      envelope: "/templates/birthday-7/bg-plain.jpg",
      checkin: "/templates/birthday-7/bg-plain.jpg",
      turut: "/templates/birthday-7/bg-plain.jpg",
      closing: "/templates/birthday-7/bg-cover.jpg",
    },
    coverOverlay:
      "linear-gradient(180deg, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0.72) 50%, rgba(246,245,249,0.52) 100%)",
    sectionOverlay:
      "linear-gradient(180deg, rgba(246,245,249,0.62) 0%, rgba(251,250,253,0.78) 50%, rgba(246,245,249,0.68) 100%)",
    outerBg: "#E9E5F4",
    canvasBg: "#F6F5F9",
    galleryBg: "#F0EEF6",
    accentHex: "#7B68B1",
    confettiColors: ["#9B89D1", "#7B68B1", "#F472B6", "#60A5FA", "#FBBF24"],
    displayFont: FONT_BETH,
    bodyFont: FONT_BREE,
    coverTitleSize: "text-[34px] sm:text-[38px] leading-[1.45]",
    sectionTitleSize: "text-[23px] sm:text-[26px] leading-[1.5]",
    demoChildFullName: "Kanaya Almirha",
    demoChildNickname: "Kanaya",
    demoAge: "5",
    demoParents: "Bapak Hendra Pratama & Ibu Sari Dewi",
    demoChildPhoto: "/templates/birthday-7/kid-1.jpg",
    demoActivitiesPhoto: "/templates/birthday-7/kid-2.jpg",
    demoGallery: [
      "/templates/birthday-7/kid-1.jpg",
      "/templates/birthday-7/kid-2.jpg",
      "/templates/birthday-7/kid-3.jpg",
    ],
    headingColor: "#7B68B1",
    textPrimary: "#2E244B",
    textSecondary: "#4F4273",
    textMuted: "#796C9C",
    coverFrameBorder: "border-purple-300/45",
    badgeClass:
      "bg-purple-100/95 text-[#68569C] border border-purple-200/90 shadow-xs",
    cardClass:
      "bg-white/90 border border-purple-200/75 shadow-[0_12px_32px_rgba(123,104,177,0.12)] backdrop-blur-md",
    innerSurfaceClass: "bg-purple-50/70 border border-purple-200/60",
    guestCardClass:
      "bg-white/92 border border-purple-200/85 backdrop-blur-md shadow-md",
    photoFrameClass:
      "border-[4px] border-white shadow-[0_14px_30px_rgba(123,104,177,0.18)]",
    photoRingClass: "border-2 border-purple-300/70",
    btnPrimaryClass:
      "bg-gradient-to-r from-[#7B68B1] to-[#9B89D1] hover:from-[#68569C] hover:to-[#8B79C1] text-white shadow-[0_8px_22px_rgba(123,104,177,0.32)] font-bold",
    btnSecondaryClass:
      "bg-purple-50 hover:bg-purple-100 text-[#68569C] border border-purple-200",
    countdownBoxClass: "bg-purple-50/90 border border-purple-200/75",
    countdownValueClass: "text-[#7B68B1]",
    countdownLabelClass: "text-[#4F4273]",
    timelineLineClass: "bg-purple-300/70",
    timelineDotClass: "bg-[#7B68B1] ring-4 ring-purple-200",
    scheduleTimeClass: "bg-[#7B68B1] text-white",
    inputClass:
      "bg-white border border-purple-200 text-[#2E244B] placeholder:text-slate-400 focus:border-[#7B68B1] focus:ring-2 focus:ring-purple-500/20",
    rsvpActiveClass:
      "bg-[#7B68B1] border-[#7B68B1] text-white font-bold shadow-sm",
    rsvpInactiveClass:
      "bg-white border-purple-200 text-[#4F4273] hover:bg-purple-50",
    commentCardClass: "bg-purple-50/60 border border-purple-100",
    commentAvatarClass: "bg-purple-100 text-[#68569C]",
    bankCardClass: "bg-purple-50/80 border border-purple-200/75",
    bankIconClass: "bg-[#7B68B1] text-white",
    copyBtnClass: "bg-[#7B68B1] hover:bg-[#68569C] text-white",
    dockClass:
      "bg-white/95 border border-purple-200/85 shadow-[0_10px_28px_rgba(123,104,177,0.16)] backdrop-blur-xl",
    dockActiveClass: "bg-gradient-to-r from-[#7B68B1] to-[#9B89D1] text-white",
    dockInactiveClass: "text-[#4F4273]/75 hover:text-[#7B68B1]",
    floatingBtnClass:
      "bg-white/95 border border-purple-200 text-[#7B68B1] shadow-md backdrop-blur-md",
    floatingBtnActiveClass:
      "bg-[#7B68B1] border-[#7B68B1] text-white shadow-md",
  },

  // 8. CONSTRUCTION TRUCK — Sage Concrete (#EAEBE7), Safety Orange (#EF8D20), Charcoal Black + Bungee Inline / Karla
  "birthday-8": {
    id: "birthday-8",
    label: "Construction Crew",
    defaultMusic: DEFAULT_BIRTHDAY_MUSIC,
    bgs: {
      cover: "/templates/birthday-8/bg-cover.jpg",
      profile: "/templates/birthday-8/bg-profile.jpg",
      event: "/templates/birthday-8/bg-plain.jpg",
      maps: "/templates/birthday-8/bg-plain.jpg",
      activities: "/templates/birthday-8/bg-plain.jpg",
      gallery: "/templates/birthday-8/bg-plain.jpg",
      rsvp: "/templates/birthday-8/bg-plain.jpg",
      envelope: "/templates/birthday-8/bg-plain.jpg",
      checkin: "/templates/birthday-8/bg-plain.jpg",
      turut: "/templates/birthday-8/bg-plain.jpg",
      closing: "/templates/birthday-8/bg-profile.jpg",
    },
    coverOverlay:
      "linear-gradient(180deg, rgba(234,235,231,0.45) 0%, rgba(234,235,231,0.68) 55%, rgba(234,235,231,0.22) 100%)",
    sectionOverlay:
      "linear-gradient(180deg, rgba(234,235,231,0.68) 0%, rgba(242,243,240,0.80) 50%, rgba(234,235,231,0.72) 100%)",
    outerBg: "#D8DBD4",
    canvasBg: "#EAEBE7",
    galleryBg: "#E3E5DF",
    accentHex: "#EF8D20",
    confettiColors: ["#EF8D20", "#F59E0B", "#18181B", "#FACC15", "#FB923C"],
    displayFont: FONT_BUNGEE_INLINE,
    bodyFont: FONT_KARLA,
    coverTitleSize: "text-[34px] sm:text-[38px] leading-[1.18] tracking-wide",
    sectionTitleSize: "text-[22px] sm:text-[25px] leading-[1.24] tracking-wide",
    demoChildFullName: "Saka Niskala",
    demoChildNickname: "Saka",
    demoAge: "5",
    demoParents: "Bapak Hendra Pratama & Ibu Sari Dewi",
    demoChildPhoto: "/templates/birthday-8/kid-1.jpg",
    demoActivitiesPhoto: "/templates/birthday-8/kid-2.jpg",
    demoGallery: [
      "/templates/birthday-8/kid-1.jpg",
      "/templates/birthday-8/kid-2.jpg",
    ],
    headingColor: "#D97706",
    textPrimary: "#18181B",
    textSecondary: "#3F3F46",
    textMuted: "#52525B",
    coverFrameBorder: "border-zinc-900/20",
    badgeClass:
      "bg-amber-100/95 text-zinc-900 border border-amber-400/80 shadow-xs",
    cardClass:
      "bg-white/92 border border-zinc-300/80 shadow-[0_12px_30px_rgba(24,24,27,0.10)] backdrop-blur-md",
    innerSurfaceClass: "bg-amber-50/75 border border-amber-300/60",
    guestCardClass:
      "bg-white/94 border-2 border-zinc-900/15 backdrop-blur-md shadow-md",
    photoFrameClass:
      "border-[4px] border-[#EF8D20] shadow-[0_14px_30px_rgba(24,24,27,0.18)]",
    photoRingClass: "border-2 border-zinc-900/20",
    btnPrimaryClass:
      "bg-gradient-to-r from-[#EF8D20] to-[#F59E0B] hover:from-[#D77C1B] hover:to-[#D97706] text-white shadow-[0_8px_22px_rgba(239,141,32,0.34)] font-extrabold",
    btnSecondaryClass:
      "bg-zinc-900 hover:bg-zinc-800 text-amber-300 border border-zinc-800",
    countdownBoxClass: "bg-zinc-900 border border-amber-400/50",
    countdownValueClass: "text-[#FFAB40]",
    countdownLabelClass: "text-zinc-300",
    timelineLineClass: "bg-[#EF8D20]/65",
    timelineDotClass: "bg-[#EF8D20] ring-4 ring-amber-200",
    scheduleTimeClass: "bg-zinc-900 text-[#FFAB40]",
    inputClass:
      "bg-white border border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:border-[#EF8D20] focus:ring-2 focus:ring-orange-500/20",
    rsvpActiveClass:
      "bg-[#EF8D20] border-[#EF8D20] text-white font-extrabold shadow-sm",
    rsvpInactiveClass:
      "bg-white border-zinc-300 text-zinc-700 hover:bg-amber-50",
    commentCardClass: "bg-zinc-50 border border-zinc-200/80",
    commentAvatarClass: "bg-amber-100 text-zinc-900",
    bankCardClass: "bg-amber-50/80 border border-amber-300/65",
    bankIconClass: "bg-zinc-900 text-[#FFAB40]",
    copyBtnClass: "bg-[#EF8D20] hover:bg-[#D77C1B] text-white",
    dockClass:
      "bg-zinc-900/95 border border-amber-400/35 shadow-[0_10px_28px_rgba(0,0,0,0.28)] backdrop-blur-xl",
    dockActiveClass: "bg-[#EF8D20] text-white",
    dockInactiveClass: "text-zinc-300 hover:text-white",
    floatingBtnClass:
      "bg-zinc-900/92 border border-amber-400/45 text-[#FFAB40] shadow-md backdrop-blur-md",
    floatingBtnActiveClass:
      "bg-[#EF8D20] border-[#EF8D20] text-white shadow-md",
  },
};

export function normalizeBirthdayTheme(rawTheme?: string | null): BirthdayThemeKey {
  const normalized = (rawTheme || "birthday-1")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-");
  if (normalized in BIRTHDAY_THEMES) {
    return normalized as BirthdayThemeKey;
  }
  return "birthday-1";
}
