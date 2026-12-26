"use client";

import { useState, useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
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
  MessageCircle,
  Store,
  AlertCircle,
  X,
} from "lucide-react";
import {
  type FormTab,
  type FormulirData,
  type PhotoUploadsState,
  type SinglePhotoKey,
  type MusicCatalogEntry,
  THEMES_BY_TAB,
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
import type { ResellerStorefront } from "@/utils/branding";
import { formatRupiah, getWhatsAppLink } from "../admin/types";

type ClientFormTab = Exclude<FormTab, "Custom">;

const TAB_ITEMS: { id: ClientFormTab; label: string; icon: any }[] = [
  { id: "Wedding", label: "Wedding", icon: Heart },
  { id: "Khitan", label: "Khitan", icon: Users },
  { id: "Aqiqah", label: "Aqiqah", icon: Baby },
  { id: "Birthday", label: "Birthday", icon: Cake },
];

const STEP_LABELS = [
  { num: 1, title: "Tema & Musik" },
  { num: 2, title: "Detail Acara" },
  { num: 3, title: "Cerita & Foto" },
  { num: 4, title: "Amplop & Kirim" },
];

interface SubmittedOrderResult {
  orderId: string;
  fullName: string;
  type: string;
  theme: string;
  isPro: boolean;
  retailPrice: number;
  whatsapp: string;
}

interface StorefrontOrderWizardProps {
  storefront: ResellerStorefront;
}

function normalizeTabParam(raw?: string | null): ClientFormTab | null {
  if (!raw) return null;
  const lower = raw.toLowerCase();
  if (lower.includes("wedding") || lower.includes("nikah")) return "Wedding";
  if (lower.includes("khitan")) return "Khitan";
  if (lower.includes("aqiqah")) return "Aqiqah";
  if (lower.includes("birthday") || lower.includes("ulang")) return "Birthday";
  return null;
}

export default function StorefrontOrderWizard({ storefront }: StorefrontOrderWizardProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const homeHref = pathname?.startsWith("/toko/") ? `/toko/${storefront.slug}` : "/";
  const draftPrefix = `storefront_order_${storefront.slug}`;

  const [activeTab, setActiveTab] = useState<ClientFormTab>("Wedding");
  const [currentStep, setCurrentStep] = useState(1);
  const [isPro, setIsPro] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedOrder, setSubmittedOrder] = useState<SubmittedOrderResult | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasSavedDraft, setHasSavedDraft] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [requireTurnstile, setRequireTurnstile] = useState(true);
  const [websiteUrl, setWebsiteUrl] = useState(""); // honeypot

  const [formData, setFormData] = useState<FormulirData>(() => createInitialFormData("Wedding"));
  const [photos, setPhotos] = useState<PhotoUploadsState>(() => createInitialPhotos());
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [musicCatalog, setMusicCatalog] = useState<MusicCatalogEntry[]>([]);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const formCardRef = useRef<HTMLDivElement | null>(null);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  // Turnstile is required on bintarti.store / *.bintarti.store; custom domains use honeypot + rate limit
  useEffect(() => {
    if (typeof window === "undefined") return;
    const host = window.location.hostname.toLowerCase();
    const onBintartiDomain =
      host === "bintarti.store" ||
      host === "www.bintarti.store" ||
      host.endsWith(".bintarti.store");
    setRequireTurnstile(onBintartiDomain);
  }, []);

  // Load music catalog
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
      } catch {
        // ignore
      }
    };
    fetchMusic();
  }, []);

  // Restore saved draft & apply URL prefill (?type=Wedding&theme=Wedding+2&pro=1)
  useEffect(() => {
    try {
      const savedTab = localStorage.getItem(`${draftPrefix}_tab`) as ClientFormTab | null;
      const savedData = localStorage.getItem(`${draftPrefix}_data`);

      let nextTab: ClientFormTab = "Wedding";
      const validTabs: ClientFormTab[] = ["Wedding", "Khitan", "Aqiqah", "Birthday"];
      if (savedTab && validTabs.includes(savedTab)) {
        nextTab = savedTab;
      }

      let restoredData: Partial<FormulirData> = {};
      if (savedData) {
        const parsed = JSON.parse(savedData);
        if (parsed && typeof parsed === "object") {
          setHasSavedDraft(true);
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
          restoredData = parsed;
        }
      }

      // Query params always override category/theme/pro when user clicks a specific card on storefront
      const paramType = normalizeTabParam(searchParams.get("type"));
      const paramTheme = searchParams.get("theme")?.trim();
      const paramPro = searchParams.get("pro");

      if (paramType) {
        nextTab = paramType;
      }

      let matchedTheme = restoredData.theme || getDefaultThemeForTab(nextTab);
      if (paramTheme) {
        const list = THEMES_BY_TAB[nextTab] || [];
        const found = list.find((t) => t.name.toLowerCase() === paramTheme.toLowerCase());
        if (found) {
          matchedTheme = found.name;
        } else {
          // Also check across all tabs if only ?theme= was passed
          for (const tabKey of validTabs) {
            const cross = (THEMES_BY_TAB[tabKey] || []).find(
              (t) => t.name.toLowerCase() === paramTheme.toLowerCase()
            );
            if (cross) {
              nextTab = tabKey;
              matchedTheme = cross.name;
              break;
            }
          }
        }
      } else if (paramType && !THEMES_BY_TAB[nextTab]?.some((t) => t.name === matchedTheme)) {
        matchedTheme = getDefaultThemeForTab(nextTab);
      }

      if (paramPro === "1" || paramPro === "true") {
        setIsPro(true);
      } else if (paramPro === "0" || paramPro === "false") {
        setIsPro(false);
      }

      setActiveTab(nextTab);
      setFormData((prev) => ({
        ...prev,
        ...restoredData,
        theme: matchedTheme,
      }));
    } catch {
      // ignore corrupted storage
    } finally {
      setIsLoaded(true);
    }
  }, [draftPrefix, searchParams]);

  // Ensure default music matches active tab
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

  // Auto-save draft
  useEffect(() => {
    if (!isLoaded || submittedOrder) return;
    try {
      localStorage.setItem(`${draftPrefix}_tab`, activeTab);
      localStorage.setItem(`${draftPrefix}_data`, JSON.stringify(formData));
      setHasSavedDraft(true);
    } catch {
      // ignore
    }
  }, [activeTab, formData, isLoaded, submittedOrder, draftPrefix]);

  const scrollToFormTop = () => {
    formCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const clearDraftStorage = () => {
    try {
      localStorage.removeItem(`${draftPrefix}_tab`);
      localStorage.removeItem(`${draftPrefix}_data`);
      setHasSavedDraft(false);
    } catch {
      // ignore
    }
  };

  const handleTabChange = (tab: ClientFormTab) => {
    setActiveTab(tab);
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
    if (!confirm("Hapus semua isian formulir saat ini dan mulai dari awal?")) return;
    clearDraftStorage();
    setFormData(createInitialFormData(activeTab, getDefaultMusicUrl(activeTab, musicCatalog)));
    setPhotos(createInitialPhotos());
    setIsPro(false);
    setErrors({});
    setCurrentStep(1);
    showToast("Isian formulir berhasil direset.", "success");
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
    showToast("Tanggal & alamat Resepsi disamakan dengan Akad.", "success");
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
      showToast(
        "Gagal memproses foto: " + (err instanceof Error ? err.message : "Format tidak didukung"),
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
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;
    if (photos.gallery.length + fileArray.length > 10) {
      showToast("Maksimal foto galeri adalah 10 foto.", "error");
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
      showToast(
        "Gagal memproses foto galeri: " + (err instanceof Error ? err.message : "Error"),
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
        newErrors.whatsapp = "Nomor WhatsApp aktif wajib diisi";
      }
      if (formData.music === "Lainnya" && !formData.customMusic.trim()) {
        newErrors.customMusic = "Silakan tulis judul atau URL musik pilihan";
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
      showToast("Mohon lengkapi kolom wajib yang ditandai merah.", "error");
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

  const handleSubmit = async () => {
    if (currentStep !== 4) return;
    if (!validateStep(1) || !validateStep(2)) return;

    if (requireTurnstile && !turnstileToken) {
      showToast("Harap selesaikan verifikasi keamanan terlebih dahulu.", "error");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/storefront/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: storefront.slug,
          activeTab,
          isPro,
          turnstileToken,
          websiteUrl,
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

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        showToast(data?.error || "Gagal mengirim formulir. Silakan coba lagi.", "error");
        setIsSubmitting(false);
        return;
      }

      clearDraftStorage();
      setSubmittedOrder({
        orderId: data.orderId,
        fullName: data.summary?.fullName || formData.fullName,
        type: data.summary?.type || activeTab,
        theme: data.summary?.theme || formData.theme,
        isPro: Boolean(data.summary?.isPro ?? isPro),
        retailPrice: Number(
          data.summary?.retailPrice ?? (isPro ? storefront.sellPricePro : storefront.sellPriceRegular)
        ),
        whatsapp: formData.whatsapp,
      });
      scrollToFormTop();
    } catch {
      showToast("Koneksi terganggu. Data Anda tetap aman — silakan coba kirim lagi.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const bgClass =
    storefront.landingTheme === "luxury"
      ? "bg-[#FAF7F2]"
      : storefront.landingTheme === "friendly"
      ? "bg-[#F7FAF8]"
      : "bg-slate-50";

  return (
    <div className={`min-h-screen flex flex-col font-sans text-slate-900 ${bgClass}`}>
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-4 right-4 left-4 sm:left-auto z-50 flex justify-center sm:justify-end pointer-events-none">
          <div
            className={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-xs font-bold max-w-md ${
              toast.type === "error"
                ? "bg-red-600 text-white border-red-700"
                : "bg-slate-900 text-white border-slate-800"
            }`}
          >
            {toast.type === "error" ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="ml-1 p-0.5 rounded hover:bg-white/15 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* White-Label Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <a href={homeHref} className="flex items-center gap-2.5 min-w-0">
            {storefront.logoUrl ? (
              <img
                src={storefront.logoUrl}
                alt={storefront.brandName}
                className="h-8 w-auto max-w-[120px] object-contain shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                <Store className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-black text-slate-900 truncate leading-tight">
                {storefront.brandName}
              </p>
              <p className="text-[10px] font-semibold text-slate-500 truncate">
                Formulir Pemesanan Undangan Digital
              </p>
            </div>
          </a>

          <a
            href={homeHref}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Kembali ke Katalog
          </a>
        </div>
      </header>

      <main className="flex-1 py-6 sm:py-10 px-4 sm:px-6">
        <div ref={formCardRef} className="max-w-4xl mx-auto space-y-5">
          {submittedOrder ? (
            /* SUCCESS & WHATSAPP PAYMENT HANDOFF */
            <div className="max-w-xl mx-auto bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8 text-center space-y-5">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div>
                <span className="inline-block px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-extrabold uppercase tracking-wider">
                  Menunggu Konfirmasi Pembayaran
                </span>
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-3">
                  Data Undangan Berhasil Dikirim!
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
                  Langkah terakhir: klik tombol di bawah untuk mengonfirmasi pesanan ke WhatsApp{" "}
                  <strong>{storefront.brandName}</strong> agar undangan Anda segera diaktifkan.
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 text-left space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Kode Pesanan</span>
                  <span className="font-mono font-bold text-slate-900">
                    {submittedOrder.orderId}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Nama Acara</span>
                  <span className="font-bold text-slate-900 text-right">
                    {submittedOrder.fullName}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Kategori & Tema</span>
                  <span className="font-bold text-slate-900">
                    {submittedOrder.type} • {submittedOrder.theme}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Pilihan Paket</span>
                  <span className="font-bold text-slate-900">
                    {submittedOrder.isPro ? "Paket PRO (QR Check-in)" : "Paket Reguler"}
                  </span>
                </div>
                <div className="flex justify-between gap-2 pt-2 border-t border-slate-200">
                  <span className="font-bold text-slate-700">Total Pembayaran</span>
                  <span className="font-black text-emerald-700 text-sm">
                    {formatRupiah(submittedOrder.retailPrice)}
                  </span>
                </div>
              </div>

              {storefront.whatsapp && (
                <a
                  href={getWhatsAppLink(
                    storefront.whatsapp,
                    `Halo *${storefront.brandName}*! 👋\n\nSaya sudah mengisi formulir pemesanan undangan digital dengan detail berikut:\n\n• Kode Pesanan: *${submittedOrder.orderId}*\n• Nama Acara: *${submittedOrder.fullName}*\n• Tema: *${submittedOrder.theme}* (${submittedOrder.type})\n• Paket: *${submittedOrder.isPro ? "PRO" : "Reguler"}* (${formatRupiah(
                      submittedOrder.retailPrice
                    )})\n\nMohon info rekening pembayaran agar undangan saya segera diaktifkan. Terima kasih! 🙏`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Konfirmasi & Bayar via WhatsApp {storefront.brandName}
                </a>
              )}

              <a
                href={homeHref}
                className="inline-block text-xs font-bold text-slate-500 hover:text-slate-900 pt-1"
              >
                ← Kembali ke Halaman {storefront.brandName}
              </a>
            </div>
          ) : (
            <>
              {/* Category & Stepper Card */}
              <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-xs p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h1 className="text-base sm:text-lg font-black text-slate-900">
                      Isi Data Undangan Anda
                    </h1>
                    <p className="text-xs text-slate-500">
                      Lengkapi 4 langkah berikut. Setelah dikirim, tim {storefront.brandName} akan
                      mengaktifkan undangan Anda setelah pembayaran dikonfirmasi.
                    </p>
                  </div>
                </div>

                {/* Category Tabs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {TAB_ITEMS.map((t) => {
                    const Icon = t.icon;
                    const active = activeTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleTabChange(t.id)}
                        className={`py-2.5 px-3 rounded-xl font-bold text-xs inline-flex items-center justify-center gap-2 transition-all cursor-pointer border ${
                          active
                            ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* 4-Step Progress */}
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
                            ? "bg-slate-900/5 border-slate-900 text-slate-900"
                            : isDone
                            ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                            : "bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100"
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-lg text-[11px] font-black flex items-center justify-center shrink-0 ${
                            isActive
                              ? "bg-slate-900 text-white"
                              : isDone
                              ? "bg-emerald-600 text-white"
                              : "bg-white border border-slate-200 text-slate-500"
                          }`}
                        >
                          {isDone ? "✓" : s.num}
                        </span>
                        <span className="text-[11px] font-bold leading-tight truncate hidden sm:inline">
                          {s.title}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Main Form Card */}
              <form
                onSubmit={(e) => e.preventDefault()}
                className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-7 space-y-6"
              >
                {/* Hidden Honeypot */}
                <div className="hidden" aria-hidden="true">
                  <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                  />
                </div>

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
                    onNotify={showToast}
                    isStorefrontClientMode={true}
                    storefrontSlug={storefront.slug}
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
                    turnstileToken={turnstileToken}
                    onInputChange={handleInputChange}
                    onBankAccountChange={handleBankAccountChange}
                    onTurnstileSuccess={setTurnstileToken}
                    isStorefrontClientMode={true}
                    requireTurnstile={requireTurnstile}
                    isPro={isPro}
                    onTogglePro={setIsPro}
                    priceInfo={{
                      regular: storefront.sellPriceRegular,
                      pro: storefront.sellPricePro,
                    }}
                  />
                )}

                {/* Navigation Buttons */}
                <div className="pt-5 border-t border-slate-100 flex items-center justify-between gap-3">
                  {currentStep > 1 ? (
                    <button
                      type="button"
                      onClick={handlePrev}
                      className="px-4 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" /> Sebelumnya
                    </button>
                  ) : (
                    <div />
                  )}

                  {currentStep < 4 ? (
                    <button
                      key="btn-next-step"
                      type="button"
                      onClick={handleNext}
                      className="px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                    >
                      Lanjut Langkah {currentStep + 1} <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      key="btn-submit-order"
                      type="button"
                      onClick={handleSubmit}
                      disabled={isSubmitting || Boolean(uploadingKey)}
                      className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs inline-flex items-center gap-2 shadow-sm cursor-pointer"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" /> Mengirim Pesanan...
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" /> Kirim Formulir Pesanan
                        </>
                      )}
                    </button>
                  )}
                </div>
              </form>
            </>
          )}
        </div>
      </main>

      {!storefront.hideBrandFooter && (
        <footer className="py-6 text-center text-[11px] text-slate-400">
          {storefront.footerText}
        </footer>
      )}
    </div>
  );
}
