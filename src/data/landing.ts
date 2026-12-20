import {
  Users,
  Send,
  MessageSquare,
  QrCode,
  BarChart3,
  Music,
  MapPin,
  Wallet,
  Image as ImageIcon,
} from "lucide-react";
import type { ElementType } from "react";

export interface FeatureItem {
  title: string;
  desc: string;
  tag?: string;
  icon: ElementType;
}

export interface Testimonial {
  id: number;
  name: string;
  initials: string;
  role: string;
  quote: string;
  rating: number;
  event: string;
}

export interface FAQItem {
  id: number;
  question: string;
  answer: string;
}

export interface OrderStep {
  step: string;
  title: string;
  desc: string;
}

export const WA_ORDER_LINK =
  "https://wa.me/6285158573677?text=Halo%20Admin%20Bintarti,%20saya%20ingin%20membuat%20undangan%20digital";

export const WA_PRO_LINK =
  "https://wa.me/6285158573677?text=Halo%20Admin%20Bintarti,%20saya%20tertarik%20dengan%20paket%20Undangan%20Digital%20PRO%20(QR%20Code%20%26%20Scanner)";

export const features: FeatureItem[] = [
  {
    title: "Panel Kelola Tamu Mandiri",
    desc: "Tambah daftar tamu satu per satu atau masal, buat link undangan personal untuk setiap tamu, dan pantau siapa yang sudah dikirim.",
    icon: Users,
  },
  {
    title: "Kirim WhatsApp Sekali Klik",
    desc: "Dilengkapi 5 pilihan redaksi pesan (Formal, Santai, Islami, Nasrani, Universal) yang bisa diedit bebas dan otomatis menyisipkan nama tamu.",
    icon: Send,
  },
  {
    title: "Buku Tamu & RSVP Real-Time",
    desc: "Ucapan doa restu dan konfirmasi kehadiran dari tamu masuk langsung ke panel Anda untuk dipantau dan dimoderasi kapan saja.",
    icon: MessageSquare,
  },
  {
    title: "Scanner QR Penerima Tamu",
    desc: "Setiap tamu mendapat QR Code unik. Petugas cukup memindai lewat kamera HP dengan PIN keamanan — pencatatan cepat dan anti-duplikasi.",
    tag: "PRO",
    icon: QrCode,
  },
  {
    title: "Statistik & Laporan PDF",
    desc: "Pantau persentase tamu hadir, riwayat jam kedatangan lengkap, dan cetak laporan rekap kehadiran dalam format PDF siap simpan.",
    tag: "PRO",
    icon: BarChart3,
  },
  {
    title: "Musik Latar & Galeri HD",
    desc: "Pilihan musik latar terkurasi (atau lagu pilihan sendiri), galeri foto responsif, video YouTube, dan animasi transisi yang halus.",
    icon: Music,
  },
  {
    title: "Navigasi Google Maps & Kalender",
    desc: "Integrasi tombol petunjuk arah Google Maps untuk akad/resepsi maupun lokasi acara, ditambah simpan pengingat ke kalender HP.",
    icon: MapPin,
  },
  {
    title: "Amplop Digital & Kado",
    desc: "Tampilkan nomor rekening bank atau e-wallet dengan tombol salin satu klik, serta opsi alamat pengiriman kado fisik.",
    icon: Wallet,
  },
  {
    title: "Dukungan Semua Jenis Acara",
    desc: "Tersedia koleksi tema khusus Pernikahan (dengan Love Story & 2 sesi acara), Khitanan, Ulang Tahun, Aqiqah, hingga desain Custom.",
    icon: ImageIcon,
  },
];

export const orderSteps: OrderStep[] = [
  {
    step: "01",
    title: "Pilih Tema di Katalog",
    desc: "Jelajahi koleksi tema Wedding, Khitan, dan Ulang Tahun serta coba langsung demo live-nya di HP Anda.",
  },
  {
    step: "02",
    title: "Kirim Data Acara",
    desc: "Isi data mempelai/anak, jadwal, lokasi, dan foto melalui halaman Formulir atau kirim langsung ke WhatsApp Admin.",
  },
  {
    step: "03",
    title: "Proses Cepat 1×24 Jam",
    desc: "Tim kami merapikan desain dan mengaktifkan undangan sesuai urutan pesanan. Anda bebas mengajukan revisi data.",
  },
  {
    step: "04",
    title: "Sebar & Pantau Tamu",
    desc: "Masuk ke halaman Cek Undangan untuk membuat link personal per tamu, kirim WA, dan pantau kehadiran di hari-H.",
  },
];

