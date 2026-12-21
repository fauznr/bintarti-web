import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Presensi & Scanner PRO — Bintarti",
  robots: { index: false, follow: false },
};

export default function CheckinLayout({ children }: { children: React.ReactNode }) {
  return children;
}
