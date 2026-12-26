import type { Metadata } from "next";
import FormulirExperience from "../../../components/formulir/FormulirExperience";

export const metadata: Metadata = {
  title: "Formulir Khusus Wedding 12 (Velvet Mono Cinema) — Bintarti",
  description:
    "Isi data & unggah foto undangan pernikahan digital Wedding 12 Velvet Mono Cinema lengkap dengan panduan foto cover B&W, profil mempelai, slideshow Ken Burns, love story, dresscode, galeri, dan amplop digital.",
};

export default function FormulirWedding12Page() {
  return <FormulirExperience lockedTheme="Wedding 12" />;
}
