"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import Link from "next/link";
import {
  X,
  Save,
  Loader2,
  ExternalLink,
  Users,
  Palette,
  Camera,
  Plus,
  Copy,
  Check,
  User,
  Image as ImageIcon,
  Gift,
  Settings,
  Heart,
  Calendar,
  Info,
  AlertCircle,
} from "lucide-react";
import {
  type AdminInvitation,
  type MusicCatalogItem,
  compressImage,
  getAuthHeaders,
  parseBankAccounts,
} from "./types";
import { PRIMARY_SITE_ORIGIN, rewriteUrlToOrigin } from "../../utils/storefront";

interface InvitationDetailModalProps {
  invitation: AdminInvitation;
  musicCatalog: MusicCatalogItem[];
  onClose: () => void;
  onUpdated: (updated: AdminInvitation) => void;
  onNotify: (message: string, type?: "success" | "error") => void;
  apiBasePath?: string;
  isResellerMode?: boolean;
  baseOrigin?: string;
}

type ModalSectionTab = "info" | "media" | "gift" | "system";

const WEDDING_6_BACKGROUNDS = [
  { key: "quoteBgUrl", label: "1. Background Ayat / Kutipan" },
  { key: "loveStoryBgUrl", label: "2. Background Kisah Cinta / Love Story" },
  { key: "ourStoryPhotoUrl", label: "Foto Tengah Kisah Cinta (Khusus Wedding 6)" },
  { key: "saveTheDateBgUrl", label: "3. Background Save The Date" },
  { key: "eventBgUrl", label: "4. Background Detail Acara / Event" },
  { key: "dresscodeBgUrl", label: "5. Background Panduan Pakaian / Dresscode" },
  { key: "ourMomentBgUrl", label: "6. Background Our Moment / Gallery" },
  { key: "giftBgUrl", label: "7. Background Buku Tamu / Gift" },
  { key: "rsvpBgUrl", label: "8. Background RSVP" },
  { key: "closingPhotoUrl", label: "9. Background Penutup" },
];

