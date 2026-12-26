import { templates, type Template } from "../../data/katalog";

export type FormTab = "Khitan" | "Aqiqah" | "Wedding" | "Birthday" | "Custom";

export interface LoveStoryItem {
  year: string;
  title: string;
  description: string;
}

export interface ScheduleItem {
  time: string;
  description: string;
}

export interface BankAccountItem {
  bankName: string;
  accountNumber: string;
  recipientName: string;
}

export interface DresscodeItem {
  name: string;
  hex: string;
}

export interface MusicCatalogEntry {
  id: string;
  category: string;
  label: string;
  url: string;
}

export interface FormulirData {
  // Bagian 1: Kontak & Tema
  whatsapp: string;
  shopeeOrder: string;
  theme: string;
  music: string;
  customMusic: string;

  // Bagian 2: Data Utama (Khitan / Aqiqah / Birthday)
  birthdayAge: string;
  fullName: string;
  nickname: string;
  parentsName: string;
  childGender: string;
  childOrder: string;
  eventDate: string;
  eventTime: string;
  eventLocation: string;

  // Bagian 2 Khusus Wedding
  groomName: string;
  groomNickname: string;
  groomInstagram: string;
  groomParents: string;
  brideName: string;
  brideNickname: string;
  brideInstagram: string;
  brideParents: string;
  akadDate: string;
  akadTime: string;
  akadTitle: string;
  akadLocation: string;
  akadGmaps: string;
  resepsiDate: string;
  resepsiTime: string;
  resepsiTitle: string;
  resepsiLocation: string;
  resepsiGmaps: string;
  hasResepsi: boolean;
  liveStreamingUrl: string;
  openingQuote: string;
  openingQuoteSource: string;
  closingQuote: string;
  closingQuoteSource: string;
  enableDresscode: boolean;
  dresscodeNote: string;
  accentColor: string;
  bgVideoUrl: string;
  loveStory: string;
  dresscodes: DresscodeItem[];
  loveStoryList: LoveStoryItem[];

  // Bagian 3: Data Tambahan
  scheduleList: ScheduleItem[];
  schedule: string;
  invitedGuests: string;
  youtubeVideo: string;

  // Bagian 4: Fitur Pro
  bankAccounts: BankAccountItem[];
  giftAddress: string;
}

export interface PhotoUploadsState {
  profile: string;
  gallery: string[];
  activities: string;
  photoCover: string;
  photoHero: string;
  photoStory: string;
  photoGroom: string;
  photoBride: string;
  photoClosing: string;
  ourStoryPhoto: string;
  saveTheDateBg: string;
  quoteBg: string;
  loveStoryBg: string;
  eventBg: string;
  dresscodeBg: string;
  ourMomentBg: string;
  giftBg: string;
  rsvpBg: string;
  qrBg: string;
}

export type SinglePhotoKey = Exclude<keyof PhotoUploadsState, "gallery">;

export interface WeddingThemeConfig {
  isWedding9?: boolean;
  isWedding10?: boolean;
  isWedding11?: boolean;
  isWedding12?: boolean;
  ceremonyHeading: string;
  ceremonyShort: string;
  hasLoveStoryYear: boolean;
  hasRundown?: boolean;
  hasAccentColor?: boolean;
  hasBgVideo?: boolean;
  hasDresscodeBg?: boolean;
  hasGiftBg?: boolean;
  coverLabel: string;
  coverDescription: string;
  hasStageLandscapePhoto?: boolean;
  hideSeparateCoupleProfiles?: boolean;
  hasPhotoStory: boolean;
  hasClosingPhoto: boolean;
  hasWedding6Backgrounds: boolean;
  hasGiftAddress?: boolean;
  galleryLabel: string;
  galleryWaLabel: string;
  galleryButtonLabel: string;
  galleryDescription: string;
  featureSummary: string[];
}

export interface BgSlotConfig {
  key: SinglePhotoKey;
  label: string;
  description: string;
  portrait?: boolean;
}

export const WEDDING_9_TEMPLATE: Template = {
  id: 109,
  name: "Wedding 9",
  category: "Wedding",
  accentColor: "#111111",
  bgColor: "bg-[#F4F1EC]",
  textColor: "text-black",
  fontFamily: "font-serif",
  description:
    "Desain pernikahan Sunny Meadow Cinematic Scroll Motion — kamera zoom & geser halus dari mempelai pria (kiri) ke wanita (kanan) di atas 1 foto landscape 16:9, dipadu tombol black glass & teks hitam elegan.",
  previewImage: "/wedding9-thumb.jpg",
  demoUrl: "/wedding-9",
  isNew: true,
};

export const WEDDING_10_TEMPLATE: Template = {
  id: 110,
  name: "Wedding 10",
  category: "Wedding",
  accentColor: "#B1C4CD",
  bgColor: "bg-black",
  textColor: "text-white",
  fontFamily: "font-serif",
  description:
    "Desain pernikahan sinematik Zen Royal dengan latar video full-screen looping halus, split-screen desktop mewah, parallax multi-layer, timeline rundown, galeri 2 baris + video YouTube, dan pilihan warna aksen.",
  previewImage: "/wedding10-thumb.jpg",
  demoUrl: "/wedding-10",
  isNew: true,
};

