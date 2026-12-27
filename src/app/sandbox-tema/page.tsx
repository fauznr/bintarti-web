"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import BrandedLoader from "@/components/BrandedLoader";
import "../admin/neoxa-admin.css";
import { 
  Palette, 
  Sparkles, 
  ArrowLeft, 
  ArrowRight, 
  ExternalLink, 
  Search, 
  Menu, 
  X
} from "lucide-react";

interface SandboxTheme {
  id: string;
  title: string;
  type: "Khitan" | "Birthday" | "Aqiqah" | "Wedding";
  accentColor: string;
  bgColor: string;
  textColor: string;
  fontFamily: string;
  description: string;
  previewUrl: string;
  previewImage?: string;
}

const sandboxThemes: SandboxTheme[] = [
  {
    id: "wedding-12",
    title: "Bintarti Wedding 12 (Velvet Mono Cinema)",
    type: "Wedding",
    accentColor: "#F4E0CF",
    bgColor: "bg-black",
    textColor: "text-white",
    fontFamily: "font-serif",
    previewImage: "/wedding12-thumb.jpg",
    description: "Tema pernikahan sinematik film 35mm bertajuk Velvet Mono Cinema (Arga & Sienna) dengan cover B&W double-exposure, panggung fixed Ken Burns 5-foto slideshow di belakang seksi transparan, snap-scroll per seksi + animasi reveal & parallax, menu drawer frosted-glass melayang, The Groom & The Bride full-bleed berlabel vertikal, Love Story geser horizontal, Countdown tanggal vertikal, Dresscode kartu vertikal + 4 bar warna transparan, RSVP & Wishes berpaginasi, Galeri Frames of Forever 2 baris + kutipan tulisan tangan miring + lightbox, kartu Wedding Gift morphing, serta Closing motion-blur.",
    previewUrl: "/sandbox-tema/wedding-12"
  },
  {
    id: "wedding-11",
    title: "Bintarti Wedding 11 (Azure Mist Botanical Parallax)",
    type: "Wedding",
    accentColor: "#37516D",
    bgColor: "bg-[#EAF1F8]",
    textColor: "text-[#20364A]",
    fontFamily: "font-serif",
    previewImage: "/wedding11-thumb.jpg",
    description: "Tema pernikahan sinematik bertajuk Azure Mist dengan panggung foto editorial menyatu penuh, navigasi 1 scroll per babak (Ayat Pembuka → Mempelai Wanita → Mempelai Pria → Acara → Dresscode → Kutipan → Save the Date), aksen mawar biru cat air bergoyang, animasi scroll per seksi, pita ombak biru pastel untuk Wedding Wishes, bingkai Love Story miring, kolase polaroid & galeri mozaik, kartu amplop ATM metalik silver, serta pemutar musik piringan hitam navy.",
    previewUrl: "/sandbox-tema/wedding-11"
  },
  {
    id: "wedding-10",
    title: "Bintarti Wedding 10 (Zen Royal Video Parallax)",
    type: "Wedding",
    accentColor: "#B1C4CD",
    bgColor: "bg-black",
    textColor: "text-white",
    fontFamily: "font-serif",
    previewImage: "/templates/wedding-10/cover.webp",
    description: "Tema pernikahan sinematik bergaya Zen Royal dengan panggung video background full-screen yang looping mulus, split-screen desktop mewah, efek scroll & parallax multi-layer (foto Love Story miring, seksi Dresscode & Closing full-bleed grayscale parallax), menu drawer glassmorphism, rundown timeline, galeri 2 baris + film prewedding, RSVP stepper, kartu amplop frosted glass morphing, dan pemilih warna aksen live.",
    previewUrl: "/sandbox-tema/wedding-10"
  },
  {
    id: "wedding-9",
    title: "Bintarti Wedding 9 (Sunny Meadow Scroll Motion)",
    type: "Wedding",
    accentColor: "#735D53",
    bgColor: "bg-[#F4F1EC]",
    textColor: "text-[#47403D]",
    fontFamily: "font-serif",
    previewImage: "/wedding9-thumb.jpg",
    description: "Tema pernikahan sinematik bergaya Sunny Meadow dengan koreografi scroll-motion parallax 6 scene (zoom & pan mempelai, bunga krisan kuning bergoyang, kabut awan lembut, dresscode swatches), pill arch Our Love Story berbingkai wreath bunga kuning, galeri kolase Our Moments, kartu ATM silver Wedding Gift, dan foto oval penutup.",
    previewUrl: "/sandbox-tema/wedding-9"
  },
  {
    id: "wedding-8",
    title: "Bintarti Wedding 8 (Crumpled Paper Vintage Edition)",
    type: "Wedding",
    accentColor: "#8B4513",
    bgColor: "bg-[#2C1A0E]",
    textColor: "text-amber-100",
    fontFamily: "font-serif",
    previewImage: "/wedding8-thumb.jpg",
    description: "Tema pernikahan vintage bertekstur kertas lecek (Crumpled Paper Edition) dengan efek velocity scroll interaktif & overlapping section. Menampilkan pengantin Raka & Sinta, foto prewedding kasual Indonesia, polaroid gallery, stamp vintage, amplop digital, dan buku tamu ucapan.",
    previewUrl: "/sandbox-tema/wedding-8"
  },
  {
    id: "wedding-7",
    title: "Bintarti Wedding 7 (Premium Crossfade & Masonry Edition)",
    type: "Wedding",
    accentColor: "#FFFFFF",
    bgColor: "bg-[#0A0A0A]",
    textColor: "text-white",
    fontFamily: "font-serif",
    previewImage: "/wedding7-thumb.jpg",
    description: "Tema pernikahan super premium berkonsep transisi crossfade foto background 100vh yang mulus & galeri foto masonry modern. Menampilkan pengantin Aditya & Kirana, musik autoplay, sinematik video sample, amplop digital, rsvp & ucapan tamu.",
    previewUrl: "/sandbox-tema/wedding-7"
  },
  {
    id: "wedding-6",
    title: "Bintarti Wedding 6 (Premium Monochrome Edition)",
    type: "Wedding",
    accentColor: "#FFFFFF",
    bgColor: "bg-[#050505]",
    textColor: "text-white",
    fontFamily: "font-serif",
    previewImage: "/wedding6-thumb.jpg",
    description: "Tema pernikahan super premium monokrom eksklusif. Menampilkan pengantin Rizky & Amanda, lockscreen modal sinematik, foto prewedding full page setiap section, film sinematik, slideshow galeri otomatis, amplop digital & ucapan tamu.",
    previewUrl: "/sandbox-tema/wedding-6"
  },
  {
    id: "wedding-5",
    title: "Bintarti Wedding 5 (Jawa Minimalis Gen Z)",
    type: "Wedding",
    accentColor: "#3E2C23",
    bgColor: "bg-[#FAF6F0]",
    textColor: "text-[#2A1E17]",
    fontFamily: "font-serif",
    previewImage: "/wedding5-thumb.jpg",
    description: "Tema pernikahan Jawa minimalis bernuansa warm terracotta, porcelain beige & kayu jati dengan foto mempelai kasual ala Gen Z (Farhan & Nabila). Menampilkan ucapan Sugeng Rawuh, lock screen modal, background slideshow, timeline Lelakon Tresna, akad & pawiwahan, amplop digital, dan buku tamu ucapan.",
    previewUrl: "/sandbox-tema/wedding-5"
  },
  {
    id: "wedding-4",
    title: "Bintarti Wedding 4 (Gen Z Pure White Casual)",
    type: "Wedding",
    accentColor: "#0F172A",
    bgColor: "bg-white",
    textColor: "text-slate-900",
    fontFamily: "font-sans",
    previewImage: "/wedding4-thumb.jpg",
    description: "Tema pernikahan modern Gen Z bernuansa putih bersih (Pure White Edition) dengan foto mempelai santai estetik. Menampilkan pasangan Dimas & Annisa, lock screen modal, musik interaktif, countdown timer, foto polaroid prewedding, amplop digital & buku tamu ucapan.",
    previewUrl: "/sandbox-tema/wedding-4"
  },
  {
    id: "wedding-3",
    title: "Bintarti Wedding 3 (Terracotta Linen Edition)",
    type: "Wedding",
    accentColor: "#B85B42",
    bgColor: "bg-[#FAF7F2]",
    textColor: "text-[#2C1A14]",
    fontFamily: "font-serif",
    previewImage: "/wedding3-thumb.jpg",
    description: "Tema pernikahan estetik bernuansa terracotta linen dengan animasi scroll elastis. Menampilkan pengantin Bagas & Bella, cover modal dengan lock screen, bingkai arch foto lengkung, ayat 1 Korintus 13:13, timeline Journey of Love, live streaming & filter IG.",
    previewUrl: "/sandbox-tema/wedding-3"
  },
  {
    id: "wedding-2",
    title: "Bintarti Wedding 2 (Terracotta Botanical Edition)",
    type: "Wedding",
    accentColor: "#C47B5A",
    bgColor: "bg-[#FAF7F2]",
    textColor: "text-[#2D2A26]",
    fontFamily: "font-serif",
    previewImage: "/wedding2-thumb.jpg",
    description: "Tema pernikahan estetik bernuansa terracotta botanical dan bingkai arch minimalis dengan animasi scroll 3D. Menampilkan pengantin Reza & Dania, font Cormorant Garamond & Great Vibes, timeline Our Story, detail akad & resepsi, amplop digital, dan buku tamu ucapan.",
    previewUrl: "/sandbox-tema/wedding-2"
  },
  {
    id: "wedding-1",
    title: "Bintarti Wedding 1 (Modern Elegance Landing Page)",
    type: "Wedding",
    accentColor: "#C5A059",
    bgColor: "bg-slate-900",
    textColor: "text-amber-100",
    fontFamily: "font-serif",
    previewImage: "/wedding1-thumb.jpg",
    description: "Tema pernikahan mewah dan minimalis berkonsep landing page modern dengan multi-variant scroll reveal. Menampilkan pengantin Fathir & Zahra, kutipan Ar-Rum 21, timeline Our Story, detail akad & resepsi, amplop digital, dan buku tamu ucapan.",
    previewUrl: "/sandbox-tema/wedding-1"
  },
  {
    id: "khitan-1",
    title: "Bintarti Khitan 1 (Saka Niskala)",
    type: "Khitan",
    accentColor: "#D4AF37",
    bgColor: "bg-indigo-950",
    textColor: "text-amber-100",
    fontFamily: "font-serif",
    description: "Tema khitan tradisional Jawa yang mewah dengan dominasi warna biru gelap, ornamen gunungan dan wayang emas, serta kombinasi font Playfair Display & Karla.",
    previewUrl: "/sandbox-tema/khitan-1"
  },
  {
    id: "khitan-2",
    title: "Bintarti Khitan 2 (Wayang Klasik)",
    type: "Khitan",
    accentColor: "#8C6239",
    bgColor: "bg-[#ebdcc7]/60",
    textColor: "text-amber-955",
    fontFamily: "font-serif",
    description: "Tema khitan bernuansa wayang Jawa klasik dengan background kertas kuno/parchment cokelat, bingkai ornamen wayang, serta tipografi modern dari Google Fonts.",
    previewUrl: "/sandbox-tema/khitan-2"
  },
  {
    id: "khitan-3",
    title: "Bintarti Khitan 3 (Tosca Islamic)",
    type: "Khitan",
    accentColor: "#0D5C68",
    bgColor: "bg-[#e0f2f1]/80",
    textColor: "text-teal-900",
    fontFamily: "font-sans",
    description: "Tema khitan bernuansa Islami modern dengan dominasi warna hijau tosca/teal yang menawan, ornamen kubah masjid & mandala emas, serta tipografi yang disesuaikan.",
    previewUrl: "/sandbox-tema/khitan-3"
  },
  {
    id: "khitan-4",
    title: "Bintarti Khitan 4 (Crayon Playful)",
    type: "Khitan",
    accentColor: "#2563EB",
    bgColor: "bg-blue-50",
    textColor: "text-blue-900",
    fontFamily: "font-sans",
    description: "Tema khitan ceria bernuansa sekolah/crayon dengan background coretan kreatif (doodles) pensil, palet lukis, jangka, buku, buah apel, serta balon-balon warna cerah.",
    previewUrl: "/sandbox-tema/khitan-4"
  },
  {
    id: "khitan-5",
    title: "Bintarti Khitan 5 (Cyberpunk Gamer)",
    type: "Khitan",
    accentColor: "#38BDF8",
    bgColor: "bg-slate-950",
    textColor: "text-sky-400",
    fontFamily: "font-mono",
    description: "Tema khitan futuristik bertema game/teknologi dengan background gelap pekat, ornamen sirkuit HUD hologram biru neon, gamepad controller, serta tipografi Bungee yang berani.",
    previewUrl: "/sandbox-tema/khitan-5"
  },
  {
    id: "khitan-6",
    title: "Bintarti Khitan 6 (Javanese Classic Batik)",
    type: "Khitan",
    accentColor: "#B89047",
    bgColor: "bg-[#130F0A]",
    textColor: "text-[#F4EFE6]",
    fontFamily: "font-serif",
    description: "Tema khitan tradisional Jawa klasik dengan background batik parang cokelat gelap, ornamen mega mendung emas di atas, gunungan & keris emas di bawah, serta font Aref Ruqaa yang elegan.",
    previewUrl: "/sandbox-tema/khitan-6"
  },
  {
    id: "khitan-7",
    title: "Bintarti Khitan 7 (Beach Summer Pool Party)",
    type: "Khitan",
    accentColor: "#EA580C",
    bgColor: "bg-sky-100",
    textColor: "text-sky-900",
    fontFamily: "font-sans",
    description: "Tema khitan ceria petualangan musim panas bernuansa pantai dan kolam renang dengan background pemandangan sunset pantai tropis, tekstur air kolam, pelampung, papan selancar, serta font Atma yang playful.",
    previewUrl: "/sandbox-tema/khitan-7"
  },
  {
    id: "khitan-8",
    title: "Bintarti Khitan 8 (Islamic Calligraphy Paper)",
    type: "Khitan",
    accentColor: "#0F766E",
    bgColor: "bg-[#F3F4F6]",
    textColor: "text-[#0F766E]",
    fontFamily: "font-serif",
    description: "Tema khitan Islami elegan bersahaja dengan latar belakang tekstur kertas putih bernuansa ornamen arabes geometris, kaligrafi bulan sabit, serta font kaligrafi arab Aref Ruqaa.",
    previewUrl: "/sandbox-tema/khitan-8"
  },
  
  {
    id: "birthday-1",
    title: "Bintarti Birthday 1 (Kanaya)",
    type: "Birthday",
    accentColor: "#E91E63",
    bgColor: "bg-[#CBE5F8]",
    textColor: "text-[#1E4D2B]",
    fontFamily: "font-sans",
    description: "Tema ulang tahun anak yang ceria, penuh warna pastel, dekorasi balon, elemen magis bubble, dan musik latar ceria.",
    previewUrl: "/sandbox-tema/birthday-1"
  },
  {
    id: "birthday-2",
    title: "Bintarti Birthday 2 (Safari Animals)",
    type: "Birthday",
    accentColor: "#10B981",
    bgColor: "bg-emerald-50",
    textColor: "text-emerald-950",
    fontFamily: "font-sans",
    description: "Tema ulang tahun anak bernuansa petualangan safari dengan dekorasi hewan hutan cat air (watercolor) yang imut dan premium.",
    previewUrl: "/sandbox-tema/birthday-2"
  },
  {
    id: "birthday-3",
    title: "Bintarti Birthday 3 (Outer Space)",
    type: "Birthday",
    accentColor: "#6366F1",
    bgColor: "bg-slate-900",
    textColor: "text-indigo-200",
    fontFamily: "font-sans",
    description: "Tema luar angkasa petualangan dengan roket, planet Saturnus, satelit, bintang-bintang, dan nuansa biru langit yang imajinatif.",
    previewUrl: "/sandbox-tema/birthday-3"
  },
  {
    id: "birthday-4",
    title: "Bintarti Birthday 4 (Rock Music)",
    type: "Birthday",
    accentColor: "#84CC16",
    bgColor: "bg-zinc-900",
    textColor: "text-lime-400",
    fontFamily: "font-sans",
    description: "Tema musik rock berwarna-warni dengan gitar elektrik, keyboard piano, drum set, dan elemen graffiti yang energik dan seru.",
    previewUrl: "/sandbox-tema/birthday-4"
  },
  {
    id: "birthday-5",
    title: "Bintarti Birthday 5 (Balinese Traditional)",
    type: "Birthday",
    accentColor: "#EAB308",
    bgColor: "bg-amber-50",
    textColor: "text-amber-955",
    fontFamily: "font-serif",
    description: "Tema ulang tahun adat Bali tradisional dengan dekorasi pura, canang sari, penjor bali, tedung payung adat, dan tulisan Averia Gruesa Libre.",
    previewUrl: "/sandbox-tema/birthday-5"
  },
  {
    id: "birthday-6",
    title: "Bintarti Birthday 6 (Pink Heart Balloons)",
    type: "Birthday",
    accentColor: "#EC4899",
    bgColor: "bg-rose-50",
    textColor: "text-rose-900",
    fontFamily: "font-serif",
    description: "Tema balon hati merah muda yang romantis dan imut dengan dekorasi hadiah ulang tahun, menggunakan font Bree Serif dan Cookie.",
    previewUrl: "/sandbox-tema/birthday-6"
  },
  {
    id: "birthday-7",
    title: "Bintarti Birthday 7 (Watercolor Balloons & Confetti)",
    type: "Birthday",
    accentColor: "#3B82F6",
    bgColor: "bg-sky-50",
    textColor: "text-sky-900",
    fontFamily: "font-serif",
    description: "Tema meriah balon air dan confetti warna-warni yang ceria, menggunakan kombinasi font Bree Serif dan Beth Ellen.",
    previewUrl: "/sandbox-tema/birthday-7"
  },
  {
    id: "birthday-8",
    title: "Bintarti Birthday 8 (Construction Vehicles)",
    type: "Birthday",
    accentColor: "#F97316",
    bgColor: "bg-yellow-50",
    textColor: "text-amber-900",
    fontFamily: "font-sans",
    description: "Tema konstruksi alat berat dan jalan raya yang asyik dengan ornamen excavator dan crane, menggunakan font Bungee dan Bungee Inline.",
    previewUrl: "/sandbox-tema/birthday-8"
  },
  {
    id: "aqiqah-1",
    title: "Bintarti Aqiqah 1",
    type: "Aqiqah",
    accentColor: "#1E40AF",
    bgColor: "bg-blue-50",
    textColor: "text-slate-800",
    fontFamily: "font-sans",
    description: "Tema Aqiqah lucu dengan background awan dan bintang serta dekorasi teddy bear.",
    previewUrl: "/sandbox-tema/aqiqah-1"
  }
];

