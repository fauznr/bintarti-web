import type { Metadata } from "next";
import AdminPWARegister from "@/components/AdminPWARegister";

export const metadata: Metadata = {
  title: "Cek Status Undangan Digital - Bintarti",
  description: "Cek status pembuatan, masa aktif, pin resepsionis, dan kelola tamu undangan digital Anda di Bintarti.",
  robots: { index: false, follow: false },
};

export default function CekUndanganLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AdminPWARegister />
      {children}
    </>
  );
}
