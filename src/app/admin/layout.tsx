import type { Metadata } from "next";
import AdminPWARegister from "@/components/AdminPWARegister";

export const metadata: Metadata = {
  title: "Admin Panel — Bintarti",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AdminPWARegister />
      {children}
    </>
  );
}
