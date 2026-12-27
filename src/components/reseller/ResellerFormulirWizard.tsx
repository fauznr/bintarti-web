"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Baby,
  Heart,
  Cake,
  Users,
  ArrowLeft,
  ArrowRight,
  Send,
  CheckCircle2,
  Loader2,
  Copy,
  Check,
  ExternalLink,
  Plus,
} from "lucide-react";
import {
  type FormTab,
  type FormulirData,
  type PhotoUploadsState,
  type SinglePhotoKey,
  type MusicCatalogEntry,
  createInitialFormData,
  createInitialPhotos,
  getDefaultThemeForTab,
  getDefaultMusicUrl,
  compressImageFile,
  DEFAULT_LOVE_STORY,
} from "../formulir/config";
import Step1ContactTheme from "../formulir/Step1ContactTheme";
import Step2EventDetails from "../formulir/Step2EventDetails";
import Step3StoryAndMedia from "../formulir/Step3StoryAndMedia";
import Step4ProAndSubmit from "../formulir/Step4ProAndSubmit";
import {
  type AdminInvitation,
  getAuthHeaders,
  getWhatsAppLink,
} from "../admin/types";
import { PRIMARY_SITE_ORIGIN, rewriteUrlToOrigin } from "@/utils/storefront";

type ResellerFormTab = Exclude<FormTab, "Custom">;

const TAB_ITEMS: { id: ResellerFormTab; label: string; icon: any }[] = [
  { id: "Wedding", label: "Wedding", icon: Heart },
  { id: "Khitan", label: "Khitan", icon: Users },
  { id: "Aqiqah", label: "Aqiqah", icon: Baby },
  { id: "Birthday", label: "Birthday", icon: Cake },
];

const STEP_LABELS = [
  { num: 1, title: "Tema & Musik" },
  { num: 2, title: "Detail Acara" },
  { num: 3, title: "Cerita & Foto" },
  { num: 4, title: "Amplop & Aktifkan" },
];

const DRAFT_TAB_KEY = "reseller_form_active_tab";
const DRAFT_DATA_KEY = "reseller_form_data";
const DRAFT_STEP_KEY = "reseller_form_step";

interface ResellerFormulirWizardProps {
  brandName: string;
  baseOrigin?: string;
  priceInfo: { regular: number; pro: number };
  onCreated: (created: AdminInvitation) => void;
  onBackToList: () => void;
  onNotify: (message: string, type?: "success" | "error") => void;
}

