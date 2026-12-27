import type { Metadata } from "next";
import { headers } from "next/headers";
import AdminPWARegister from "@/components/AdminPWARegister";
import { getBrandingForHost } from "@/utils/branding";
import "../admin/neoxa-admin.css";

export async function generateMetadata(): Promise<Metadata> {
  const host = (await headers()).get("host");
  const branding = await getBrandingForHost(host);
  const brandName = branding.brandName || "Bintarti";
  return {
    title: `Cek Status Undangan Digital - ${brandName}`,
    description: `Cek status pembuatan, masa aktif, pin resepsionis, dan kelola tamu undangan digital Anda di ${brandName}.`,
    robots: { index: false, follow: false },
    openGraph: {
      siteName: brandName,
    },
  };
}

export default function CekUndanganLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="neoxa-admin min-h-screen bg-[#F5F5F5] text-[#171717] antialiased selection:bg-black selection:text-white">
      <AdminPWARegister />
      {children}
    </div>
  );
}