export const WEDDING_11_TEMPLATE: Template = {
  id: 111,
  name: "Wedding 11",
  category: "Wedding",
  accentColor: "#37516D",
  bgColor: "bg-[#EAF1F8]",
  textColor: "text-[#20364A]",
  fontFamily: "font-serif",
  description:
    "Desain pernikahan sinematik Azure Mist Botanical Parallax — 1 foto editorial penuh menggerakkan 7 babak efek zoom & geser (Cover → Ayat → Wanita → Pria → Acara → Dresscode → Quote → Save the Date), aksen mawar biru cat air, pita ombak Wedding Wishes, dan galeri kolase.",
  previewImage: "/wedding11-thumb.jpg",
  demoUrl: "/wedding-11",
  isNew: true,
};

export const WEDDING_12_TEMPLATE: Template = {
  id: 112,
  name: "Wedding 12",
  category: "Wedding",
  accentColor: "#F4E0CF",
  bgColor: "bg-black",
  textColor: "text-white",
  fontFamily: "font-serif",
  description:
    "Desain pernikahan sinematik film 35mm Velvet Mono Cinema — cover editorial hitam-putih, latar slideshow Ken Burns 5 foto, scroll-snap per seksi, menu drawer kaca buram, The Groom & The Bride full-bleed, Love Story geser per bab, Dresscode 4 bar warna, Galeri Frames of Forever, dan Wedding Gift morphing.",
  previewImage: "/templates/wedding-12/cover.webp",
  demoUrl: "/sandbox-tema/wedding-12",
  isNew: true,
};

export const THEMES_BY_TAB: Record<Exclude<FormTab, "Custom">, Template[]> = {
  Khitan: templates.filter((t) => t.category === "Khitan"),
  Aqiqah: templates.filter((t) => t.category === "Aqiqah"),
  Wedding: [
    ...templates.filter((t) => t.category === "Wedding"),
    ...(templates.some((t) => t.name === "Wedding 9") ? [] : [WEDDING_9_TEMPLATE]),
    ...(templates.some((t) => t.name === "Wedding 10") ? [] : [WEDDING_10_TEMPLATE]),
    ...(templates.some((t) => t.name === "Wedding 11") ? [] : [WEDDING_11_TEMPLATE]),
    ...(templates.some((t) => t.name === "Wedding 12") ? [] : [WEDDING_12_TEMPLATE]),
  ],
  Birthday: templates.filter((t) => t.category === "Birthday"),
};

export function getDefaultThemeForTab(tab: FormTab): string {
  if (tab === "Khitan") return THEMES_BY_TAB.Khitan[0]?.name || "Khitan 1";
  if (tab === "Aqiqah") return THEMES_BY_TAB.Aqiqah[0]?.name || "Aqiqah Cloud Soft Blue";
  if (tab === "Wedding") return THEMES_BY_TAB.Wedding[0]?.name || "Wedding 1";
  if (tab === "Birthday") return THEMES_BY_TAB.Birthday[0]?.name || "Birthday 1";
  return "";
}