export const regularPackageFeatures: string[] = [
  "Pilihan semua tema katalog (Wedding, Khitan, Ultah)",
  "Link undangan personal per nama tamu tanpa batas",
  "Panel Kelola Tamu mandiri & template pesan WA",
  "Buku Tamu ucapan & konfirmasi RSVP real-time",
  "Galeri foto, video YouTube, musik latar & Google Maps",
  "Amplop digital (rekening bank & e-wallet) + tombol salin",
  "Masa aktif 3 bulan setelah acara & bebas revisi data",
];

export const proPackageFeatures: string[] = [
  "Semua fitur yang ada di Paket Regular",
  "QR Code undangan unik otomatis untuk setiap tamu",
  "Aplikasi web Scanner QR penerima tamu langsung di HP",
  "PIN keamanan khusus petugas penerima tamu & anti-duplikasi",
  "Grafik analitik kehadiran & pengiriman secara real-time",
  "Log riwayat jam kedatangan seluruh tamu secara rinci",
  "Ekspor & cetak Laporan Rekap Kehadiran format PDF",
];

export const testimonials: Testimonial[] = [
  {
    id: 1,
    name: "Sarah & Dimas",
    initials: "SD",
    role: "Pengantin — Bandung",
    quote:
      "Desainnya rapi dan terasa eksklusif saat dibuka di HP. Fitur kelola daftar tamunya sangat membantu karena kami bisa kirim link personal ke ratusan tamu lewat WhatsApp tanpa repot.",
    rating: 5,
    event: "Undangan Pernikahan",
  },
  {
    id: 2,
    name: "Bapak Ahmad Subagja",
    initials: "AS",
    role: "Orang Tua Wali — Cimahi",
    quote:
      "Pengerjaannya cepat dan admin sangat responsif saat kami minta revisi jam acara. Tamu yang datang juga mudah menemukan lokasi karena tombol Google Maps langsung akurat.",
    rating: 5,
    event: "Undangan Khitanan",
  },
  {
    id: 3,
    name: "Rian Hidayat",
    initials: "RH",
    role: "Penyelenggara Acara — Jakarta",
    quote:
      "Kami pakai paket PRO dengan scanner QR di pintu masuk. Penerima tamu cukup buka browser HP tanpa instal aplikasi, dan rekap kehadiran langsung bisa dicetak ke PDF.",
    rating: 5,
    event: "Paket PRO & QR Scanner",
  },
];

export const faqs: FAQItem[] = [
  {
    id: 1,
    question: "Bagaimana cara memesan undangan digital di Bintarti?",
    answer:
      "Anda bisa memilih tema favorit di halaman Katalog, lalu mengisi data acara melalui halaman Formulir atau langsung menghubungi Admin melalui WhatsApp. Setelah data lengkap, tim kami segera memproses undangan Anda.",
  },
  {
    id: 2,
    question: "Berapa lama proses pengerjaan undangan?",
    answer:
      "Pengerjaan standar selesai dalam 1×24 jam sesuai nomor urut pesanan setelah data dan foto diterima lengkap.",
  },
  {
    id: 3,
    question: "Apa perbedaan Paket Regular dan Paket PRO?",
    answer:
      "Paket Regular sudah mencakup seluruh fitur undangan lengkap (link nama tamu tanpa batas, panel kirim WA, RSVP, galeri, musik, amplop digital). Paket PRO menambahkan sistem buku tamu digital QR Code, scanner kamera HP ber-PIN untuk penerima tamu, grafik analitik real-time, log jam hadir, dan laporan PDF siap cetak.",
  },
  {
    id: 4,
    question: "Apakah bisa revisi data setelah undangan jadi?",
    answer:
      "Bisa. Anda mendapatkan fasilitas revisi data (seperti perubahan jadwal, alamat, tambahan foto, atau koreksi penulisan nama) tanpa biaya tambahan.",
  },
  {
    id: 5,
    question: "Berapa lama masa aktif undangan digital?",
    answer:
      "Undangan aktif hingga 3 bulan setelah tanggal acara selesai, sehingga Anda dan tamu masih dapat melihat galeri serta mengunduh rekap buku tamu dengan leluasa.",
  },
];