export default function InvitationDetailModal({
  invitation,
  musicCatalog,
  onClose,
  onUpdated,
  onNotify,
  apiBasePath = "/api/admin/invitations",
  isResellerMode = false,
  baseOrigin = PRIMARY_SITE_ORIGIN,
}: InvitationDetailModalProps) {
  const effectiveOrigin = (baseOrigin || PRIMARY_SITE_ORIGIN).replace(/\/+$/, "");
  const scannerUrl = `${effectiveOrigin}/checkin/scan?id=${invitation.id}`;
  const manageUrl = `${effectiveOrigin}/cek-undangan/${invitation.id}`;
  const invitationPublicUrl = rewriteUrlToOrigin(
    invitation.linkUndangan,
    effectiveOrigin,
    `/${invitation.id}`
  );
  const isWedding = !!invitation.type?.toLowerCase().includes("wedding");

  const [activeTab, setActiveTab] = useState<ModalSectionTab>("info");
  const [modalDetails, setModalDetails] = useState<Partial<AdminInvitation>>({});
  const [adminNote, setAdminNote] = useState(invitation.notes || "");
  const [modalExpiryDate, setModalExpiryDate] = useState(
    invitation.expiryDate ? invitation.expiryDate.split("T")[0] : ""
  );
  const activeTheme = modalDetails.theme || invitation.theme || "";
  const initializedIdRef = useRef<string | null>(null);

  const [isSavingDetails, setIsSavingDetails] = useState(false);
  const [isSavingExpiryDate, setIsSavingExpiryDate] = useState(false);
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [weddingPhotoUploadingKey, setWeddingPhotoUploadingKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Initialize form ONLY when opening a different invitation so saving expiry/note never wipes unsaved edits in other tabs
  useEffect(() => {
    if (initializedIdRef.current === invitation.id) return;
    initializedIdRef.current = invitation.id;
    setAdminNote(invitation.notes || "");
    setModalExpiryDate(invitation.expiryDate ? invitation.expiryDate.split("T")[0] : "");
    setModalDetails({
      fullName: invitation.fullName || "",
      nickname: invitation.nickname || "",
      parentsName: invitation.parentsName || "",
      childOrder: invitation.childOrder || "",
      birthdayAge: invitation.birthdayAge || "",
      eventDate: invitation.eventDate || "",
      eventTime: invitation.eventTime || "",
      eventLocation: invitation.eventLocation || "",
      theme: invitation.theme || "",
      music: invitation.music || "",
      schedule: invitation.schedule || "",
      invitedGuests: invitation.invitedGuests || "",
      bankAccount: invitation.bankAccount || "",
      giftAddress: invitation.giftAddress || "",
      mapsLink: invitation.mapsLink || "",
      videoLink: invitation.videoLink || "",
      whatsapp: invitation.whatsapp || "",
      shopeeOrder: invitation.shopeeOrder || "",
      receptionistPin: invitation.receptionistPin || "",
      isPro: !!invitation.isPro,
      childPhotoUrl: invitation.childPhotoUrl || "",
      galleryImages: invitation.galleryImages || [],
      activitiesPhotoUrl: invitation.activitiesPhotoUrl || "",
      weddingData: invitation.weddingData ? { ...invitation.weddingData } : {},
    });
  }, [invitation]);

  const handleFieldChange = (field: keyof AdminInvitation, value: any) => {
    setModalDetails((prev) => ({ ...prev, [field]: value }));
  };

  const handleWeddingDataChange = (field: string, value: any) => {
    setModalDetails((prev) => ({
      ...prev,
      weddingData: {
        ...(prev.weddingData || {}),
        [field]: value,
      },
    }));
  };

  const isDetailsDirty = useMemo(() => {
    return (
      (modalDetails.fullName ?? "") !== (invitation.fullName || "") ||
      (modalDetails.nickname ?? "") !== (invitation.nickname || "") ||
      (modalDetails.parentsName ?? "") !== (invitation.parentsName || "") ||
      (modalDetails.childOrder ?? "") !== (invitation.childOrder || "") ||
      (modalDetails.birthdayAge ?? "") !== (invitation.birthdayAge || "") ||
      (modalDetails.eventDate ?? "") !== (invitation.eventDate || "") ||
      (modalDetails.eventTime ?? "") !== (invitation.eventTime || "") ||
      (modalDetails.eventLocation ?? "") !== (invitation.eventLocation || "") ||
      (modalDetails.theme ?? "") !== (invitation.theme || "") ||
      (modalDetails.music ?? "") !== (invitation.music || "") ||
      (modalDetails.schedule ?? "") !== (invitation.schedule || "") ||
      (modalDetails.invitedGuests ?? "") !== (invitation.invitedGuests || "") ||
      (modalDetails.bankAccount ?? "") !== (invitation.bankAccount || "") ||
      (modalDetails.giftAddress ?? "") !== (invitation.giftAddress || "") ||
      (modalDetails.mapsLink ?? "") !== (invitation.mapsLink || "") ||
      (modalDetails.videoLink ?? "") !== (invitation.videoLink || "") ||
      (modalDetails.whatsapp ?? "") !== (invitation.whatsapp || "") ||
      (modalDetails.shopeeOrder ?? "") !== (invitation.shopeeOrder || "") ||
      (modalDetails.receptionistPin ?? "") !== (invitation.receptionistPin || "") ||
      !!modalDetails.isPro !== !!invitation.isPro ||
      (modalDetails.childPhotoUrl ?? "") !== (invitation.childPhotoUrl || "") ||
      JSON.stringify(modalDetails.galleryImages || []) !==
        JSON.stringify(invitation.galleryImages || []) ||
      (modalDetails.activitiesPhotoUrl ?? "") !== (invitation.activitiesPhotoUrl || "") ||
      JSON.stringify(modalDetails.weddingData || {}) !==
        JSON.stringify(invitation.weddingData || {})
    );
  }, [invitation, modalDetails]);

  const isCustomMusic = useMemo(() => {
    const val = modalDetails.music || "";
    if (!val) return false;
    if (val === "custom") return true;
    return !musicCatalog.some((m) => m.url === val);
  }, [modalDetails.music, musicCatalog]);

  const handleCopy = (text: string, key: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    onNotify(`${label} berhasil disalin.`, "success");
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleProfileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProfileLoading(true);
    try {
      const base64 = await compressImage(file);
      handleFieldChange("childPhotoUrl", base64);
    } catch (err) {
      onNotify(
        "Gagal mengompres gambar profil: " + (err instanceof Error ? err.message : String(err)),
        "error"
      );
    } finally {
      setProfileLoading(false);
      e.target.value = "";
    }
  };

  const handleActivitiesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setActivitiesLoading(true);
    try {
      const base64 = await compressImage(file);
      handleFieldChange("activitiesPhotoUrl", base64);
    } catch (err) {
      onNotify(
        "Gagal mengompres gambar kegiatan: " + (err instanceof Error ? err.message : String(err)),
        "error"
      );
    } finally {
      setActivitiesLoading(false);
      e.target.value = "";
    }
  };

  const handleWeddingPhotoUpload = async (
    key: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setWeddingPhotoUploadingKey(key);
    try {
      const base64 = await compressImage(file);
      handleWeddingDataChange(key, base64);
    } catch (err) {
      onNotify(
        "Gagal mengompres foto: " + (err instanceof Error ? err.message : String(err)),
        "error"
      );
    } finally {
      setWeddingPhotoUploadingKey(null);
      e.target.value = "";
    }
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const currentImages = Array.isArray(modalDetails.galleryImages)
      ? [...modalDetails.galleryImages]
      : [];
    if (currentImages.length + files.length > 10) {
      onNotify("Maksimal 10 foto dalam galeri.", "error");
      return;
    }

    setGalleryLoading(true);
    try {
      const compressedList: string[] = [];
      for (let i = 0; i < files.length; i++) {
        const base64 = await compressImage(files[i]);
        compressedList.push(base64);
      }
      handleFieldChange("galleryImages", [...currentImages, ...compressedList]);
    } catch (err) {
      onNotify(
        "Gagal mengompres gambar galeri: " + (err instanceof Error ? err.message : String(err)),
        "error"
      );
    } finally {
      setGalleryLoading(false);
      e.target.value = "";
    }
  };

  const handleSaveDetails = async () => {
    setIsSavingDetails(true);
    try {
      const payload: Partial<AdminInvitation> = { ...modalDetails };
      let finalNotes = adminNote;

      if (isWedding) {
        const syncedBankAccounts = parseBankAccounts(payload.bankAccount).filter(
          (b: any) =>
            String(b?.bankName || "").trim() !== "" ||
            String(b?.accountNumber || "").trim() !== "" ||
            String(b?.recipientName || "").trim() !== ""
        );
        const wd: Record<string, any> = {
          ...(payload.weddingData || {}),
          bankAccounts: syncedBankAccounts,
          giftAddress: String(payload.giftAddress || "").trim(),
        };
        payload.weddingData = wd;
        finalNotes = JSON.stringify({
          ...wd,
          adminNoteText: adminNote,
        });

        if (wd.akadDate || wd.resepsiDate) {
          payload.eventDate = wd.akadDate || wd.resepsiDate;
        }
        if (wd.akadTime || wd.resepsiTime) {
          payload.eventTime = wd.akadTime || wd.resepsiTime;
        }
        if (wd.akadLocation || wd.resepsiLocation) {
          payload.eventLocation = wd.akadLocation || wd.resepsiLocation;
        }
        if (wd.groomNickname && wd.brideNickname) {
          payload.fullName = `${wd.groomNickname} & ${wd.brideNickname}`;
        }
      }

      if (payload.music === "custom") {
        payload.music = "";
      }

      const res = await fetch(apiBasePath, {
        method: "PATCH",
        headers: await getAuthHeaders(true),
        body: JSON.stringify({
          id: invitation.id,
          ...payload,
          notes: finalNotes,
        }),
      });

      if (res.ok) {
        const resData = await res.json();
        const savedRow = resData?.invitation;

        let savedWeddingData = payload.weddingData ? { ...payload.weddingData } : undefined;
        if (isWedding && typeof savedRow?.notes === "string" && savedRow.notes.trim().startsWith("{")) {
          try {
            const parsedNotes = JSON.parse(savedRow.notes);
            if (parsedNotes && typeof parsedNotes === "object") {
              const { adminNoteText: _omit, ...restWd } = parsedNotes;
              savedWeddingData = restWd;
            }
          } catch {
            // keep local payload.weddingData
          }
        }

        const merged: AdminInvitation = {
          ...invitation,
          ...payload,
          weddingData: savedWeddingData ?? payload.weddingData ?? invitation.weddingData,
          notes: adminNote,
          childPhotoUrl:
            savedRow?.child_photo_url !== undefined
              ? savedRow.child_photo_url || ""
              : payload.childPhotoUrl ?? invitation.childPhotoUrl,
          activitiesPhotoUrl:
            savedRow?.activities_photo_url !== undefined
              ? savedRow.activities_photo_url || ""
              : payload.activitiesPhotoUrl ?? invitation.activitiesPhotoUrl,
          galleryImages:
            savedRow?.gallery_images !== undefined
              ? savedRow.gallery_images || []
              : payload.galleryImages ?? invitation.galleryImages,
          resellerUnitPrice:
            savedRow?.reseller_unit_price !== undefined
              ? Number(savedRow.reseller_unit_price)
              : invitation.resellerUnitPrice,
          resellerBillingStatus:
            savedRow?.reseller_billing_status !== undefined
              ? savedRow.reseller_billing_status
              : invitation.resellerBillingStatus,
        };

        setModalDetails((prev) => ({
          ...prev,
          fullName: merged.fullName || "",
          eventDate: merged.eventDate || "",
          eventTime: merged.eventTime || "",
          eventLocation: merged.eventLocation || "",
          music: merged.music || "",
          childPhotoUrl: merged.childPhotoUrl || "",
          activitiesPhotoUrl: merged.activitiesPhotoUrl || "",
          galleryImages: merged.galleryImages || [],
          weddingData: merged.weddingData ? { ...merged.weddingData } : {},
        }));

        onUpdated(merged);
        onNotify("Detail undangan berhasil disimpan.", "success");
      } else {
        const errData = await res.json().catch(() => ({}));
        onNotify(errData.error || "Gagal menyimpan detail undangan.", "error");
      }
    } catch (err) {
      console.error("Save details error:", err);
      onNotify("Terjadi kesalahan koneksi saat menyimpan.", "error");
    } finally {
      setIsSavingDetails(false);
    }
  };

  const handleSaveExpiryDate = async () => {
    setIsSavingExpiryDate(true);
    try {
      const updatedExpiry = modalExpiryDate ? new Date(modalExpiryDate).toISOString() : null;
      const res = await fetch(apiBasePath, {
        method: "PATCH",
        headers: await getAuthHeaders(true),
        body: JSON.stringify({
          id: invitation.id,
          expiryDate: updatedExpiry,
        }),
      });

      if (res.ok) {
        onUpdated({ ...invitation, expiryDate: updatedExpiry });
        onNotify("Masa aktif undangan berhasil disimpan.", "success");
      } else {
        onNotify("Gagal menyimpan tanggal kedaluwarsa.", "error");
      }
    } catch (err) {
      console.error("Save expiry date error:", err);
      onNotify("Terjadi kesalahan koneksi.", "error");
    } finally {
      setIsSavingExpiryDate(false);
    }
  };

  const handleSaveNote = async () => {
    setIsSavingNote(true);
    try {
      let finalNotes = adminNote;
      if (isWedding) {
        finalNotes = JSON.stringify({
          ...(invitation.weddingData || {}),
          adminNoteText: adminNote,
        });
      }

      const res = await fetch(apiBasePath, {
        method: "PATCH",
        headers: await getAuthHeaders(true),
        body: JSON.stringify({
          id: invitation.id,
          notes: finalNotes,
        }),
      });

      if (res.ok) {
        onUpdated({ ...invitation, notes: adminNote });
        onNotify("Catatan admin berhasil disimpan.", "success");
      } else {
        onNotify("Gagal menyimpan catatan.", "error");
      }
    } catch (err) {
      console.error("Save note error:", err);
      onNotify("Terjadi kesalahan koneksi.", "error");
    } finally {
      setIsSavingNote(false);
    }
  };

  const accounts = parseBankAccounts(modalDetails.bankAccount);
  const handleAccountChange = (idx: number, key: string, val: string) => {
    const newAccs = [...accounts];
    newAccs[idx] = { ...newAccs[idx], [key]: val };
    handleFieldChange("bankAccount", JSON.stringify(newAccs));
  };

  const tabs: { id: ModalSectionTab; label: string; icon: any }[] = [
    { id: "info", label: "Info & Acara", icon: User },
    { id: "media", label: "Media & Lagu", icon: ImageIcon },
    { id: "gift", label: "Kado & Order", icon: Gift },
    { id: "system", label: "Scanner & Catatan", icon: Settings },
  ];

  const inputClass =
    "w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-white text-slate-800 text-xs font-medium";
  const labelClass = "text-[11px] font-bold text-slate-500 block mb-1";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-3xl rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 flex flex-col max-h-[92dvh] sm:max-h-[88vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80 shrink-0 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                isWedding
                  ? "bg-slate-900 text-white"
                  : invitation.type === "Khitan"
                  ? "bg-blue-50 text-blue-600"
                  : invitation.type === "Aqiqah"
                  ? "bg-emerald-50 text-emerald-600"
                  : "bg-pink-50 text-pink-600"
              }`}
            >
              {isWedding ? <Heart className="w-5 h-5" /> : <Calendar className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-black text-slate-900 text-sm sm:text-base truncate">
                  {invitation.fullName}
                </h3>
                {isDetailsDirty && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold shrink-0">
                    Belum disimpan
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 font-medium truncate">
                {invitation.type} • {activeTheme || "Tanpa Tema"} •{" "}
                <span className="font-mono text-slate-400">{invitation.id}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer shrink-0"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Tabs */}
        <div className="px-4 sm:px-6 pt-3 pb-0 border-b border-slate-100 bg-white shrink-0 overflow-x-auto no-scrollbar">
          <div className="flex gap-1.5 min-w-max">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? "border-primary text-primary"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* TAB 1: INFO & ACARA */}
          {activeTab === "info" && (
            <>
              <div className="space-y-3">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  Profil Acara
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {isWedding ? (
                    <>
                      <div>
                        <label className={labelClass}>Nama Pengantin Pria</label>
                        <input
                          type="text"
                          value={modalDetails.weddingData?.groomName || ""}
                          onChange={(e) => handleWeddingDataChange("groomName", e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Panggilan Pria</label>
                        <input
                          type="text"
                          value={modalDetails.weddingData?.groomNickname || ""}
                          onChange={(e) => handleWeddingDataChange("groomNickname", e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Instagram Pria</label>
                        <input
                          type="text"
                          value={modalDetails.weddingData?.groomInstagram || ""}
                          onChange={(e) =>
                            handleWeddingDataChange("groomInstagram", e.target.value)
                          }
                          placeholder="@username"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Nama Orang Tua Pria</label>
                        <input
                          type="text"
                          value={modalDetails.weddingData?.groomParents || ""}
                          onChange={(e) => handleWeddingDataChange("groomParents", e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Nama Pengantin Wanita</label>
                        <input
                          type="text"
                          value={modalDetails.weddingData?.brideName || ""}
                          onChange={(e) => handleWeddingDataChange("brideName", e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Panggilan Wanita</label>
                        <input
                          type="text"
                          value={modalDetails.weddingData?.brideNickname || ""}
                          onChange={(e) => handleWeddingDataChange("brideNickname", e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Instagram Wanita</label>
                        <input
                          type="text"
                          value={modalDetails.weddingData?.brideInstagram || ""}
                          onChange={(e) =>
                            handleWeddingDataChange("brideInstagram", e.target.value)
                          }
                          placeholder="@username"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Nama Orang Tua Wanita</label>
                        <input
                          type="text"
                          value={modalDetails.weddingData?.brideParents || ""}
                          onChange={(e) => handleWeddingDataChange("brideParents", e.target.value)}
                          className={inputClass}
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <label className={labelClass}>Nama Lengkap Anak</label>
                        <input
                          type="text"
                          value={modalDetails.fullName || ""}
                          onChange={(e) => handleFieldChange("fullName", e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Nama Panggilan</label>
                        <input
                          type="text"
                          value={modalDetails.nickname || ""}
                          onChange={(e) => handleFieldChange("nickname", e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Nama Orang Tua</label>
                        <input
                          type="text"
                          value={modalDetails.parentsName || ""}
                          onChange={(e) => handleFieldChange("parentsName", e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      {invitation.type === "Khitan" || invitation.type === "Aqiqah" ? (
                        <div>
                          <label className={labelClass}>Anak Ke</label>
                          <input
                            type="text"
                            value={modalDetails.childOrder || ""}
                            onChange={(e) => handleFieldChange("childOrder", e.target.value)}
                            className={inputClass}
                          />
                        </div>
                      ) : (
                        <div>
                          <label className={labelClass}>Ulang Tahun Ke</label>
                          <input
                            type="text"
                            value={modalDetails.birthdayAge || ""}
                            onChange={(e) => handleFieldChange("birthdayAge", e.target.value)}
                            className={inputClass}
                          />
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 space-y-3">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  Jadwal & Lokasi
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {isWedding ? (
                    <>
                      <div className="sm:col-span-2 bg-slate-50 p-3.5 rounded-2xl border border-slate-200/70 space-y-3">
                        <p className="text-xs font-extrabold text-slate-700">
                          {activeTheme === "Wedding 3" ? "Pemberkatan" : "Akad Nikah"}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className={labelClass}>Tanggal</label>
                            <input
                              type="date"
                              value={modalDetails.weddingData?.akadDate || ""}
                              onChange={(e) => handleWeddingDataChange("akadDate", e.target.value)}
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>Waktu</label>
                            <input
                              type="text"
                              value={modalDetails.weddingData?.akadTime || ""}
                              onChange={(e) => handleWeddingDataChange("akadTime", e.target.value)}
                              placeholder="09:00 WIB"
                              className={inputClass}
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className={labelClass}>Lokasi</label>
                            <textarea
                              value={modalDetails.weddingData?.akadLocation || ""}
                              onChange={(e) =>
                                handleWeddingDataChange("akadLocation", e.target.value)
                              }
                              rows={2}
                              className={`${inputClass} resize-none`}
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className={labelClass}>Link Google Maps (Opsional)</label>
                            <input
                              type="text"
                              value={modalDetails.weddingData?.akadGmaps || ""}
                              onChange={(e) => handleWeddingDataChange("akadGmaps", e.target.value)}
                              placeholder="https://maps.app.goo.gl/..."
                              className={inputClass}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="sm:col-span-2 bg-slate-50 p-3.5 rounded-2xl border border-slate-200/70 space-y-3">
                        <p className="text-xs font-extrabold text-slate-700">Resepsi Pernikahan</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className={labelClass}>Tanggal Resepsi</label>
                            <input
                              type="date"
                              value={modalDetails.weddingData?.resepsiDate || ""}
                              onChange={(e) =>
                                handleWeddingDataChange("resepsiDate", e.target.value)
                              }
                              className={inputClass}
                            />
                          </div>
                          <div>
                            <label className={labelClass}>Waktu Resepsi</label>
                            <input
                              type="text"
                              value={modalDetails.weddingData?.resepsiTime || ""}
                              onChange={(e) =>
                                handleWeddingDataChange("resepsiTime", e.target.value)
                              }
                              placeholder="11:00 - Selesai"
                              className={inputClass}
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className={labelClass}>Lokasi Resepsi</label>
                            <textarea
                              value={modalDetails.weddingData?.resepsiLocation || ""}
                              onChange={(e) =>
                                handleWeddingDataChange("resepsiLocation", e.target.value)
                              }
                              rows={2}
                              className={`${inputClass} resize-none`}
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className={labelClass}>Link Google Maps Resepsi (Opsional)</label>
                            <input
                              type="text"
                              value={modalDetails.weddingData?.resepsiGmaps || ""}
                              onChange={(e) =>
                                handleWeddingDataChange("resepsiGmaps", e.target.value)
                              }
                              placeholder="https://maps.app.goo.gl/..."
                              className={inputClass}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Love Story */}
                      <div className="sm:col-span-2 space-y-3 pt-2">
                        <div className="flex items-center justify-between">
                          <h5 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                            Our Story
                          </h5>
                          <button
                            type="button"
                            onClick={() => {
                              const newStory = [
                                ...(modalDetails.weddingData?.loveStory || []),
                                { year: "", title: "", description: "" },
                              ];
                              handleWeddingDataChange("loveStory", newStory);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" /> Tambah Momen
                          </button>
                        </div>

                        {(Array.isArray(modalDetails.weddingData?.loveStory)
                          ? modalDetails.weddingData.loveStory
                          : []
                        ).length === 0 && (
                          <p className="text-[11px] text-slate-500 bg-slate-50 border border-dashed border-slate-200 rounded-xl px-3.5 py-2.5">
                            Kosong — bagian <strong>Our Story</strong> tidak ditampilkan di undangan.
                          </p>
                        )}

                        {(Array.isArray(modalDetails.weddingData?.loveStory)
                          ? modalDetails.weddingData.loveStory
                          : []
                        ).map((story: any, idx: number) => (
                          <div
                            key={idx}
                            className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 relative space-y-2.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-bold text-slate-600">
                                Momen #{idx + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const newStory = [...(modalDetails.weddingData?.loveStory || [])];
                                  newStory.splice(idx, 1);
                                  handleWeddingDataChange("loveStory", newStory);
                                }}
                                className="p-1 bg-red-50 text-red-500 hover:bg-red-500 hover:text-white rounded-lg transition-colors cursor-pointer"
                                title="Hapus Momen"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div>
                                <label className={labelClass}>Tahun</label>
                                <input
                                  type="text"
                                  value={story.year || ""}
                                  onChange={(e) => {
                                    const newStory = [
                                      ...(modalDetails.weddingData?.loveStory || []),
                                    ];
                                    newStory[idx] = { ...newStory[idx], year: e.target.value };
                                    handleWeddingDataChange("loveStory", newStory);
                                  }}
                                  placeholder="2021"
                                  className={inputClass}
                                />
                              </div>
                              <div>
                                <label className={labelClass}>Judul Momen</label>
                                <input
                                  type="text"
                                  value={story.title || ""}
                                  onChange={(e) => {
                                    const newStory = [
                                      ...(modalDetails.weddingData?.loveStory || []),
                                    ];
                                    newStory[idx] = { ...newStory[idx], title: e.target.value };
                                    handleWeddingDataChange("loveStory", newStory);
                                  }}
                                  placeholder="Awal Bertemu"
                                  className={inputClass}
                                />
                              </div>
                            </div>
                            <div>
                              <label className={labelClass}>Cerita Singkat</label>
                              <textarea
                                value={story.description || ""}
                                onChange={(e) => {
                                  const newStory = [...(modalDetails.weddingData?.loveStory || [])];
                                  newStory[idx] = {
                                    ...newStory[idx],
                                    description: e.target.value,
                                  };
                                  handleWeddingDataChange("loveStory", newStory);
                                }}
                                rows={2}
                                className={`${inputClass} resize-none`}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <label className={labelClass}>Tanggal Acara</label>
                        <input
                          type="date"
                          value={modalDetails.eventDate || ""}
                          onChange={(e) => handleFieldChange("eventDate", e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Waktu / Jam</label>
                        <input
                          type="time"
                          value={modalDetails.eventTime || ""}
                          onChange={(e) => handleFieldChange("eventTime", e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className={labelClass}>Lokasi Acara</label>
                        <textarea
                          value={modalDetails.eventLocation || ""}
                          onChange={(e) => handleFieldChange("eventLocation", e.target.value)}
                          rows={2}
                          className={`${inputClass} resize-none`}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Link Google Maps</label>
                        <input
                          type="text"
                          value={modalDetails.mapsLink || ""}
                          onChange={(e) => handleFieldChange("mapsLink", e.target.value)}
                          placeholder="https://maps.app.goo.gl/..."
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Link Video YouTube</label>
                        <input
                          type="text"
                          value={modalDetails.videoLink || ""}
                          onChange={(e) => handleFieldChange("videoLink", e.target.value)}
                          placeholder="https://youtube.com/watch?v=..."
                          className={inputClass}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className={labelClass}>Activities & Highlights</label>
                        <textarea
                          value={modalDetails.schedule || ""}
                          onChange={(e) => handleFieldChange("schedule", e.target.value)}
                          rows={3}
                          className={`${inputClass} resize-y`}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className={labelClass}>Turut Mengundang</label>
                        <textarea
                          value={modalDetails.invitedGuests || ""}
                          onChange={(e) => handleFieldChange("invitedGuests", e.target.value)}
                          rows={3}
                          className={`${inputClass} resize-y`}
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
            </>
          )}

          {/* TAB 2: MEDIA & LAGU */}
          {activeTab === "media" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={labelClass}>Tema Undangan</label>
                  <input
                    type="text"
                    value={modalDetails.theme || ""}
                    onChange={(e) => handleFieldChange("theme", e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="space-y-2">
                  <label className={labelClass}>Lagu Background</label>
                  <select
                    value={isCustomMusic ? "custom" : modalDetails.music || ""}
                    onChange={(e) => handleFieldChange("music", e.target.value)}
                    className={`${inputClass} cursor-pointer`}
                  >
                    {musicCatalog.map((item, idx) => {
                      let title = item.label;
                      if (item.label.includes("||")) {
                        const parts = item.label.split("||");
                        title = `[${parts[0]}] ${parts[1]}`;
                      }
                      return (
                        <option key={idx} value={item.url}>
                          {title}
                        </option>
                      );
                    })}
                  </select>
                  {isCustomMusic && (() => {
                    const rawVal = modalDetails.music === "custom" ? "" : modalDetails.music || "";
                    const trimmed = rawVal.trim();
                    const lower = trimmed.toLowerCase();
                    const isUrl =
                      lower.startsWith("http://") ||
                      lower.startsWith("https://") ||
                      lower.startsWith("/");
                    const isUnplayable =
                      trimmed.length > 0 &&
                      (!isUrl ||
                        lower.includes("youtube.com") ||
                        lower.includes("youtu.be") ||
                        lower.includes("spotify.com") ||
                        lower.includes("tiktok.com"));

                    return (
                      <div className="space-y-2">
                        <input
                          type="text"
                          placeholder="Tempel link Google Drive (publik) atau link .mp3..."
                          value={rawVal}
                          onChange={(e) => handleFieldChange("music", e.target.value)}
                          className={inputClass}
                        />
                        {isUnplayable && (
                          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3 py-2 text-[11px] leading-relaxed text-amber-900">
                            <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                            <span>
                              Isian ini berupa teks judul atau link YouTube/Spotify (tidak bisa diputar langsung). Ganti dengan link <strong>Google Drive (.mp3)</strong> agar lagu berbunyi.
                            </span>
                          </div>
                        )}
                        <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2.5 text-[11px] leading-relaxed text-slate-600 space-y-1">
                          <p className="font-bold text-slate-800 flex items-center gap-1.5">
                            <Info className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                            Cara tempel link Google Drive:
                          </p>
                          <ol className="list-decimal list-inside space-y-0.5 text-slate-600">
                            <li>Unggah file <code className="px-1 py-0.5 rounded bg-white border border-slate-200 text-slate-700 font-mono text-[10px]">.mp3</code> ke Google Drive Anda.</li>
                            <li>Klik kanan file &rarr; <strong>Bagikan (Share)</strong> &rarr; ubah akses ke <strong>&ldquo;Siapa saja yang memiliki link (Pelihat)&rdquo;</strong>.</li>
                            <li>Klik <strong>Salin link</strong>, lalu tempel di kolom atas.</li>
                          </ol>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {isWedding ? (
                <div className="space-y-4">
                  {/* Cover Photo */}
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                    <div>
                      <h5 className="font-bold text-slate-800 text-xs">
                        Foto A: Cover Sampul Depan (Lockscreen)
                        {activeTheme === "Wedding 2" ? " & Background" : ""}
                      </h5>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        1 Foto Portrait (9:16) yang tampil saat tamu pertama membuka link undangan.
                      </p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center">
                      <input
                        type="text"
                        value={modalDetails.childPhotoUrl || ""}
                        onChange={(e) => handleFieldChange("childPhotoUrl", e.target.value)}
                        placeholder="https://..."
                        className={`flex-1 ${inputClass}`}
                      />
                      <div className="flex items-center gap-2">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleProfileUpload}
                          className="hidden"
                          id="admin-wedding-cover-upload"
                          disabled={profileLoading}
                        />
                        <label
                          htmlFor="admin-wedding-cover-upload"
                          className="px-3 py-2 bg-white hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold cursor-pointer border border-slate-200 inline-flex items-center gap-1.5 shrink-0"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          {profileLoading ? "Mengompres..." : "Unggah"}
                        </label>
                        {modalDetails.childPhotoUrl && (
                          <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-slate-200 shrink-0">
                            <img
                              src={modalDetails.childPhotoUrl}
                              alt="Cover"
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => handleFieldChange("childPhotoUrl", "")}
                              className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-600 text-white rounded-full flex items-center justify-center text-[10px] cursor-pointer"
                            >
                              ×
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {!["Wedding 1", "Wedding 4", "Wedding 5", "Wedding 6", "Wedding 7"].includes(
                      activeTheme
                    ) && (
                      <div className="pt-2 border-t border-slate-200/70 space-y-1.5">
                        <label className={labelClass}>Foto Bagian Love Story</label>
                        <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
                          <input
                            type="text"
                            value={modalDetails.weddingData?.storyPhotoUrl || ""}
                            onChange={(e) => handleWeddingDataChange("storyPhotoUrl", e.target.value)}
                            placeholder="https://..."
                            className={`flex-1 ${inputClass}`}
                          />
                          <div className="flex items-center gap-2">
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleWeddingPhotoUpload("storyPhotoUrl", e)}
                              className="hidden"
                              id="admin-wedding-story-upload"
                              disabled={weddingPhotoUploadingKey === "storyPhotoUrl"}
                            />
                            <label
                              htmlFor="admin-wedding-story-upload"
                              className="px-3 py-2 bg-white hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold cursor-pointer border border-slate-200 inline-flex items-center gap-1.5 shrink-0"
                            >
                              <Camera className="w-3.5 h-3.5" />
                              {weddingPhotoUploadingKey === "storyPhotoUrl"
                                ? "Mengompres..."
                                : "Unggah"}
                            </label>
                            {modalDetails.weddingData?.storyPhotoUrl && (
                              <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-slate-200 shrink-0">
                                <img
                                  src={modalDetails.weddingData.storyPhotoUrl}
                                  alt="Love Story"
                                  className="w-full h-full object-cover"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleWeddingDataChange("storyPhotoUrl", "")}
                                  className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-600 text-white rounded-full flex items-center justify-center text-[10px] cursor-pointer"
                                >
                                  ×
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Groom & Bride Photos (hidden for Wedding 7, Wedding 9 & Wedding 11) */}
                  {activeTheme !== "Wedding 7" &&
                    activeTheme !== "Wedding 9" &&
                    activeTheme !== "Wedding 11" && (
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                      <h5 className="font-bold text-slate-800 text-xs">
                        Foto Profil Kedua Mempelai (Opsional)
                      </h5>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {[
                          { key: "groomPhotoUrl", label: "Foto Profil Pria", alt: "Mempelai Pria" },
                          { key: "bridePhotoUrl", label: "Foto Profil Wanita", alt: "Mempelai Wanita" },
                        ].map((slot) => {
                          const currentVal = modalDetails.weddingData?.[slot.key] || "";
                          const isUploading = weddingPhotoUploadingKey === slot.key;
                          const inputId = `admin-wedding-${slot.key}-upload`;
                          return (
                            <div key={slot.key} className="space-y-1.5">
                              <label className={labelClass}>{slot.label}</label>
                              <div className="flex flex-col gap-2">
                                <input
                                  type="text"
                                  value={currentVal}
                                  onChange={(e) =>
                                    handleWeddingDataChange(slot.key, e.target.value)
                                  }
                                  placeholder="https://... atau klik Unggah"
                                  className={inputClass}
                                />
                                <div className="flex items-center gap-2">
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => handleWeddingPhotoUpload(slot.key, e)}
                                    className="hidden"
                                    id={inputId}
                                    disabled={isUploading}
                                  />
                                  <label
                                    htmlFor={inputId}
                                    className="px-3 py-2 bg-white hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold cursor-pointer border border-slate-200 inline-flex items-center gap-1.5 shrink-0"
                                  >
                                    <Camera className="w-3.5 h-3.5" />
                                    {isUploading ? "Mengompres..." : "Unggah"}
                                  </label>
                                  {currentVal && (
                                    <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-slate-200 shrink-0">
                                      <img
                                        src={currentVal}
                                        alt={slot.alt}
                                        className="w-full h-full object-cover"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => handleWeddingDataChange(slot.key, "")}
                                        className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-600 text-white rounded-full flex items-center justify-center text-[10px] cursor-pointer"
                                        title={`Hapus ${slot.label}`}
                                      >
                                        ×
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Wedding 6 Extra Backgrounds */}
                  {activeTheme === "Wedding 6" && (
                    <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200 space-y-3">
                      <h5 className="font-bold text-amber-900 text-xs">
                        Pengaturan Background Tambahan (Wedding 6)
                      </h5>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {WEDDING_6_BACKGROUNDS.map((bg) => {
                          const currentVal = modalDetails.weddingData?.[bg.key] || "";
                          const isUploading = weddingPhotoUploadingKey === bg.key;
                          const inputId = `admin-wedding6-${bg.key}-upload`;
                          return (
                            <div key={bg.key} className="space-y-1.5">
                              <label className={labelClass}>{bg.label}</label>
                              <input
                                type="text"
                                value={currentVal}
                                onChange={(e) => handleWeddingDataChange(bg.key, e.target.value)}
                                placeholder="https://... atau klik Unggah"
                                className={inputClass}
                              />
                              <div className="flex items-center gap-2">
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => handleWeddingPhotoUpload(bg.key, e)}
                                  className="hidden"
                                  id={inputId}
                                  disabled={isUploading}
                                />
                                <label
                                  htmlFor={inputId}
                                  className="px-2.5 py-1.5 bg-white hover:bg-amber-100/70 text-slate-700 rounded-xl text-[11px] font-bold cursor-pointer border border-amber-200/80 inline-flex items-center gap-1.5 shrink-0"
                                >
                                  <Camera className="w-3.5 h-3.5" />
                                  {isUploading ? "Mengompres..." : "Unggah"}
                                </label>
                                {currentVal && (
                                  <div className="relative w-9 h-9 rounded-lg overflow-hidden border border-amber-200 shrink-0">
                                    <img
                                      src={currentVal}
                                      alt={bg.label}
                                      className="w-full h-full object-cover"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handleWeddingDataChange(bg.key, "")}
                                      className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-600 text-white rounded-full flex items-center justify-center text-[10px] cursor-pointer"
                                    >
                                      ×
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Wedding 9 Stage Landscape Photo (16:9) & Optional Content */}
                  {activeTheme === "Wedding 9" && (
                    <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200 space-y-3">
                      <div>
                        <h5 className="font-bold text-amber-950 text-xs">
                          Foto 2: Panggung Utama Scroll Motion (Landscape 16:9 — Wedding 9)
                        </h5>
                        <p className="text-[11px] text-amber-900/80 mt-0.5">
                          Foto horizontal lebar dengan Pria di sisi kiri dan Wanita di sisi kanan
                          untuk efek zoom & pan kiri–kanan.
                        </p>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
                        <input
                          type="text"
                          value={modalDetails.weddingData?.heroPhotoUrl || ""}
                          onChange={(e) => handleWeddingDataChange("heroPhotoUrl", e.target.value)}
                          placeholder="https://... atau klik Unggah"
                          className={`flex-1 ${inputClass}`}
                        />
                        <div className="flex items-center gap-2">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleWeddingPhotoUpload("heroPhotoUrl", e)}
                            className="hidden"
                            id="admin-wedding9-hero-upload"
                            disabled={weddingPhotoUploadingKey === "heroPhotoUrl"}
                          />
                          <label
                            htmlFor="admin-wedding9-hero-upload"
                            className="px-3 py-2 bg-white hover:bg-amber-100 text-slate-800 rounded-xl text-xs font-bold cursor-pointer border border-amber-200 inline-flex items-center gap-1.5 shrink-0"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            {weddingPhotoUploadingKey === "heroPhotoUrl"
                              ? "Mengompres..."
                              : "Unggah"}
                          </label>
                          {modalDetails.weddingData?.heroPhotoUrl && (
                            <div className="relative w-14 h-9 rounded-lg overflow-hidden border border-amber-200 shrink-0">
                              <img
                                src={modalDetails.weddingData.heroPhotoUrl}
                                alt="Panggung 16:9"
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() => handleWeddingDataChange("heroPhotoUrl", "")}
                                className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-600 text-white rounded-full flex items-center justify-center text-[10px] cursor-pointer"
                              >
                                ×
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-amber-200/70">
                        <div className="sm:col-span-2">
                          <label className={labelClass}>Link Live Streaming (Opsional)</label>
                          <input
                            type="text"
                            value={modalDetails.weddingData?.liveStreamingUrl || ""}
                            onChange={(e) =>
                              handleWeddingDataChange("liveStreamingUrl", e.target.value)
                            }
                            placeholder="Kosongkan jika tidak tampil"
                            className={inputClass}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelClass}>Ayat / Kutipan Pembuka (Opsional)</label>
                          <textarea
                            rows={2}
                            value={modalDetails.weddingData?.quote || ""}
                            onChange={(e) => handleWeddingDataChange("quote", e.target.value)}
                            placeholder="Kosongkan jika tidak tampil"
                            className={`${inputClass} resize-none`}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Sumber Kutipan Pembuka</label>
                          <input
                            type="text"
                            value={modalDetails.weddingData?.quoteSource || ""}
                            onChange={(e) => handleWeddingDataChange("quoteSource", e.target.value)}
                            placeholder="Contoh: QS. Ar-Rum: 21"
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Catatan Dresscode (Opsional)</label>
                          <input
                            type="text"
                            value={modalDetails.weddingData?.dresscodeNote || ""}
                            onChange={(e) =>
                              handleWeddingDataChange("dresscodeNote", e.target.value)
                            }
                            placeholder="Kosongkan jika tidak tampil"
                            className={inputClass}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelClass}>Kutipan Penutup (Opsional)</label>
                          <textarea
                            rows={2}
                            value={modalDetails.weddingData?.closingQuote || ""}
                            onChange={(e) => handleWeddingDataChange("closingQuote", e.target.value)}
                            placeholder="Kosongkan agar slide penutup otomatis dilewati"
                            className={`${inputClass} resize-none`}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelClass}>Sumber Kutipan Penutup</label>
                          <input
                            type="text"
                            value={modalDetails.weddingData?.closingQuoteSource || ""}
                            onChange={(e) =>
                              handleWeddingDataChange("closingQuoteSource", e.target.value)
                            }
                            placeholder="Opsional"
                            className={inputClass}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Wedding 10 Video Parallax, Accent Color & Optional Content */}
                  {activeTheme === "Wedding 10" && (
                    <div className="bg-slate-100/80 p-4 rounded-2xl border border-slate-200 space-y-3">
                      <div>
                        <h5 className="font-bold text-slate-900 text-xs">
                          Pengaturan Khusus Wedding 10 (Zen Royal Video Parallax)
                        </h5>
                        <p className="text-[11px] text-slate-600 mt-0.5">
                          Atur warna aksen, link video background (kosong = video bawaan tema, isi{" "}
                          <code className="bg-white px-1 rounded">none</code> = tanpa video), latar
                          dresscode, dan konten opsional.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className={labelClass}>Warna Aksen (Hex)</label>
                          <div className="flex items-center gap-2">
                            <input
                              type="color"
                              value={modalDetails.weddingData?.accentColor || "#B1C4CD"}
                              onChange={(e) =>
                                handleWeddingDataChange("accentColor", e.target.value)
                              }
                              className="w-10 h-10 rounded-xl border border-slate-200 bg-white p-1 cursor-pointer shrink-0"
                            />
                            <input
                              type="text"
                              value={modalDetails.weddingData?.accentColor || ""}
                              onChange={(e) =>
                                handleWeddingDataChange("accentColor", e.target.value)
                              }
                              placeholder="#B1C4CD"
                              className={inputClass}
                            />
                          </div>
                        </div>

                        <div>
                          <label className={labelClass}>Video Background URL (Opsional)</label>
                          <input
                            type="text"
                            value={modalDetails.weddingData?.bgVideoUrl || ""}
                            onChange={(e) => handleWeddingDataChange("bgVideoUrl", e.target.value)}
                            placeholder="Kosong = bawaan, atau MP4 / GDrive / none"
                            className={inputClass}
                          />
                        </div>

                        <div className="sm:col-span-2 space-y-1.5">
                          <label className={labelClass}>
                            Foto Latar Dresscode (Grayscale Parallax — Opsional)
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
                            <input
                              type="text"
                              value={modalDetails.weddingData?.dresscodeBgUrl || ""}
                              onChange={(e) =>
                                handleWeddingDataChange("dresscodeBgUrl", e.target.value)
                              }
                              placeholder="https://... atau klik Unggah"
                              className={`flex-1 ${inputClass}`}
                            />
                            <div className="flex items-center gap-2">
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleWeddingPhotoUpload("dresscodeBgUrl", e)}
                                className="hidden"
                                id="admin-wedding10-dresscode-upload"
                                disabled={weddingPhotoUploadingKey === "dresscodeBgUrl"}
                              />
                              <label
                                htmlFor="admin-wedding10-dresscode-upload"
                                className="px-3 py-2 bg-white hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold cursor-pointer border border-slate-200 inline-flex items-center gap-1.5 shrink-0"
                              >
                                <Camera className="w-3.5 h-3.5" />
                                {weddingPhotoUploadingKey === "dresscodeBgUrl"
                                  ? "Mengompres..."
                                  : "Unggah"}
                              </label>
                              {modalDetails.weddingData?.dresscodeBgUrl && (
                                <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-slate-200 shrink-0">
                                  <img
                                    src={modalDetails.weddingData.dresscodeBgUrl}
                                    alt="Dresscode BG"
                                    className="w-full h-full object-cover"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleWeddingDataChange("dresscodeBgUrl", "")}
                                    className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-600 text-white rounded-full flex items-center justify-center text-[10px] cursor-pointer"
                                  >
                                    ×
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="sm:col-span-2">
                          <label className={labelClass}>Link Live Streaming (Opsional)</label>
                          <input
                            type="text"
                            value={modalDetails.weddingData?.liveStreamingUrl || ""}
                            onChange={(e) =>
                              handleWeddingDataChange("liveStreamingUrl", e.target.value)
                            }
                            placeholder="Kosongkan jika tidak tampil"
                            className={inputClass}
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className={labelClass}>Ayat / Kutipan Pembuka (Opsional)</label>
                          <textarea
                            rows={2}
                            value={modalDetails.weddingData?.quote || ""}
                            onChange={(e) => handleWeddingDataChange("quote", e.target.value)}
                            placeholder="Kosongkan jika tidak tampil"
                            className={`${inputClass} resize-none`}
                          />
                        </div>

                        <div>
                          <label className={labelClass}>Sumber Kutipan Pembuka</label>
                          <input
                            type="text"
                            value={modalDetails.weddingData?.quoteSource || ""}
                            onChange={(e) => handleWeddingDataChange("quoteSource", e.target.value)}
                            placeholder="Contoh: QS. Ar-Rum: 21"
                            className={inputClass}
                          />
                        </div>

                        <div>
                          <label className={labelClass}>Catatan Dresscode (Opsional)</label>
                          <input
                            type="text"
                            value={modalDetails.weddingData?.dresscodeNote || ""}
                            onChange={(e) =>
                              handleWeddingDataChange("dresscodeNote", e.target.value)
                            }
                            placeholder="Kosongkan jika tidak tampil"
                            className={inputClass}
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className={labelClass}>
                            Kutipan Romantis di Bawah Galeri (Opsional)
                          </label>
                          <textarea
                            rows={2}
                            value={modalDetails.weddingData?.closingQuote || ""}
                            onChange={(e) => handleWeddingDataChange("closingQuote", e.target.value)}
                            placeholder="Kosongkan jika tidak ingin tampil di bawah galeri"
                            className={`${inputClass} resize-none`}
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className={labelClass}>Sumber Kutipan Galeri</label>
                          <input
                            type="text"
                            value={modalDetails.weddingData?.closingQuoteSource || ""}
                            onChange={(e) =>
                              handleWeddingDataChange("closingQuoteSource", e.target.value)
                            }
                            placeholder="Opsional"
                            className={inputClass}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Wedding 11 Optional Content */}
                  {activeTheme === "Wedding 11" && (
                    <div className="bg-sky-50/70 p-4 rounded-2xl border border-sky-200 space-y-3">
                      <div>
                        <h5 className="font-bold text-slate-900 text-xs">
                          Pengaturan Khusus Wedding 11 (Azure Mist Botanical Parallax)
                        </h5>
                        <p className="text-[11px] text-slate-600 mt-0.5">
                          Kosongkan kolom opsional agar slide/bagian terkait otomatis disembunyikan
                          di undangan. Foto Cover di atas otomatis menggerakkan seluruh 7 babak zoom
                          &amp; geser.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="sm:col-span-2">
                          <label className={labelClass}>Link Live Streaming (Opsional)</label>
                          <input
                            type="text"
                            value={modalDetails.weddingData?.liveStreamingUrl || ""}
                            onChange={(e) =>
                              handleWeddingDataChange("liveStreamingUrl", e.target.value)
                            }
                            placeholder="Kosongkan jika tidak tampil"
                            className={inputClass}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelClass}>Ayat / Kutipan Pembuka (Opsional)</label>
                          <textarea
                            rows={2}
                            value={modalDetails.weddingData?.quote || ""}
                            onChange={(e) => handleWeddingDataChange("quote", e.target.value)}
                            placeholder="Kosongkan agar slide ayat otomatis dilewati"
                            className={`${inputClass} resize-none`}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Sumber Kutipan Pembuka</label>
                          <input
                            type="text"
                            value={modalDetails.weddingData?.quoteSource || ""}
                            onChange={(e) => handleWeddingDataChange("quoteSource", e.target.value)}
                            placeholder="Contoh: QS. Adz-Dzariyat : 49"
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Catatan Dresscode (Opsional)</label>
                          <input
                            type="text"
                            value={modalDetails.weddingData?.dresscodeNote || ""}
                            onChange={(e) =>
                              handleWeddingDataChange("dresscodeNote", e.target.value)
                            }
                            placeholder="Kosongkan jika tidak tampil"
                            className={inputClass}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelClass}>
                            Kutipan Romantis Sebelum Save the Date (Opsional)
                          </label>
                          <textarea
                            rows={2}
                            value={modalDetails.weddingData?.closingQuote || ""}
                            onChange={(e) => handleWeddingDataChange("closingQuote", e.target.value)}
                            placeholder="Kosongkan agar slide kutipan otomatis dilewati"
                            className={`${inputClass} resize-none`}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelClass}>Sumber Kutipan Romantis</label>
                          <input
                            type="text"
                            value={modalDetails.weddingData?.closingQuoteSource || ""}
                            onChange={(e) =>
                              handleWeddingDataChange("closingQuoteSource", e.target.value)
                            }
                            placeholder="Opsional"
                            className={inputClass}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Wedding 12 Optional Content & Media */}
                  {activeTheme === "Wedding 12" && (
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                      <div>
                        <h5 className="font-bold text-slate-900 text-xs">
                          Pengaturan Khusus Wedding 12 (Velvet Mono Cinema)
                        </h5>
                        <p className="text-[11px] text-slate-600 mt-0.5">
                          Kosongkan kolom opsional agar bagian terkait tidak tampil di undangan. 5
                          foto pertama Galeri otomatis menjadi background slideshow Ken Burns.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="sm:col-span-2">
                          <label className={labelClass}>Link Live Streaming (Opsional)</label>
                          <input
                            type="text"
                            value={modalDetails.weddingData?.liveStreamingUrl || ""}
                            onChange={(e) =>
                              handleWeddingDataChange("liveStreamingUrl", e.target.value)
                            }
                            placeholder="Kosongkan jika tidak tampil"
                            className={inputClass}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelClass}>
                            Kutipan Pembuka di Bawah Monogram (Opsional)
                          </label>
                          <textarea
                            rows={2}
                            value={modalDetails.weddingData?.quote || ""}
                            onChange={(e) => handleWeddingDataChange("quote", e.target.value)}
                            placeholder="Kosongkan jika hanya ingin menampilkan monogram & nama"
                            className={`${inputClass} resize-none`}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Sumber Kutipan Pembuka</label>
                          <input
                            type="text"
                            value={modalDetails.weddingData?.quoteSource || ""}
                            onChange={(e) => handleWeddingDataChange("quoteSource", e.target.value)}
                            placeholder="Opsional"
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Catatan Dresscode (Opsional)</label>
                          <input
                            type="text"
                            value={modalDetails.weddingData?.dresscodeNote || ""}
                            onChange={(e) =>
                              handleWeddingDataChange("dresscodeNote", e.target.value)
                            }
                            placeholder="Kosongkan jika tidak tampil"
                            className={inputClass}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className={labelClass}>
                            Kutipan Tulisan Tangan di Tengah Galeri (Opsional)
                          </label>
                          <textarea
                            rows={2}
                            value={modalDetails.weddingData?.closingQuote || ""}
                            onChange={(e) => handleWeddingDataChange("closingQuote", e.target.value)}
                            placeholder="Kosongkan jika tidak menampilkan kutipan di galeri"
                            className={`${inputClass} resize-none`}
                          />
                        </div>
                        {[
                          {
                            key: "storyPhotoUrl",
                            label: "Foto Kotak Love Story (1:1 — Opsional)",
                          },
                          {
                            key: "dresscodeBgUrl",
                            label: "Foto Kartu Dresscode (9:16 — Opsional)",
                          },
                          {
                            key: "giftBgUrl",
                            label: "Foto Kotak Wedding Gift (1:1 — Opsional)",
                          },
                        ].map((slot) => {
                          const currentVal = modalDetails.weddingData?.[slot.key] || "";
                          const isUploading = weddingPhotoUploadingKey === slot.key;
                          const inputId = `admin-w12-${slot.key}-upload`;
                          return (
                            <div key={slot.key} className="sm:col-span-2 space-y-1.5">
                              <label className={labelClass}>{slot.label}</label>
                              <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
                                <input
                                  type="text"
                                  value={currentVal}
                                  onChange={(e) =>
                                    handleWeddingDataChange(slot.key, e.target.value)
                                  }
                                  placeholder="https://... atau klik Unggah"
                                  className={`flex-1 ${inputClass}`}
                                />
                                <div className="flex items-center gap-2">
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => handleWeddingPhotoUpload(slot.key, e)}
                                    className="hidden"
                                    id={inputId}
                                    disabled={isUploading}
                                  />
                                  <label
                                    htmlFor={inputId}
                                    className="px-3 py-2 bg-white hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold cursor-pointer border border-slate-200 inline-flex items-center gap-1.5 shrink-0"
                                  >
                                    <Camera className="w-3.5 h-3.5" />
                                    {isUploading ? "Mengompres..." : "Unggah"}
                                  </label>
                                  {currentVal && (
                                    <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-slate-200 shrink-0">
                                      <img
                                        src={currentVal}
                                        alt={slot.label}
                                        className="w-full h-full object-cover"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => handleWeddingDataChange(slot.key, "")}
                                        className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-600 text-white rounded-full flex items-center justify-center text-[10px] cursor-pointer"
                                        title={`Hapus ${slot.label}`}
                                      >
                                        ×
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Wedding 3, 9, 10, 11 & 12 Closing Photo */}
                  {(activeTheme === "Wedding 3" ||
                    activeTheme === "Wedding 9" ||
                    activeTheme === "Wedding 10" ||
                    activeTheme === "Wedding 11" ||
                    activeTheme === "Wedding 12") && (
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                      <label className={labelClass}>
                        {activeTheme === "Wedding 12"
                          ? "Foto 6: Latar Halaman Penutup Full-Bleed (Portrait 9:16 — Opsional)"
                          : activeTheme === "Wedding 11"
                          ? "Foto 3: Polaroid Kartu Penutup (Portrait 4:5 — Opsional)"
                          : activeTheme === "Wedding 10"
                          ? "Foto 4: Latar Halaman Penutup (Grayscale Parallax — Opsional)"
                          : activeTheme === "Wedding 9"
                          ? "Foto 4: Penutup Bingkai Oval (Portrait 3:4 — Opsional)"
                          : "Foto Halaman Penutup"}
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
                        <input
                          type="text"
                          value={modalDetails.weddingData?.closingPhotoUrl || ""}
                          onChange={(e) =>
                            handleWeddingDataChange("closingPhotoUrl", e.target.value)
                          }
                          placeholder="https://... atau klik Unggah"
                          className={`flex-1 ${inputClass}`}
                        />
                        <div className="flex items-center gap-2">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleWeddingPhotoUpload("closingPhotoUrl", e)}
                            className="hidden"
                            id="admin-wedding3-closing-upload"
                            disabled={weddingPhotoUploadingKey === "closingPhotoUrl"}
                          />
                          <label
                            htmlFor="admin-wedding3-closing-upload"
                            className="px-3 py-2 bg-white hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold cursor-pointer border border-slate-200 inline-flex items-center gap-1.5 shrink-0"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            {weddingPhotoUploadingKey === "closingPhotoUrl"
                              ? "Mengompres..."
                              : "Unggah"}
                          </label>
                          {modalDetails.weddingData?.closingPhotoUrl && (
                            <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-slate-200 shrink-0">
                              <img
                                src={modalDetails.weddingData.closingPhotoUrl}
                                alt="Penutup"
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() => handleWeddingDataChange("closingPhotoUrl", "")}
                                className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-600 text-white rounded-full flex items-center justify-center text-[10px] cursor-pointer"
                              >
                                ×
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* YouTube Prewedding */}
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                    <label className={labelClass}>Video Prewedding YouTube (Opsional)</label>
                    <input
                      type="text"
                      value={modalDetails.weddingData?.youtubeVideo || ""}
                      onChange={(e) => handleWeddingDataChange("youtubeVideo", e.target.value)}
                      placeholder="https://youtube.com/watch?v=..."
                      className={inputClass}
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Profile Photo */}
                  <div>
                    <label className={labelClass}>Foto Profil Anak (URL / Upload)</label>
                    <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center">
                      <input
                        type="text"
                        value={modalDetails.childPhotoUrl || ""}
                        onChange={(e) => handleFieldChange("childPhotoUrl", e.target.value)}
                        placeholder="https://... atau unggah berkas"
                        className={`flex-1 ${inputClass}`}
                      />
                      <div className="flex items-center gap-2">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleProfileUpload}
                          className="hidden"
                          id="admin-profile-upload"
                          disabled={profileLoading}
                        />
                        <label
                          htmlFor="admin-profile-upload"
                          className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer border border-slate-200 inline-flex items-center gap-1.5 shrink-0"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          {profileLoading ? "Mengompres..." : "Pilih Berkas"}
                        </label>
                        {modalDetails.childPhotoUrl && (
                          <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-slate-200 shrink-0">
                            <img
                              src={modalDetails.childPhotoUrl}
                              alt="Profil"
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => handleFieldChange("childPhotoUrl", "")}
                              className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-600 text-white rounded-full flex items-center justify-center text-[10px] cursor-pointer"
                            >
                              ×
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Activities Photo (used by Birthday modern themes) */}
                  {invitation.type?.toLowerCase() === "birthday" && (
                  <div>
                    <label className={labelClass}>Foto Activities & Highlights (URL / Upload)</label>
                    <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center">
                      <input
                        type="text"
                        value={modalDetails.activitiesPhotoUrl || ""}
                        onChange={(e) => handleFieldChange("activitiesPhotoUrl", e.target.value)}
                        placeholder="https://... atau unggah berkas"
                        className={`flex-1 ${inputClass}`}
                      />
                      <div className="flex items-center gap-2">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleActivitiesUpload}
                          className="hidden"
                          id="admin-activities-upload"
                          disabled={activitiesLoading}
                        />
                        <label
                          htmlFor="admin-activities-upload"
                          className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer border border-slate-200 inline-flex items-center gap-1.5 shrink-0"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          {activitiesLoading ? "Mengompres..." : "Pilih Berkas"}
                        </label>
                        {modalDetails.activitiesPhotoUrl && (
                          <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-slate-200 shrink-0">
                            <img
                              src={modalDetails.activitiesPhotoUrl}
                              alt="Activities"
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => handleFieldChange("activitiesPhotoUrl", "")}
                              className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-600 text-white rounded-full flex items-center justify-center text-[10px] cursor-pointer"
                            >
                              ×
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  )}
                </div>
              )}

              {/* Gallery Images (All Types) */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h5 className="font-bold text-slate-800 text-xs">
                      Galeri Foto (Maks. 10)
                      {isWedding &&
                      ["Wedding 1", "Wedding 4", "Wedding 5"].includes(activeTheme)
                        ? " & Background Slideshow"
                        : ""}
                    </h5>
                    <p className="text-[11px] text-slate-500">
                      Tempel URL (satu per baris) atau unggah langsung dari perangkat.
                    </p>
                  </div>
                  <div>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleGalleryUpload}
                      className="hidden"
                      id="admin-gallery-upload"
                      disabled={galleryLoading}
                    />
                    <label
                      htmlFor="admin-gallery-upload"
                      className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold shadow-xs cursor-pointer border border-slate-200 inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {galleryLoading ? "Mengompres..." : "Unggah Galeri"}
                    </label>
                  </div>
                </div>

                <textarea
                  value={
                    Array.isArray(modalDetails.galleryImages)
                      ? modalDetails.galleryImages.join("\n")
                      : ""
                  }
                  onChange={(e) => {
                    // Split only on newlines so base64 data URIs (which contain a comma after `;base64,`) are never corrupted
                    const lines = e.target.value
                      .split(/\r?\n/)
                      .map((s) => s.trim())
                      .filter(Boolean);
                    handleFieldChange("galleryImages", lines);
                  }}
                  placeholder={"https://image1.jpg\nhttps://image2.jpg"}
                  rows={3}
                  className={`${inputClass} font-mono text-[11px] resize-y`}
                />

                {Array.isArray(modalDetails.galleryImages) &&
                  modalDetails.galleryImages.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {modalDetails.galleryImages.map((imgUrl, i) => (
                        <div
                          key={i}
                          className="relative w-14 h-14 rounded-xl overflow-hidden border border-slate-200 bg-white shrink-0"
                        >
                          <img
                            src={imgUrl}
                            alt={`Galeri ${i + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const updated = (modalDetails.galleryImages || []).filter(
                                (_, idx) => idx !== i
                              );
                              handleFieldChange("galleryImages", updated);
                            }}
                            className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-600 text-white rounded-full flex items-center justify-center text-[10px] cursor-pointer"
                            aria-label="Hapus foto"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
              </div>
            </div>
          )}

          {/* TAB 3: KADO & TRANSAKSI */}
          {activeTab === "gift" && (
            <div className="space-y-5">
              {/* Digital Gift */}
              <div className="space-y-3">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  Rekening Amplop Digital (Maks. 2)
                </h4>
                {accounts.map((acc, index) => (
                  <div
                    key={index}
                    className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/70 space-y-2.5"
                  >
                    <span className="text-[11px] font-bold text-primary block">
                      Rekening Penerima {index + 1}
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className={labelClass}>Nama Bank / E-Wallet</label>
                        <input
                          type="text"
                          value={acc.bankName}
                          onChange={(e) => handleAccountChange(index, "bankName", e.target.value)}
                          placeholder="BCA, Mandiri, OVO..."
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>No. Rekening / HP</label>
                        <input
                          type="text"
                          value={acc.accountNumber}
                          onChange={(e) =>
                            handleAccountChange(index, "accountNumber", e.target.value)
                          }
                          placeholder="1234567890"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Nama Pemilik</label>
                        <input
                          type="text"
                          value={acc.recipientName}
                          onChange={(e) =>
                            handleAccountChange(index, "recipientName", e.target.value)
                          }
                          placeholder="a.n. Nama Penerima"
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </div>
                ))}

                {(!isWedding ||
                  activeTheme === "Wedding 6" ||
                  activeTheme === "Wedding 9" ||
                  activeTheme === "Wedding 10" ||
                  activeTheme === "Wedding 11" ||
                  activeTheme === "Wedding 12") && (
                  <div>
                    <label className={labelClass}>Alamat Pengiriman Kado Fisik (Opsional)</label>
                    <textarea
                      value={modalDetails.giftAddress || ""}
                      onChange={(e) => handleFieldChange("giftAddress", e.target.value)}
                      rows={3}
                      className={`${inputClass} resize-none`}
                    />
                  </div>
                )}
              </div>

              {/* Order Info */}
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  Data Pemesan & Paket
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 bg-slate-50 p-4 rounded-2xl border border-slate-200/70">
                  <div>
                    <label className={labelClass}>No. WhatsApp Pemesan</label>
                    <input
                      type="text"
                      value={modalDetails.whatsapp || ""}
                      onChange={(e) => handleFieldChange("whatsapp", e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>No. Pesanan Shopee</label>
                    <input
                      type="text"
                      value={modalDetails.shopeeOrder || ""}
                      onChange={(e) => handleFieldChange("shopeeOrder", e.target.value)}
                      className={inputClass}
                    />
                  </div>

                  <div className="sm:col-span-2 pt-3 border-t border-slate-200 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-bold text-slate-800 text-xs">Fitur Paket PRO</p>
                      <p className="text-[11px] text-slate-500">
                        Aktifkan untuk menampilkan QR Code & Scanner Presensi Tamu.
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={!!modalDetails.isPro}
                        onChange={(e) => handleFieldChange("isPro", e.target.checked)}
                      />
                      <div className="w-11 h-6 bg-slate-300 rounded-full peer peer-focus:ring-4 peer-focus:ring-primary/20 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary" />
                    </label>
                  </div>

                  <div>
                    <span className={labelClass}>Status Pengerjaan</span>
                    <span className="text-xs font-bold text-slate-800">{invitation.status}</span>
                  </div>
                  <div>
                    <span className={labelClass}>Waktu Masuk Database</span>
                    <span className="text-xs font-semibold text-slate-700">
                      {invitation.createdAt
                        ? new Date(invitation.createdAt).toLocaleString("id-ID")
                        : "—"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: SCANNER, MASA AKTIF & CATATAN */}
          {activeTab === "system" && (
            <div className="space-y-5">
              {/* Scanner QR */}
              <div className="space-y-3">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  Buku Tamu & Scanner QR
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 bg-slate-50 p-4 rounded-2xl border border-slate-200/70">
                  <div>
                    <label className={labelClass}>Link Scanner Penerima Tamu</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        readOnly
                        value={scannerUrl}
                        className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono text-[11px] text-slate-600 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            scannerUrl,
                            "scanner",
                            "Link scanner"
                          )
                        }
                        className="px-3 py-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-700 font-bold text-xs inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        {copiedKey === "scanner" ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        Salin
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>PIN Scanner (4 Digit)</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={modalDetails.receptionistPin || ""}
                        onChange={(e) => handleFieldChange("receptionistPin", e.target.value)}
                        className="w-28 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-white font-mono text-center font-bold text-sm text-slate-800"
                        maxLength={4}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            modalDetails.receptionistPin || "",
                            "pin",
                            "PIN scanner"
                          )
                        }
                        className="px-3 py-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-slate-700 font-bold text-xs inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        {copiedKey === "pin" ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        Salin
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Masa Aktif */}
              <div className="space-y-3">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  Masa Aktif Undangan
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end bg-slate-50 p-4 rounded-2xl border border-slate-200/70">
                  <div>
                    <label className={labelClass}>Tanggal Kedaluwarsa (Expiry Date)</label>
                    <input
                      type="date"
                      value={modalExpiryDate}
                      onChange={(e) => setModalExpiryDate(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveExpiryDate}
                    disabled={
                      isSavingExpiryDate ||
                      modalExpiryDate ===
                        (invitation.expiryDate ? invitation.expiryDate.split("T")[0] : "")
                    }
                    className="w-full sm:w-auto px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {isSavingExpiryDate ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Menyimpan...
                      </>
                    ) : (
                      <>
                        <Save className="w-3.5 h-3.5" />
                        Simpan Masa Aktif
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Catatan */}
              <div className="space-y-3">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  {isResellerMode ? "Catatan Pesanan" : "Catatan Admin"}
                </h4>
                <div className="space-y-2.5">
                  <textarea
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                    placeholder="Tambahkan catatan atau instruksi khusus untuk pesanan ini..."
                    rows={4}
                    className={`${inputClass} resize-none bg-slate-50/70`}
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleSaveNote}
                      disabled={isSavingNote || adminNote.trim() === (invitation.notes || "").trim()}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-bold text-xs rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      {isSavingNote ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Menyimpan...
                        </>
                      ) : (
                        <>
                          <Save className="w-3.5 h-3.5" />
                          Simpan Catatan
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Responsive Modal Footer */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-slate-100 bg-slate-50/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
          {/* Quick Links */}
          <div className="flex flex-wrap items-center gap-1.5">
            {!isResellerMode &&
              invitation.type?.toLowerCase() !== "wedding" && (
              <Link
                href={`/sandbox-tema/${invitation.id}?admin=true`}
                target="_blank"
                className="px-3 py-2 rounded-xl bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 text-indigo-700 font-bold text-xs transition-colors inline-flex items-center gap-1.5"
              >
                <Palette className="w-3.5 h-3.5" /> Desain Visual
              </Link>
            )}
            <a
              href={manageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs transition-colors inline-flex items-center gap-1.5"
            >
              <Users className="w-3.5 h-3.5" /> Kelola Tamu
            </a>
            {invitation.linkUndangan && (
              <a
                href={invitationPublicUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs transition-colors inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Preview
              </a>
            )}
          </div>

          {/* Primary Save & Close */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={handleSaveDetails}
              disabled={isSavingDetails}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-bold text-xs transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
            >
              {isSavingDetails ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  Simpan Detail
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