export function getWeddingThemeConfig(themeName: string): WeddingThemeConfig {
  const t = (themeName || "").trim();

  if (t === "Wedding 1") {
    return {
      ceremonyHeading: "Akad Nikah / Pemberkatan",
      ceremonyShort: "Akad Nikah",
      hasLoveStoryYear: true,
      coverLabel: "Foto A: Cover Sampul Depan",
      coverDescription:
        'Foto ini tampil saat pertama kali tamu membuka link undangan (sebelum klik "Buka Undangan"). Hanya 1 foto — bukan background slideshow.',
      hasPhotoStory: false,
      hasClosingPhoto: false,
      hasWedding6Backgrounds: false,
      galleryLabel: "Foto C: Galeri Foto & Background Slideshow",
      galleryWaLabel: "Foto C (Galeri & Background Slideshow)",
      galleryButtonLabel: "Pilih Foto Galeri & Slideshow",
      galleryDescription:
        "Unggah foto prewedding Anda di sini. Foto-foto ini akan ditampilkan di galeri undangan sekaligus dijadikan background slideshow.",
      featureSummary: [
        "Timeline Our Story dengan kolom Tahun",
        "Foto A khusus Cover Sampul Depan",
        "Galeri otomatis jadi background slideshow",
      ],
    };
  }

  if (t === "Wedding 2") {
    return {
      ceremonyHeading: "Akad Nikah / Pemberkatan",
      ceremonyShort: "Akad Nikah",
      hasLoveStoryYear: false,
      coverLabel: "Foto A: Cover Sampul Depan & Background",
      coverDescription:
        'Foto ini tampil saat pertama kali tamu membuka link undangan (sebelum klik "Buka Undangan"), dan juga digunakan sebagai background statis di seluruh halaman undangan.',
      hasPhotoStory: true,
      hasClosingPhoto: false,
      hasWedding6Backgrounds: false,
      galleryLabel: "Foto C: Galeri Foto",
      galleryWaLabel: "Foto C (Galeri Album)",
      galleryButtonLabel: "Pilih Foto Galeri",
      galleryDescription: "Unggah foto-foto prewedding Anda untuk ditampilkan di album galeri.",
      featureSummary: [
        "Foto A sebagai Cover & Background statis",
        "Slot khusus Foto Our Story",
        "Timeline Our Story tanpa kolom Tahun",
      ],
    };
  }

  if (t === "Wedding 3") {
    return {
      ceremonyHeading: "Pemberkatan",
      ceremonyShort: "Pemberkatan",
      hasLoveStoryYear: false,
      coverLabel: "Foto A: Cover Sampul Depan",
      coverDescription:
        'Foto ini tampil saat pertama kali tamu membuka link undangan (sebelum klik "Buka Undangan"). Hanya 1 foto — bukan background slideshow.',
      hasPhotoStory: true,
      hasClosingPhoto: true,
      hasWedding6Backgrounds: false,
      galleryLabel: "Foto C: Galeri Foto",
      galleryWaLabel: "Foto C (Galeri Album)",
      galleryButtonLabel: "Pilih Foto Galeri",
      galleryDescription: "Unggah foto-foto prewedding Anda untuk ditampilkan di album galeri.",
      featureSummary: [
        "Acara utama berlabel Pemberkatan",
        "Slot khusus Foto Our Story & Foto Penutup",
        "Album Galeri hingga 10 foto",
      ],
    };
  }

  if (t === "Wedding 4") {
    return {
      ceremonyHeading: "Akad Nikah / Pemberkatan",
      ceremonyShort: "Akad Nikah",
      hasLoveStoryYear: false,
      coverLabel: "Foto A: Cover Sampul Depan (Bingkai Pertama)",
      coverDescription:
        'Foto ini tampil di halaman pertama dalam bingkai saat tamu membuka link undangan (sebelum klik "Buka Undangan").',
      hasPhotoStory: false,
      hasClosingPhoto: false,
      hasWedding6Backgrounds: false,
      galleryLabel: "Foto C: Galeri Foto & Background Slideshow",
      galleryWaLabel: "Foto C (Galeri & Background Slideshow)",
      galleryButtonLabel: "Pilih Foto Galeri & Slideshow",
      galleryDescription:
        "Unggah foto prewedding Anda di sini. Foto-foto ini akan ditampilkan di galeri undangan sekaligus dijadikan background slideshow.",
      featureSummary: [
        "Foto A untuk bingkai sampul pertama",
        "Galeri otomatis jadi background slideshow",
        "Timeline Our Story ringkas",
      ],
    };
  }

  if (t === "Wedding 5") {
    return {
      ceremonyHeading: "Akad Nikah / Pemberkatan",
      ceremonyShort: "Akad Nikah",
      hasLoveStoryYear: true,
      coverLabel: "Foto A: Cover Sampul Depan",
      coverDescription:
        'Foto ini tampil saat pertama kali tamu membuka link undangan (sebelum klik "Buka Undangan"). Hanya 1 foto — bukan background slideshow.',
      hasPhotoStory: false,
      hasClosingPhoto: false,
      hasWedding6Backgrounds: false,
      galleryLabel: "Foto C: Galeri Foto & Background Slideshow",
      galleryWaLabel: "Foto C (Galeri & Background Slideshow)",
      galleryButtonLabel: "Pilih Foto Galeri & Slideshow",
      galleryDescription:
        "Unggah foto prewedding Anda di sini. Foto-foto ini akan ditampilkan di galeri undangan sekaligus dijadikan background slideshow.",
      featureSummary: [
        "Timeline Our Story dengan kolom Tahun",
        "Foto A khusus Cover Sampul Depan",
        "Galeri otomatis jadi background slideshow",
      ],
    };
  }

  if (t === "Wedding 6") {
    return {
      ceremonyHeading: "Akad Nikah / Pemberkatan",
      ceremonyShort: "Akad Nikah",
      hasLoveStoryYear: false,
      coverLabel: "Foto A: Cover Sampul Depan",
      coverDescription:
        'Foto utama saat pertama kali tamu membuka undangan. Jika background per seksi di bawah dibiarkan kosong, Foto A otomatis dipakai sebagai pengganti.',
      hasPhotoStory: false,
      hasClosingPhoto: false,
      hasWedding6Backgrounds: true,
      hasGiftAddress: true,
      galleryLabel: "Foto B: Galeri Foto",
      galleryWaLabel: "Foto B (Galeri Foto)",
      galleryButtonLabel: "Pilih Foto Galeri",
      galleryDescription: "Unggah foto-foto prewedding Anda untuk seksi Our Moment / Galeri.",
      featureSummary: [
        "Mendukung 10 slot foto background per seksi (opsional)",
        "Slot Foto Tengah Kisah Cinta (A Peak of Love)",
        "Galeri album hingga 10 foto",
      ],
    };
  }

  if (t === "Wedding 7" || t === "Wedding 8") {
    return {
      ceremonyHeading: "Akad Nikah / Pemberkatan",
      ceremonyShort: "Akad Nikah",
      hasLoveStoryYear: false,
      coverLabel: "Foto A: Cover Sampul Depan",
      coverDescription:
        'Foto ini tampil saat pertama kali tamu membuka link undangan (sebelum klik "Buka Undangan").',
      hasPhotoStory: false,
      hasClosingPhoto: false,
      hasWedding6Backgrounds: false,
      galleryLabel: "Foto B: Galeri Foto",
      galleryWaLabel: "Foto B (Galeri Foto)",
      galleryButtonLabel: "Pilih Foto Galeri",
      galleryDescription:
        "Unggah foto-foto prewedding Anda di sini. Khusus Wedding 7 dan Wedding 8, foto pertama dari galeri ini akan menjadi foto utama (highlight) jika tidak ada foto cover.",
      featureSummary: [
        "Foto A untuk Cover Sampul Depan",
        "Foto pertama galeri jadi highlight jika cover kosong",
        "Album galeri hingga 10 foto",
      ],
    };
  }

  if (t === "Wedding 9") {
    return {
      isWedding9: true,
      ceremonyHeading: "Akad Nikah / Pemberkatan",
      ceremonyShort: "Akad / Pemberkatan",
      hasLoveStoryYear: true,
      coverLabel: "Foto 1: Cover Sampul Depan (Portrait 9:16)",
      coverDescription:
        'Foto penuh layar pertama sebelum tamu klik "OPEN INVITATION". Gunakan foto vertikal (portrait) dengan ruang lega di bagian bawah untuk nama mempelai & tombol.',
      hasStageLandscapePhoto: true,
      hideSeparateCoupleProfiles: true,
      hasPhotoStory: true,
      hasClosingPhoto: true,
      hasWedding6Backgrounds: false,
      hasGiftAddress: true,
      galleryLabel: "Foto 5: Galeri Our Moments (Opsional)",
      galleryWaLabel: "Galeri Our Moments",
      galleryButtonLabel: "Pilih Foto Our Moments",
      galleryDescription:
        "Pola galeri mozaik otomatis: Foto ke-1, 4, 7 tampil melebar (landscape), sedangkan Foto ke-2, 3, 5, 6 tampil tinggi (portrait). Kosongkan jika tidak ingin menampilkan galeri.",
      featureSummary: [
        "1 Foto Landscape 16:9 untuk efek Scroll Motion (Pria di kiri, Wanita di kanan)",
        "Ayat Pembuka, Resepsi, Live Streaming, Dresscode, Love Story, Galeri & Kado semuanya opsional — kosong = tidak tampil",
        "Panduan framing foto & pratinjau langsung di setiap langkah",
      ],
    };
  }

  if (t === "Wedding 10") {
    return {
      isWedding10: true,
      ceremonyHeading: "Akad Nikah / Pemberkatan",
      ceremonyShort: "Akad / Pemberkatan",
      hasLoveStoryYear: true,
      hasRundown: true,
      hasAccentColor: true,
      hasBgVideo: true,
      hasDresscodeBg: true,
      coverLabel: "Foto 1: Cover Sampul Depan & Panel Desktop (Portrait 9:16)",
      coverDescription:
        'Foto penuh layar sebelum tamu klik "Open Invitation" sekaligus tampil elegan di panel kiri layar desktop. Gunakan foto vertikal (portrait) yang tajam.',
      hasStageLandscapePhoto: false,
      hideSeparateCoupleProfiles: false,
      hasPhotoStory: false,
      hasClosingPhoto: true,
      hasWedding6Backgrounds: false,
      hasGiftAddress: true,
      galleryLabel: "Foto 5: Galeri 2 Baris & Foto Love Story (Opsional)",
      galleryWaLabel: "Galeri Foto Wedding 10",
      galleryButtonLabel: "Pilih Foto Galeri (Maks. 10)",
      galleryDescription:
        "Foto tampil sebagai galeri 2 baris yang bisa digeser horizontal & diperbesar. Foto urutan 1–4 otomatis menghiasi kartu foto miring Love Story jika Love Story diisi. Kosongkan jika tidak ingin menampilkan galeri.",
      featureSummary: [
        "Latar video sinematik full-screen (bawaan tema, link MP4/Drive sendiri, atau foto statis)",
        "Pilihan warna aksen mewah (Zen Slate, Champagne Gold, Mist Sage, Dusty Rose, Pearl Silver, atau custom)",
        "Resepsi, Rundown, Live Streaming, Ayat Pembuka, Dresscode, Love Story, Galeri, Video YouTube & Kado semuanya opsional — kosong = tidak tampil",
      ],
    };
  }

  if (t === "Wedding 11") {
    return {
      isWedding11: true,
      ceremonyHeading: "Akad Nikah / Pemberkatan",
      ceremonyShort: "Akad / Pemberkatan",
      hasLoveStoryYear: true,
      coverLabel: "Foto 1: Cover Sampul & Panggung Utama 7 Babak (Portrait 9:16)",
      coverDescription:
        '1 foto berdua ini otomatis dipakai untuk layar Cover depan sekaligus seluruh 7 babak efek zoom & geser (Ayat → Mempelai Wanita → Mempelai Pria → Acara → Dresscode → Kutipan). Pilih foto vertikal (9:16) tajam dengan Pria di kiri & Wanita di kanan.',
      hasStageLandscapePhoto: false,
      hideSeparateCoupleProfiles: true,
      hasPhotoStory: true,
      hasClosingPhoto: true,
      hasWedding6Backgrounds: false,
      hasGiftAddress: true,
      galleryLabel: "Foto 4: Galeri & Kolase Our Moments (Opsional)",
      galleryWaLabel: "Galeri Our Moments",
      galleryButtonLabel: "Pilih Foto Galeri (Maks. 10)",
      galleryDescription:
        "Foto ke-1 & ke-2 otomatis tampil sebagai kolase polaroid bertumpuk di atas, dilanjutkan galeri mozaik 4 baris (Baris 1 & 3 melebar, Baris 2 campuran, Baris 4+ portrait). Kosongkan jika tidak ingin menampilkan galeri.",
      featureSummary: [
        "Cukup 1 Foto Berdua (9:16) untuk Cover + seluruh efek 7 babak zoom & geser sinematik (Pria kiri, Wanita kanan)",
        "Ayat Pembuka, Resepsi, Live Streaming, Dresscode, Kutipan Romantis, Love Story, Galeri, Video YouTube & Kado semuanya opsional — kosong = tidak tampil",
        "Dilengkapi panduan framing foto visual di setiap slot unggah",
      ],
    };
  }

  if (t === "Wedding 12") {
    return {
      isWedding12: true,
      ceremonyHeading: "Akad Nikah / Pemberkatan",
      ceremonyShort: "Akad / Pemberkatan",
      hasLoveStoryYear: true,
      hasDresscodeBg: true,
      hasGiftBg: true,
      coverLabel: "Foto 1: Cover Sampul Depan (Portrait 9:16)",
      coverDescription:
        'Foto penuh layar sebelum tamu klik "OPEN INVITATION". Cocok untuk foto berdua bernuansa hitam-putih atau moody kontras tinggi dengan ruang atas & bawah yang lega untuk nama mempelai & tombol.',
      hasStageLandscapePhoto: false,
      hideSeparateCoupleProfiles: false,
      hasPhotoStory: true,
      hasClosingPhoto: true,
      hasWedding6Backgrounds: false,
      hasGiftAddress: true,
      galleryLabel: "Foto 7: Galeri Frames of Forever & Slideshow Latar (Opsional)",
      galleryWaLabel: "Galeri & Slideshow Wedding 12",
      galleryButtonLabel: "Pilih Foto Galeri & Slideshow (Maks. 10)",
      galleryDescription:
        "5 foto pertama otomatis bergerak sebagai background slideshow Ken Burns di belakang seluruh halaman undangan & layar desktop, sekaligus tampil di galeri 2 baris Frames of Forever. Kosongkan jika tidak ingin menampilkan seksi Galeri.",
      featureSummary: [
        "Background slideshow Ken Burns otomatis diambil dari 5 foto Galeri (atau Foto Cover jika Galeri kosong)",
        "Slot lengkap: Cover, Profil Groom & Bride full-bleed, Love Story 1:1, Dresscode vertikal, Gift 1:1, Penutup & Galeri",
        "Resepsi, Live Streaming, Kutipan Monogram, Dresscode, Love Story, Galeri, Film YouTube & Wedding Gift semuanya opsional — kosong = tidak tampil",
      ],
    };
  }

  // Fallback for any future wedding theme
  return {
    ceremonyHeading: "Akad Nikah / Pemberkatan",
    ceremonyShort: "Akad Nikah",
    hasLoveStoryYear: false,
    coverLabel: "Foto A: Cover Sampul Depan",
    coverDescription:
      'Foto ini tampil saat pertama kali tamu membuka link undangan (sebelum klik "Buka Undangan").',
    hasPhotoStory: true,
    hasClosingPhoto: false,
    hasWedding6Backgrounds: false,
    galleryLabel: "Foto C: Galeri Foto",
    galleryWaLabel: "Foto C (Galeri Album)",
    galleryButtonLabel: "Pilih Foto Galeri",
    galleryDescription: "Unggah foto-foto prewedding Anda di sini (maksimal 10 foto).",
    featureSummary: ["Foto Cover & Profil Mempelai", "Timeline Our Story", "Galeri hingga 10 foto"],
  };
}

