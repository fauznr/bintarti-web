import type { Metadata } from "next";
import { Suspense } from "react";
import { getStorefrontBySlug } from "@/utils/branding";
import StorefrontOrderWizard from "@/components/reseller/StorefrontOrderWizard";
import BrandedLoader from "@/components/BrandedLoader";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const storefront = await getStorefrontBySlug(slug);

  if (!storefront) {
    return {
      title: "Formulir Tidak Tersedia",
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `Formulir Pemesanan — ${storefront.brandName}`,
    description: `Isi data acara untuk memesan undangan digital bersama ${storefront.brandName}.`,
    robots: { index: false, follow: false },
    openGraph: {
      title: `Formulir Pemesanan — ${storefront.brandName}`,
      description: `Isi data acara untuk memesan undangan digital bersama ${storefront.brandName}.`,
      siteName: storefront.brandName,
      images: storefront.logoUrl ? [{ url: storefront.logoUrl, alt: storefront.brandName }] : [],
    },
  };
}

export default async function StorefrontOrderPage({ params }: PageProps) {
  const { slug } = await params;
  const storefront = await getStorefrontBySlug(slug);

  if (!storefront) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center font-sans">
        <div className="max-w-sm bg-white border border-slate-200 rounded-3xl p-8 shadow-xs">
          <h1 className="text-lg font-black text-slate-900">Formulir Tidak Tersedia</h1>
          <p className="text-xs text-slate-500 mt-2 leading-relaxed">
            Halaman formulir pemesanan ini tidak ditemukan atau sedang tidak aktif.
          </p>
        </div>
      </div>
    );
  }

  return (
    <Suspense
      fallback={
        <BrandedLoader
          logoUrl={storefront.logoUrl}
          brandName={storefront.brandName}
          isWhiteLabel={true}
          delayed
        />
      }
    >
      <StorefrontOrderWizard storefront={storefront} />
    </Suspense>
  );
}
