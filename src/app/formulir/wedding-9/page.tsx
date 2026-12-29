import type { Metadata } from "next";
import FormulirExperience from "../../../components/formulir/FormulirExperience";

export const metadata: Metadata = {
  title: "Formulir Khusus Wedding 9 (Golden Bloom Scroll Motion) — Bintarti",
  description:
    "Isi data & unggah foto undangan pernikahan digital Wedding 9 Golden Bloom Scroll Motion lengkap dengan panduan framing foto.",
};

export default function FormulirWedding9Page() {
  return <FormulirExperience lockedTheme="Wedding 9" />;
}
