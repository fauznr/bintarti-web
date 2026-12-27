"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Baby,
  Heart,
  Cake,
  Palette,
  ArrowLeft,
  ArrowRight,
  Send,
  CheckCircle2,
  AlertCircle,
  Menu,
  X,
  Phone,
  Users,
  Loader2,
  ArrowUpRight,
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
  generateWhatsAppSummary,
} from "./config";
import Step1ContactTheme from "./Step1ContactTheme";
import Step2EventDetails from "./Step2EventDetails";
import Step3StoryAndMedia from "./Step3StoryAndMedia";
import Step4ProAndSubmit from "./Step4ProAndSubmit";
import "../../app/synthai-landing.css";

const TAB_ITEMS: { id: FormTab; label: string; soon?: boolean }[] = [
  { id: "Khitan", label: "Khitan" },
  { id: "Aqiqah", label: "Aqiqah" },
  { id: "Wedding", label: "Wedding" },
  { id: "Birthday", label: "Birthday" },
  { id: "Custom", label: "Custom", soon: true },
];

const SPECIAL_WEDDING_HEADER: Record<
  string,
  {
    code: string;
    title: string;
    edition: string;
    demoHref: string;
    previewImage: string;
    swatches: string[];
    summary: string;
  }
> = {
  "Wedding 9": {
    code: "Wedding 9",
    title: "Sunny Meadow",
    edition: "Scroll Motion",
    demoHref: "/wedding-9",
    previewImage: "/wedding9-thumb.jpg",
    swatches: ["#F5EFE2", "#D4AA4A", "#46583D"],
    summary:
      "Kolom isian mengikuti struktur foto dan seksi Wedding 9. Bagian opsional yang dikosongkan tidak ditampilkan di undangan.",
  },
  "Wedding 10": {
    code: "Wedding 10",
    title: "Zen Royal",
    edition: "Video Parallax",
    demoHref: "/wedding-10",
    previewImage: "/wedding10-thumb.jpg",
    swatches: ["#F2ECE4", "#B1C4CD", "#363636"],
    summary:
      "Kolom isian mengikuti struktur video latar, warna aksen, dan seksi Wedding 10. Bagian opsional yang dikosongkan tidak ditampilkan di undangan.",
  },
  "Wedding 11": {
    code: "Wedding 11",
    title: "Azure Mist",
    edition: "Botanical Parallax",
    demoHref: "/wedding-11",
    previewImage: "/wedding11-thumb.jpg",
    swatches: ["#EBF1F6", "#6890B9", "#AD9078"],
    summary:
      "Kolom isian mengikuti alur 7 babak dan seksi Wedding 11. Bagian opsional yang dikosongkan tidak ditampilkan di undangan.",
  },
  "Wedding 12": {
    code: "Wedding 12",
    title: "Velvet Mono",
    edition: "Cinema Editorial",
    demoHref: "/wedding-12",
    previewImage: "/wedding12-thumb.jpg",
    swatches: ["#FFF9F9", "#F4E0CF", "#8A5E47", "#3A2323"],
    summary:
      "Kolom isian mengikuti alur slideshow Ken Burns, profil full-bleed, dan seluruh seksi Wedding 12. Bagian opsional yang dikosongkan tidak ditampilkan di undangan.",
  },
};

interface FormulirExperienceProps {
  lockedTheme?: string;
}

