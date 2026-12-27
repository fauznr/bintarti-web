import type { Metadata } from "next";
import { headers } from "next/headers";
import { getBrandingForHost } from "@/utils/branding";
import "../synthai-landing.css";

export async function generateMetadata(): Promise<Metadata> {
  const host = (await headers()).get("host");
  const branding = await getBrandingForHost(host);
  const brandName = branding.brandName || "Bintarti";
  return {
    title: `Presensi & Scanner PRO — ${brandName}`,
    robots: { index: false, follow: false },
    openGraph: {
      siteName: brandName,
    },
  };
}

export default function CheckinLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="synthai-landing min-h-screen bg-[#F5F5F5] text-[#171717] antialiased overflow-x-clip flex flex-col selection:bg-black selection:text-white">
      {children}
    </div>
  );
}
