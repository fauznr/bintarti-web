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

export interface PackageComparisonRow {
  feature: string;
  regular: string;
  pro: string;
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

export const packageComparisonRows: PackageComparisonRow[] = [
  {
    feature: "Pilihan Tema Katalog (Wedding, Khitan, Ultah, Aqiqah)",
    regular: "Semua tema tersedia",
    pro: "Semua tema tersedia",
  },
  {
    feature: "Link Undangan Personal per Nama Tamu",
    regular: "Tanpa batas (Unlimited)",
    pro: "Tanpa batas (Unlimited)",
  },
  {
    feature: "Panel Kelola Tamu & 5 Template Pesan WhatsApp",
    regular: "Termasuk",
    pro: "Termasuk",
  },
  {
    feature: "Buku Tamu Ucapan, RSVP Real-Time & Amplop Digital",
    regular: "Termasuk",
    pro: "Termasuk",
  },
  {
    feature: "Musik Latar, Galeri Foto HD, Video YouTube & Google Maps",
    regular: "Termasuk",
    pro: "Termasuk",
  },
  {
    feature: "Revisi Data & Masa Aktif Undangan",
    regular: "Gratis revisi, aktif 3 bulan pasca acara",
    pro: "Gratis revisi, aktif 3 bulan pasca acara",
  },
  {
    feature: "QR Code Unik untuk Setiap Tamu Undangan",
    regular: "Tidak termasuk",
    pro: "Otomatis untuk setiap tamu",
  },
  {
    feature: "Scanner QR Penerima Tamu via Browser HP + PIN Panitia",
    regular: "Tidak termasuk",
    pro: "Termasuk (tanpa instal aplikasi)",
  },
  {
    feature: "Grafik Statistik Kehadiran, Log Jam Datang & Laporan PDF",
    regular: "Tidak termasuk",
    pro: "Termasuk siap cetak PDF",
  },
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
      "Anda cukup memilih tema favorit di halaman Katalog (https://bintarti.store/katalog), lalu mengisi data acara melalui halaman Formulir atau mengirim data langsung ke WhatsApp Admin (+62 851-5857-3677). Setelah data diterima lengkap, tim Bintarti segera memproses dan mengaktifkan undangan Anda.",
  },
  {
    id: 2,
    question: "Berapa lama proses pengerjaan undangan digital?",
    answer:
      "Pengerjaan standar selesai dalam 1×24 jam sesuai nomor urut pesanan setelah data acara dan foto diterima lengkap.",
  },
  {
    id: 3,
    question: "Apa perbedaan Paket Regular dan Paket PRO di Bintarti?",
    answer:
      "Paket Regular mencakup undangan digital lengkap (pilihan semua tema katalog, link nama tamu tanpa batas, panel kelola tamu, 5 template pesan WhatsApp, RSVP, buku tamu, galeri foto, musik latar, Google Maps, dan amplop digital). Paket PRO menambahkan sistem buku tamu digital QR Code unik per tamu, web scanner kamera HP ber-PIN untuk petugas penerima tamu, anti-duplikasi check-in, statistik kehadiran real-time, log jam kedatangan, dan ekspor laporan PDF siap cetak.",
  },
  {
    id: 4,
    question: "Bagaimana cara kerja Scanner QR Buku Tamu di hari acara?",
    answer:
      "Pada Paket PRO, setiap tamu undangan otomatis memperoleh QR Code unik di tautan undangannya. Di lokasi acara, petugas penerima tamu cukup membuka halaman Scanner melalui browser HP menggunakan PIN keamanan khusus panitia — tanpa perlu menginstal aplikasi tambahan. Proses pemindaian membutuhkan waktu di bawah 2 detik per tamu dan langsung tercatat ke laporan kehadiran real-time.",
  },
  {
    id: 5,
    question: "Apakah undangan bisa dibuka di iPhone dan Android tanpa aplikasi?",
    answer:
      "Ya. Seluruh undangan digital Bintarti berbasis web responsif sehingga langsung terbuka halus di browser HP (Safari iPhone, Chrome Android, maupun laptop) tanpa perlu mengunduh aplikasi apa pun.",
  },
  {
    id: 6,
    question: "Apakah bisa revisi data setelah undangan selesai dibuat?",
    answer:
      "Bisa. Anda mendapatkan fasilitas revisi data gratis (seperti perubahan jam acara, koreksi nama/gelar, perubahan alamat Google Maps, atau pergantian foto) kapan saja selama masa aktif undangan.",
  },
  {
    id: 7,
    question: "Berapa lama masa aktif undangan digital Bintarti?",
    answer:
      "Undangan digital Bintarti aktif hingga 3 bulan setelah tanggal acara selesai, sehingga Anda dan tamu masih dapat mengakses galeri, membaca ucapan doa restu, serta mengunduh rekap kehadiran.",
  },
  {
    id: 8,
    question: "Apakah bisa memakai lagu sendiri, tanpa foto, atau request desain custom?",
    answer:
      "Bisa. Anda dapat memilih musik latar dari koleksi terkurasi maupun lagu pilihan sendiri, memilih tampil tanpa foto (kolom foto opsional otomatis disembunyikan agar tata letak tetap rapi), atau memesan desain custom sesuai tema adat dan palet warna acara Anda.",
  },
  {
    id: 9,
    question: "Apakah Bintarti hanya melayani area Bandung atau seluruh Indonesia?",
    answer:
      "Bintarti berbasis di Bandung, Jawa Barat, namun seluruh proses pemesanan, revisi, pengiriman link tamu, dan penggunaan sistem scanner QR dilakukan 100% online sehingga melayani klien dari seluruh Indonesia maupun luar negeri.",
  },
];

export const katalogFaqs: FAQItem[] = [
  {
    id: 1,
    question: "Apakah semua tema di katalog Bintarti bisa dicoba dulu sebelum memesan?",
    answer:
      "Ya. Setiap tema siap pakai di halaman katalog dilengkapi tombol Demo Live agar Anda dapat melihat tampilan asli, animasi scroll, galeri, serta musik latar langsung dari HP sebelum memutuskan memesan.",
  },
  {
    id: 2,
    question: "Apa keunggulan seri tema pernikahan terbaru (Wedding 9, 10, 11, dan 12)?",
    answer:
      "Seri Wedding 9 hingga Wedding 12 dirancang dengan efek sinematik modern — seperti scroll motion pan & zoom (Wedding 9), video latar full-screen parallax (Wedding 10), navigasi 1 scroll per babak dengan latar menyatu (Wedding 11), serta konsep film 35mm hitam-putih double-exposure (Wedding 12). Masing-masing juga memiliki formulir pengisian khusus yang menyesuaikan tiap seksi undangan.",
  },
  {
    id: 3,
    question: "Apakah kolom opsional yang tidak diisi tetap muncul kosong di undangan?",
    answer:
      "Tidak. Setiap bagian opsional seperti Love Story, foto tambahan, live streaming, atau rekening kado yang tidak diisi pada formulir akan otomatis disembunyikan sehingga undangan tetap bersih dan proporsional.",
  },
  {
    id: 4,
    question: "Bagaimana jika saya ingin tema khusus di luar katalog yang tersedia?",
    answer:
      "Bintarti menyediakan layanan Custom untuk Pernikahan, Khitanan, Ulang Tahun, Aqiqah, hingga acara korporat/gathering. Anda dapat menghubungi Admin melalui WhatsApp untuk mendiskusikan palet warna, ornamen adat, atau susunan seksi yang diinginkan.",
  },
];
