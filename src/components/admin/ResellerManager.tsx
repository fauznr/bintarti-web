"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import {
  Store,
  Plus,
  Search,
  RefreshCw,
  Loader2,
  Edit2,
  KeyRound,
  Trash2,
  X,
  Copy,
  Check,
  Send,
  ShieldOff,
  ShieldCheck,
  ReceiptText,
  Download,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  Sparkles,
  Globe,
  FileText,
} from "lucide-react";
import ResellerInvoiceModal from "../reseller/ResellerInvoiceModal";
import {
  type AdminReseller,
  compressImage,
  formatRupiah,
  getAuthHeaders,
  getWhatsAppLink,
} from "./types";
import {
  LANDING_PLANS,
  LANDING_THEMES,
  type LandingPlan,
  type LandingTheme,
  getLandingPlanBadge,
  getResellerBaseOrigin,
  isLandingExpired,
  isStorefrontLive,
  slugifyBrandName,
} from "../../utils/storefront";

interface ResellerManagerProps {
  onNotify?: (message: string, type?: "success" | "error") => void;
}

type SubTab = "accounts" | "recap";

interface RecapInvitationItem {
  id: string;
  fullName: string;
  type: string;
  theme: string;
  isPro: boolean;
  status: string;
  linkUndangan: string;
  resellerId: string;
  resellerBrandName: string;
  unitPrice: number;
  billingStatus: "paid" | "unpaid";
  billingPaidAt: string | null;
  createdAt: string;
}

interface RecapGroup {
  resellerId: string;
  brandName: string;
  ownerName: string;
  whatsapp: string;
  email: string;
  status: string;
  totalOrders: number;
  regularCount: number;
  proCount: number;
  totalAmount: number;
  paidAmount: number;
  unpaidAmount: number;
  paidCount: number;
  unpaidCount: number;
  invitations: RecapInvitationItem[];
}

interface RecapResponse {
  month: string;
  summary: {
    totalOrders: number;
    regularCount: number;
    proCount: number;
    totalAmount: number;
    paidAmount: number;
    unpaidAmount: number;
    paidCount: number;
    unpaidCount: number;
  };
  byReseller: RecapGroup[];
  items: RecapInvitationItem[];
}

function getCurrentJakartaMonth(): string {
  const nowJakarta = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return `${nowJakarta.getUTCFullYear()}-${String(nowJakarta.getUTCMonth() + 1).padStart(2, "0")}`;
}

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split("-");
  const months = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];
  const idx = parseInt(m || "1", 10) - 1;
  return `${months[idx] || m} ${y}`;
}

function generateSecurePassword(length = 10): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

const INITIAL_FORM = {
  ownerName: "",
  brandName: "",
  email: "",
  password: "",
  whatsapp: "",
  priceRegular: "25000",
  pricePro: "45000",
  logoUrl: "",
  footerText: "",
  hideBrandFooter: false,
  adminNotes: "",
  landingPlan: "standard" as LandingPlan,
  landingActive: false,
  landingExpiresAt: "",
  landingSlug: "",
  customDomain: "",
  customDomainVerified: false,
  landingTheme: "minimalist" as LandingTheme,
};