export const WEDDING_6_BG_SLOTS: BgSlotConfig[] = [
  {
    key: "quoteBg",
    label: "1. Background Ayat / Kutipan",
    description: "Latar belakang bagian kutipan ayat suci.",
  },
  {
    key: "ourStoryPhoto",
    label: "Foto Tengah Kisah Cinta (A Peak of Love)",
    description: "Foto utama di tengah linimasa kisah cinta.",
    portrait: true,
  },
  {
    key: "loveStoryBg",
    label: "2. Background Kisah Cinta / Love Story",
    description: "Latar belakang awal bagian linimasa kisah cinta.",
  },
  {
    key: "saveTheDateBg",
    label: "3. Background Save The Date",
    description: "Latar belakang bagian hitung mundur tanggal acara.",
  },
  {
    key: "eventBg",
    label: "4. Background Detail Acara / Event",
    description: "Latar belakang teks jadwal Akad & Resepsi.",
  },
  {
    key: "dresscodeBg",
    label: "5. Background Panduan Pakaian / Dresscode",
    description: 'Latar seksi "A Guide to Attire" (Dresscode).',
  },
  {
    key: "ourMomentBg",
    label: "6. Background Our Moment / Gallery",
    description: "Latar belakang pembingkai foto-foto galeri.",
  },
  {
    key: "giftBg",
    label: "7. Background Buku Tamu / Gift",
    description: "Latar seksi pengiriman ucapan dan dompet digital.",
  },
  {
    key: "rsvpBg",
    label: "8. Background RSVP",
    description: "Latar formulir konfirmasi kehadiran tamu.",
  },
  {
    key: "photoClosing",
    label: "9. Background Penutup",
    description: "Latar belakang halaman penutup undangan.",
  },
];