export default function ResellerFormulirWizard({
  brandName,
  baseOrigin = PRIMARY_SITE_ORIGIN,
  priceInfo,
  onCreated,
  onBackToList,
  onNotify,
}: ResellerFormulirWizardProps) {
  const [activeTab, setActiveTab] = useState<ResellerFormTab>("Wedding");
  const [currentStep, setCurrentStep] = useState(1);
  const [isPro, setIsPro] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdInvitation, setCreatedInvitation] = useState<AdminInvitation | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasSavedDraft, setHasSavedDraft] = useState(false);

  const [formData, setFormData] = useState<FormulirData>(() => createInitialFormData("Wedding"));
  const [photos, setPhotos] = useState<PhotoUploadsState>(() => createInitialPhotos());
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [musicCatalog, setMusicCatalog] = useState<MusicCatalogEntry[]>([]);

  const formCardRef = useRef<HTMLDivElement | null>(null);

  // 1. Load music catalog from API (same parser as official /formulir)
  useEffect(() => {
    const fetchMusic = async () => {
      try {
        const res = await fetch("/api/admin/music");
        if (!res.ok) return;
        const data = await res.json();
        const parsed: MusicCatalogEntry[] = (Array.isArray(data) ? data : [])
          .map((m: any) => {
            let category = "Umum";
            let label = m.label || "";
            if (label.includes("||")) {
              const [cat, ...rest] = label.split("||");
              category = (cat || "Umum").trim();
              label = rest.join("||").trim();
            }
            return { id: m.id, category, label, url: m.url };
          })
          .filter((m: MusicCatalogEntry) => m.label && m.url && m.url !== "custom");
        setMusicCatalog(parsed);
      } catch (e) {
        console.error("Failed to load music catalog", e);
      }
    };
    fetchMusic();
  }, []);

  // 2. Restore saved draft from localStorage
  useEffect(() => {
    try {
      const savedTab = localStorage.getItem(DRAFT_TAB_KEY) as ResellerFormTab | null;
      const savedData = localStorage.getItem(DRAFT_DATA_KEY);
      const savedStep = localStorage.getItem(DRAFT_STEP_KEY);

      const validTabs: ResellerFormTab[] = ["Wedding", "Khitan", "Aqiqah", "Birthday"];
      if (savedTab && validTabs.includes(savedTab)) {
        setActiveTab(savedTab);
      }

      if (savedData) {
        setHasSavedDraft(true);
        const parsed = JSON.parse(savedData);
        if (parsed && typeof parsed === "object") {
          if (!Array.isArray(parsed.scheduleList)) {
            parsed.scheduleList = [{ time: "", description: "" }];
          }
          if (!Array.isArray(parsed.bankAccounts)) {
            parsed.bankAccounts = [
              { bankName: "", accountNumber: "", recipientName: "" },
              { bankName: "", accountNumber: "", recipientName: "" },
            ];
          }
          if (!Array.isArray(parsed.loveStoryList)) {
            parsed.loveStoryList = [];
          }
          setFormData((prev) => ({ ...prev, ...parsed }));
        }
      }

      if (savedStep) {
        const s = parseInt(savedStep, 10);
        if (s >= 1 && s <= 4) setCurrentStep(s);
      }
    } catch {
      // ignore corrupted draft
    } finally {
      setIsLoaded(true);
    }
  }, []);

  // 3. Ensure valid default music for active tab
  useEffect(() => {
    if (!isLoaded || musicCatalog.length === 0) return;
    setFormData((prev) => {
      if (prev.music === "Lainnya" || prev.music === "none") return prev;
      const validForTab = musicCatalog.some(
        (m) =>
          m.url === prev.music &&
          (m.category.toLowerCase() === activeTab.toLowerCase() ||
            m.category.toLowerCase() === "umum")
      );
      if (validForTab) return prev;
      return { ...prev, music: getDefaultMusicUrl(activeTab, musicCatalog) };
    });
  }, [activeTab, musicCatalog, isLoaded]);

  // 4. Persist draft automatically
  useEffect(() => {
    if (!isLoaded || createdInvitation) return;
    try {
      localStorage.setItem(DRAFT_TAB_KEY, activeTab);
      localStorage.setItem(DRAFT_DATA_KEY, JSON.stringify(formData));
      localStorage.setItem(DRAFT_STEP_KEY, currentStep.toString());
      setHasSavedDraft(true);
    } catch {
      // ignore
    }
  }, [activeTab, formData, currentStep, isLoaded, createdInvitation]);

  const scrollToFormTop = () => {
    formCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const clearDraftStorage = () => {
    try {
      localStorage.removeItem(DRAFT_TAB_KEY);
      localStorage.removeItem(DRAFT_DATA_KEY);
      localStorage.removeItem(DRAFT_STEP_KEY);
      setHasSavedDraft(false);
    } catch {
      // ignore
    }
  };

  const handleTabChange = (tab: ResellerFormTab) => {
    setActiveTab(tab);
    setCreatedInvitation(null);
    setFormData((prev) => ({
      ...prev,
      theme: getDefaultThemeForTab(tab),
      music: getDefaultMusicUrl(tab, musicCatalog),
      customMusic: "",
      birthdayAge: tab === "Birthday" ? prev.birthdayAge : "",
    }));
    setCurrentStep(1);
    setErrors({});
  };

  const handleResetDraft = () => {
    if (!confirm("Hapus semua isian draf saat ini dan mulai dari awal?")) return;
    clearDraftStorage();
    setFormData(createInitialFormData(activeTab, getDefaultMusicUrl(activeTab, musicCatalog)));
    setPhotos(createInitialPhotos());
    setIsPro(false);
    setErrors({});
    setCurrentStep(1);
    setCreatedInvitation(null);
    onNotify("Draf formulir berhasil direset.", "success");
  };

  const handleStartAnother = () => {
    clearDraftStorage();
    setFormData(createInitialFormData(activeTab, getDefaultMusicUrl(activeTab, musicCatalog)));
    setPhotos(createInitialPhotos());
    setIsPro(false);
    setErrors({});
    setCurrentStep(1);
    setCreatedInvitation(null);
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleUpdateFields = (patch: Partial<FormulirData>) => {
    setFormData((prev) => ({ ...prev, ...patch }));
    const keys = Object.keys(patch);
    if (keys.some((k) => errors[k])) {
      setErrors((prev) => {
        const next = { ...prev };
        keys.forEach((k) => delete next[k]);
        return next;
      });
    }
  };

  const handleCopyAkadToResepsi = () => {
    setFormData((prev) => ({
      ...prev,
      resepsiDate: prev.akadDate || prev.resepsiDate,
      resepsiLocation: prev.akadLocation || prev.resepsiLocation,
      resepsiGmaps: prev.akadGmaps || prev.resepsiGmaps,
    }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next.resepsiDate;
      delete next.resepsiLocation;
      return next;
    });
    onNotify("Tanggal & alamat Resepsi disamakan dengan Akad.", "success");
  };

  const handleLoveStoryChange = (
    index: number,
    field: "year" | "title" | "description",
    value: string
  ) => {
    setFormData((prev) => {
      const updated = [...prev.loveStoryList];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, loveStoryList: updated };
    });
  };

  const handleAddLoveStory = () => {
    if (formData.loveStoryList.length >= 10) return;
    setFormData((prev) => ({
      ...prev,
      loveStoryList: [...prev.loveStoryList, { year: "", title: "", description: "" }],
    }));
  };

  const handleRemoveLoveStory = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      loveStoryList: prev.loveStoryList.filter((_, idx) => idx !== index),
    }));
  };

  const handleScheduleChange = (index: number, field: "time" | "description", value: string) => {
    setFormData((prev) => {
      const updated = [...prev.scheduleList];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, scheduleList: updated };
    });
  };

  const handleAddSchedule = () => {
    if (formData.scheduleList.length >= 15) return;
    setFormData((prev) => ({
      ...prev,
      scheduleList: [...prev.scheduleList, { time: "", description: "" }],
    }));
  };

  const handleRemoveSchedule = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      scheduleList: prev.scheduleList.filter((_, idx) => idx !== index),
    }));
  };

  const handleBankAccountChange = (
    index: number,
    field: "bankName" | "accountNumber" | "recipientName",
    value: string
  ) => {
    setFormData((prev) => {
      const updated = [...prev.bankAccounts];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, bankAccounts: updated };
    });
  };

  const handleSinglePhotoUpload = async (key: SinglePhotoKey, file: File) => {
    setUploadingKey(key);
    try {
      const base64 = await compressImageFile(
        file,
        key === "photoHero" ? { maxDimension: 1600, maxBytes: 420 * 1024 } : undefined
      );
      if (!base64) throw new Error("Gagal memproses gambar.");
      setPhotos((prev) => ({ ...prev, [key]: base64 }));
    } catch (err) {
      onNotify(
        "Gagal mengompres foto: " + (err instanceof Error ? err.message : "Format tidak didukung"),
        "error"
      );
    } finally {
      setUploadingKey(null);
    }
  };

  const handleRemoveSinglePhoto = (key: SinglePhotoKey) => {
    setPhotos((prev) => ({ ...prev, [key]: "" }));
  };

  const handleGalleryUpload = async (files: FileList) => {
    // Snapshot FileList synchronously before e.target.value = "" clears the live FileList
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;
    if (photos.gallery.length + fileArray.length > 10) {
      onNotify("Maksimal foto galeri adalah 10 foto.", "error");
      return;
    }
    setUploadingKey("gallery");
    try {
      const compressed: string[] = [...photos.gallery];
      for (let i = 0; i < fileArray.length; i++) {
        const base64 = await compressImageFile(fileArray[i]);
        if (base64) compressed.push(base64);
      }
      setPhotos((prev) => ({ ...prev, gallery: compressed }));
    } catch (err) {
      onNotify(
        "Gagal mengompres foto galeri: " + (err instanceof Error ? err.message : "Error"),
        "error"
      );
    } finally {
      setUploadingKey(null);
    }
  };

  const handleRemoveGalleryPhoto = (index: number) => {
    setPhotos((prev) => ({
      ...prev,
      gallery: prev.gallery.filter((_, idx) => idx !== index),
    }));
  };

  const validateStep = (step: number): boolean => {
    const newErrors: Record<string, string> = {};

    if (step === 1) {
      if (!formData.whatsapp.trim()) {
        newErrors.whatsapp = "Nomor WhatsApp klien wajib diisi";
      }
      if (formData.music === "Lainnya" && !formData.customMusic.trim()) {
        newErrors.customMusic = "Silakan tulis judul atau URL musik request";
      }
    } else if (step === 2) {
      if (activeTab === "Wedding") {
        if (!formData.groomName.trim())
          newErrors.groomName = "Nama lengkap mempelai pria wajib diisi";
        if (!formData.groomNickname.trim())
          newErrors.groomNickname = "Nama panggilan mempelai pria wajib diisi";
        if (!formData.groomParents.trim())
          newErrors.groomParents = "Nama orang tua mempelai pria wajib diisi";
        if (!formData.brideName.trim())
          newErrors.brideName = "Nama lengkap mempelai wanita wajib diisi";
        if (!formData.brideNickname.trim())
          newErrors.brideNickname = "Nama panggilan mempelai wanita wajib diisi";
        if (!formData.brideParents.trim())
          newErrors.brideParents = "Nama orang tua mempelai wanita wajib diisi";
        if (!formData.akadDate.trim())
          newErrors.akadDate = "Tanggal akad / pemberkatan wajib diisi";
        if (!formData.akadTime.trim()) newErrors.akadTime = "Waktu acara wajib diisi";
        if (!formData.akadLocation.trim()) newErrors.akadLocation = "Tempat acara wajib diisi";
        const requireResepsi = !(
          (formData.theme === "Wedding 9" ||
            formData.theme === "Wedding 10" ||
            formData.theme === "Wedding 11" ||
            formData.theme === "Wedding 12") &&
          formData.hasResepsi === false
        );
        if (requireResepsi) {
          if (!formData.resepsiDate.trim()) newErrors.resepsiDate = "Tanggal resepsi wajib diisi";
          if (!formData.resepsiTime.trim()) newErrors.resepsiTime = "Waktu resepsi wajib diisi";
          if (!formData.resepsiLocation.trim())
            newErrors.resepsiLocation = "Tempat resepsi wajib diisi";
        }
      } else {
        if (activeTab === "Birthday" && !formData.birthdayAge.trim()) {
          newErrors.birthdayAge = "Urutan ulang tahun ke- berapa wajib diisi";
        }
        if (!formData.fullName.trim()) newErrors.fullName = "Nama lengkap anak wajib diisi";
        if (!formData.nickname.trim()) newErrors.nickname = "Nama panggilan anak wajib diisi";
        if (!formData.parentsName.trim())
          newErrors.parentsName = "Nama kedua orang tua wajib diisi";
        if (!formData.eventDate.trim()) newErrors.eventDate = "Tanggal acara wajib diisi";
        if (!formData.eventTime.trim()) newErrors.eventTime = "Waktu acara wajib diisi";
        if (!formData.eventLocation.trim()) newErrors.eventLocation = "Alamat acara wajib diisi";
      }
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      onNotify("Mohon lengkapi kolom wajib yang ditandai merah.", "error");
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(prev + 1, 4));
      scrollToFormTop();
    }
  };

  const handlePrev = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
    scrollToFormTop();
  };

  const handleStepJump = (targetStep: number) => {
    if (targetStep === currentStep) return;
    if (targetStep < currentStep) {
      setCurrentStep(targetStep);
      scrollToFormTop();
      return;
    }
    for (let s = currentStep; s < targetStep; s++) {
      if (!validateStep(s)) return;
    }
    setCurrentStep(targetStep);
    scrollToFormTop();
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (currentStep !== 4) return;
    if (!validateStep(1) || !validateStep(2)) return;

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/reseller/invitations", {
        method: "POST",
        headers: await getAuthHeaders(true),
        body: JSON.stringify({
          activeTab,
          isPro,
          formData: {
            ...formData,
            fullName:
              activeTab === "Wedding"
                ? `${formData.groomNickname || formData.groomName} & ${
                    formData.brideNickname || formData.brideName
                  }`
                : formData.fullName,
            eventDate:
              activeTab === "Wedding"
                ? formData.akadDate || formData.resepsiDate
                : formData.eventDate,
            eventTime:
              activeTab === "Wedding"
                ? formData.akadTime || formData.resepsiTime
                : formData.eventTime,
            eventLocation:
              activeTab === "Wedding"
                ? formData.akadLocation || formData.resepsiLocation
                : formData.eventLocation,
            childOrder: formData.childOrder
              ? `${formData.childGender} ${formData.childOrder}`
              : "",
            schedule: formData.scheduleList
              .map((s) =>
                s.time || s.description
                  ? s.time
                    ? `[${s.time}] ${s.description}`
                    : s.description
                  : ""
              )
              .filter(Boolean)
              .join("\n"),
            bankAccount: JSON.stringify(formData.bankAccounts),
          },
          profilePhoto: photos.profile || photos.photoCover || photos.photoHero,
          galleryPhotos: photos.gallery,
          activitiesPhoto: photos.activities,
          photoCover: photos.photoCover,
          photoHero: photos.photoHero,
          photoStory: photos.photoStory,
          photoGroom: photos.photoGroom,
          photoBride: photos.photoBride,
          photoClosing: photos.photoClosing,
          ourStoryPhoto: photos.ourStoryPhoto,
          saveTheDateBg: photos.saveTheDateBg,
          quoteBg: photos.quoteBg,
          loveStoryBg: photos.loveStoryBg,
          eventBg: photos.eventBg,
          dresscodeBg: photos.dresscodeBg,
          ourMomentBg: photos.ourMomentBg,
          giftBg: photos.giftBg,
          rsvpBg: photos.rsvpBg,
          qrBg: photos.qrBg,
        }),
      });

      const resData = await res.json().catch(() => ({}));
      if (!res.ok || !resData.success || !resData.formatted) {
        onNotify(
          resData?.error || `Gagal membuat undangan (Error ${res.status}). Silakan coba lagi.`,
          "error"
        );
        setIsSubmitting(false);
        return;
      }

      clearDraftStorage();
      const created = resData.formatted as AdminInvitation;
      onCreated(created);
      setCreatedInvitation(created);
      onNotify("Undangan klien berhasil dibuat dan langsung aktif!", "success");
      scrollToFormTop();
    } catch (err) {
      console.error("Reseller formulir submit error:", err);
      onNotify("Koneksi terganggu saat mengirim data. Data Anda tetap aman — silakan coba lagi.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Success View
  if (createdInvitation) {
    const cleanOrigin = (baseOrigin || PRIMARY_SITE_ORIGIN).replace(/\/+$/, "");
    const invLink = rewriteUrlToOrigin(
      createdInvitation.linkUndangan,
      cleanOrigin,
      `/${createdInvitation.id}`
    );
    const manageLink = `${cleanOrigin}/cek-undangan/${createdInvitation.id}`;
    const scannerLink = `${cleanOrigin}/checkin/scan?id=${createdInvitation.id}`;
    const namaKlien = (createdInvitation.fullName || "").split(" ")[0] || "Kak";
    const proMsg = createdInvitation.isPro
      ? `\n\n*Fitur Scanner Penerima Tamu (PRO)*:\n🔗 ${scannerLink}\n🔑 PIN Penerima Tamu: *${createdInvitation.receptionistPin || "-"}*`
      : "";
    const waText = `Halo *${namaKlien}*! 👋\n\nUndangan digital untuk acara *${createdInvitation.fullName}* sudah *SELESAI* dan aktif! 🎉\n\nLink Undangan:\n🔗 ${invLink}\n\nPanel Kelola Daftar Tamu & Ucapan:\n🔗 ${manageLink}${proMsg}\n\nTerima kasih telah mempercayakan undangan digital Anda kepada *${brandName}*! 🙏`;

    return (
      <div ref={formCardRef} className="max-w-2xl mx-auto neoxa-card p-6 sm:p-8 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-[#EDF4EA] text-emerald-700 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <div>
          <h2 className="text-xl font-semibold text-[#171717]">Undangan Langsung Aktif!</h2>
          <p className="text-xs sm:text-sm text-[#737373] mt-1">
            Undangan <strong className="text-[#171717]">{createdInvitation.fullName}</strong> ({createdInvitation.theme || createdInvitation.type}) sudah terbit dan otomatis tercatat di Rekap Bulanan.
          </p>
        </div>

        <div className="bg-[#F5F5F5] border border-gray-200/80 rounded-xl p-4 text-left space-y-2.5 text-xs">
          <div>
            <span className="text-[10px] font-medium text-[#737373] uppercase block">
              Link Undangan
            </span>
            <div className="flex items-center gap-2 mt-1">
              <input
                type="text"
                readOnly
                value={invLink}
                className="flex-1 px-3 py-2 rounded-xl border border-gray-200 bg-white font-mono text-[11px] text-[#171717]"
              />
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(invLink);
                  setCopiedLink(true);
                  onNotify("Link undangan berhasil disalin.", "success");
                  setTimeout(() => setCopiedLink(false), 1800);
                }}
                className="px-3 py-2 rounded-xl bg-[#171717] hover:bg-[#404040] text-white font-medium inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedLink ? "Tersalin" : "Salin"}
              </button>
            </div>
          </div>
          {createdInvitation.isPro && (
            <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 font-medium">
              PIN Scanner PRO: <span className="font-mono font-semibold">{createdInvitation.receptionistPin}</span>
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <a
            href={getWhatsAppLink(createdInvitation.whatsapp, waText)}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs inline-flex items-center gap-1.5 transition-colors"
          >
            <Send className="w-4 h-4" /> Kirim Link ke WA Klien
          </a>
          <a
            href={invLink}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 rounded-xl bg-[#F5F5F5] hover:bg-gray-200/80 text-[#171717] font-medium text-xs inline-flex items-center gap-1.5 transition-colors"
          >
            <ExternalLink className="w-4 h-4" /> Buka Undangan
          </a>
          <a
            href={manageLink}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 rounded-xl bg-[#F5F5F5] hover:bg-gray-200/80 text-[#171717] font-medium text-xs inline-flex items-center gap-1.5 transition-colors"
          >
            <Users className="w-4 h-4" /> Panel Kelola Tamu
          </a>
        </div>

        <div className="pt-3 border-t border-gray-100 flex flex-col sm:flex-row justify-center gap-2">
          <button
            type="button"
            onClick={onBackToList}
            className="px-4 py-2.5 rounded-xl border border-gray-200 hover:bg-[#F5F5F5] text-[#171717] font-medium text-xs cursor-pointer transition-colors"
          >
            Kembali ke Daftar Undangan
          </button>
          <button
            type="button"
            onClick={handleStartAnother}
            className="px-4 py-2.5 rounded-xl bg-[#171717] hover:bg-[#404040] text-white font-medium text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" /> Buat Undangan Lainnya
          </button>
        </div>
      </div>
    );
  }

  return (
    <div ref={formCardRef} className="max-w-4xl mx-auto space-y-3">
      {/* Top Category Switcher (Harmonized with Admin Neoxa Cards) */}
      <div className="neoxa-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToList}
            className="px-3 py-1.5 rounded-xl bg-[#F5F5F5] hover:bg-gray-200/80 text-[#171717] font-medium text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Daftar
          </button>
          <span className="text-[11px] font-medium text-[#171717] bg-[#EDF4EA] px-3 py-1 rounded-full">
            Otomatis Aktif • White-Label {brandName}
          </span>
        </div>

        {/* Category Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {TAB_ITEMS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleTabChange(t.id)}
                className={`py-2.5 px-3 rounded-xl font-medium text-xs inline-flex items-center justify-center gap-2 transition-all cursor-pointer border ${
                  active
                    ? "bg-[#171717] text-white border-[#171717]"
                    : "bg-[#F5F5F5] text-[#525252] border-gray-200/80 hover:bg-gray-200/70 hover:text-[#171717]"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* 4-Step Progress Stepper */}
        <div className="grid grid-cols-4 gap-1.5 sm:gap-2 pt-1">
          {STEP_LABELS.map((s) => {
            const isActive = currentStep === s.num;
            const isDone = currentStep > s.num;
            return (
              <button
                key={s.num}
                type="button"
                onClick={() => handleStepJump(s.num)}
                className={`p-2 sm:p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                  isActive
                    ? "bg-[#EBEBFC] border-[#171717] text-[#171717]"
                    : isDone
                    ? "bg-[#EDF4EA] border-emerald-200 text-[#171717]"
                    : "bg-[#F5F5F5] border-gray-200/80 text-[#737373] hover:bg-gray-200/60"
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-lg text-[11px] font-semibold flex items-center justify-center shrink-0 tabular-nums ${
                    isActive
                      ? "bg-[#171717] text-white"
                      : isDone
                      ? "bg-emerald-600 text-white"
                      : "bg-white border border-gray-200 text-[#737373]"
                  }`}
                >
                  {isDone ? "✓" : s.num}
                </span>
                <span className="text-[11px] font-medium leading-tight truncate hidden sm:inline">
                  {s.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Step Card */}
      <form
        onSubmit={(e) => e.preventDefault()}
        className="neoxa-card p-5 sm:p-7 space-y-6"
      >
        {currentStep === 1 && (
          <Step1ContactTheme
            activeTab={activeTab}
            formData={formData}
            errors={errors}
            musicCatalog={musicCatalog}
            hasSavedDraft={hasSavedDraft}
            onInputChange={handleInputChange}
            onUpdateFields={handleUpdateFields}
            onResetDraft={handleResetDraft}
            onNotify={onNotify}
            isResellerMode={true}
          />
        )}

        {currentStep === 2 && (
          <Step2EventDetails
            activeTab={activeTab}
            formData={formData}
            errors={errors}
            photos={photos}
            uploadingKey={uploadingKey}
            onInputChange={handleInputChange}
            onUpdateFields={handleUpdateFields}
            onCopyAkadToResepsi={handleCopyAkadToResepsi}
            onScheduleChange={handleScheduleChange}
            onAddSchedule={handleAddSchedule}
            onRemoveSchedule={handleRemoveSchedule}
            onSinglePhotoUpload={handleSinglePhotoUpload}
            onRemoveSinglePhoto={handleRemoveSinglePhoto}
          />
        )}

        {currentStep === 3 && (
          <Step3StoryAndMedia
            activeTab={activeTab}
            formData={formData}
            photos={photos}
            uploadingKey={uploadingKey}
            onInputChange={handleInputChange}
            onUpdateFields={handleUpdateFields}
            onLoveStoryChange={handleLoveStoryChange}
            onAddLoveStory={handleAddLoveStory}
            onRemoveLoveStory={handleRemoveLoveStory}
            onScheduleChange={handleScheduleChange}
            onAddSchedule={handleAddSchedule}
            onRemoveSchedule={handleRemoveSchedule}
            onSinglePhotoUpload={handleSinglePhotoUpload}
            onRemoveSinglePhoto={handleRemoveSinglePhoto}
            onGalleryUpload={handleGalleryUpload}
            onRemoveGalleryPhoto={handleRemoveGalleryPhoto}
          />
        )}

        {currentStep === 4 && (
          <Step4ProAndSubmit
            activeTab={activeTab}
            formData={formData}
            photos={photos}
            turnstileToken="reseller-authenticated"
            onInputChange={handleInputChange}
            onBankAccountChange={handleBankAccountChange}
            onTurnstileSuccess={() => {}}
            isResellerMode={true}
            isPro={isPro}
            onTogglePro={setIsPro}
            priceInfo={priceInfo}
          />
        )}

        {/* Navigation Footer */}
        <div className="pt-5 border-t border-gray-100 flex items-center justify-between gap-3">
          {currentStep > 1 ? (
            <button
              type="button"
              onClick={handlePrev}
              className="px-4 py-3 rounded-xl border border-gray-200 hover:bg-[#F5F5F5] text-[#171717] font-medium text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Sebelumnya
            </button>
          ) : (
            <div />
          )}

          {currentStep < 4 ? (
            <button
              key="next-step-btn"
              type="button"
              onClick={handleNext}
              className="px-6 py-3 rounded-xl bg-[#171717] hover:bg-[#404040] text-white font-medium text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              Langkah Selanjutnya <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              key="submit-reseller-btn"
              type="button"
              onClick={() => handleSubmit()}
              disabled={isSubmitting || Boolean(uploadingKey)}
              className="px-6 py-3 rounded-xl bg-[#171717] hover:bg-[#404040] disabled:opacity-50 text-white font-medium text-xs inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Menerbitkan Undangan...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Terbitkan Undangan Sekarang
                </>
              )}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
