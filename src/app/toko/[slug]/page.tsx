import type { Metadata } from "next";
import { getStorefrontBySlug } from "@/utils/branding";
import { DEFAULT_STOREFRONT_FAQS } from "@/utils/storefront";
import ResellerStorefrontClient from "@/components/reseller/ResellerStorefrontClient";

// ISR: cache storefront at Vercel Edge for 60s (and revalidate immediately on reseller/admin save)
export const revalidate = 60;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const storefront = await getStorefrontBySlug(slug);

  if (!storefront) {
    return {
      title: "Halaman Toko Tidak Tersedia",
      description: "Halaman katalog ini sedang tidak aktif atau tidak ditemukan.",
      authors: [],
      creator: "",
      publisher: "",
      robots: { index: false, follow: false },
      openGraph: {
        title: "Halaman Toko Tidak Tersedia",
        description: "Halaman katalog ini sedang tidak aktif atau tidak ditemukan.",
        siteName: "",
        images: [],
      },
      twitter: {
        card: "summary",
        title: "Halaman Toko Tidak Tersedia",
        description: "Halaman katalog ini sedang tidak aktif atau tidak ditemukan.",
        images: [],
      },
    };
  }

  const title = `${storefront.brandName} — Jasa Undangan Digital Premium`;
  const description =
    storefront.subheadline ||
    storefront.headline ||
    `Pesan undangan digital elegan untuk Pernikahan, Khitanan, Aqiqah & Ulang Tahun bersama ${storefront.brandName}.`;

  const images = storefront.logoUrl
    ? [{ url: storefront.logoUrl, alt: storefront.brandName }]
    : [];

  return {
    title,
    description,
    authors: [{ name: storefront.brandName }],
    creator: storefront.brandName,
    publisher: storefront.brandName,
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    openGraph: {
      title,
      description,
      type: "website",
      locale: "id_ID",
      siteName: storefront.brandName,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: storefront.logoUrl ? [storefront.logoUrl] : [],
    },
  };
}

export default async function ResellerStorefrontPage({ params }: PageProps) {
  const { slug } = await params;
  const storefront = await getStorefrontBySlug(slug);

  if (!storefront) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center font-sans">
        <div className="max-w-sm bg-white border border-slate-200 rounded-3xl p-8 shadow-xs">
          <h1 className="text-lg font-black text-slate-900">Halaman Toko Tidak Tersedia</h1>
          <p className="text-xs text-slate-500 mt-2 leading-relaxed">
            Tautan katalog yang Anda buka tidak ditemukan atau masa aktif layanan sedang
            diperbarui oleh pemilik toko.
          </p>
        </div>
      </div>
    );
  }

  const origin =
    storefront.customDomain && storefront.customDomainVerified
      ? `https://${storefront.customDomain}`
      : `https://${storefront.slug}.bintarti.store`;

  const description =
    storefront.subheadline ||
    storefront.headline ||
    `Layanan pembuatan undangan digital elegan untuk Pernikahan, Khitanan, Aqiqah, dan Ulang Tahun bersama ${storefront.brandName}.`;

  const faqsToUse =
    storefront.storefrontConfig.faqs && storefront.storefrontConfig.faqs.length > 0
      ? storefront.storefrontConfig.faqs
      : DEFAULT_STOREFRONT_FAQS;

  const offers: Array<Record<string, unknown>> = [];
  if (storefront.sellPriceRegular > 0) {
    offers.push({
      "@type": "Offer",
      name: `Paket Regular — ${storefront.brandName}`,
      priceCurrency: "IDR",
      price: storefront.sellPriceRegular,
      availability: "https://schema.org/InStock",
      url: `${origin}/pesan`,
    });
  }
  if (storefront.sellPricePro > 0) {
    offers.push({
      "@type": "Offer",
      name: `Paket PRO (QR Code & Scanner) — ${storefront.brandName}`,
      priceCurrency: "IDR",
      price: storefront.sellPricePro,
      availability: "https://schema.org/InStock",
      url: `${origin}/pesan`,
    });
  }

  const storefrontJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfessionalService",
        "@id": `${origin}/#business`,
        name: storefront.brandName,
        url: origin,
        description,
        ...(storefront.logoUrl ? { logo: storefront.logoUrl, image: storefront.logoUrl } : {}),
        ...(storefront.whatsapp
          ? { telephone: `+${storefront.whatsapp.replace(/\D/g, "")}` }
          : {}),
        areaServed: { "@type": "Country", name: "Indonesia" },
        ...(offers.length > 0
          ? {
              hasOfferCatalog: {
                "@type": "OfferCatalog",
                name: `Paket Undangan Digital ${storefront.brandName}`,
                itemListElement: offers,
              },
            }
          : {}),
      },
      {
        "@type": "WebPage",
        "@id": `${origin}/#webpage`,
        url: origin,
        name: `${storefront.brandName} — Jasa Undangan Digital Premium`,
        description,
        inLanguage: "id-ID",
        about: { "@id": `${origin}/#business` },
      },
      ...(faqsToUse.length > 0
        ? [
            {
              "@type": "FAQPage",
              "@id": `${origin}/#faq`,
              mainEntity: faqsToUse.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: {
                  "@type": "Answer",
                  text: f.a,
                },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(storefrontJsonLd) }}
      />
      <ResellerStorefrontClient storefront={storefront} />
    </>
  );
}