export const DEFAULT_LOVE_STORY: LoveStoryItem[] = [
  {
    year: "2021",
    title: "Awal Bertemu",
    description: "Pertama kali kami dipertemukan dan mulai saling mengenal.",
  },
  {
    year: "2023",
    title: "Menjalin Hubungan",
    description: "Setelah menjalin komunikasi yang intens, kami memutuskan untuk berkomitmen bersama.",
  },
  {
    year: "2025",
    title: "Momen Lamaran",
    description: "Dengan restu kedua orang tua, kami mengikat janji dalam prosesi lamaran.",
  },
  {
    year: "2026",
    title: "Pernikahan Suci",
    description: "Momen sakral saat kami mengikat janji suci pernikahan.",
  },
];

export function createInitialFormData(tab: FormTab, music = ""): FormulirData {
  return {
    whatsapp: "",
    shopeeOrder: "",
    theme: getDefaultThemeForTab(tab),
    music,
    customMusic: "",

    birthdayAge: "",
    fullName: "",
    nickname: "",
    parentsName: "",
    childGender: "Putra",
    childOrder: "",
    eventDate: "",
    eventTime: "",
    eventLocation: "",

    groomName: "",
    groomNickname: "",
    groomInstagram: "",
    groomParents: "",
    brideName: "",
    brideNickname: "",
    brideInstagram: "",
    brideParents: "",
    akadDate: "",
    akadTime: "",
    akadTitle: "",
    akadLocation: "",
    akadGmaps: "",
    resepsiDate: "",
    resepsiTime: "",
    resepsiTitle: "",
    resepsiLocation: "",
    resepsiGmaps: "",
    hasResepsi: true,
    liveStreamingUrl: "",
    openingQuote: "",
    openingQuoteSource: "",
    closingQuote: "",
    closingQuoteSource: "",
    enableDresscode: false,
    dresscodeNote: "",
    accentColor: "#B1C4CD",
    bgVideoUrl: "",
    loveStory: "",
    dresscodes: [
      { name: "Warm Taupe", hex: "#AD9078" },
      { name: "Ivory White", hex: "#FFFFFF" },
    ],
    loveStoryList: [],

    scheduleList: [{ time: "", description: "" }],
    schedule: "",
    invitedGuests: "",
    youtubeVideo: "",

    bankAccounts: [
      { bankName: "", accountNumber: "", recipientName: "" },
      { bankName: "", accountNumber: "", recipientName: "" },
    ],
    giftAddress: "",
  };
}