function SandboxCatalogContent() {
  const searchParams = useSearchParams();
  const isAdmin = searchParams.get("admin") === "true";

  const [activeTab, setActiveTab] = useState<"Wedding" | "Khitan" | "Birthday" | "Aqiqah">("Wedding");
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Filter themes
  const filteredThemes = sandboxThemes.filter((theme) => {
    const matchesCategory = theme.type === activeTab;
    const matchesSearch = theme.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          theme.description.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          theme.id.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const countsByTab = {
    Wedding: sandboxThemes.filter((t) => t.type === "Wedding").length,
    Khitan: sandboxThemes.filter((t) => t.type === "Khitan").length,
    Aqiqah: sandboxThemes.filter((t) => t.type === "Aqiqah").length,
    Birthday: sandboxThemes.filter((t) => t.type === "Birthday").length,
  };

  return (
    <div className="neoxa-admin min-h-screen bg-[#F9FAFB] text-gray-800 selection:bg-[#EEECFF] selection:text-[#6F65E8]">
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300..800;1,9..40,300..700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
      />

      {/* Neoxa Clean Topbar */}
      <header className="sticky top-0 z-40 w-full bg-[#F9FAFB]/90 backdrop-blur-md border-b border-gray-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-4">
          {/* Brand Logo */}
          <Link href={isAdmin ? "/admin" : "/"} className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl overflow-hidden border border-gray-200 flex items-center justify-center bg-white p-1">
              <Image src="/logo.png" alt="Bintarti Logo" width={40} height={40} className="w-full h-full object-contain" priority />
            </div>
            <div className="flex flex-col">
              <span className="text-base font-semibold tracking-tight text-gray-900 leading-tight">
                Bintarti
              </span>
              <span className="text-[11px] text-gray-500 font-normal">
                {isAdmin ? "Desain Global Admin" : "Sandbox Tema"}
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-1 text-sm font-medium text-gray-600">
            <Link
              href={isAdmin ? "/admin" : "/"}
              className="px-3.5 py-2 rounded-xl hover:bg-white hover:text-[#6F65E8] transition-colors inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              {isAdmin ? "Kembali ke Dashboard Admin" : "Kembali ke Beranda"}
            </Link>
            <Link href="/katalog" className="px-3.5 py-2 rounded-xl hover:bg-white hover:text-[#6F65E8] transition-colors">
              Katalog Resmi
            </Link>
            <Link href="/formulir" className="px-3.5 py-2 rounded-xl hover:bg-white hover:text-[#6F65E8] transition-colors">
              Formulir
            </Link>
            <Link href="/cek-undangan" className="px-3.5 py-2 rounded-xl hover:bg-white hover:text-[#6F65E8] transition-colors">
              Cek Undangan
            </Link>
          </nav>

          {/* Right Badge */}
          <div className="hidden md:flex items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#EEECFF] text-[#6F65E8] font-medium text-xs shrink-0">
              <Sparkles className="w-3.5 h-3.5" />
              {isAdmin ? "Mode Editor Admin" : "Lingkungan Sandbox"}
            </div>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 transition-colors cursor-pointer"
              aria-label="Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden absolute top-16 left-0 w-full bg-white border-b border-gray-200 shadow-lg py-4 px-5 flex flex-col gap-1 z-50">
            <Link
              href={isAdmin ? "/admin" : "/"}
              className="text-gray-800 font-medium text-sm py-2.5 px-3 rounded-xl hover:bg-[#EEECFF] hover:text-[#6F65E8] flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              {isAdmin ? "Kembali ke Dashboard Admin" : "Kembali ke Beranda"}
            </Link>
            <Link
              href="/katalog"
              className="text-gray-700 font-medium text-sm py-2.5 px-3 rounded-xl hover:bg-gray-50"
            >
              Katalog Resmi
            </Link>
            <Link
              href="/formulir"
              className="text-gray-700 font-medium text-sm py-2.5 px-3 rounded-xl hover:bg-gray-50"
            >
              Formulir
            </Link>
            <Link
              href="/cek-undangan"
              className="text-gray-700 font-medium text-sm py-2.5 px-3 rounded-xl hover:bg-gray-50"
            >
              Cek Undangan
            </Link>
          </div>
        )}
      </header>

      <main id="main-content" className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
        {/* Neoxa Header Bento Card */}
        <section className="neoxa-card p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EEECFF] text-[#6F65E8] text-xs font-medium">
              <Palette className="w-3.5 h-3.5" />
              {isAdmin ? "Visual Theme Studio" : "Developer Sandbox"}
            </span>
            <h1 className="text-2xl sm:text-3xl font-medium text-gray-800 tracking-tight">
              {isAdmin ? "Desain Global & Sandbox Tema" : "Sandbox Tema Bintarti"}
            </h1>
            <p className="text-sm text-gray-500 max-w-2xl">
              {isAdmin
                ? "Pilih tema di bawah untuk membuka pratinjau langsung atau menyunting tata letak, tipografi, dan gaya visual secara global."
                : "Area pengujian terisolasi untuk tema-tema undangan digital Next.js. Semua data tamu, RSVP, dan ucapan menggunakan mock data lokal."}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="bg-[#F9FAFB] border border-gray-100 rounded-xl px-4 py-3 text-center min-w-[92px]">
              <p className="text-2xl font-medium text-gray-800 tabular-nums">{sandboxThemes.length}</p>
              <p className="text-xs text-gray-500">Total Tema</p>
            </div>
            <div className="bg-[#EEECFF]/60 border border-[#BDB8F4]/50 rounded-xl px-4 py-3 text-center min-w-[92px]">
              <p className="text-2xl font-medium text-[#6F65E8] tabular-nums">{filteredThemes.length}</p>
              <p className="text-xs text-[#6F65E8]">Ditampilkan</p>
            </div>
          </div>
        </section>

        {/* Filter & Search Toolbar */}
        <section className="neoxa-card p-3.5 sm:p-4 flex flex-col lg:flex-row gap-3 justify-between items-stretch lg:items-center">
          {/* Category Segmented Pills */}
          <div className="flex flex-wrap gap-1.5">
            {(["Wedding", "Khitan", "Aqiqah", "Birthday"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 rounded-xl font-medium text-xs sm:text-sm transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  activeTab === tab
                    ? "bg-[#6F65E8] text-white"
                    : "bg-gray-100/80 text-gray-600 hover:bg-gray-200/70 hover:text-gray-900"
                }`}
              >
                <span>
                  {tab === "Wedding" ? "Wedding" : tab === "Birthday" ? "Birthday" : tab}
                </span>
                <span
                  className={`text-[11px] px-1.5 py-0.2 rounded-full ${
                    activeTab === tab ? "bg-white/20 text-white" : "bg-white text-gray-500"
                  }`}
                >
                  {countsByTab[tab]}
                </span>
              </button>
            ))}
          </div>

          {/* Search bar */}
          <div className="relative w-full lg:w-72">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
              <Search className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Cari tema sandbox..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full py-2.5 pl-10 pr-8 rounded-xl border border-gray-200 bg-white text-xs sm:text-sm text-gray-800 placeholder:text-gray-400 neoxa-focus transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                aria-label="Hapus pencarian"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </section>

        {/* Templates Grid */}
        <section>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredThemes.map((theme) => {
              const previewUrlWithAdmin = isAdmin
                ? `/sandbox-tema/${theme.id}?admin=true`
                : `/sandbox-tema/${theme.id}`;
              return (
                <div
                  key={theme.id}
                  className="neoxa-card p-4 sm:p-5 hover:border-[#BDB8F4] transition-all duration-200 flex flex-col justify-between"
                >
                  <div>
                    {/* Template Visual Mockup Display */}
                    <div className="w-full aspect-square rounded-xl border border-gray-100 relative overflow-hidden group bg-gray-50 flex items-center justify-center">
                      {theme.previewImage ? (
                        <Image
                          src={theme.previewImage}
                          alt={theme.title}
                          fill
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                          className="object-cover object-top transition-transform duration-300 group-hover:scale-105"
                          priority
                        />
                      ) : (
                        <div className={`w-full h-full ${theme.bgColor} p-6 flex flex-col justify-between`}>
                          <span className="self-start px-2.5 py-1 rounded-full bg-white/90 text-[11px] font-medium text-[#6F65E8] border border-gray-100">
                            {theme.type}
                          </span>

                          <div className="my-auto text-center space-y-2">
                            <p className={`text-[10px] tracking-widest uppercase opacity-75 font-medium ${theme.textColor}`}>
                              {theme.type === "Aqiqah" ? "Tasyakuran Aqiqah" : theme.type === "Khitan" ? "Walimatul Khitan" : "Happy Birthday"}
                            </p>
                            <h4 className={`text-xl font-semibold tracking-tight ${theme.textColor} ${theme.fontFamily}`}>
                              {theme.type === "Khitan" ? "Saka Niskala" : "Kanaya Putri"}
                            </h4>
                            <div className="w-8 h-0.5 mx-auto opacity-35" style={{ backgroundColor: theme.accentColor }} />
                          </div>

                          <div className="flex justify-between items-center z-10">
                            <span className="text-[10px] text-gray-700 font-medium bg-white/80 px-2 py-0.5 rounded-full">
                              Bintarti
                            </span>
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: theme.accentColor }} />
                          </div>
                        </div>
                      )}

                      {/* Quick Preview overlay */}
                      <div className="absolute inset-0 bg-gray-900/40 opacity-0 group-hover:opacity-100 backdrop-blur-[2px] flex items-center justify-center transition-all duration-200 rounded-xl">
                        <Link
                          href={previewUrlWithAdmin}
                          className="px-4 py-2.5 rounded-xl bg-[#6F65E8] hover:bg-[#5E54D8] text-white font-medium text-xs shadow-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          {isAdmin ? "Edit Desain Visual" : "Lihat Demo Live"}
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-4 mb-1.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EEECFF] text-[#6F65E8] text-[11px] font-medium">
                        {theme.type}
                      </span>
                      <span className="text-[11px] font-mono text-gray-400">{theme.id}</span>
                    </div>

                    <h3 className="text-base font-medium text-gray-800 mb-1.5 leading-snug">
                      {theme.title}
                    </h3>
                    <p className="text-xs text-gray-500 leading-relaxed mb-4 line-clamp-3">
                      {theme.description}
                    </p>
                  </div>

                  <div className="pt-3.5 border-t border-gray-100 flex items-center justify-between gap-2 mt-auto">
                    <Link
                      href={previewUrlWithAdmin}
                      className="px-3.5 py-2 rounded-xl bg-[#6F65E8] hover:bg-[#5E54D8] text-white font-medium text-xs inline-flex items-center gap-1.5 transition-colors"
                    >
                      {isAdmin ? "Edit Desain" : "Lihat Demo"}
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                    <a
                      href={`https://wa.me/6285158573677?text=Halo%20Admin%20Bintarti,%20saya%20tertarik%20dengan%20katalog%20tema%20sandbox%20${encodeURIComponent(theme.title)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 rounded-xl bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-medium text-xs inline-flex items-center gap-1 transition-colors"
                    >
                      Pesan <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Empty state when no search matches */}
          {filteredThemes.length === 0 && (
            <div className="neoxa-card text-center py-16 px-6">
              <div className="w-12 h-12 rounded-xl bg-[#EEECFF] text-[#6F65E8] flex items-center justify-center mx-auto mb-3">
                <Search className="w-5 h-5" />
              </div>
              <h3 className="text-base font-medium text-gray-800">Tema tidak ditemukan</h3>
              <p className="text-xs text-gray-500 mt-1">Coba gunakan kata kunci pencarian yang lain.</p>
            </div>
          )}
        </section>
      </main>

      {/* Clean Minimal Footer */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 py-8 mt-6 border-t border-gray-200/70 text-xs text-gray-500 flex flex-col sm:flex-row items-center justify-between gap-3">
        <span>&copy; {new Date().getFullYear()} Bintarti Undangan Digital.</span>
        <div className="flex items-center gap-4">
          <Link href={isAdmin ? "/admin" : "/"} className="hover:text-[#6F65E8] transition-colors">
            {isAdmin ? "Dashboard Admin" : "Beranda"}
          </Link>
          <Link href="/katalog" className="hover:text-[#6F65E8] transition-colors">
            Katalog Resmi
          </Link>
          <a
            href="https://wa.me/6285158573677"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#6F65E8] transition-colors"
          >
            WhatsApp Admin
          </a>
        </div>
      </footer>
    </div>
  );
}

export default function SandboxCatalog() {
  return (
    <Suspense fallback={<BrandedLoader delayed />}>
      <SandboxCatalogContent />
    </Suspense>
  );
}