export default function FormulirExperience({ lockedTheme }: FormulirExperienceProps) {
  const isLockedWedding9 = lockedTheme === "Wedding 9";
  const isLockedWedding10 = lockedTheme === "Wedding 10";
  const isLockedWedding11 = lockedTheme === "Wedding 11";
  const isLockedWedding12 = lockedTheme === "Wedding 12";
  const isLockedSpecialWedding =
    isLockedWedding9 || isLockedWedding10 || isLockedWedding11 || isLockedWedding12;
  const draftPrefix = isLockedWedding12
    ? "bintarti_form_w12"
    : isLockedWedding11
    ? "bintarti_form_w11"
    : isLockedWedding10
    ? "bintarti_form_w10"
    : isLockedWedding9
    ? "bintarti_form_w9"
    : "bintarti_form";

  const [activeTab, setActiveTab] = useState<FormTab>(isLockedSpecialWedding ? "Wedding" : "Khitan");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<"idle" | "success">("idle");
  const [createdInvitationId, setCreatedInvitationId] = useState<string>("");
  const [waLink, setWaLink] = useState("");
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasSavedDraft, setHasSavedDraft] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [emailConfirm, setEmailConfirm] = useState("");

  const [formData, setFormData] = useState<FormulirData>(() => {
    const init = createInitialFormData(isLockedSpecialWedding ? "Wedding" : "Khitan");
    if (isLockedWedding10) {
      return {
        ...init,
        theme: "Wedding 10",
        scheduleList: [],
        dresscodes: [
          { name: "Warm Ivory", hex: "#F2ECE4" },
          { name: "Champagne Sand", hex: "#CBB292" },
          { name: "Olive Mist", hex: "#8F9A89" },
          { name: "Deep Charcoal", hex: "#363636" },
        ],
      };
    }
    if (isLockedWedding11) {
      return {
        ...init,
        theme: "Wedding 11",
        dresscodes: [
          { name: "Sand Beige", hex: "#AD9078" },
          { name: "Pure Pearl", hex: "#FFFFFF" },
          { name: "Azure Mist", hex: "#6890B9" },
        ],
      };
    }
    if (isLockedWedding12) {
      return {
        ...init,
        theme: "Wedding 12",
        hasResepsi: false,
        dresscodes: [
          { name: "Pearl Silk", hex: "#FFF9F9" },
          { name: "Oat Linen", hex: "#F4E0CF" },
          { name: "Roasted Cedar", hex: "#8A5E47" },
          { name: "Dark Espresso", hex: "#3A2323" },
        ],
      };
    }
    return lockedTheme ? { ...init, theme: lockedTheme } : init;
  });
  const [photos, setPhotos] = useState<PhotoUploadsState>(() => createInitialPhotos());
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [musicCatalog, setMusicCatalog] = useState<MusicCatalogEntry[]>([]);

  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const formCardRef = useRef<HTMLDivElement | null>(null);

  const showToast = useCallback((message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  // 1. Load music catalog from API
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

  // 2. Load saved draft or URL ?theme= param on mount
  useEffect(() => {
    try {
      const savedTab = localStorage.getItem(`${draftPrefix}_active_tab`) as FormTab | null;
      const savedData = localStorage.getItem(`${draftPrefix}_data`);
      const savedStep = localStorage.getItem(`${draftPrefix}_step`);

      if (savedData) {
        setHasSavedDraft(true);
      }

      const validTabs: FormTab[] = ["Khitan", "Aqiqah", "Wedding", "Birthday", "Custom"];

      let restoredData: Partial<FormulirData> | null = null;
      if (savedData) {
        const parsed = JSON.parse(savedData);
        if (parsed && typeof parsed === "object") {
          if (!Array.isArray(parsed.scheduleList)) {
            if (typeof parsed.schedule === "string" && parsed.schedule.trim()) {
              parsed.scheduleList = parsed.schedule.split("\n").map((line: string) => {
                const match =
                  line.match(/^\[(.*?)\] (.*)$/) ||
                  line.match(/^(.*?) - (.*)$/) ||
                  line.match(/^(.*?) : (.*)$/);
                if (match) return { time: match[1].trim(), description: match[2].trim() };
                return { time: "", description: line };
              });
            } else {
              parsed.scheduleList = [{ time: "", description: "" }];
            }
          }
          if (!Array.isArray(parsed.bankAccounts)) {
            parsed.bankAccounts = [
              { bankName: "", accountNumber: parsed.bankAccount || "", recipientName: "" },
              { bankName: "", accountNumber: "", recipientName: "" },
            ];
            delete parsed.bankAccount;
          }
          if (!Array.isArray(parsed.loveStoryList)) {
            parsed.loveStoryList = [];
          }
          if (!Array.isArray(parsed.dresscodes) || parsed.dresscodes.length === 0) {
            parsed.dresscodes = [
              { name: "Warm Taupe", hex: "#AD9078" },
              { name: "Ivory White", hex: "#FFFFFF" },
            ];
          }
          if (typeof parsed.hasResepsi !== "boolean") {
            parsed.hasResepsi = true;
          }
          restoredData = parsed;
        }
      }

      if (lockedTheme) {
        setActiveTab("Wedding");
        setFormData((prev) => ({
          ...prev,
          ...(restoredData || {}),
          theme: lockedTheme,
        }));
        if (savedStep) {
          const stepNum = parseInt(savedStep, 10);
          if (stepNum >= 1 && stepNum <= 4) setCurrentStep(stepNum);
        }
        setIsLoaded(true);
        return;
      }

      const urlParams = new URLSearchParams(window.location.search);
      const urlTheme = urlParams.get("theme");
      const urlTab = urlParams.get("tab") as FormTab | null;

      if (urlTheme) {
        const lower = urlTheme.toLowerCase();
        const detectedTab: FormTab = lower.includes("wedding")
          ? "Wedding"
          : lower.includes("khitan")
          ? "Khitan"
          : lower.includes("aqiqah")
          ? "Aqiqah"
          : lower.includes("birthday")
          ? "Birthday"
          : urlTab && validTabs.includes(urlTab)
          ? urlTab
          : "Khitan";

        setActiveTab(detectedTab);
        setFormData((prev) => ({
          ...prev,
          ...(restoredData || {}),
          theme: urlTheme,
        }));
        setCurrentStep(1);
        setIsLoaded(true);
        return;
      }

      if (urlTab && validTabs.includes(urlTab)) {
        setActiveTab(urlTab);
        const defaultThemeForTab = getDefaultThemeForTab(urlTab);
        const tabKeyword = urlTab.toLowerCase();
        setFormData((prev) => ({
          ...prev,
          ...(restoredData || {}),
          theme:
            restoredData?.theme && restoredData.theme.toLowerCase().includes(tabKeyword)
              ? restoredData.theme
              : defaultThemeForTab || prev.theme,
        }));
        setCurrentStep(1);
        setIsLoaded(true);
        return;
      }

      if (savedTab && validTabs.includes(savedTab)) {
        setActiveTab(savedTab);
      }

      if (restoredData) {
        setFormData((prev) => ({ ...prev, ...restoredData }));
      }

      if (savedStep) {
        const stepNum = parseInt(savedStep, 10);
        if (stepNum >= 1 && stepNum <= 4) setCurrentStep(stepNum);
      }
    } catch (e) {
      console.error("Failed to load form cache:", e);
    } finally {
      setIsLoaded(true);
    }
  }, [draftPrefix, lockedTheme]);

  // 3. Ensure a valid default music is selected for the active tab once musicCatalog loads
  useEffect(() => {
    if (!isLoaded || musicCatalog.length === 0 || activeTab === "Custom") return;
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

  // 4. Persist form progress to localStorage
  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem(`${draftPrefix}_active_tab`, activeTab);
      localStorage.setItem(`${draftPrefix}_data`, JSON.stringify(formData));
      localStorage.setItem(`${draftPrefix}_step`, currentStep.toString());
      setHasSavedDraft(true);
    } catch (e) {
      console.error("Failed to save form cache:", e);
    }
  }, [activeTab, formData, currentStep, isLoaded, draftPrefix]);

  const scrollToFormTop = () => {
    formCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const clearDraftStorage = () => {
    try {
      localStorage.removeItem(`${draftPrefix}_active_tab`);
      localStorage.removeItem(`${draftPrefix}_data`);
      localStorage.removeItem(`${draftPrefix}_step`);
      setHasSavedDraft(false);
    } catch {
      // ignore
    }
  };

  const handleTabChange = (tab: FormTab) => {
    if (lockedTheme) return;
    setActiveTab(tab);
    setSubmitStatus("idle");
    if (tab !== "Custom") {
      setFormData((prev) => ({
        ...prev,
        theme: getDefaultThemeForTab(tab),
        music: getDefaultMusicUrl(tab, musicCatalog),
        customMusic: "",
        birthdayAge: tab === "Birthday" ? prev.birthdayAge : "",
      }));
    }
    setCurrentStep(1);
    setErrors({});
  };

  const buildFreshFormData = (tab: FormTab, musicUrl = "") => {
    const fresh = createInitialFormData(tab, musicUrl);
    if (isLockedWedding10) {
      return {
        ...fresh,
        theme: "Wedding 10",
        scheduleList: [],
        dresscodes: [
          { name: "Warm Ivory", hex: "#F2ECE4" },
          { name: "Champagne Sand", hex: "#CBB292" },
          { name: "Olive Mist", hex: "#8F9A89" },
          { name: "Deep Charcoal", hex: "#363636" },
        ],
      };
    }
    if (isLockedWedding11) {
      return {
        ...fresh,
        theme: "Wedding 11",
        dresscodes: [
          { name: "Sand Beige", hex: "#AD9078" },
          { name: "Pure Pearl", hex: "#FFFFFF" },
          { name: "Azure Mist", hex: "#6890B9" },
        ],
      };
    }
    return lockedTheme ? { ...fresh, theme: lockedTheme } : fresh;
  };

  const handleResetDraft = () => {
    if (!confirm("Hapus semua isian draf saat ini dan mulai dari awal?")) return;
    clearDraftStorage();
    setFormData(buildFreshFormData(activeTab, getDefaultMusicUrl(activeTab, musicCatalog)));
    setPhotos(createInitialPhotos());
    setErrors({});
    setCurrentStep(1);
    setSubmitStatus("idle");
    showToast("Draf formulir berhasil direset.", "success");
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
        newErrors.whatsapp = "Nomor WhatsApp wajib diisi";
      }
      if (!formData.shopeeOrder.trim()) {
        newErrors.shopeeOrder = "Nomor Pesanan / Akun Shopee wajib diisi";
      }
      if (formData.music === "Lainnya" && !formData.customMusic.trim()) {
        newErrors.customMusic = "Silakan tulis judul musik request Anda";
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

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!validateStep(1) || !validateStep(2)) return;

    if (!turnstileToken) {
      showToast("Harap tunggu verifikasi keamanan (CAPTCHA) selesai terlebih dahulu.", "error");
      return;
    }

    setIsSubmitting(true);

    const messageText = generateWhatsAppSummary(activeTab, formData, photos, musicCatalog);
    const adminWaNumber = "6285158573677";
    const waUrl = `https://wa.me/${adminWaNumber}?text=${messageText}`;
    setWaLink(waUrl);

    try {
      const res = await fetch("/api/submit-form", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          turnstileToken,
          activeTab,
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
            childOrder: formData.childOrder ? `${formData.childGender} ${formData.childOrder}` : "",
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
          emailConfirm,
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

      if (!res.ok || resData.error) {
        console.error("Form submission API error:", resData.error || res.status);
        showToast(
          `Gagal menyimpan data (${resData.error || "Error " + res.status}). Silakan coba kirim ulang atau hubungi admin.`,
          "error"
        );
        setTurnstileToken("");
        setIsSubmitting(false);
        return;
      }

      clearDraftStorage();
      setCreatedInvitationId(resData?.invitation?.id || "");
      setSubmitStatus("success");
      setIsSubmitting(false);
      window.open(waUrl, "_blank");
    } catch (err) {
      console.error("Form submit error:", err);
      showToast(
        "Koneksi terganggu saat mengirim formulir. Data Anda tetap aman — silakan coba kirim ulang.",
        "error"
      );
      setTurnstileToken("");
      setIsSubmitting(false);
    }
  };

  const stepLabels = [
    "Kontak & Musik",
    activeTab === "Wedding" ? "Data Mempelai" : "Data Acara",
    activeTab === "Wedding" ? "Cerita & Foto" : "Tambahan & Foto",
    "Amplop & Kirim",
  ];

  return (
    <div className="synthai-landing min-h-screen bg-[#F9FAFB] text-[#1F2937] antialiased flex flex-col selection:bg-[#6F65E8] selection:text-white">
      {/* Same DM Sans + Plus Jakarta Sans font family as Landing Page & Admin */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300..800;1,9..40,300..700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
      />

      {/* Non-blocking Toast */}
      {toast && (
        <div className="fixed top-20 right-4 left-4 sm:left-auto z-[70] flex justify-center sm:justify-end pointer-events-none">
          <div
            className={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-xs font-medium max-w-md ${
              toast.type === "error"
                ? "bg-red-600 text-white border-red-700"
                : "bg-[#18162B] text-white border-[#2D2A4A]"
            }`}
          >
            {toast.type === "error" ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#BDB8F4] shrink-0" />
            )}
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="ml-1 p-0.5 rounded hover:bg-white/15 cursor-pointer"
              aria-label="Tutup notifikasi"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Submitting Overlay */}
      {isSubmitting && (
        <div className="fixed inset-0 z-50 bg-[#18162B]/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white p-7 rounded-2xl shadow-2xl max-w-sm w-full text-center space-y-4 border border-gray-200">
            <div className="w-14 h-14 rounded-2xl bg-[#6F65E8] text-white flex items-center justify-center mx-auto">
              <Loader2 className="w-7 h-7 animate-spin" />
            </div>
            <div>
              <h3 className="text-base font-medium text-[#1F2937]">Mengirim Data Undangan</h3>
              <p className="text-xs text-[#6B7280] mt-1.5 leading-relaxed">
                Mohon tunggu sebentar, sistem sedang menyimpan data dan mengunggah berkas foto
                Anda...
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Floating Glass Pill Navbar — Identical to Bintarti Landing Page */}
      <header className="fixed top-3 sm:top-4 inset-x-0 z-40 px-3 sm:px-6 pointer-events-none">
        <div className="relative pointer-events-auto max-w-6xl mx-auto h-14 sm:h-[60px] px-3 sm:px-4 rounded-2xl sm:rounded-full bg-white/85 backdrop-blur-xl border border-gray-200/85 shadow-[0_12px_32px_-12px_rgba(111,101,232,0.16)] flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0 pl-0.5">
            <div className="w-9 h-9 rounded-full overflow-hidden border border-gray-200/90 flex items-center justify-center bg-white p-0.5 shadow-2xs">
              <Image
                src="/logo.png"
                alt="Logo Bintarti"
                width={36}
                height={36}
                className="w-full h-full object-contain"
                priority
              />
            </div>
            <div className="flex flex-col">
              <span className="text-[15px] font-semibold tracking-tight text-[#1F2937] leading-none">
                Bintarti
              </span>
              <span className="text-[10px] text-[#6B7280] font-medium mt-0.5">
                Undangan Digital
              </span>
            </div>
          </Link>

          <nav
            aria-label="Navigasi formulir"
            className="hidden md:flex items-center gap-1 lg:gap-1.5 text-xs font-medium text-[#6B7280]"
          >
            <Link
              href="/"
              className="px-3 py-1.5 rounded-full hover:bg-[#EEECFF]/70 hover:text-[#6F65E8] transition-colors inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Beranda
            </Link>
            <Link
              href="/katalog"
              className="px-3 py-1.5 rounded-full hover:bg-[#EEECFF]/70 hover:text-[#6F65E8] transition-colors"
            >
              Katalog Tema
            </Link>
            <Link
              href="/cek-undangan"
              className="px-3 py-1.5 rounded-full hover:bg-[#EEECFF]/70 hover:text-[#6F65E8] transition-colors"
            >
              Cek Undangan
            </Link>
          </nav>

          <div className="hidden md:flex items-center gap-2 shrink-0">
            <a
              href="https://wa.me/6285158573677?text=Halo%20Admin%20Bintarti,%20saya%20butuh%20bantuan%20mengisi%20formulir"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-full bg-[#6F65E8] hover:bg-[#5E54D8] text-white font-medium text-xs shadow-xs inline-flex items-center gap-1.5 transition-colors"
            >
              <Phone className="w-3.5 h-3.5" /> Bantuan Admin
            </a>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-xl border border-gray-200/90 bg-white/80 text-[#1F2937] hover:bg-[#EEECFF]/60 cursor-pointer"
            aria-label="Toggle menu navigasi"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden pointer-events-auto max-w-6xl mx-auto mt-2 rounded-2xl bg-white/95 backdrop-blur-xl border border-gray-200/90 px-4 py-4 space-y-1.5 shadow-xl">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 py-2.5 px-3 rounded-xl text-sm font-medium text-[#1F2937] hover:bg-[#EEECFF]/60 hover:text-[#6F65E8]"
            >
              <ArrowLeft className="w-4 h-4" /> Kembali ke Beranda
            </Link>
            <Link
              href="/katalog"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-3 rounded-xl text-sm font-medium text-[#1F2937] hover:bg-[#EEECFF]/60 hover:text-[#6F65E8]"
            >
              Lihat Katalog Tema
            </Link>
            <Link
              href="/cek-undangan"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-3 rounded-xl text-sm font-medium text-[#1F2937] hover:bg-[#EEECFF]/60 hover:text-[#6F65E8]"
            >
              Cek Undangan
            </Link>
            <a
              href="https://wa.me/6285158573677?text=Halo%20Admin%20Bintarti,%20saya%20butuh%20bantuan%20mengisi%20formulir"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 w-full py-2.5 rounded-xl bg-[#6F65E8] hover:bg-[#5E54D8] text-white font-medium text-xs flex items-center justify-center gap-2"
            >
              <Phone className="w-3.5 h-3.5" /> Tanya Admin via WhatsApp
            </a>
          </div>
        )}
      </header>

      {/* SynthAI Outer Bento Frame: p-3 canvas with 12px card rhythm */}
      <div className="p-2.5 sm:p-3 space-y-3 flex-1 flex flex-col">
        <main className="flex-1 space-y-3">
          {/* 1. HERO / HEADER BENTO CARD (Pastel Iridescent Surface matching Landing Page) */}
          {isLockedSpecialWedding && lockedTheme && SPECIAL_WEDDING_HEADER[lockedTheme] ? (() => {
            const meta = SPECIAL_WEDDING_HEADER[lockedTheme];
            return (
              <section className="synthai-hero-surface rounded-xl pt-24 pb-7 sm:pt-28 sm:pb-9 px-4 sm:px-8">
                <div className="max-w-4xl mx-auto">
                  <div className="bg-white/85 backdrop-blur-md rounded-2xl border border-white p-5 sm:p-6 shadow-[0_10px_30px_-14px_rgba(23,23,23,0.08)]">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
                      <Link
                        href={meta.demoHref}
                        target="_blank"
                        className="relative w-20 h-20 sm:w-28 sm:h-28 rounded-xl overflow-hidden border border-neutral-200/80 bg-[#F5F5F5] shrink-0 group block"
                        aria-label={`Pratinjau ${meta.code}`}
                      >
                        <Image
                          src={meta.previewImage}
                          alt={`${meta.code} — ${meta.title}`}
                          fill
                          sizes="(max-width: 640px) 80px, 112px"
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                          priority
                        />
                      </Link>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center flex-wrap gap-2 text-xs font-medium uppercase tracking-[0.12em] text-[#6B7280]">
                          <span>Formulir Undangan</span>
                          <span className="text-gray-300">/</span>
                          <span className="text-[#6F65E8]">{meta.code}</span>
                          <span
                            className="inline-flex items-center -space-x-1 ml-1"
                            aria-hidden="true"
                          >
                            {meta.swatches.map((hex) => (
                              <span
                                key={hex}
                                className="w-3 h-3 rounded-full ring-2 ring-white border border-gray-200/80"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </span>
                        </div>

                        <h1 className="mt-1.5 text-2xl sm:text-4xl font-medium text-[#1F2937] leading-[1.1] tracking-[-0.03em]">
                          <span>{meta.title}</span>
                          <span className="font-normal text-[#6B7280] text-lg sm:text-2xl ml-2">
                            {meta.edition}
                          </span>
                        </h1>

                        <p className="mt-2 text-xs sm:text-sm text-[#6B7280] leading-relaxed max-w-xl">
                          {meta.summary}
                        </p>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2.5 pt-3.5 sm:pt-0 border-t sm:border-t-0 border-gray-100 shrink-0">
                        <Link
                          href={meta.demoHref}
                          target="_blank"
                          className="px-4 py-2.5 rounded-lg bg-[#6F65E8] hover:bg-[#5E54D8] text-white font-medium text-xs uppercase tracking-[0.06em] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                          Lihat Demo <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                        <Link
                          href="/katalog"
                          className="text-xs font-medium text-[#6B7280] hover:text-[#6F65E8] transition-colors whitespace-nowrap"
                        >
                          Pilih tema lain
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            );
          })() : (
            <section className="synthai-hero-surface rounded-xl pt-24 pb-8 sm:pt-28 sm:pb-10 px-4 sm:px-8">
              <div className="max-w-4xl mx-auto text-center">
                <p className="text-xs sm:text-sm font-medium uppercase tracking-[0.14em] text-[#6F65E8]">
                  Formulir Pemesanan
                </p>
                <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-medium tracking-[-0.03em] text-[#1F2937] mt-2.5 leading-[1.1]">
                  Isi Data Undangan Digital
                </h1>
                <p className="text-[#6B7280] text-sm sm:text-base max-w-xl mx-auto mt-3 leading-relaxed">
                  Pilih kategori acara dan tema yang Anda inginkan. Kolom isian menyesuaikan
                  otomatis dengan tema terpilih dan tersimpan otomatis sebagai draf.
                </p>

                {/* SynthAI Pill Category Switcher */}
                <div className="mt-6 flex justify-center">
                  <div className="inline-flex max-w-full overflow-x-auto no-scrollbar gap-1 p-1.5 rounded-full bg-white/90 backdrop-blur-md border border-[#BDB8F4]/50 shadow-xs">
                    {TAB_ITEMS.map((tab) => {
                      const isActive = activeTab === tab.id;
                      const Icon =
                        tab.id === "Khitan"
                          ? Baby
                          : tab.id === "Aqiqah"
                          ? Users
                          : tab.id === "Wedding"
                          ? Heart
                          : tab.id === "Birthday"
                          ? Cake
                          : Palette;

                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => handleTabChange(tab.id)}
                          className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full font-medium text-xs sm:text-sm whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                            isActive
                              ? "bg-[#6F65E8] text-white shadow-xs"
                              : tab.soon
                              ? "text-gray-400 hover:text-[#6F65E8]"
                              : "text-[#6B7280] hover:text-[#6F65E8]"
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{tab.label}</span>
                          {tab.soon && (
                            <span
                              className={`text-[10px] px-1.5 py-0.2 rounded-full font-medium uppercase ${
                                isActive ? "bg-white/20 text-white" : "bg-[#EEECFF] text-[#6F65E8]"
                              }`}
                            >
                              WA
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 2. FORM BODY BENTO CARD */}
          <section ref={formCardRef} className="scroll-mt-24 bg-white rounded-xl px-4 sm:px-8 py-8 sm:py-12">
            <div className="max-w-4xl mx-auto">
              {activeTab === "Custom" ? (
                <div className="bg-[#F9FAFB] rounded-2xl border border-gray-200/80 p-8 sm:p-12 text-center max-w-xl mx-auto">
                  <div className="w-14 h-14 rounded-2xl bg-[#EEECFF] text-[#6F65E8] flex items-center justify-center mx-auto mb-4">
                    <Palette className="w-6 h-6" />
                  </div>
                  <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.02em] text-[#1F2937]">
                    Pemesanan Tema Custom
                  </h2>
                  <p className="text-[#6B7280] text-sm mt-2 leading-relaxed">
                    Ingin konsep desain khusus di luar katalog? Konsultasikan langsung kebutuhan warna,
                    ilustrasi, dan susunan acara Anda dengan tim kami melalui WhatsApp.
                  </p>
                  <a
                    href="https://wa.me/6285158573677?text=Halo%20Admin%20Bintarti,%20saya%20ingin%20konsultasi%20undangan%20digital%20tema%20Custom"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-6 px-6 py-3.5 rounded-lg bg-[#6F65E8] hover:bg-[#5E54D8] text-white font-medium text-xs sm:text-sm uppercase tracking-[0.06em] inline-flex items-center gap-2 transition-colors"
                  >
                    Konsultasi via WhatsApp <ArrowUpRight className="w-4 h-4" />
                  </a>
                </div>
              ) : submitStatus === "success" ? (
                <div className="bg-[#F9FAFB] rounded-2xl border border-gray-200/80 p-7 sm:p-10 text-center max-w-xl mx-auto">
                  <div className="w-16 h-16 rounded-2xl bg-[#EEECFF] text-[#6F65E8] flex items-center justify-center mx-auto mb-5">
                    <CheckCircle2 className="w-8 h-8 text-[#6F65E8]" />
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#1F2937]">
                    Data Berhasil Dikirim!
                  </h2>
                  <p className="text-[#6B7280] text-sm mt-2 leading-relaxed">
                    Terima kasih telah mengisi formulir undangan{" "}
                    <span className="font-medium text-[#1F2937]">{activeTab}</span> (
                    {formData.theme}). Anda sedang dialihkan ke WhatsApp Admin Bintarti untuk
                    konfirmasi pesanan.
                  </p>

                  <div className="mt-6 p-5 rounded-2xl bg-[#EEECFF]/70 text-left">
                    <h3 className="text-xs font-medium text-[#6F65E8] uppercase tracking-[0.1em]">
                      Langkah Selanjutnya
                    </h3>
                    <ol className="list-decimal pl-4 mt-2.5 text-xs sm:text-sm text-[#4B5563] space-y-1.5 leading-relaxed">
                      <li>Kirim pesan ringkasan data yang otomatis terbuka di WhatsApp.</li>
                      <li>
                        Lampirkan foto atau video tambahan jika belum sempat diunggah di formulir.
                      </li>
                      <li>Admin kami akan segera memverifikasi dan memproses undangan Anda.</li>
                    </ol>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5 mt-6">
                    <a
                      href={waLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 px-5 py-3 rounded-lg bg-[#6F65E8] hover:bg-[#5E54D8] text-white font-medium text-xs uppercase tracking-[0.06em] inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <Send className="w-4 h-4" /> Buka WhatsApp Admin
                    </a>
                    <Link
                      href={
                        createdInvitationId
                          ? `/cek-undangan/${createdInvitationId}`
                          : "/cek-undangan"
                      }
                      className="px-5 py-3 rounded-lg bg-white border border-[#BDB8F4] hover:border-[#6F65E8] hover:bg-[#EEECFF]/60 text-[#1F2937] font-medium text-xs uppercase tracking-[0.06em] inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      Cek Status
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        clearDraftStorage();
                        setFormData(
                          buildFreshFormData(activeTab, getDefaultMusicUrl(activeTab, musicCatalog))
                        );
                        setPhotos(createInitialPhotos());
                        setCurrentStep(1);
                        setSubmitStatus("idle");
                        setCreatedInvitationId("");
                        setTurnstileToken("");
                      }}
                      className="px-5 py-3 rounded-lg border border-gray-200 bg-white hover:bg-[#EEECFF]/50 text-[#6B7280] hover:text-[#6F65E8] font-medium text-xs transition-colors cursor-pointer"
                    >
                      Pesanan Baru
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-gray-200/80 overflow-hidden">
                  {/* SynthAI Clickable Stepper Header */}
                  <div className="bg-[#F9FAFB] border-b border-gray-100 px-4 py-5 sm:px-8">
                    <div className="grid grid-cols-4 gap-2 max-w-2xl mx-auto">
                      {stepLabels.map((label, idx) => {
                        const stepNum = idx + 1;
                        const isCurrent = currentStep === stepNum;
                        const isDone = currentStep > stepNum;

                        return (
                          <button
                            key={stepNum}
                            type="button"
                            onClick={() => handleStepJump(stepNum)}
                            className="flex flex-col items-center text-center gap-2 group cursor-pointer"
                          >
                            <div className="flex items-center w-full">
                              <div
                                className={`h-[2px] flex-1 transition-colors ${
                                  idx === 0
                                    ? "opacity-0"
                                    : currentStep >= stepNum
                                    ? "bg-[#6F65E8]"
                                    : "bg-gray-200"
                                }`}
                              />
                              <span
                                className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-medium border transition-all shrink-0 tabular-nums ${
                                  isCurrent
                                    ? "bg-[#6F65E8] border-[#6F65E8] text-white shadow-sm scale-105"
                                    : isDone
                                    ? "bg-[#EEECFF] border-[#BDB8F4] text-[#6F65E8]"
                                    : "bg-white border-gray-200 text-gray-400 synthai-step-shadow group-hover:border-[#BDB8F4]"
                                }`}
                              >
                                {isDone ? (
                                  <CheckCircle2 className="w-4 h-4 text-[#6F65E8]" />
                                ) : (
                                  `0${stepNum}`
                                )}
                              </span>
                              <div
                                className={`h-[2px] flex-1 transition-colors ${
                                  idx === 3
                                    ? "opacity-0"
                                    : currentStep > stepNum
                                    ? "bg-[#6F65E8]"
                                    : "bg-gray-200"
                                }`}
                              />
                            </div>
                            <span
                              className={`text-[11px] sm:text-xs font-medium leading-tight ${
                                isCurrent
                                  ? "text-[#6F65E8]"
                                  : isDone
                                  ? "text-[#1F2937]"
                                  : "text-gray-400"
                              }`}
                            >
                              {label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Form Body */}
                  <form onSubmit={handleSubmit} className="p-5 sm:p-8">
                    {/* Honeypot anti-spam field */}
                    <div
                      className="absolute opacity-0 -z-10 w-0 h-0 overflow-hidden pointer-events-none"
                      aria-hidden="true"
                    >
                      <label htmlFor="confirm-email-field">Leave this field empty</label>
                      <input
                        id="confirm-email-field"
                        type="text"
                        name="email_confirm"
                        autoComplete="off"
                        value={emailConfirm}
                        onChange={(e) => setEmailConfirm(e.target.value)}
                        tabIndex={-1}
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
                        lockedTheme={lockedTheme}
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
                        onTurnstileSuccess={(token) => setTurnstileToken(token)}
                      />
                    )}

                    {/* SynthAI Step Navigation Footer */}
                    <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-6 mt-8">
                      {currentStep > 1 ? (
                        <button
                          type="button"
                          onClick={handlePrev}
                          className="px-4 sm:px-5 py-3 rounded-lg border border-[#BDB8F4] bg-white hover:border-[#6F65E8] hover:bg-[#EEECFF]/60 text-[#1F2937] font-medium text-xs uppercase tracking-[0.06em] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" /> Kembali
                        </button>
                      ) : (
                        <span className="text-xs text-[#6B7280] font-medium">
                          Langkah {currentStep} dari 4
                        </span>
                      )}

                      {currentStep < 4 ? (
                        <button
                          type="button"
                          onClick={handleNext}
                          className="px-5 sm:px-6 py-3 rounded-lg bg-[#6F65E8] hover:bg-[#5E54D8] text-white font-medium text-xs uppercase tracking-[0.06em] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          Lanjut <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSubmit()}
                          disabled={isSubmitting}
                          className="px-5 sm:px-6 py-3 rounded-lg bg-[#6F65E8] hover:bg-[#5E54D8] text-white font-medium text-xs uppercase tracking-[0.06em] inline-flex items-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          {isSubmitting ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" /> Mengirim...
                            </>
                          ) : (
                            <>
                              Kirim ke WhatsApp <Send className="w-3.5 h-3.5" />
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </form>
                </div>
              )}
            </div>
          </section>
        </main>

        {/* 3. NEOXA DARK INDIGO FOOTER FRAME (Matches Landing Page) */}
        <footer className="bg-[#18162B] rounded-[22px] px-5 sm:px-8 py-8 text-indigo-200/75">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg overflow-hidden bg-white p-0.5 flex items-center justify-center">
                <Image
                  src="/logo.png"
                  alt="Bintarti"
                  width={32}
                  height={32}
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="font-medium text-white text-sm">Bintarti Undangan Digital</span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-5 text-indigo-200/75">
              <Link href="/" className="hover:text-white transition-colors">
                Beranda
              </Link>
              <Link href="/katalog" className="hover:text-white transition-colors">
                Katalog Tema
              </Link>
              <Link href="/cek-undangan" className="hover:text-white transition-colors">
                Cek Undangan
              </Link>
            </div>

            <p className="text-indigo-200/55">
              &copy; {new Date().getFullYear()} Bintarti. All rights reserved.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
