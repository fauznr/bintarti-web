import type { Metadata } from "next";
import { getStorefrontBySlug } from "@/utils/branding";
import { type LandingTheme } from "@/utils/storefront";
import ResellerStorefrontClient from "@/components/reseller/ResellerStorefrontClient";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ previewTheme?: string }>;
}

function parsePreviewTheme(raw?: string): LandingTheme | undefined {
  if (raw === "minimalist" || raw === "luxury" || raw === "friendly") {
    return raw;
  }
  return undefined;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const storefront = await getStorefrontBySlug(slug);

  if (!storefront) {
    return {
      title: "Halaman Toko Tidak Tersedia",
      description: "Halaman katalog ini sedang tidak aktif atau tidak ditemukan.",
      robots: { index: false, follow: false },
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

export default async function ResellerStorefrontPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const sp = await searchParams;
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

  const previewTheme = parsePreviewTheme(sp?.previewTheme);

  return (
    <ResellerStorefrontClient
      storefront={storefront}
      overrideTheme={previewTheme}
      isPreviewMode={Boolean(previewTheme && previewTheme !== storefront.landingTheme)}
    />
  );
}
