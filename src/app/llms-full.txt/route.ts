import { NextRequest, NextResponse } from "next/server";
import { templates } from "@/data/katalog";
import {
  faqs,
  features,
  katalogFaqs,
  orderSteps,
  packageComparisonRows,
  proPackageFeatures,
  regularPackageFeatures,
  testimonials,
} from "@/data/landing";
import { getStorefrontByCustomDomain, getStorefrontBySlug } from "@/utils/branding";
import { isPrimaryHostname, RESERVED_LANDING_SLUGS } from "@/utils/storefront";

export const dynamic = "force-dynamic";

function buildPrimaryLlmsFullTxt(): string {
  const categories: Array<{ key: "Wedding" | "Khitan" | "Birthday" | "Aqiqah" | "Custom"; label: string }> = [
    { key: "Wedding", label: "Undangan Pernikahan (Wedding)" },
    { key: "Khitan", label: "Undangan Khitanan (Khitan)" },
    { key: "Birthday", label: "Undangan Ulang Tahun (Birthday)" },
    { key: "Aqiqah", label: "Undangan Aqiqah" },
    { key: "Custom", label: "Desain Custom" },
  ];

  const catalogSections = categories
    .map(({ key, label }) => {
      const items = templates.filter((t) => t.category === key);
      if (items.length === 0) return "";
      const list = items
        .map((t) => {
          const badge = t.isNew ? " *(Terbaru)*" : "";
          const demo = t.demoUrl ? ` | Demo: https://bintarti.store${t.demoUrl}` : "";
          return `- **${t.name}**${badge}: ${t.description}${demo}`;
        })
        .join("\n");
      return `### ${label} (${items.length} tema)\n\n${list}`;
    })
    .filter(Boolean)
    .join("\n\n");

  const featureList = features
    .map((f) => `- **${f.title}${f.tag ? ` (${f.tag})` : ""}**: ${f.desc}`)
    .join("\n");

  const comparisonTable = [
    "| Fitur | Paket Regular | Paket PRO |",
    "| --- | --- | --- |",
    ...packageComparisonRows.map((row) => `| ${row.feature} | ${row.regular} | ${row.pro} |`),
  ].join("\n");

  const stepsList = orderSteps
    .map((s) => `${Number(s.step)}. **${s.title}**: ${s.desc}`)
    .join("\n");

  const testimonialList = testimonials
    .map((t) => `- **${t.name}** (${t.role} — ${t.event}, Rating ${t.rating}/5): "${t.quote}"`)
    .join("\n");

  const faqList = [...faqs, ...katalogFaqs]
    .map((f) => `### ${f.question}\n\n${f.answer}`)
    .join("\n\n");

  return `# Bintarti Undangan Digital — Basis Pengetahuan Lengkap (llms-full.txt)

> Bintarti Undangan Digital (https://bintarti.store) adalah penyedia jasa undangan digital web modern dan sistem buku tamu QR Code asal Bandung, Jawa Barat, yang melayani seluruh Indonesia. Mendukung acara Pernikahan, Khitanan, Ulang Tahun, Aqiqah, dan acara custom dengan pengerjaan 1×24 jam, revisi data gratis, dan masa aktif 3 bulan setelah tanggal acara.

## 1. Identitas & Kontak Resmi

- **Nama Brand**: Bintarti Undangan Digital
- **URL Utama**: https://bintarti.store
- **Katalog Resmi**: https://bintarti.store/katalog
- **WhatsApp Admin**: +62 851-5857-3677 (https://wa.me/6285158573677)
- **Email**: support@bintarti.com
- **Lokasi**: Bandung, Jawa Barat, Indonesia (Melayani seluruh Indonesia secara online)
- **Jam Operasional**: Senin–Minggu, 08.00–21.00 WIB

## 2. Fitur Utama Platform

${featureList}

## 3. Perbandingan Paket Regular vs Paket PRO

${comparisonTable}

### Ringkasan Paket Regular
${regularPackageFeatures.map((item) => `- ${item}`).join("\n")}

### Ringkasan Paket PRO (Buku Tamu QR Code & Scanner)
${proPackageFeatures.map((item) => `- ${item}`).join("\n")}

## 4. Alur Pemesanan (4 Langkah)

${stepsList}

## 5. Katalog Lengkap Tema Undangan Digital

${catalogSections}

## 6. Ulasan Klien Terverifikasi

${testimonialList}

## 7. Pertanyaan yang Sering Diajukan (FAQ)

${faqList}
`;
}

export async function GET(request: NextRequest) {
  const rawHost =
    request.headers.get("x-forwarded-host")?.split(",")[0] ||
    request.headers.get("host") ||
    "";
  const host = rawHost.trim().toLowerCase().split(":")[0];

  // Keep reseller subdomains/custom domains strictly white-label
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
    const faqSection = (storefront.storefrontConfig.faqs || [])
      .map((f) => `### ${f.q}\n\n${f.a}`)
      .join("\n\n");

    const resellerFull = `# ${storefront.brandName} — Informasi Lengkap Layanan Undangan Digital

> ${
      storefront.subheadline ||
      storefront.headline ||
      `Layanan pembuatan undangan digital modern oleh ${storefront.brandName}.`
    }

- **Website**: ${origin}
${storefront.whatsapp ? `- **WhatsApp**: +${storefront.whatsapp.replace(/\D/g, "")}\n` : ""}${
      storefront.sellPriceRegular > 0
        ? `- **Harga Paket Regular**: Rp ${storefront.sellPriceRegular.toLocaleString("id-ID")}\n`
        : ""
    }${
      storefront.sellPricePro > 0
        ? `- **Harga Paket PRO**: Rp ${storefront.sellPricePro.toLocaleString("id-ID")}\n`
        : ""
    }
${faqSection ? `\n## Pertanyaan Umum (FAQ)\n\n${faqSection}\n` : ""}
`;

    return new NextResponse(resellerFull, {
      status: 200,
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  }

  return new NextResponse(buildPrimaryLlmsFullTxt(), {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
