import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Formulir Pemesanan Undangan Digital — Bintarti",
  description: "Isi data acara untuk pembuatan undangan digital Bintarti.",
  robots: { index: false, follow: false },
};

export default function FormulirLayout({ children }: { children: React.ReactNode }) {
  return children;
}