function toDateInputValue(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function addOneYearDateInput(currentDateInput: string): string {
  const base = currentDateInput ? new Date(`${currentDateInput}T00:00:00`) : new Date();
  const safeBase = isNaN(base.getTime()) ? new Date() : base;
  const now = new Date();
  const start = safeBase.getTime() > now.getTime() ? safeBase : now;
  start.setFullYear(start.getFullYear() + 1);
  return start.toISOString().slice(0, 10);
}

export default function ResellerManager({ onNotify }: ResellerManagerProps) {
  const [subTab, setSubTab] = useState<SubTab>("accounts");

  // Accounts state
  const [resellers, setResellers] = useState<AdminReseller[]>([]);
  const [isLoadingAccounts, setIsLoadingAccounts] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "suspended">("all");
  const [busyResellerId, setBusyResellerId] = useState<string | null>(null);

  // Add / Edit Modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingReseller, setEditingReseller] = useState<AdminReseller | null>(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [isSavingForm, setIsSavingForm] = useState(false);
  const [isCompressingLogo, setIsCompressingLogo] = useState(false);

  // Reset Password Modal state
  const [resetTarget, setResetTarget] = useState<AdminReseller | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState("");
  const [isResettingPw, setIsResettingPw] = useState(false);

  // Credential Handover Modal (shown right after creating account or resetting password)
  const [handoverInfo, setHandoverInfo] = useState<{
    brandName: string;
    ownerName: string;
    email: string;
    password: string;
    whatsapp: string;
    isReset?: boolean;
  } | null>(null);
  const [copiedHandover, setCopiedHandover] = useState(false);

  // Monthly Recap state
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentJakartaMonth);
  const [recapResellerFilter, setRecapResellerFilter] = useState<string>("all");
  const [recapData, setRecapData] = useState<RecapResponse | null>(null);
  const [isLoadingRecap, setIsLoadingRecap] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [updatingBillingKey, setUpdatingBillingKey] = useState<string | null>(null);
  const [invoiceResellerId, setInvoiceResellerId] = useState<string | null>(null);

  const activeInvoiceGroup = useMemo(() => {
    if (!invoiceResellerId || !recapData) return null;
    return recapData.byReseller.find((g) => g.resellerId === invoiceResellerId) || null;
  }, [invoiceResellerId, recapData]);

  const fetchResellers = useCallback(async () => {
    setIsLoadingAccounts(true);
    try {
      const res = await fetch(`/api/admin/resellers?_t=${Date.now()}`, {
        headers: await getAuthHeaders(),
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify?.(data?.error || "Gagal memuat daftar reseller.", "error");
        return;
      }
      setResellers(Array.isArray(data.resellers) ? data.resellers : []);
    } catch (err) {
      console.error("Fetch resellers error:", err);
      onNotify?.("Terjadi kesalahan koneksi saat memuat reseller.", "error");
    } finally {
      setIsLoadingAccounts(false);
    }
  }, [onNotify]);

  const fetchRecap = useCallback(
    async (monthVal: string, resellerIdVal: string) => {
      setIsLoadingRecap(true);
      try {
        const params = new URLSearchParams({ month: monthVal, _t: String(Date.now()) });
        if (resellerIdVal !== "all") {
          params.set("resellerId", resellerIdVal);
        }
        const res = await fetch(`/api/admin/resellers/recap?${params.toString()}`, {
          headers: await getAuthHeaders(),
          cache: "no-store",
        });
        const data = await res.json();
        if (!res.ok) {
          onNotify?.(data?.error || "Gagal memuat rekap bulanan.", "error");
          return;
        }
        setRecapData(data as RecapResponse);
      } catch (err) {
        console.error("Fetch recap error:", err);
        onNotify?.("Terjadi kesalahan koneksi saat memuat rekap.", "error");
      } finally {
        setIsLoadingRecap(false);
      }
    },
    [onNotify]
  );

  useEffect(() => {
    fetchResellers();
  }, [fetchResellers]);

  useEffect(() => {
    if (subTab === "recap") {
      fetchRecap(selectedMonth, recapResellerFilter);
    }
  }, [subTab, selectedMonth, recapResellerFilter, fetchRecap]);

  const accountStats = useMemo(() => {
    const total = resellers.length;
    const active = resellers.filter((r) => r.status === "active").length;
    const suspended = total - active;
    const totalUnpaidAmount = resellers.reduce(
      (acc, r) => acc + (r.stats?.unpaidAmount || 0),
      0
    );
    const totalMonthOrders = resellers.reduce((acc, r) => acc + (r.stats?.monthOrders || 0), 0);
    return { total, active, suspended, totalUnpaidAmount, totalMonthOrders };
  }, [resellers]);

  const filteredResellers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return resellers.filter((r) => {
      const matchesStatus = statusFilter === "all" || r.status === statusFilter;
      const matchesSearch =
        !q ||
        r.brandName.toLowerCase().includes(q) ||
        r.ownerName.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.whatsapp.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [resellers, searchQuery, statusFilter]);

  const openCreateModal = () => {
    setEditingReseller(null);
    setFormData({
      ...INITIAL_FORM,
      password: generateSecurePassword(10),
    });
    setShowPassword(true);
    setIsFormOpen(true);
  };

  const openEditModal = (r: AdminReseller) => {
    setEditingReseller(r);
    setFormData({
      ownerName: r.ownerName,
      brandName: r.brandName,
      email: r.email,
      password: "",
      whatsapp: r.whatsapp,
      priceRegular: String(r.priceRegular),
      pricePro: String(r.pricePro),
      logoUrl: r.logoUrl,
      footerText: r.footerText,
      hideBrandFooter: r.hideBrandFooter,
      adminNotes: r.adminNotes,
      landingPlan: r.landingPlan || "standard",
      landingActive: Boolean(r.landingActive),
      landingExpiresAt: toDateInputValue(r.landingExpiresAt),
      landingSlug: r.landingSlug || "",
      customDomain: r.customDomain || "",
      customDomainVerified: Boolean(r.customDomainVerified),
      landingTheme: r.landingTheme || "minimalist",
    });
    setShowPassword(false);
    setIsFormOpen(true);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsCompressingLogo(true);
    try {
      const base64 = await compressImage(file);
      setFormData((prev) => ({ ...prev, logoUrl: base64 }));
    } catch (err: any) {
      onNotify?.("Gagal memproses logo: " + (err?.message || String(err)), "error");
    } finally {
      setIsCompressingLogo(false);
      e.target.value = "";
    }
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.ownerName.trim() || !formData.brandName.trim()) {
      onNotify?.("Nama Pemilik dan Nama Brand wajib diisi.", "error");
      return;
    }
    if (!editingReseller) {
      if (!formData.email.trim() || !formData.email.includes("@")) {
        onNotify?.("Email login reseller wajib diisi dengan benar.", "error");
        return;
      }
      if (formData.password.length < 6) {
        onNotify?.("Kata sandi awal minimal 6 karakter.", "error");
        return;
      }
    }

    setIsSavingForm(true);
    try {
      const isEdit = Boolean(editingReseller);
      const landingFields = {
        landingPlan: formData.landingPlan,
        landingActive: formData.landingPlan === "standard" ? false : formData.landingActive,
        landingExpiresAt: formData.landingExpiresAt
          ? `${formData.landingExpiresAt}T23:59:59+07:00`
          : null,
        landingSlug: formData.landingSlug.trim().toLowerCase(),
        customDomain:
          formData.landingPlan === "landing_domain"
            ? formData.customDomain.trim().toLowerCase()
            : "",
        customDomainVerified:
          formData.landingPlan === "landing_domain" ? formData.customDomainVerified : false,
        landingTheme: formData.landingTheme,
      };
      const payload = isEdit
        ? {
            id: editingReseller!.id,
            ownerName: formData.ownerName.trim(),
            brandName: formData.brandName.trim(),
            whatsapp: formData.whatsapp.trim(),
            priceRegular: Number(formData.priceRegular || 0),
            pricePro: Number(formData.pricePro || 0),
            logoUrl: formData.logoUrl.trim(),
            footerText: formData.footerText.trim(),
            hideBrandFooter: formData.hideBrandFooter,
            adminNotes: formData.adminNotes.trim(),
            ...landingFields,
          }
        : {
            email: formData.email.trim().toLowerCase(),
            password: formData.password,
            ownerName: formData.ownerName.trim(),
            brandName: formData.brandName.trim(),
            whatsapp: formData.whatsapp.trim(),
            priceRegular: Number(formData.priceRegular || 25000),
            pricePro: Number(formData.pricePro || 45000),
            logoUrl: formData.logoUrl.trim(),
            footerText: formData.footerText.trim(),
            hideBrandFooter: formData.hideBrandFooter,
            adminNotes: formData.adminNotes.trim(),
            ...landingFields,
          };

      const res = await fetch("/api/admin/resellers", {
        method: isEdit ? "PATCH" : "POST",
        headers: await getAuthHeaders(true),
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        onNotify?.(data?.error || "Gagal menyimpan data reseller.", "error");
        return;
      }

      if (isEdit && data.reseller) {
        setResellers((prev) =>
          prev.map((item) =>
            item.id === editingReseller!.id
              ? { ...item, ...data.reseller, stats: item.stats }
              : item
          )
        );
        onNotify?.("Data reseller berhasil diperbarui.", "success");
      } else if (data.reseller) {
        setResellers((prev) => [data.reseller, ...prev]);
        onNotify?.("Akun reseller berhasil dibuat.", "success");
        setHandoverInfo({
          brandName: formData.brandName.trim(),
          ownerName: formData.ownerName.trim(),
          email: formData.email.trim().toLowerCase(),
          password: formData.password,
          whatsapp: formData.whatsapp.trim(),
          isReset: false,
        });
      }

      setIsFormOpen(false);
      setEditingReseller(null);
    } catch (err) {
      console.error("Save reseller error:", err);
      onNotify?.("Terjadi kesalahan koneksi saat menyimpan reseller.", "error");
    } finally {
      setIsSavingForm(false);
    }
  };

  const handleToggleStatus = async (r: AdminReseller) => {
    const nextStatus = r.status === "active" ? "suspended" : "active";
    const confirmMsg =
      nextStatus === "suspended"
        ? `Nonaktifkan akun reseller "${r.brandName}"? Reseller tidak akan bisa login atau membuat undangan baru, tetapi undangan klien yang sudah aktif tetap bisa dibuka.`
        : `Aktifkan kembali akun reseller "${r.brandName}"?`;

    if (!confirm(confirmMsg)) return;

    setBusyResellerId(r.id);
    try {
      const res = await fetch("/api/admin/resellers", {
        method: "PATCH",
        headers: await getAuthHeaders(true),
        body: JSON.stringify({ id: r.id, status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify?.(data?.error || "Gagal mengubah status reseller.", "error");
        return;
      }
      setResellers((prev) =>
        prev.map((item) => (item.id === r.id ? { ...item, status: nextStatus } : item))
      );
      onNotify?.(
        nextStatus === "active"
          ? `Akun ${r.brandName} kembali aktif.`
          : `Akun ${r.brandName} dinonaktifkan.`,
        "success"
      );
    } catch (err) {
      console.error(err);
      onNotify?.("Terjadi kesalahan koneksi.", "error");
    } finally {
      setBusyResellerId(null);
    }
  };

  const handleDeleteReseller = async (r: AdminReseller) => {
    if (
      !confirm(
        `Hapus akun reseller "${r.brandName}" (${r.email}) secara permanen?\n\nCatatan: Undangan klien yang sudah terbit tetap aman dan tidak ikut terhapus.`
      )
    ) {
      return;
    }

    setBusyResellerId(r.id);
    try {
      const res = await fetch(`/api/admin/resellers?id=${encodeURIComponent(r.id)}`, {
        method: "DELETE",
        headers: await getAuthHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify?.(data?.error || "Gagal menghapus akun reseller.", "error");
        return;
      }
      setResellers((prev) => prev.filter((item) => item.id !== r.id));
      onNotify?.(`Akun reseller "${r.brandName}" berhasil dihapus.`, "success");
    } catch (err) {
      console.error(err);
      onNotify?.("Terjadi kesalahan koneksi.", "error");
    } finally {
      setBusyResellerId(null);
    }
  };

  const handleConfirmResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    if (resetPasswordVal.length < 6) {
      onNotify?.("Kata sandi baru minimal 6 karakter.", "error");
      return;
    }

    setIsResettingPw(true);
    try {
      const res = await fetch("/api/admin/resellers", {
        method: "PATCH",
        headers: await getAuthHeaders(true),
        body: JSON.stringify({ id: resetTarget.id, newPassword: resetPasswordVal }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify?.(data?.error || "Gagal mereset kata sandi.", "error");
        return;
      }
      onNotify?.("Kata sandi reseller berhasil diperbarui.", "success");
      setHandoverInfo({
        brandName: resetTarget.brandName,
        ownerName: resetTarget.ownerName,
        email: resetTarget.email,
        password: resetPasswordVal,
        whatsapp: resetTarget.whatsapp,
        isReset: true,
      });
      setResetTarget(null);
      setResetPasswordVal("");
    } catch (err) {
      console.error(err);
      onNotify?.("Terjadi kesalahan koneksi.", "error");
    } finally {
      setIsResettingPw(false);
    }
  };

  const buildHandoverMessage = (info: NonNullable<typeof handoverInfo>) => {
    const portalUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/reseller`
        : "https://bintarti.store/reseller";
    const heading = info.isReset
      ? `Halo *${info.ownerName}* (${info.brandName}),\n\nKata sandi akun Reseller Anda telah diperbarui:`
      : `Halo *${info.ownerName}*! 👋\n\nAkun Reseller untuk brand *${info.brandName}* telah aktif dan siap digunakan:`;
    return `${heading}\n\n🔗 Portal Reseller: ${portalUrl}\n📧 Email: ${info.email}\n🔑 Kata Sandi: ${info.password}\n\nAnda dapat langsung membuat undangan klien, mengatur logo & footer brand sendiri, serta memantau rekap bulanan dari portal tersebut. Disarankan untuk mengganti kata sandi setelah login pertama.\n\nTerima kasih! 🙏`;
  };

  const handleCopyHandover = async () => {
    if (!handoverInfo) return;
    try {
      await navigator.clipboard.writeText(buildHandoverMessage(handoverInfo));
      setCopiedHandover(true);
      onNotify?.("Info login reseller berhasil disalin.", "success");
      setTimeout(() => setCopiedHandover(false), 2000);
    } catch {
      onNotify?.("Gagal menyalin teks.", "error");
    }
  };

  // Monthly Recap Billing Actions
  const handleToggleItemBilling = async (item: RecapInvitationItem) => {
    const nextStatus = item.billingStatus === "paid" ? "unpaid" : "paid";
    setUpdatingBillingKey(item.id);
    try {
      const res = await fetch("/api/admin/resellers/recap", {
        method: "PATCH",
        headers: await getAuthHeaders(true),
        body: JSON.stringify({ invitationId: item.id, billingStatus: nextStatus }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        onNotify?.(d?.error || "Gagal memperbarui status pembayaran.", "error");
        return;
      }
      await Promise.all([
        fetchRecap(selectedMonth, recapResellerFilter),
        fetchResellers(),
      ]);
      onNotify?.(
        nextStatus === "paid"
          ? `Tagihan "${item.fullName}" ditandai Lunas.`
          : `Tagihan "${item.fullName}" dikembalikan ke Belum Dibayar.`,
        "success"
      );
    } catch (err) {
      console.error(err);
      onNotify?.("Terjadi kesalahan koneksi.", "error");
    } finally {
      setUpdatingBillingKey(null);
    }
  };

  const handleBulkBilling = async (group: RecapGroup, nextStatus: "paid" | "unpaid") => {
    const label = formatMonthLabel(selectedMonth);
    const msg =
      nextStatus === "paid"
        ? `Tandai SEMUA ${group.totalOrders} undangan milik "${group.brandName}" pada bulan ${label} sebagai LUNAS (${formatRupiah(group.totalAmount)})?`
        : `Kembalikan semua undangan milik "${group.brandName}" pada bulan ${label} ke status BELUM DIBAYAR?`;

    if (!confirm(msg)) return;

    setUpdatingBillingKey(`bulk_${group.resellerId}`);
    try {
      const res = await fetch("/api/admin/resellers/recap", {
        method: "PATCH",
        headers: await getAuthHeaders(true),
        body: JSON.stringify({
          resellerId: group.resellerId,
          month: selectedMonth,
          billingStatus: nextStatus,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        onNotify?.(d?.error || "Gagal memperbarui status tagihan bulanan.", "error");
        return;
      }
      await Promise.all([
        fetchRecap(selectedMonth, recapResellerFilter),
        fetchResellers(),
      ]);
      onNotify?.(
        nextStatus === "paid"
          ? `Rekap ${group.brandName} (${label}) ditandai Lunas.`
          : `Rekap ${group.brandName} (${label}) diubah menjadi Belum Dibayar.`,
        "success"
      );
    } catch (err) {
      console.error(err);
      onNotify?.("Terjadi kesalahan koneksi.", "error");
    } finally {
      setUpdatingBillingKey(null);
    }
  };

  const handleSendRecapWhatsApp = (group: RecapGroup) => {
    const monthLabel = formatMonthLabel(selectedMonth);
    const lines = group.invitations.map(
      (inv, idx) =>
        `${idx + 1}. ${inv.fullName} (${inv.theme || inv.type}${inv.isPro ? " - PRO" : ""}) — ${formatRupiah(inv.unitPrice)}${inv.billingStatus === "paid" ? " [LUNAS]" : ""}`
    );
    const text = `Halo *${group.ownerName || group.brandName}*! 👋\n\nBerikut Rekap Order Undangan Digital *${group.brandName}* periode *${monthLabel}*:\n\n• Total Undangan: *${group.totalOrders}* (${group.regularCount} Reguler, ${group.proCount} PRO)\n• Total Tagihan: *${formatRupiah(group.totalAmount)}*\n• Sudah Dibayar: ${formatRupiah(group.paidAmount)}\n• Sisa Belum Dibayar: *${formatRupiah(group.unpaidAmount)}*\n\nRincian:\n${lines.join("\n")}\n\nTerima kasih atas kerja samanya! 🙏`;
    window.open(getWhatsAppLink(group.whatsapp, text), "_blank", "noopener,noreferrer");
  };

  const handleExportRecapCsv = () => {
    if (!recapData || recapData.items.length === 0) {
      onNotify?.("Belum ada data rekap pada bulan ini untuk diekspor.", "error");
      return;
    }

    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const headers = [
      "Tanggal Dibuat",
      "Brand Reseller",
      "ID Undangan",
      "Nama Klien",
      "Kategori",
      "Tema",
      "Paket",
      "Tarif Modal (Rp)",
      "Status Tagihan",
    ];
    const rows = recapData.items.map((item) => [
      new Date(item.createdAt).toLocaleString("id-ID"),
      item.resellerBrandName,
      item.id,
      item.fullName,
      item.type,
      item.theme,
      item.isPro ? "PRO" : "Reguler",
      item.unitPrice,
      item.billingStatus === "paid" ? "Lunas" : "Belum Dibayar",
    ]);

    const csv =
      "\uFEFF" + [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rekap-reseller-${recapData.month}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify?.(`Rekap ${formatMonthLabel(recapData.month)} berhasil diekspor.`, "success");
  };

  const inputClass =
    "w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-xs bg-white text-slate-800";

  return (
    <div className="space-y-5">
      {/* Sub-Tab Switcher */}
      <div className="bg-white p-1.5 rounded-2xl border border-slate-200/80 shadow-xs inline-flex gap-1 w-full sm:w-auto">
        <button
          type="button"
          onClick={() => setSubTab("accounts")}
          className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold transition-all inline-flex items-center justify-center gap-2 cursor-pointer ${
            subTab === "accounts"
              ? "bg-slate-900 text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Store className="w-4 h-4" />
          <span>Akun Reseller ({resellers.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab("recap")}
          className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold transition-all inline-flex items-center justify-center gap-2 cursor-pointer ${
            subTab === "recap"
              ? "bg-slate-900 text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <ReceiptText className="w-4 h-4" />
          <span>Rekap Tagihan Bulanan</span>
        </button>
      </div>

      {/* ================================================================ */}
      {/* SUB-TAB 1: AKUN RESELLER                                         */}
      {/* ================================================================ */}
      {subTab === "accounts" && (
        <div className="space-y-4">
          {/* Stats Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                Total Reseller
              </span>
              <p className="text-2xl font-black text-slate-900 mt-1">{accountStats.total}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {accountStats.active} aktif • {accountStats.suspended} nonaktif
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                Order Bulan Ini
              </span>
              <p className="text-2xl font-black text-primary mt-1">
                {accountStats.totalMonthOrders}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Periode {formatMonthLabel(getCurrentJakartaMonth())}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 col-span-2">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                Total Tagihan Belum Lunas (Semua Periode)
              </span>
              <p className="text-2xl font-black text-amber-600 mt-1">
                {formatRupiah(accountStats.totalUnpaidAmount)}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Buka tab Rekap Tagihan Bulanan untuk menandai pelunasan
              </p>
            </div>
          </div>

          {/* Toolbar */}
          <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1">
              <div className="relative flex-1 sm:max-w-xs">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari brand, pemilik, email, WA..."
                  className="w-full pl-9 pr-8 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-slate-50/50 focus:bg-white"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="px-3 py-2.5 text-xs rounded-xl border border-slate-200 bg-white font-semibold text-slate-700 cursor-pointer"
              >
                <option value="all">Semua Status</option>
                <option value="active">Aktif</option>
                <option value="suspended">Nonaktif</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={fetchResellers}
                className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 cursor-pointer"
                title="Segarkan daftar"
              >
                <RefreshCw className={`w-4 h-4 ${isLoadingAccounts ? "animate-spin" : ""}`} />
              </button>
              <button
                type="button"
                onClick={openCreateModal}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-primary hover:bg-blue-600 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Tambah Reseller
              </button>
            </div>
          </div>

          {/* Account List */}
          {isLoadingAccounts ? (
            <div className="bg-white rounded-3xl border border-slate-200/80 py-14 flex flex-col items-center justify-center text-slate-400 gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
              <span className="text-xs font-semibold">Memuat akun reseller...</span>
            </div>
          ) : filteredResellers.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200/80 py-14 px-6 text-center">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <Store className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-800">
                {resellers.length === 0 ? "Belum ada akun reseller" : "Reseller tidak ditemukan"}
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                {resellers.length === 0
                  ? "Klik Tambah Reseller untuk membuatkan akun login, mengatur tarif modal, dan mengaktifkan branding white-label."
                  : "Coba ubah kata kunci pencarian atau filter status."}
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Cards (< lg) */}
              <div className="lg:hidden space-y-3">
                {filteredResellers.map((r) => {
                  const isBusy = busyResellerId === r.id;
                  const planBadge = getLandingPlanBadge(r.landingPlan);
                  const liveStorefront = isStorefrontLive(r);
                  const expiredStorefront = isLandingExpired(r.landingExpiresAt);
                  return (
                    <div
                      key={r.id}
                      className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                            {r.logoUrl ? (
                              <img
                                src={r.logoUrl}
                                alt={r.brandName}
                                className="w-full h-full object-contain p-1"
                              />
                            ) : (
                              <Store className="w-4 h-4 text-slate-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-black text-slate-900 text-sm truncate">
                              {r.brandName}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {r.ownerName} • {r.email}
                            </p>
                            <div className="flex items-center gap-1.5 flex-wrap mt-1">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${planBadge.className}`}
                              >
                                {planBadge.label}
                              </span>
                              {liveStorefront && r.landingSlug && (
                                <a
                                  href={getResellerBaseOrigin(r)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[10px] font-bold text-primary hover:underline inline-flex items-center gap-0.5"
                                >
                                  {(r.landingPlan === "landing_domain" && r.customDomain && r.customDomainVerified
                                    ? r.customDomain
                                    : `${r.landingSlug}.bintarti.store`)}{" "}
                                  <ExternalLink className="w-2.5 h-2.5" />
                                </a>
                              )}
                              {r.landingPlan !== "standard" && expiredStorefront && (
                                <span className="text-[9px] font-bold text-red-600">
                                  (LP Expired)
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase shrink-0 ${
                            r.status === "active"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-red-50 text-red-700 border border-red-200"
                          }`}
                        >
                          {r.status === "active" ? "Aktif" : "Nonaktif"}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 bg-slate-50 rounded-xl p-2.5 text-[11px]">
                        <div>
                          <span className="text-slate-400 font-bold block">Tarif Modal</span>
                          <span className="font-bold text-slate-800">
                            Reg {formatRupiah(r.priceRegular)}
                          </span>
                          <span className="text-slate-500 block">
                            PRO {formatRupiah(r.pricePro)}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 font-bold block">Order & Tagihan</span>
                          <span className="font-bold text-slate-800">
                            {r.stats?.monthOrders || 0} bln ini ({r.stats?.totalOrders || 0} total)
                          </span>
                          <span className="font-bold text-amber-600 block">
                            Belum lunas: {formatRupiah(r.stats?.unpaidAmount || 0)}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(r)}
                          className="py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setResetTarget(r);
                            setResetPasswordVal(generateSecurePassword(10));
                          }}
                          className="py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5" /> Sandi
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleStatus(r)}
                          className={`py-2 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50 ${
                            r.status === "active"
                              ? "bg-amber-50 hover:bg-amber-100 text-amber-700"
                              : "bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {r.status === "active" ? (
                            <>
                              <ShieldOff className="w-3.5 h-3.5" /> Off
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="w-3.5 h-3.5" /> On
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDeleteReseller(r)}
                          className="py-2 rounded-xl bg-red-50 hover:bg-red-600 text-red-600 hover:text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Hapus
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table (lg+) */}
              <div className="hidden lg:block bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-100 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      <tr>
                        <th className="px-5 py-3.5">Brand & Pemilik</th>
                        <th className="px-4 py-3.5">Kontak</th>
                        <th className="px-4 py-3.5">Tarif Modal</th>
                        <th className="px-4 py-3.5">Aktivitas & Tagihan</th>
                        <th className="px-4 py-3.5">Status</th>
                        <th className="px-5 py-3.5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredResellers.map((r) => {
                        const isBusy = busyResellerId === r.id;
                        const planBadge = getLandingPlanBadge(r.landingPlan);
                        const liveStorefront = isStorefrontLive(r);
                        const expiredStorefront = isLandingExpired(r.landingExpiresAt);
                        return (
                          <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="px-5 py-3.5">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                                  {r.logoUrl ? (
                                    <img
                                      src={r.logoUrl}
                                      alt={r.brandName}
                                      className="w-full h-full object-contain p-1"
                                    />
                                  ) : (
                                    <Store className="w-4 h-4 text-slate-400" />
                                  )}
                                </div>
                                <div>
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <p className="font-bold text-slate-900">{r.brandName}</p>
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${planBadge.className}`}
                                    >
                                      {planBadge.label}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-slate-500">{r.ownerName}</p>
                                  {liveStorefront && r.landingSlug ? (
                                    <a
                                      href={getResellerBaseOrigin(r)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-[10px] font-mono text-primary hover:underline inline-flex items-center gap-0.5 mt-0.5"
                                    >
                                      <Globe className="w-2.5 h-2.5" />
                                      {r.landingPlan === "landing_domain" &&
                                      r.customDomain &&
                                      r.customDomainVerified
                                        ? r.customDomain
                                        : `${r.landingSlug}.bintarti.store`}
                                      <ExternalLink className="w-2.5 h-2.5" />
                                    </a>
                                  ) : r.landingPlan !== "standard" ? (
                                    <span className="text-[10px] font-semibold text-amber-600 block mt-0.5">
                                      {expiredStorefront
                                        ? "Landing Page kedaluwarsa"
                                        : "Landing Page nonaktif"}
                                    </span>
                                  ) : null}
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <p className="font-mono text-[11px] text-slate-700">{r.email}</p>
                              {r.whatsapp && (
                                <a
                                  href={getWhatsAppLink(r.whatsapp)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[11px] text-emerald-700 hover:underline font-semibold"
                                >
                                  WA: {r.whatsapp}
                                </a>
                              )}
                            </td>
                            <td className="px-4 py-3.5">
                              <p className="font-bold text-slate-800">
                                Reguler: {formatRupiah(r.priceRegular)}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                PRO: {formatRupiah(r.pricePro)}
                              </p>
                            </td>
                            <td className="px-4 py-3.5">
                              <p className="font-bold text-slate-800">
                                {r.stats?.monthOrders || 0} bln ini • {r.stats?.totalOrders || 0}{" "}
                                total
                              </p>
                              <p
                                className={`text-[11px] font-bold ${
                                  (r.stats?.unpaidAmount || 0) > 0
                                    ? "text-amber-600"
                                    : "text-emerald-600"
                                }`}
                              >
                                {(r.stats?.unpaidAmount || 0) > 0
                                  ? `Belum lunas: ${formatRupiah(r.stats?.unpaidAmount || 0)}`
                                  : "Semua lunas"}
                              </p>
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase ${
                                  r.status === "active"
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : "bg-red-50 text-red-700 border border-red-200"
                                }`}
                              >
                                {r.status === "active" ? "Aktif" : "Nonaktif"}
                              </span>
                            </td>
                            <td className="px-5 py-3.5">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => openEditModal(r)}
                                  className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                                  title="Edit reseller"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setResetTarget(r);
                                    setResetPasswordVal(generateSecurePassword(10));
                                  }}
                                  className="p-2 rounded-xl text-slate-500 hover:text-blue-600 hover:bg-blue-50 cursor-pointer"
                                  title="Reset kata sandi"
                                >
                                  <KeyRound className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleToggleStatus(r)}
                                  className={`p-2 rounded-xl cursor-pointer disabled:opacity-50 ${
                                    r.status === "active"
                                      ? "text-slate-500 hover:text-amber-600 hover:bg-amber-50"
                                      : "text-emerald-600 hover:bg-emerald-50"
                                  }`}
                                  title={
                                    r.status === "active"
                                      ? "Nonaktifkan (Suspend)"
                                      : "Aktifkan kembali"
                                  }
                                >
                                  {r.status === "active" ? (
                                    <ShieldOff className="w-4 h-4" />
                                  ) : (
                                    <ShieldCheck className="w-4 h-4" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleDeleteReseller(r)}
                                  className="p-2 rounded-xl text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer disabled:opacity-50"
                                  title="Hapus akun reseller"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ================================================================ */}
      {/* SUB-TAB 2: REKAP TAGIHAN BULANAN                                 */}
      {/* ================================================================ */}
      {subTab === "recap" && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-white text-slate-800 cursor-pointer"
              />
              <select
                value={recapResellerFilter}
                onChange={(e) => setRecapResellerFilter(e.target.value)}
                className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 cursor-pointer"
              >
                <option value="all">Semua Reseller</option>
                {resellers.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.brandName}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fetchRecap(selectedMonth, recapResellerFilter)}
                className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 cursor-pointer"
                title="Segarkan rekap"
              >
                <RefreshCw className={`w-4 h-4 ${isLoadingRecap ? "animate-spin" : ""}`} />
              </button>
              <button
                type="button"
                onClick={handleExportRecapCsv}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" /> Ekspor CSV
              </button>
            </div>
          </div>

          {/* Monthly Summary Cards */}
          {recapData && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                  Total Order ({formatMonthLabel(recapData.month)})
                </span>
                <p className="text-2xl font-black text-slate-900 mt-1">
                  {recapData.summary.totalOrders}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {recapData.summary.regularCount} Reguler • {recapData.summary.proCount} PRO
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4">
                <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                  Total Tagihan
                </span>
                <p className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
                  {formatRupiah(recapData.summary.totalAmount)}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">Akumulasi bulan dipilih</p>
              </div>
              <div className="bg-white rounded-2xl border border-emerald-200/80 p-4">
                <span className="text-[10px] font-extrabold text-emerald-600 uppercase tracking-wider">
                  Sudah Lunas
                </span>
                <p className="text-xl sm:text-2xl font-black text-emerald-700 mt-1">
                  {formatRupiah(recapData.summary.paidAmount)}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {recapData.summary.paidCount} undangan lunas
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-amber-200/80 p-4">
                <span className="text-[10px] font-extrabold text-amber-600 uppercase tracking-wider">
                  Belum Dibayar
                </span>
                <p className="text-xl sm:text-2xl font-black text-amber-600 mt-1">
                  {formatRupiah(recapData.summary.unpaidAmount)}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {recapData.summary.unpaidCount} undangan menunggu bayar
                </p>
              </div>
            </div>
          )}

          {/* Recap Groups by Reseller */}
          {isLoadingRecap ? (
            <div className="bg-white rounded-3xl border border-slate-200/80 py-14 flex flex-col items-center justify-center text-slate-400 gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
              <span className="text-xs font-semibold">Memuat rekap tagihan bulanan...</span>
            </div>
          ) : !recapData || recapData.byReseller.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200/80 py-14 px-6 text-center">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <ReceiptText className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-800">
                Belum ada order reseller pada {formatMonthLabel(selectedMonth)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Setiap undangan yang dibuat oleh reseller akan tercatat otomatis di sini.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {recapData.byReseller.map((group) => {
                const isExpanded = expandedGroups[group.resellerId] ?? true;
                const allPaid = group.unpaidCount === 0;
                const isBulkBusy = updatingBillingKey === `bulk_${group.resellerId}`;

                return (
                  <div
                    key={group.resellerId}
                    className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden"
                  >
                    <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50/70 border-b border-slate-100">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedGroups((prev) => ({
                            ...prev,
                            [group.resellerId]: !isExpanded,
                          }))
                        }
                        className="flex items-center gap-3 text-left cursor-pointer min-w-0"
                      >
                        <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                          <Store className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-black text-slate-900 text-sm truncate">
                              {group.brandName}
                            </h3>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                allPaid
                                  ? "bg-emerald-100 text-emerald-700"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {allPaid ? "Lunas Semua" : `${group.unpaidCount} Belum Lunas`}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500">
                            {group.totalOrders} undangan ({group.regularCount} Reguler,{" "}
                            {group.proCount} PRO) • Total{" "}
                            <span className="font-bold text-slate-800">
                              {formatRupiah(group.totalAmount)}
                            </span>
                          </p>
                        </div>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-slate-400 shrink-0 ml-1" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 ml-1" />
                        )}
                      </button>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setInvoiceResellerId(group.resellerId)}
                          className="px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" /> Invoice PDF
                        </button>
                        {group.whatsapp && (
                          <button
                            type="button"
                            onClick={() => handleSendRecapWhatsApp(group)}
                            className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" /> Kirim Rekap WA
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isBulkBusy}
                          onClick={() => handleBulkBilling(group, allPaid ? "unpaid" : "paid")}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                            allPaid
                              ? "bg-slate-100 hover:bg-slate-200 text-slate-700"
                              : "bg-slate-900 hover:bg-slate-800 text-white"
                          }`}
                        >
                          {isBulkBusy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          {allPaid ? "Batalkan Lunas" : "Tandai Lunas Semua"}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="divide-y divide-slate-100">
                        {group.invitations.map((inv) => {
                          const isPaid = inv.billingStatus === "paid";
                          const isItemBusy = updatingBillingKey === inv.id;
                          return (
                            <div
                              key={inv.id}
                              className="px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-slate-50/50"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-bold text-slate-900 truncate">
                                    {inv.fullName}
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">
                                    {inv.theme || inv.type}
                                  </span>
                                  {inv.isPro && (
                                    <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-extrabold">
                                      PRO
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                                  <span>
                                    {new Date(inv.createdAt).toLocaleDateString("id-ID", {
                                      day: "numeric",
                                      month: "short",
                                      year: "numeric",
                                    })}
                                  </span>
                                  <span>•</span>
                                  <a
                                    href={inv.linkUndangan}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-primary hover:underline inline-flex items-center gap-0.5 font-mono"
                                  >
                                    {inv.id}
                                    <ExternalLink className="w-2.5 h-2.5" />
                                  </a>
                                </div>
                              </div>

                              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                                <span className="font-extrabold text-slate-800">
                                  {formatRupiah(inv.unitPrice)}
                                </span>
                                <button
                                  type="button"
                                  disabled={isItemBusy}
                                  onClick={() => handleToggleItemBilling(inv)}
                                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 ${
                                    isPaid
                                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                                      : "bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
                                  }`}
                                >
                                  {isItemBusy ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : isPaid ? (
                                    <CheckCircle2 className="w-3 h-3" />
                                  ) : (
                                    <Clock className="w-3 h-3" />
                                  )}
                                  {isPaid ? "Lunas" : "Belum Bayar"}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL: TAMBAH / EDIT RESELLER                                    */}
      {/* ================================================================ */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-[65] bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => !isSavingForm && setIsFormOpen(false)}
        >
          <form
            onSubmit={handleSaveForm}
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl border border-slate-200 shadow-2xl flex flex-col max-h-[92dvh] overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-black text-slate-900 text-sm sm:text-base">
                  {editingReseller ? "Edit Akun Reseller" : "Tambah Akun Reseller Baru"}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {editingReseller
                    ? "Perbarui tarif modal, info kontak, dan branding white-label."
                    : "Admin mendaftarkan akun secara manual dan menyerahkan login ke reseller."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-1.5 rounded-xl bg-slate-100 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    Nama Brand / Toko *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.brandName}
                    onChange={(e) => setFormData((p) => ({ ...p, brandName: e.target.value }))}
                    placeholder="Contoh: Aruna Digital Invite"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    Nama Pemilik *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.ownerName}
                    onChange={(e) => setFormData((p) => ({ ...p, ownerName: e.target.value }))}
                    placeholder="Contoh: Rina Kartika"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    Email Login Reseller *
                  </label>
                  <input
                    type="email"
                    required
                    disabled={Boolean(editingReseller)}
                    value={formData.email}
                    onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                    placeholder="reseller@email.com"
                    className={`${inputClass} disabled:bg-slate-100 disabled:text-slate-500`}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    Nomor WhatsApp Bisnis
                  </label>
                  <input
                    type="text"
                    value={formData.whatsapp}
                    onChange={(e) => setFormData((p) => ({ ...p, whatsapp: e.target.value }))}
                    placeholder="081234567890"
                    className={inputClass}
                  />
                </div>
              </div>

              {!editingReseller && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-slate-600">
                      Kata Sandi Awal *
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setFormData((p) => ({ ...p, password: generateSecurePassword(10) }))
                      }
                      className="text-[11px] font-bold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" /> Acak Sandi
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={formData.password}
                      onChange={(e) => setFormData((p) => ({ ...p, password: e.target.value }))}
                      placeholder="Minimal 6 karakter"
                      className={`${inputClass} pr-10 font-mono`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    Tarif Modal Reguler (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={formData.priceRegular}
                    onChange={(e) => setFormData((p) => ({ ...p, priceRegular: e.target.value }))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    Tarif Modal PRO (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={formData.pricePro}
                    onChange={(e) => setFormData((p) => ({ ...p, pricePro: e.target.value }))}
                    className={inputClass}
                  />
                </div>
              </div>

              {/* White-Label Light Settings */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <p className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                  White-Label Ringan (Footer & Logo)
                </p>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    Logo Brand (Opsional)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={formData.logoUrl}
                      onChange={(e) => setFormData((p) => ({ ...p, logoUrl: e.target.value }))}
                      placeholder="https://... atau unggah gambar"
                      className={`flex-1 ${inputClass}`}
                    />
                    <input
                      type="file"
                      accept="image/*"
                      id="reseller-logo-upload"
                      className="hidden"
                      onChange={handleLogoUpload}
                      disabled={isCompressingLogo}
                    />
                    <label
                      htmlFor="reseller-logo-upload"
                      className="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      {isCompressingLogo ? "..." : "Unggah"}
                    </label>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    Teks Footer Undangan (Opsional)
                  </label>
                  <input
                    type="text"
                    value={formData.footerText}
                    onChange={(e) => setFormData((p) => ({ ...p, footerText: e.target.value }))}
                    placeholder={`Default: © 2026 ${formData.brandName || "Nama Brand"}. All rights reserved.`}
                    className={inputClass}
                  />
                </div>

                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={formData.hideBrandFooter}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, hideBrandFooter: e.target.checked }))
                    }
                    className="w-4 h-4 rounded accent-slate-900"
                  />
                  <span className="text-xs font-semibold text-slate-700">
                    Sembunyikan footer brand di bagian bawah undangan
                  </span>
                </label>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    Catatan Internal Admin (Tidak dilihat reseller)
                  </label>
                  <textarea
                    rows={2}
                    value={formData.adminNotes}
                    onChange={(e) => setFormData((p) => ({ ...p, adminNotes: e.target.value }))}
                    placeholder="Contoh: Kesepakatan transfer tiap tanggal 1..."
                    className={`${inputClass} resize-none`}
                  />
                </div>
              </div>

              {/* Add-On Landing Page Package Controls (Admin Only) */}
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-primary" /> Paket Add-On Landing Page
                  </p>
                  <span className="text-[10px] font-semibold text-slate-400">Kontrol Admin</span>
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {LANDING_PLANS.map((plan) => {
                    const selected = formData.landingPlan === plan.id;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => {
                          setFormData((p) => ({
                            ...p,
                            landingPlan: plan.id,
                            landingActive:
                              plan.id === "standard"
                                ? false
                                : p.landingPlan === "standard"
                                ? true
                                : p.landingActive,
                            landingSlug:
                              plan.id !== "standard" && !p.landingSlug && p.brandName
                                ? slugifyBrandName(p.brandName)
                                : p.landingSlug,
                            landingExpiresAt:
                              plan.id !== "standard" && !p.landingExpiresAt
                                ? addOneYearDateInput("")
                                : p.landingExpiresAt,
                          }));
                        }}
                        className={`text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                          selected
                            ? "border-slate-900 bg-slate-50 ring-1 ring-slate-900/20"
                            : "border-slate-200 hover:border-slate-300 bg-white"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-slate-900">
                            {plan.label}
                          </span>
                          <span className="text-[10px] font-bold text-slate-500 shrink-0">
                            {plan.recommendedPrice}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">{plan.tagline}</p>
                      </button>
                    );
                  })}
                </div>

                {formData.landingPlan !== "standard" && (
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                    <label className="flex items-center justify-between gap-2 cursor-pointer select-none">
                      <span className="text-xs font-bold text-slate-800">
                        Aktifkan Website Landing Page
                      </span>
                      <input
                        type="checkbox"
                        checked={formData.landingActive}
                        onChange={(e) =>
                          setFormData((p) => ({ ...p, landingActive: e.target.checked }))
                        }
                        className="w-4 h-4 rounded accent-slate-900"
                      />
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[11px] font-bold text-slate-600">
                            Slug Toko / Subdomain *
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              setFormData((p) => ({
                                ...p,
                                landingSlug: slugifyBrandName(p.brandName),
                              }))
                            }
                            className="text-[10px] font-bold text-primary hover:underline cursor-pointer"
                          >
                            Isi Otomatis
                          </button>
                        </div>
                        <input
                          type="text"
                          value={formData.landingSlug}
                          onChange={(e) =>
                            setFormData((p) => ({
                              ...p,
                              landingSlug: e.target.value
                                .toLowerCase()
                                .replace(/[^a-z0-9-]/g, ""),
                            }))
                          }
                          placeholder="contoh: fznr-invite"
                          className={`${inputClass} font-mono`}
                        />
                        {formData.landingSlug && (
                          <p className="text-[10px] text-slate-500 mt-1 font-mono truncate">
                            bintarti.store/toko/{formData.landingSlug}
                          </p>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[11px] font-bold text-slate-600">
                            Masa Aktif Hingga
                          </label>
                          <button
                            type="button"
                            onClick={() =>
                              setFormData((p) => ({
                                ...p,
                                landingExpiresAt: addOneYearDateInput(p.landingExpiresAt),
                              }))
                            }
                            className="text-[10px] font-bold text-emerald-700 hover:underline cursor-pointer"
                          >
                            +1 Tahun
                          </button>
                        </div>
                        <input
                          type="date"
                          value={formData.landingExpiresAt}
                          onChange={(e) =>
                            setFormData((p) => ({ ...p, landingExpiresAt: e.target.value }))
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-600 block mb-1">
                        Tema Default Landing Page
                      </label>
                      <select
                        value={formData.landingTheme}
                        onChange={(e) =>
                          setFormData((p) => ({
                            ...p,
                            landingTheme: e.target.value as LandingTheme,
                          }))
                        }
                        className={inputClass}
                      >
                        {LANDING_THEMES.map((th) => (
                          <option key={th.id} value={th.id}>
                            {th.name} — {th.subtitle}
                          </option>
                        ))}
                      </select>
                    </div>

                    {formData.landingPlan === "landing_domain" && (
                      <div className="pt-2 border-t border-slate-200/80 space-y-2.5">
                        <div>
                          <label className="text-[11px] font-bold text-slate-600 block mb-1">
                            Custom Domain Reseller
                          </label>
                          <input
                            type="text"
                            value={formData.customDomain}
                            onChange={(e) =>
                              setFormData((p) => ({ ...p, customDomain: e.target.value }))
                            }
                            placeholder="Contoh: fznrinvite.com atau undangan.fznr.my.id"
                            className={`${inputClass} font-mono`}
                          />
                        </div>

                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={formData.customDomainVerified}
                            onChange={(e) =>
                              setFormData((p) => ({
                                ...p,
                                customDomainVerified: e.target.checked,
                              }))
                            }
                            className="w-4 h-4 rounded accent-slate-900"
                          />
                          <span className="text-[11px] font-semibold text-slate-700">
                            Domain sudah ditambahkan & terverifikasi di Vercel
                          </span>
                        </label>

                        <div className="p-2.5 rounded-xl bg-white border border-slate-200 text-[10px] text-slate-500 leading-relaxed">
                          <strong className="text-slate-700 block mb-0.5">
                            Panduan DNS Custom Domain:
                          </strong>
                          Arahkan DNS domain ke <code className="font-mono text-slate-800">A @ → 76.76.21.21</code> atau{" "}
                          <code className="font-mono text-slate-800">CNAME → cname.vercel-dns.com</code>, lalu tambahkan domain tersebut di Vercel → Settings → Domains.
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="px-5 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSavingForm}
                className="px-5 py-2.5 rounded-xl bg-primary hover:bg-blue-600 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {isSavingForm && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {isSavingForm
                  ? "Menyimpan..."
                  : editingReseller
                  ? "Simpan Perubahan"
                  : "Buat Akun Reseller"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL: RESET PASSWORD RESELLER                                   */}
      {/* ================================================================ */}
      {resetTarget && (
        <div
          className="fixed inset-0 z-[65] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !isResettingPw && setResetTarget(null)}
        >
          <form
            onSubmit={handleConfirmResetPassword}
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-md rounded-3xl border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-black text-slate-900 text-sm">Reset Kata Sandi Reseller</h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="p-1.5 rounded-xl bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <p className="text-xs text-slate-600">
                Atur kata sandi baru untuk <strong>{resetTarget.brandName}</strong> (
                <span className="font-mono">{resetTarget.email}</span>).
              </p>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-bold text-slate-600">Kata Sandi Baru</label>
                  <button
                    type="button"
                    onClick={() => setResetPasswordVal(generateSecurePassword(10))}
                    className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
                  >
                    Acak Sandi
                  </button>
                </div>
                <input
                  type="text"
                  required
                  minLength={6}
                  value={resetPasswordVal}
                  onChange={(e) => setResetPasswordVal(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>
            <div className="px-5 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isResettingPw}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isResettingPw && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Simpan Sandi Baru
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL: KREDENSIAL SIAP KIRIM KE RESELLER                         */}
      {/* ================================================================ */}
      {handoverInfo && (
        <div
          className="fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setHandoverInfo(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full max-w-md rounded-3xl border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-emerald-50/70">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <h3 className="font-black text-slate-900 text-sm">
                  {handoverInfo.isReset
                    ? "Kata Sandi Berhasil Direset"
                    : "Akun Reseller Siap Diberikan"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setHandoverInfo(null)}
                className="p-1.5 rounded-xl bg-white text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs">
              <p className="text-slate-600">
                Simpan atau kirimkan informasi login berikut kepada{" "}
                <strong>{handoverInfo.ownerName}</strong> ({handoverInfo.brandName}). Kata sandi
                tidak ditampilkan lagi setelah jendela ini ditutup.
              </p>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-2 font-mono text-[11px]">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Portal</span>
                  <span className="font-bold text-slate-800">bintarti.store/reseller</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Email</span>
                  <span className="font-bold text-slate-800">{handoverInfo.email}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Sandi</span>
                  <span className="font-bold text-emerald-700">{handoverInfo.password}</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyHandover}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedHandover ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" /> Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" /> Salin Info Login
                    </>
                  )}
                </button>
                {handoverInfo.whatsapp && (
                  <a
                    href={getWhatsAppLink(
                      handoverInfo.whatsapp,
                      buildHandoverMessage(handoverInfo)
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5"
                  >
                    <Send className="w-4 h-4" /> Kirim via WA
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* MODAL: INVOICE BULANAN RESELLER (PDF & WHATSAPP)                 */}
      {/* ================================================================ */}
      {activeInvoiceGroup && recapData && (
        <ResellerInvoiceModal
          mode="admin"
          month={recapData.month}
          invoice={activeInvoiceGroup}
          onClose={() => setInvoiceResellerId(null)}
          onNotify={onNotify}
          isMarkingPaid={updatingBillingKey === `bulk_${activeInvoiceGroup.resellerId}`}
          onMarkAllPaid={() => handleBulkBilling(activeInvoiceGroup, "paid")}
        />
      )}
    </div>
  );
}
