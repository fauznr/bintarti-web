import type { Metadata } from "next";
import FormulirExperience from "../../../components/formulir/FormulirExperience";

export const metadata: Metadata = {
  title: "Formulir Khusus Wedding 11 (Azure Mist Botanical Parallax) — Bintarti",
  description:
    "Isi data & unggah foto undangan pernikahan digital Wedding 11 Azure Mist Botanical Parallax lengkap dengan panduan framing foto 7 babak, dresscode, kisah cinta, galeri, dan amplop digital.",
};

export default function FormulirWedding11Page() {
  return <FormulirExperience lockedTheme="Wedding 11" />;
}
