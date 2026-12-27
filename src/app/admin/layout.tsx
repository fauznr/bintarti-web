import type { Metadata } from "next";
import AdminPWARegister from "@/components/AdminPWARegister";
import "./neoxa-admin.css";

export const metadata: Metadata = {
  title: "Admin Panel — Bintarti",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="neoxa-admin min-h-screen bg-[#F5F5F5] text-[#171717] antialiased selection:bg-black selection:text-white">
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300..800;1,9..40,300..700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
      />
      <AdminPWARegister />
      {children}
    </div>
  );
}
