import { NextRequest, NextResponse } from "next/server";
import { templates } from "@/data/katalog";
import { getStorefrontByCustomDomain, getStorefrontBySlug } from "@/utils/branding";
import { isPrimaryHostname, RESERVED_LANDING_SLUGS } from "@/utils/storefront";

export const dynamic = "force-dynamic";

function buildPrimaryLlmsTxt(): string {
  const weddingCount = templates.filter((t) => t.category === "Wedding").length;
  const khitanCount = templates.filter((t) => t.category === "Khitan").length;
  const birthdayCount = templates.filter((t) => t.category === "Birthday").length;
  const readyCount = templates.filter((t) => t.category !== "Aqiqah").length;

  return `# Bintarti Undangan Digital

> Bintarti adalah layanan jasa pembuatan undangan digital berbasis web asal Bandung yang melayani seluruh Indonesia untuk acara Pernikahan, Khitanan, Ulang Tahun, Aqiqah, dan acara custom. Dilengkapi panel kelola tamu mandiri, kirim WhatsApp personal sekali klik, buku tamu & RSVP real-time, amplop digital, serta sistem Buku Tamu QR Code & Scanner kamera HP ber-PIN (Paket PRO). Pengerjaan standar 1×24 jam, bebas revisi data, dan masa aktif 3 bulan setelah acara.

## Ringkasan Fakta Utama (Quick Facts)

- **Nama Layanan**: Bintarti Undangan Digital
- **Website Resmi**: https://bintarti.store
- **Kategori Acara**: Pernikahan (${weddingCount} tema), Khitanan (${khitanCount} tema), Ulang Tahun (${birthdayCount} tema), Aqiqah, dan Desain Custom (total ${readyCount} tema katalog siap pilih)
- **Waktu Pengerjaan**: 1×24 jam setelah data & foto lengkap
- **Masa Aktif**: 3 bulan setelah tanggal acara selesai
- **Revisi**: Gratis revisi data selama masa aktif
- **Paket Layanan**:
  - **Paket Regular**: Semua pilihan tema katalog, link nama tamu tanpa batas, panel kelola tamu + 5 template pesan WhatsApp (Formal, Santai, Islami, Nasrani, Universal), buku tamu & RSVP real-time, musik latar, galeri HD, video YouTube, navigasi Google Maps, dan amplop digital.
  - **Paket PRO**: Seluruh fitur Paket Regular ditambah QR Code unik otomatis per tamu, web Scanner QR kamera HP ber-PIN untuk petugas penerima tamu (tanpa instal aplikasi, < 2 detik/tamu, anti-duplikasi), grafik analitik kehadiran real-time, log jam kedatangan, dan ekspor laporan PDF siap cetak.
- **Area Layanan**: Berbasis di Bandung, Jawa Barat — melayani pemesanan online seluruh Indonesia
- **Kontak Resmi**: WhatsApp +62 851-5857-3677 | Email support@bintarti.com | Operasional Setiap Hari 08.00–21.00 WIB

## Halaman Publik Utama

- [Beranda Bintarti](https://bintarti.store/): Ringkasan layanan, perbandingan Paket Regular vs PRO, alur pemesanan 4 langkah, ulasan klien, dan FAQ lengkap.
- [Katalog Tema Undangan Digital](https://bintarti.store/katalog): Daftar lengkap tema Pernikahan (termasuk seri sinematik Wedding 9–12), Khitanan (Khitan 1–8), Ulang Tahun (Birthday 1–8), Aqiqah, dan Custom lengkap dengan pratinjau demo live.
- [Dokumentasi Lengkap untuk AI (llms-full.txt)](https://bintarti.store/llms-full.txt): Versi lengkap berisi katalog tema detail, tabel perbandingan paket, daftar fitur, alur pemesanan, ulasan klien, dan seluruh basis pengetahuan FAQ.

## Catatan Pengindeksan

- Halaman operasional internal dan privat (/admin, /reseller, /cek-undangan, /checkin, /formulir, /api) bersifat non-publik dan tidak ditujukan untuk pengindeksan.
`;
}

export async function GET(request: NextRequest) {
  const rawHost =
    request.headers.get("x-forwarded-host")?.split(",")[0] ||
    request.headers.get("host") ||
    "";
  const host = rawHost.trim().toLowerCase().split(":")[0];

  // Serve white-label llms.txt on reseller subdomains or custom domains (never leak Bintarti)
  if (host && !isPrimaryHostname(host) && !host.endsWith(".vercel.app")) {
    let storefront = null;
    if (host.endsWith(".bintarti.store")) {
      const sub = host.slice(0, -".bintarti.store".length);
      if (sub && !sub.includes(".") && !RESERVED_LANDING_SLUGS.has(sub)) {
        storefront = await getStorefrontBySlug(sub);
      }
    } else {
      storefront = await getStorefrontByCustomDomain(host);
    }

    if (!storefront) {
      return new NextResponse("Not Found", { status: 404 });
    }

    const origin = `https://${host}`;
    const desc =
      storefront.subheadline ||
      storefront.headline ||
      `Jasa pembuatan undangan digital elegan untuk Pernikahan, Khitanan, Ulang Tahun, dan Aqiqah bersama ${storefront.brandName}.`;

    const resellerMd = `# ${storefront.brandName}

> ${desc}

## Informasi Layanan

- **Brand**: ${storefront.brandName}
- **Website**: ${origin}
- **Layanan**: Undangan Digital Pernikahan, Khitanan, Ulang Tahun, Aqiqah, dan Buku Tamu QR Code
${storefront.whatsapp ? `- **WhatsApp**: +${storefront.whatsapp.replace(/\D/g, "")}\n` : ""}${
      storefront.sellPriceRegular > 0
        ? `- **Paket Regular**: Mulai Rp ${storefront.sellPriceRegular.toLocaleString("id-ID")}\n`
        : ""
    }${
      storefront.sellPricePro > 0
        ? `- **Paket PRO (QR Code & Scanner)**: Mulai Rp ${storefront.sellPricePro.toLocaleString("id-ID")}\n`
        : ""
    }
## Halaman Utama

- [Beranda & Katalog ${storefront.brandName}](${origin}/): Lihat pilihan tema undangan digital, demo live, paket layanan, dan cara pemesanan.
`;

    return new NextResponse(resellerMd, {
      status: 200,
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  }

  return new NextResponse(buildPrimaryLlmsTxt(), {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
