import type { Metadata } from "next";
import { faqs, orderSteps } from "../../data/landing";
import { templates } from "../../data/katalog";
import SquarespaceSandboxClient from "./SquarespaceSandboxClient";
import "./sqsp-landing.css";

export const metadata: Metadata = {
  title: "Sandbox Landing Page — Bintarti Editorial Concept",
  description:
    "Pratinjau konsep landing page baru Bintarti Undangan Digital di lingkungan sandbox (belum menggantikan beranda utama).",
  robots: {
    index: false,
    follow: false,
  },
};

export default function SandboxLandingPage() {
  const showcaseTemplates = [
    templates.find((t) => t.name === "Wedding 12"),
    templates.find((t) => t.name === "Wedding 11"),
    templates.find((t) => t.name === "Wedding 10"),
    templates.find((t) => t.name === "Wedding 9"),
    templates.find((t) => t.name === "Khitan 1"),
    templates.find((t) => t.name === "Birthday 1"),
  ].filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <SquarespaceSandboxClient
      showcaseTemplates={showcaseTemplates}
      orderSteps={orderSteps}
      faqs={faqs}
    />
  );
}
