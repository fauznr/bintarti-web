import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Portal Reseller — Bintarti",
  description: "Dashboard pengelolaan undangan digital untuk mitra reseller.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function ResellerLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
