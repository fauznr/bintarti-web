"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { supabase } from "../../../utils/supabase";
import BrandedLoader from "../../../components/BrandedLoader";
import {
  ArrowLeft,
  Phone,
  CheckCircle2,
  Clock,
  AlertCircle,
  RefreshCw,
  Copy,
  Check,
  ExternalLink,
  Menu,
  X,
  FileSearch,
  Users,
  BarChart3,
  MessageSquare,
  QrCode,
  ClipboardList,
  Calendar,
  MapPin,
  Heart,
  Download,
  Lock,
} from "lucide-react";
import {
  type InvitationResult,
  type GuestItem,
  type GuestCommentItem,
  type PortalTab,
  WHATSAPP_TEMPLATES,
  WHATSAPP_TEMPLATES_WEDDING,
  safeBtoa,
  formatFriendlyDate,
  formatFriendlyTime,
  printGuestReportPdf,
} from "../../../components/cek-undangan/types";
import GuestManagerTab from "../../../components/cek-undangan/GuestManagerTab";
import CommentsTab from "../../../components/cek-undangan/CommentsTab";
import {
  ScannerTab,
  StatsTab,
  AttendanceLogTab,
  UpgradeProModal,
} from "../../../components/cek-undangan/ScannerStatsTabs";

export default function KelolaUndangan() {
  const params = useParams();
  const invitationId = params.id as string;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [result, setResult] = useState<InvitationResult | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(true);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [activeTab, setActiveTab] = useState<PortalTab>("kelola");

  // Toast notification
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const showToast = useCallback((message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Guest & Comment states
  const [guests, setGuests] = useState<GuestItem[]>([]);
  const [isLoadingGuests, setIsLoadingGuests] = useState(true);
  const [comments, setComments] = useState<GuestCommentItem[]>([]);
  const [isLoadingComments, setIsLoadingComments] = useState(true);

  // WhatsApp Template states
  const [messageTemplate, setMessageTemplate] = useState("formal");
  const [customTemplateText, setCustomTemplateText] = useState("");
  const hasUserEditedTemplateRef = useRef(false);
  const resultSourceRef = useRef<string>("");
  const messageTemplateRef = useRef<string>("formal");

  const isExpired = result?.expiryDate ? new Date(result.expiryDate) < new Date() : false;
  const isCompleted = (result?.status || "").toLowerCase() === "selesai";
  const isWhiteLabel = Boolean(result?.branding?.isWhiteLabel);
  const brandName = result?.branding?.brandName || "Bintarti";
  const brandLogoUrl = isWhiteLabel ? result?.branding?.logoUrl || "" : "/logo.png";
  const brandFooterText =
    result?.branding?.footerText || `© ${new Date().getFullYear()} Bintarti. All rights reserved.`;
  const hideBrandFooter = Boolean(result?.branding?.hideFooter);
  const rawSupportWa = isWhiteLabel ? result?.branding?.whatsapp || "" : "6285158573677";
  const normalizedSupportWa = (() => {
    const digits = rawSupportWa.replace(/\D/g, "");
    if (!digits) return "";
    return digits.startsWith("0") ? "62" + digits.slice(1) : digits;
  })();
  const supportWaHref = normalizedSupportWa
    ? `https://wa.me/${normalizedSupportWa}?text=${encodeURIComponent(
        `Halo Admin ${brandName}, saya ingin bantuan terkait undangan saya`
      )}`
    : "";

  useEffect(() => {
    resultSourceRef.current = result?.source || "";
  }, [result?.source]);

  useEffect(() => {
    messageTemplateRef.current = messageTemplate;
  }, [messageTemplate]);

  const loadGuests = useCallback(async (slug: string, showSpinner = true) => {
    if (showSpinner) setIsLoadingGuests(true);
    try {
      const typeHint = resultSourceRef.current;
      const url =
        `/api/guests?invitationId=${encodeURIComponent(slug)}` +
        (typeHint ? `&type=${encodeURIComponent(typeHint)}` : "") +
        `&_t=${Date.now()}`;
      const res = await fetch(url, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setGuests(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error("Error loading guests:", err);
    } finally {
      if (showSpinner) setIsLoadingGuests(false);
    }
  }, []);

  const loadComments = useCallback(async (slug: string, showSpinner = true) => {
    if (showSpinner) setIsLoadingComments(true);
    try {
      const res = await fetch(
        `/api/comments?invitationId=${encodeURIComponent(slug)}&_t=${Date.now()}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = await res.json();
        setComments(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error("Error loading comments:", err);
    } finally {
      if (showSpinner) setIsLoadingComments(false);
    }
  }, []);

  const fetchDetails = useCallback(
    async (slug: string, showLoader = true) => {
      if (showLoader) setIsLoadingDetails(true);
      try {
        const searchParams = new URLSearchParams({
          type: "slug",
          query: slug,
          _t: Date.now().toString(),
        });

        // If Admin or owning Reseller is logged in on this browser, pass Bearer token so PIN displays automatically
        const headers: Record<string, string> = {};
        try {
          const {
            data: { session },
          } = await supabase.auth.getSession();
          if (session?.access_token) {
            headers.Authorization = `Bearer ${session.access_token}`;
          }
        } catch {
          // ignore unauthenticated visitor
        }

        const res = await fetch(`/api/invitations/search?${searchParams.toString()}`, {
          cache: "no-store",
          headers,
        });

        let foundResult: InvitationResult | null = null;
        if (res.ok) {
          const data = await res.json();
          if (data && data.found) {
            foundResult = data;
          }
        }

        if (foundResult) {
          resultSourceRef.current = foundResult.source || "";
          setResult((prev) => {
            const merged = {
              ...foundResult,
              // Preserve owner-verified receptionistPin from WhatsApp/Shopee login when refreshing via public slug
              receptionistPin: foundResult.receptionistPin || prev?.receptionistPin || "",
            };
            localStorage.setItem(`bintarti_active_invitation_${slug}`, JSON.stringify(merged));
            return merged;
          });
          if (!hasUserEditedTemplateRef.current) {
            const isWedding = foundResult.source?.toLowerCase().includes("wedding");
            const dict = isWedding ? WHATSAPP_TEMPLATES_WEDDING : WHATSAPP_TEMPLATES;
            setCustomTemplateText(dict[messageTemplateRef.current] || dict.formal);
          }
          loadGuests(slug, false);
        } else {
          setResult((prev) => prev || null);
        }
      } catch (err) {
        console.error("Error fetching details:", err);
        setResult((prev) => prev || null);
      } finally {
        setIsLoadingDetails(false);
      }
    },
    [loadGuests]
  );

  // Initial Load
  useEffect(() => {
    if (!invitationId) return;

    let hasCache = false;

    // Restore custom WhatsApp template if saved previously for this invitation
    const savedTemplate = localStorage.getItem(`bintarti_wa_template_${invitationId}`);
    if (savedTemplate) {
      setCustomTemplateText(savedTemplate);
      hasUserEditedTemplateRef.current = true;
    }

    let saved = localStorage.getItem(`bintarti_active_invitation_${invitationId}`);
    if (!saved) {
      saved = localStorage.getItem("bintarti_active_invitation_latest");
    }

    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const parsedId =
          parsed.id ||
          (parsed.linkTamu || parsed.linkUndangan || "").split("/").pop()?.split("#")[0];
        if (!parsedId || parsedId === invitationId) {
          resultSourceRef.current = parsed.source || "";
          setResult(parsed);
          setIsLoadingDetails(false);
          hasCache = true;
          if (!savedTemplate) {
            const isWedding = parsed.source?.toLowerCase().includes("wedding");
            const dict = isWedding ? WHATSAPP_TEMPLATES_WEDDING : WHATSAPP_TEMPLATES;
            setCustomTemplateText(dict.formal);
          }
        }
      } catch {
        // Ignore corrupt cache
      }
    }

    fetchDetails(invitationId, !hasCache);
    loadGuests(invitationId, true);
    loadComments(invitationId, true);
  }, [invitationId, fetchDetails, loadGuests, loadComments]);

  // Background polling (pauses automatically when browser tab is hidden)
  useEffect(() => {
    if (!invitationId) return;
    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      loadGuests(invitationId, false);
      loadComments(invitationId, false);
    }, 6000);

    return () => clearInterval(interval);
  }, [invitationId, loadGuests, loadComments]);

  const copyToClipboard = async (text: string, fieldId: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopiedField(fieldId);
    showToast("Tautan berhasil disalin.", "success");
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleTemplateChange = (val: string) => {
    setMessageTemplate(val);
    const isWedding = result?.source?.toLowerCase().includes("wedding");
    const dict = isWedding ? WHATSAPP_TEMPLATES_WEDDING : WHATSAPP_TEMPLATES;
    const templateText = dict[val] || dict.formal;
    setCustomTemplateText(templateText);
    hasUserEditedTemplateRef.current = true;
    localStorage.setItem(`bintarti_wa_template_${invitationId}`, templateText);
  };

  const handleCustomTemplateChange = (text: string) => {
    setCustomTemplateText(text);
    hasUserEditedTemplateRef.current = true;
    localStorage.setItem(`bintarti_wa_template_${invitationId}`, text);
  };

  const shareToWhatsApp = (link: string, guestName: string) => {
    const namaAcara = result?.namaAnak || "";
    const isWedding = result?.source?.toLowerCase().includes("wedding");
    const fallbackDict = isWedding ? WHATSAPP_TEMPLATES_WEDDING : WHATSAPP_TEMPLATES;
    const templateText = customTemplateText || fallbackDict.formal;

    let replaced = templateText
      .replaceAll("{{link}}", link)
      .replaceAll("{{namaAnak}}", namaAcara)
      .replaceAll("{{namaPengantin}}", namaAcara);

    if (guestName && guestName.trim()) {
      replaced = replaced.replaceAll("{{namaTamu}}", guestName.trim());
    } else {
      replaced = replaced
        .replaceAll(" *{{namaTamu}}*", "")
        .replaceAll("*{{namaTamu}}*", "")
        .replaceAll("{{namaTamu}}", "");
    }

    window.open(`https://wa.me/?text=${encodeURIComponent(replaced)}`, "_blank");
  };

  // Guest Mutations
  const handleAddSingleGuest = async (guestName: string): Promise<boolean> => {
    if (isExpired || !invitationId) return false;
    const code = safeBtoa(guestName);
    try {
      const res = await fetch("/api/guests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invitationId,
          guests: [{ name: guestName, code }],
          type: result?.source,
        }),
      });
      if (res.ok) {
        await loadGuests(invitationId, false);
        showToast(`"${guestName}" berhasil ditambahkan.`, "success");
        return true;
      } else {
        const errData = await res.json().catch(() => ({}));
        showToast(errData.error || "Gagal menambahkan tamu.", "error");
        return false;
      }
    } catch (err) {
      console.error("Error adding guest:", err);
      showToast("Terjadi kesalahan koneksi.", "error");
      return false;
    }
  };

  const handleAddBulkGuests = async (names: string[]): Promise<boolean> => {
    if (isExpired || !invitationId || names.length === 0) return false;
    const guestsPayload = names.map((name) => ({ name, code: safeBtoa(name) }));
    try {
      const res = await fetch("/api/guests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invitationId,
          guests: guestsPayload,
          type: result?.source,
        }),
      });
      if (res.ok) {
        await loadGuests(invitationId, false);
        showToast(`${names.length} tamu berhasil ditambahkan.`, "success");
        return true;
      } else {
        const errData = await res.json().catch(() => ({}));
        showToast(errData.error || "Gagal menambahkan tamu masal.", "error");
        return false;
      }
    } catch (err) {
      console.error("Error adding bulk guests:", err);
      showToast("Terjadi kesalahan koneksi.", "error");
      return false;
    }
  };

  const handleDeleteGuest = async (code: string, name: string) => {
    if (isExpired || !invitationId) return;
    if (!confirm(`Hapus "${name}" dari daftar tamu?`)) return;

    try {
      const typeHint = result?.source || "";
      const res = await fetch(
        `/api/guests?invitationId=${encodeURIComponent(invitationId)}&code=${encodeURIComponent(
          code
        )}` + (typeHint ? `&type=${encodeURIComponent(typeHint)}` : ""),
        { method: "DELETE" }
      );
      if (res.ok) {
        setGuests((prev) => prev.filter((g) => g.code !== code));
        showToast(`"${name}" dihapus dari daftar tamu.`, "success");
      } else {
        showToast("Gagal menghapus tamu.", "error");
      }
    } catch (err) {
      console.error("Error deleting guest:", err);
      showToast("Terjadi kesalahan koneksi.", "error");
    }
  };

  const handleToggleSent = async (code: string, currentSent: boolean) => {
    if (isExpired || !invitationId) return;
    try {
      const res = await fetch("/api/guests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invitationId,
          code,
          sent: !currentSent,
          type: result?.source,
        }),
      });
      if (res.ok) {
        setGuests((prev) =>
          prev.map((g) => (g.code === code ? { ...g, sent: !currentSent } : g))
        );
      } else {
        const errData = await res.json().catch(() => ({}));
        showToast(errData.error || "Gagal memperbarui status kirim.", "error");
      }
    } catch (err) {
      console.error("Error updating sent status:", err);
    }
  };

  const handleTogglePresence = async (code: string, currentPresent: boolean) => {
    if (isExpired || !invitationId) return;
    try {
      const res = await fetch("/api/guests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invitationId,
          code,
          present: !currentPresent,
          type: result?.source,
        }),
      });
      if (res.ok) {
        const data = await res.json().catch(() => null);
        setGuests((prev) =>
          prev.map((g) =>
            g.code === code
              ? {
                  ...g,
                  present: !currentPresent,
                  checkinTime:
                    data?.guest?.checkinTime !== undefined
                      ? data.guest.checkinTime
                      : !currentPresent
                      ? new Date().toISOString()
                      : null,
                }
              : g
          )
        );
      } else if (res.status === 409) {
        showToast("Tamu sudah tercatat hadir sebelumnya.", "error");
        await loadGuests(invitationId, false);
      } else {
        const errData = await res.json().catch(() => ({}));
        showToast(errData.error || "Gagal memperbarui kehadiran.", "error");
      }
    } catch (err) {
      console.error("Error updating presence status:", err);
    }
  };

  const handleToggleAllSent = async () => {
    if (isExpired || guests.length === 0 || !invitationId) return;
    const allChecked = guests.every((g) => g.sent);
    const targetSent = !allChecked;

    setGuests((prev) => prev.map((g) => ({ ...g, sent: targetSent })));

    try {
      await Promise.all(
        guests.map((g) =>
          fetch("/api/guests", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              invitationId,
              code: g.code,
              sent: targetSent,
              type: result?.source,
            }),
          })
        )
      );
      await loadGuests(invitationId, false);
      showToast(
        targetSent
          ? "Semua tamu ditandai sudah terkirim."
          : "Semua tanda terkirim dibatalkan.",
        "success"
      );
    } catch (err) {
      console.error("Error updating all sent status:", err);
      await loadGuests(invitationId, false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus ucapan ini?")) return;
    let ownerPin = (result?.receptionistPin || "").trim();
    if (!ownerPin) {
      const entered = window.prompt("Masukkan PIN Undangan (4 digit) untuk menghapus ucapan:");
      if (!entered || !entered.trim()) return;
      ownerPin = entered.trim();
    }
    try {
      const res = await fetch(
        `/api/comments?id=${encodeURIComponent(commentId)}&invitationId=${encodeURIComponent(
          invitationId
        )}`,
        {
          method: "DELETE",
          headers: { "x-owner-pin": ownerPin },
        }
      );
      if (res.ok) {
        setComments((prev) => prev.filter((c) => c.id !== commentId));
        showToast("Ucapan berhasil dihapus.", "success");
      } else {
        const data = await res.json().catch(() => ({}));
        showToast(data.error || "Gagal menghapus ucapan.", "error");
      }
    } catch (err) {
      console.error("Error deleting comment:", err);
      showToast("Gagal menghapus ucapan.", "error");
    }
  };

  const handlePinUnlocked = useCallback(
    (pin: string) => {
      const cleanPin = pin.trim();
      if (!cleanPin) return;
      setResult((prev) => {
        if (!prev) return prev;
        const updated = { ...prev, receptionistPin: cleanPin };
        try {
          localStorage.setItem(
            `bintarti_active_invitation_${invitationId}`,
            JSON.stringify(updated)
          );
        } catch {
          // ignore
        }
        return updated;
      });
      showToast("Verifikasi berhasil. PIN Petugas Scanner ditampilkan.", "success");
    },
    [invitationId, showToast]
  );

  const handlePrintPdf = () => {
    if (!result || isExpired) return;
    const res = printGuestReportPdf(result, guests);
    if (!res.ok && res.error) {
      showToast(res.error, "error");
    }
  };

  const getStatusBadge = (status: string) => {
    const s = (status || "").toLowerCase();
    if (s === "selesai") {
      return {
        cls: "bg-[#EDF4EA] text-emerald-700 border-emerald-200/80",
        icon: <CheckCircle2 className="w-3.5 h-3.5" />,
        label: "Selesai",
      };
    }
    if (s === "revisi") {
      return {
        cls: "bg-amber-50 text-amber-800 border-amber-200",
        icon: <RefreshCw className="w-3.5 h-3.5" />,
        label: "Revisi",
      };
    }
    return {
      cls: "bg-[#EBEBFC] text-[#171717] border-neutral-200",
      icon: <Clock className="w-3.5 h-3.5" />,
      label: "Diproses",
    };
  };

  const presentCount = guests.filter((g) => g.present).length;
  const navTabs: { id: PortalTab; label: string; shortLabel: string; icon: any; count?: number }[] =
    [
      { id: "kelola", label: "Kelola Tamu", shortLabel: "Tamu", icon: Users, count: guests.length },
      {
        id: "ucapan",
        label: "Ucapan & RSVP",
        shortLabel: "Ucapan",
        icon: MessageSquare,
        count: comments.length,
      },
      { id: "scanner", label: "QR Scanner", shortLabel: "Scanner", icon: QrCode },
      { id: "statistik", label: "Statistik", shortLabel: "Statistik", icon: BarChart3 },
      {
        id: "log",
        label: "Log Hadir",
        shortLabel: "Hadir",
        icon: ClipboardList,
        count: presentCount,
      },
    ];

  return (
    <div className="min-h-screen bg-[#F5F5F5] text-[#171717] flex flex-col">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-4 right-4 left-4 sm:left-auto z-[70] flex justify-center sm:justify-end pointer-events-none">
          <div
            className={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-xs font-medium max-w-md ${
              toast.type === "error"
                ? "bg-red-600 text-white border-red-700"
                : "bg-[#171717] text-white border-neutral-800"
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
              aria-label="Tutup notifikasi"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Clean Topbar matching Admin / Sandbox-Tema */}
      <header className="sticky top-0 z-40 w-full bg-[#F5F5F5]/90 backdrop-blur-md border-b border-gray-200/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-20 flex items-center justify-between gap-4">
          {isWhiteLabel ? (
            <div className="flex items-center gap-2.5">
              {brandLogoUrl && (
                <div className="w-9 h-9 rounded-xl overflow-hidden border border-neutral-200/80 flex items-center justify-center bg-white p-1">
                  <img
                    src={brandLogoUrl}
                    alt={brandName}
                    className="w-full h-full object-contain"
                  />
                </div>
              )}
              <div className="flex flex-col">
                <span className="text-base font-semibold tracking-tight text-[#171717] leading-none">
                  {brandName}
                </span>
                <span className="text-[11px] text-[#737373] font-normal mt-0.5">
                  Panel Kelola Undangan
                </span>
              </div>
            </div>
          ) : (
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl overflow-hidden border border-neutral-200/80 flex items-center justify-center bg-white p-1">
                <Image
                  src="/logo.png"
                  alt="Bintarti Logo"
                  width={36}
                  height={36}
                  className="w-full h-full object-contain"
                  priority
                />
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="text-base font-semibold tracking-tight text-[#171717] leading-none">
                    Bintarti
                  </span>
                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-[#EBEBFC] text-[#171717]">
                    Klien
                  </span>
                </div>
                <span className="text-[11px] text-[#737373] font-normal mt-0.5">
                  Panel Kelola Undangan
                </span>
              </div>
            </Link>
          )}

          {!isWhiteLabel && (
            <nav className="hidden md:flex items-center gap-1.5 text-xs font-medium text-[#525252]">
              <Link
                href="/cek-undangan"
                className="px-3.5 py-2 rounded-xl hover:bg-white hover:text-[#171717] transition-colors inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Pencarian
              </Link>
              <Link
                href="/katalog"
                className="px-3.5 py-2 rounded-xl hover:bg-white hover:text-[#171717] transition-colors"
              >
                Katalog
              </Link>
              <Link
                href="/formulir"
                className="px-3.5 py-2 rounded-xl hover:bg-white hover:text-[#171717] transition-colors"
              >
                Formulir
              </Link>
            </nav>
          )}

          {supportWaHref && (
            <div className="hidden md:flex items-center">
              <a
                href={supportWaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 h-10 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-[#171717] font-medium text-xs transition-colors inline-flex items-center gap-1.5"
              >
                <Phone className="w-3.5 h-3.5 text-emerald-600" /> Bantuan Admin
              </a>
            </div>
          )}

          {(!isWhiteLabel || supportWaHref) && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden w-10 h-10 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-[#171717] flex items-center justify-center cursor-pointer"
              aria-label="Menu navigasi"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}
        </div>

        {/* Mobile Menu Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden absolute top-16 left-0 w-full bg-white border-b border-gray-200 shadow-lg px-4 py-4 flex flex-col gap-1.5 z-50 text-sm">
            {!isWhiteLabel && (
              <>
                <Link
                  href="/cek-undangan"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 rounded-xl font-medium text-[#171717] hover:bg-[#F5F5F5] flex items-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4" /> Kembali ke Pencarian
                </Link>
                <Link
                  href="/katalog"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 rounded-xl font-medium text-[#171717] hover:bg-[#F5F5F5]"
                >
                  Katalog Tema
                </Link>
                <Link
                  href="/formulir"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 rounded-xl font-medium text-[#171717] hover:bg-[#F5F5F5]"
                >
                  Formulir Pemesanan
                </Link>
              </>
            )}
            {supportWaHref && (
              <a
                href={supportWaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 py-2.5 rounded-xl bg-[#171717] hover:bg-[#404040] text-white font-medium text-xs text-center flex items-center justify-center gap-2"
              >
                <Phone className="w-3.5 h-3.5" /> Hubungi Admin via WA
              </a>
            )}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-7 pb-24 md:pb-12">
        {/* Loading State */}
        {isLoadingDetails && (
          <div className="neoxa-card">
            <BrandedLoader fullScreen={false} label="Memuat detail undangan" />
          </div>
        )}

        {/* Not Found State */}
        {!isLoadingDetails && !result && (
          <div className="max-w-md mx-auto neoxa-card p-8 text-center flex flex-col items-center">
            <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mb-4 border border-red-100">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h2 className="text-base font-semibold text-[#171717]">Undangan Tidak Ditemukan</h2>
            <p className="text-[#737373] text-xs mt-1.5 leading-relaxed">
              Tautan tidak valid atau data undangan tidak ditemukan. Silakan lakukan pencarian ulang
              melalui halaman Cek Undangan.
            </p>
            <Link
              href="/cek-undangan"
              className="mt-5 px-5 py-2.5 rounded-xl bg-[#171717] hover:bg-[#404040] text-white font-medium text-xs inline-flex items-center gap-2 transition-colors"
            >
              <FileSearch className="w-4 h-4" /> Cari Ulang Undangan
            </Link>
          </div>
        )}

        {/* Loaded Dashboard */}
        {!isLoadingDetails && result && (
          <div className="space-y-3">
            {/* Expired Notice */}
            {isExpired && (
              <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-xl flex items-start gap-3">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600" />
                <div>
                  <p className="font-semibold text-xs sm:text-sm">
                    Masa Aktif Undangan Telah Kedaluwarsa
                  </p>
                  <p className="text-xs text-red-700 mt-0.5 leading-relaxed">
                    Berakhir pada{" "}
                    <strong>
                      {result.expiryDate
                        ? new Date(result.expiryDate).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })
                        : "—"}
                    </strong>
                    . Pengelolaan tamu, unduh laporan, scanner QR, dan pengiriman undangan
                    dinonaktifkan otomatis.
                  </p>
                </div>
              </div>
            )}

            {/* Compact Invitation Summary Header */}
            <section className="neoxa-card overflow-hidden">
              <div className="p-4 sm:p-6 space-y-4">
                {/* Title + Status + Refresh */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                        result.source?.toLowerCase().includes("wedding")
                          ? "bg-[#171717] text-white"
                          : "bg-[#EBEBFC] text-[#171717]"
                      }`}
                    >
                      {result.source?.toLowerCase().includes("wedding") ? (
                        <Heart className="w-5 h-5" />
                      ) : (
                        <Calendar className="w-5 h-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h1 className="text-base sm:text-xl font-semibold text-[#171717] tracking-tight truncate">
                          {result.namaAnak || "—"}
                        </h1>
                        {result.isPro && (
                          <span className="px-2 py-0.5 rounded-full bg-[#EBEBFC] text-[#171717] text-[10px] font-medium uppercase">
                            PRO
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#737373] mt-0.5 truncate">
                        Undangan {result.source} · Tema {result.tema || "—"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border ${
                        getStatusBadge(result.status).cls
                      }`}
                    >
                      {getStatusBadge(result.status).icon}
                      {getStatusBadge(result.status).label}
                    </span>

                    <button
                      type="button"
                      onClick={() => {
                        localStorage.removeItem(`bintarti_active_invitation_${invitationId}`);
                        localStorage.removeItem("bintarti_active_invitation_latest");
                        fetchDetails(invitationId, true);
                        loadGuests(invitationId, true);
                        loadComments(invitationId, true);
                      }}
                      className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-white border border-gray-200 text-[#525252] hover:bg-[#F5F5F5] hover:text-[#171717] transition-colors cursor-pointer inline-flex items-center gap-1.5 text-xs font-medium"
                      title="Muat ulang data terbaru"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Segarkan</span>
                    </button>
                  </div>
                </div>

                {/* Compact Event Metadata Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-3 border-t border-gray-100 text-xs">
                  <div className="flex items-center gap-2 text-[#525252] bg-[#F5F5F5] px-3 py-2.5 rounded-xl">
                    <Calendar className="w-3.5 h-3.5 text-[#737373] shrink-0" />
                    <span className="truncate font-medium">
                      {formatFriendlyDate(result.tanggalAcara)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[#525252] bg-[#F5F5F5] px-3 py-2.5 rounded-xl">
                    <Clock className="w-3.5 h-3.5 text-[#737373] shrink-0" />
                    <span className="truncate font-medium">
                      {formatFriendlyTime(result.waktuAcara)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[#525252] bg-[#F5F5F5] px-3 py-2.5 rounded-xl">
                    <MapPin className="w-3.5 h-3.5 text-[#737373] shrink-0" />
                    <span className="truncate font-medium">{result.tempatAcara || "—"}</span>
                  </div>
                </div>

                {/* Preview Link Bar or Pending Notice */}
                {isCompleted && result.linkUndangan ? (
                  <div className="pt-1 flex flex-col sm:flex-row sm:items-center gap-2">
                    <div className="flex-1 min-w-0 flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#F5F5F5] border border-gray-200/80">
                      <span className="text-[10px] font-medium text-[#737373] uppercase tracking-wider shrink-0">
                        Preview
                      </span>
                      <span className="text-xs text-[#171717] font-mono truncate">
                        {result.linkUndangan}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => copyToClipboard(result.linkUndangan, "link-preview")}
                        className={`flex-1 sm:flex-none px-3.5 py-2.5 rounded-xl border text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          copiedField === "link-preview"
                            ? "bg-[#171717] border-[#171717] text-white"
                            : "bg-white border-gray-200 text-[#171717] hover:bg-[#F5F5F5]"
                        }`}
                      >
                        {copiedField === "link-preview" ? (
                          <>
                            <Check className="w-3.5 h-3.5" /> Tersalin
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> Salin Link
                          </>
                        )}
                      </button>
                      <a
                        href={result.linkUndangan}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 sm:flex-none px-3.5 py-2.5 rounded-xl bg-[#171717] hover:bg-[#404040] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Buka Undangan
                      </a>
                    </div>
                  </div>
                ) : (
                  !isCompleted && (
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200/80 flex items-start gap-2.5 text-xs text-amber-800">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <p className="leading-relaxed">
                        Link undangan belum tersedia karena masih dalam proses pengerjaan oleh tim
                        kami. Silakan cek kembali nanti atau hubungi admin untuk informasi lebih
                        lanjut.
                      </p>
                    </div>
                  )
                )}
              </div>
            </section>

            {/* Workspace Tabs & Panels (visible once invitation is Selesai & linkTamu exists) */}
            {isCompleted && result.linkTamu && (
              <div className="space-y-3">
                {/* Desktop / Tablet Segmented Tab Bar (md+) */}
                <div className="hidden md:flex items-center justify-between gap-4 neoxa-card p-1.5">
                  <div className="flex items-center gap-1">
                    {navTabs.map((tab) => {
                      const Icon = tab.icon;
                      const active = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveTab(tab.id)}
                          className={`px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                            active
                              ? "bg-[#171717] text-white"
                              : "text-[#525252] hover:bg-[#F5F5F5] hover:text-[#171717]"
                          }`}
                        >
                          <Icon className="w-4 h-4 stroke-[1.75]" />
                          <span>{tab.label}</span>
                          {tab.count !== undefined && (
                            <span
                              className={`px-1.5 py-0.5 rounded-md text-[10px] font-medium tabular-nums ${
                                active
                                  ? "bg-white/15 text-white"
                                  : "bg-[#F5F5F5] text-[#737373]"
                              }`}
                            >
                              {tab.count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {guests.length > 0 && (
                    <button
                      type="button"
                      disabled={isExpired}
                      onClick={result.isPro ? handlePrintPdf : () => setShowUpgradeModal(true)}
                      className="px-3.5 py-2 rounded-lg border border-gray-200 bg-white hover:bg-[#F5F5F5] disabled:opacity-50 disabled:cursor-not-allowed text-[#171717] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                    >
                      {result.isPro ? (
                        <Download className="w-3.5 h-3.5" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-gray-400" />
                      )}
                      Laporan PDF
                    </button>
                  )}
                </div>

                {/* Active Tab Content */}
                {activeTab === "kelola" && (
                  <GuestManagerTab
                    result={result}
                    guests={guests}
                    isLoadingGuests={isLoadingGuests}
                    isExpired={isExpired}
                    messageTemplate={messageTemplate}
                    customTemplateText={customTemplateText}
                    onTemplateChange={handleTemplateChange}
                    onCustomTemplateChange={handleCustomTemplateChange}
                    onAddSingleGuest={handleAddSingleGuest}
                    onAddBulkGuests={handleAddBulkGuests}
                    onDeleteGuest={handleDeleteGuest}
                    onToggleSent={handleToggleSent}
                    onTogglePresence={handleTogglePresence}
                    onToggleAllSent={handleToggleAllSent}
                    onRefreshGuests={() => loadGuests(invitationId, true)}
                    onCopyLink={copyToClipboard}
                    copiedField={copiedField}
                    onShareWhatsApp={shareToWhatsApp}
                  />
                )}

                {activeTab === "ucapan" && (
                  <CommentsTab
                    comments={comments}
                    isLoading={isLoadingComments}
                    onRefresh={() => loadComments(invitationId, true)}
                    onDeleteComment={handleDeleteComment}
                  />
                )}

                {activeTab === "scanner" && (
                  <ScannerTab
                    invitationId={invitationId}
                    result={result}
                    isExpired={isExpired}
                    copiedField={copiedField}
                    onCopy={copyToClipboard}
                    onOpenUpgrade={() => setShowUpgradeModal(true)}
                    onPinUnlocked={handlePinUnlocked}
                  />
                )}

                {activeTab === "statistik" && (
                  <StatsTab
                    result={result}
                    guests={guests}
                    isExpired={isExpired}
                    onOpenUpgrade={() => setShowUpgradeModal(true)}
                    onPrintPdf={handlePrintPdf}
                  />
                )}

                {activeTab === "log" && (
                  <AttendanceLogTab
                    result={result}
                    guests={guests}
                    isExpired={isExpired}
                    onOpenUpgrade={() => setShowUpgradeModal(true)}
                    onPrintPdf={handlePrintPdf}
                  />
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Mobile Sticky Bottom Tab Bar (< md, Exact Admin / Reseller bottom nav style) */}
      {!isLoadingDetails && result && isCompleted && result.linkTamu && (
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-gray-100 px-1 pb-[env(safe-area-inset-bottom)]">
          <div className="grid grid-cols-5 h-16 items-center">
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-colors cursor-pointer relative ${
                    active ? "text-[#171717]" : "text-[#737373] hover:text-[#171717]"
                  }`}
                >
                  <div
                    className={`p-1.5 rounded-lg transition-colors ${
                      active ? "bg-[#EBEBFC]" : ""
                    }`}
                  >
                    <Icon className="w-4 h-4 stroke-[1.9]" />
                  </div>
                  <span className="text-[10px] font-medium leading-none">{tab.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Footer (desktop & non-active mobile) */}
      {!hideBrandFooter && (
        <footer className="hidden md:block bg-white border-t border-gray-200/70 py-6 mt-auto">
          <div className="max-w-6xl mx-auto px-6 flex items-center justify-between text-xs text-[#737373]">
            <div className="flex items-center gap-2">
              {brandLogoUrl && (
                <img
                  src={brandLogoUrl}
                  alt={brandName}
                  className="h-6 w-auto max-w-[100px] rounded object-contain"
                />
              )}
              <span className="font-medium text-[#171717]">{brandName} Undangan Digital</span>
            </div>
            <p>{brandFooterText}</p>
          </div>
        </footer>
      )}

      {/* Upgrade PRO Modal */}
      {showUpgradeModal && (
        <UpgradeProModal
          invitationId={invitationId}
          branding={result?.branding}
          onClose={() => setShowUpgradeModal(false)}
        />
      )}
    </div>
  );
}
