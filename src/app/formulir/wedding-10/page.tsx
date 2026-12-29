import type { Metadata } from "next";
import FormulirExperience from "../../../components/formulir/FormulirExperience";

export const metadata: Metadata = {
  title: "Formulir Khusus Wedding 10 (Noir Horizon Video Parallax) — Bintarti",
  description:
    "Isi data & unggah foto undangan pernikahan digital Wedding 10 Noir Horizon Video Parallax lengkap dengan panduan framing foto, video background, rundown, dan pilihan warna aksen.",
};

export default function FormulirWedding10Page() {
  return <FormulirExperience lockedTheme="Wedding 10" />;
}