export function createInitialPhotos(): PhotoUploadsState {
  return {
    profile: "",
    gallery: [],
    activities: "",
    photoCover: "",
    photoHero: "",
    photoStory: "",
    photoGroom: "",
    photoBride: "",
    photoClosing: "",
    ourStoryPhoto: "",
    saveTheDateBg: "",
    quoteBg: "",
    loveStoryBg: "",
    eventBg: "",
    dresscodeBg: "",
    ourMomentBg: "",
    giftBg: "",
    rsvpBg: "",
    qrBg: "",
  };
}

export function getDefaultMusicUrl(tab: FormTab, catalog: MusicCatalogEntry[]): string {
  if (catalog.length === 0) return "";
  const exact = catalog.find((m) => m.category.toLowerCase() === tab.toLowerCase());
  if (exact) return exact.url;
  const umum = catalog.find((m) => m.category.toLowerCase() === "umum");
  return umum ? umum.url : "Lainnya";
}

export function resolvePlayableAudioUrl(rawUrl: string): string {
  const trimmed = (rawUrl || "").trim();
  if (trimmed.includes("drive.google.com")) {
    const match = trimmed.match(/[-\w]{25,}/);
    if (match) return `/api/proxy-audio?id=${match[0]}`;
  }
  return trimmed;
}

export function compressImageFile(
  file: File,
  options?: { maxDimension?: number; maxBytes?: number }
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        const MAX_WIDTH = options?.maxDimension ?? 1000;
        const MAX_HEIGHT = options?.maxDimension ?? 1000;
        const MAX_BYTES = options?.maxBytes ?? 200 * 1024;
        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        width = Math.max(1, Math.round(width));
        height = Math.max(1, Math.round(height));
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve("");
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        let quality = 0.86;
        const testWebp = canvas.toDataURL("image/webp", quality);
        const mime = testWebp.startsWith("data:image/webp") ? "image/webp" : "image/jpeg";
        let base64 = mime === "image/webp" ? testWebp : canvas.toDataURL(mime, quality);

        while (base64.length * 0.75 > MAX_BYTES && quality > 0.42) {
          quality -= 0.08;
          base64 = canvas.toDataURL(mime, quality);
        }

        resolve(base64);
      };
      img.onerror = () => reject(new Error("Gagal membaca gambar"));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error("Gagal membaca file"));
    reader.readAsDataURL(file);
  });
}

export function countUploadedPhotos(tab: FormTab, photos: PhotoUploadsState): number {
  let count = photos.gallery.length;
  if (tab === "Wedding") {
    const keys: SinglePhotoKey[] = [
      "photoCover",
      "photoHero",
      "photoStory",
      "photoGroom",
      "photoBride",
      "photoClosing",
      "ourStoryPhoto",
      "saveTheDateBg",
      "quoteBg",
      "loveStoryBg",
      "eventBg",
      "dresscodeBg",
      "ourMomentBg",
      "giftBg",
      "rsvpBg",
      "qrBg",
    ];
    keys.forEach((k) => {
      if (photos[k]) count++;
    });
  } else {
    if (photos.profile) count++;
    if (photos.activities) count++;
  }
  return count;
}

export function generateWhatsAppSummary(
  activeTab: FormTab,
  formData: FormulirData,
  photos: PhotoUploadsState,
  musicCatalog: MusicCatalogEntry[]
): string {
  const matchedSong = musicCatalog.find((m) => m.url === formData.music);
  const musicText =
    formData.music === "Lainnya"
      ? formData.customMusic
      : matchedSong
      ? matchedSong.label
      : formData.music;

  const isWedding = activeTab === "Wedding";
  const isBirthday = activeTab === "Birthday";
  const isAqiqah = activeTab === "Aqiqah";
  const themeCfg = getWeddingThemeConfig(formData.theme);

  let text = `*DATA FORMULIR UNDANGAN ${
    isWedding ? "PERNIKAHAN (WEDDING)" : isBirthday ? "ULANG TAHUN" : isAqiqah ? "AQIQAH" : "KHITAN"
  } - BINTARTI*\n`;
  text += `===================================\n\n`;

  text += `*BAGIAN 1: INFO PEMBELI & TEMA*\n`;
  text += `• No. WhatsApp: ${formData.whatsapp}\n`;
  text += `• No. Pesanan Shopee: ${formData.shopeeOrder}\n`;
  text += `• Tema Pilihan: ${formData.theme}\n`;
  text += `• Musik Latar: ${musicText || "-"}\n\n`;

  if (isWedding) {
    text += `*BAGIAN 2: DATA MEMPELAI & ACARA PERNIKAHAN*\n`;
    text += `• Mempelai Pria: ${formData.groomName} (${formData.groomNickname})\n`;
    if (formData.groomInstagram) text += `  IG Pria: ${formData.groomInstagram}\n`;
    text += `  Orang Tua Pria: ${formData.groomParents}\n\n`;
    text += `• Mempelai Wanita: ${formData.brideName} (${formData.brideNickname})\n`;
    if (formData.brideInstagram) text += `  IG Wanita: ${formData.brideInstagram}\n`;
    text += `  Orang Tua Wanita: ${formData.brideParents}\n\n`;
    text += `• Acara ${formData.akadTitle || themeCfg.ceremonyHeading}:\n`;
    text += `  Hari/Tgl: ${formData.akadDate}\n`;
    text += `  Jam: ${formData.akadTime}\n`;
    text += `  Tempat: ${formData.akadLocation}\n`;
    if (formData.akadGmaps) text += `  Maps: ${formData.akadGmaps}\n`;
    if (formData.hasResepsi !== false && (formData.resepsiDate || formData.resepsiTime || formData.resepsiLocation)) {
      text += `\n• Acara ${formData.resepsiTitle || "Resepsi"}:\n`;
      text += `  Hari/Tgl: ${formData.resepsiDate}\n`;
      text += `  Jam: ${formData.resepsiTime}\n`;
      text += `  Tempat: ${formData.resepsiLocation}\n`;
      if (formData.resepsiGmaps) text += `  Maps: ${formData.resepsiGmaps}\n`;
    }
    if (formData.liveStreamingUrl) {
      text += `• Live Streaming: ${formData.liveStreamingUrl}\n`;
    }
    if (themeCfg.isWedding9 || themeCfg.isWedding10 || themeCfg.isWedding11 || themeCfg.isWedding12) {
      if (themeCfg.isWedding10) {
        text += `• Warna Aksen Tema: ${formData.accentColor || "#B1C4CD"}\n`;
        text += `• Video Background: ${
          formData.bgVideoUrl === "none"
            ? "Tanpa Video (Foto Statis)"
            : formData.bgVideoUrl
            ? formData.bgVideoUrl
            : "Video Sinematik Bawaan Tema"
        }\n`;
        const rundownStr = formData.scheduleList
          .filter((s) => s.time?.trim() || s.description?.trim())
          .map((s) => `  ${s.time ? `[${s.time}] ` : ""}${s.description || ""}`)
          .join("\n");
        if (rundownStr) {
          text += `• Rundown Acara:\n${rundownStr}\n`;
        }
      }
      if (formData.openingQuote) {
        text += `• Kutipan Pembuka: ${formData.openingQuote}${formData.openingQuoteSource ? ` (${formData.openingQuoteSource})` : ""}\n`;
      }
      if (formData.enableDresscode && (formData.dresscodes.length > 0 || formData.dresscodeNote)) {
        const colors = formData.dresscodes.map((d) => d.name).filter(Boolean).join(", ");
        text += `• Dresscode: ${colors || "-"}${formData.dresscodeNote ? ` — ${formData.dresscodeNote}` : ""}\n`;
      }
      if (formData.closingQuote) {
        text += `• ${
          themeCfg.isWedding10 || themeCfg.isWedding12 ? "Kutipan Galeri" : "Kutipan Penutup"
        }: ${formData.closingQuote}${formData.closingQuoteSource ? ` — ${formData.closingQuoteSource}` : ""}\n`;
      }
    }
    text += `\n`;

    text += `*BAGIAN 3: STATUS UNGGAH FOTO*\n`;
    text += `• ${themeCfg.coverLabel}: ${photos.photoCover ? "Terunggah" : "Menggunakan Template"}\n`;
    if (themeCfg.hasStageLandscapePhoto) {
      text += `• Foto Panggung Utama (Landscape 16:9): ${photos.photoHero ? "Terunggah" : "Menggunakan Template"}\n`;
    }
    if (themeCfg.hasPhotoStory) {
      text += `• Foto Our Story: ${photos.photoStory ? "Terunggah" : "-"}\n`;
    }
    if (!themeCfg.hideSeparateCoupleProfiles) {
      text += `• Foto Profil Pria & Wanita: ${photos.photoGroom || photos.photoBride ? "Terunggah" : "-"}\n`;
    }
    if (themeCfg.hasDresscodeBg) {
      text += `• Foto Latar Dresscode: ${photos.dresscodeBg ? "Terunggah" : "-"}\n`;
    }
    if (themeCfg.hasGiftBg) {
      text += `• Foto Seksi Wedding Gift: ${photos.giftBg ? "Terunggah" : "-"}\n`;
    }
    if (themeCfg.hasClosingPhoto) {
      text += `• Foto Halaman Penutup: ${photos.photoClosing ? "Terunggah" : "-"}\n`;
    }
    if (themeCfg.hasWedding6Backgrounds) {
      WEDDING_6_BG_SLOTS.forEach((slot) => {
        text += `• ${slot.label}: ${photos[slot.key] ? "Terunggah" : "-"}\n`;
      });
    }
    text += `• ${themeCfg.galleryWaLabel}: ${photos.gallery.length} foto terunggah\n\n`;

    const storyLines = formData.loveStoryList
      .filter((s) => s.year?.trim() || s.title?.trim() || s.description?.trim())
      .map((s) => {
        if (themeCfg.hasLoveStoryYear) {
          return `  [${s.year || "-"}] ${s.title || "-"}: ${s.description || "-"}`;
        }
        return `  ${s.title || "-"}: ${s.description || "-"}`;
      })
      .join("\n");
    text += `*PERJALANAN CINTA (OUR STORY)*\n`;
    text += `• Timeline Kisah Cinta:\n${storyLines || "-"}\n`;
    if (formData.youtubeVideo) text += `• Video Prewedding (YouTube): ${formData.youtubeVideo}\n`;
    text += `\n`;
  } else {
    text += `*BAGIAN 2: DATA UTAMA ${isBirthday ? "ULANG TAHUN" : isAqiqah ? "AQIQAH" : "KHITAN"}*\n`;
    if (isBirthday) {
      text += `• Ulang Tahun Ke: ${formData.birthdayAge}\n`;
    }
    text += `• Nama Lengkap Anak: ${formData.fullName}\n`;
    text += `• Nama Panggilan: ${formData.nickname}\n`;
    text += `• Nama Orang Tua: ${formData.parentsName}\n`;
    const childOrderVal = formData.childOrder ? `${formData.childGender} ${formData.childOrder}` : "-";
    text += `• Anak Ke: ${childOrderVal}\n`;
    text += `• Hari, Tanggal Acara: ${formData.eventDate}\n`;
    text += `• Waktu Acara: ${formData.eventTime}\n`;
    text += `• Tempat / Alamat Acara: ${formData.eventLocation}\n\n`;

    text += `*BAGIAN 3: DATA TAMBAHAN*\n`;
    const scheduleStr = formData.scheduleList
      .map((s) => (s.time || s.description ? (s.time ? `[${s.time}] ${s.description}` : s.description) : ""))
      .filter(Boolean)
      .join("\n");
    text += `• Activities & Highlights:\n${scheduleStr || "-"}\n\n`;
    text += `• Turut Mengundang:\n${formData.invitedGuests || "-"}\n`;
    text += `• Foto Profil: ${photos.profile ? "Terunggah" : "-"}\n`;
    text += `• Galeri Foto: ${photos.gallery.length} foto terunggah\n\n`;
  }

  text += `*BAGIAN 4: FITUR PROFESSIONAL*\n`;
  let bankAccountText = "";
  formData.bankAccounts.forEach((acc, idx) => {
    if (acc.bankName || acc.accountNumber || acc.recipientName) {
      bankAccountText += `  [Rekening ${idx + 1}] ${acc.bankName || "-"} - ${
        acc.accountNumber || "-"
      } a.n. ${acc.recipientName || "-"}\n`;
    }
  });
  text += `• No. Rekening Amplop Digital:\n${bankAccountText.trim() || "-"}\n`;
  if ((!isWedding || themeCfg.hasGiftAddress) && formData.giftAddress.trim()) {
    text += `• Alamat Penerima Kado: ${formData.giftAddress.trim()}\n`;
  }
  text += `\n===================================\n`;
  text += `_Berkas Foto/Video Galeri tambahan dapat dikirimkan melalui chat ini._`;

  return encodeURIComponent(text);
}
