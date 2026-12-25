"use client";

import { useEffect, useState, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { supabase } from "../../utils/supabase";
import ResellerAuth, { type ResellerProfile } from "../../components/reseller/ResellerAuth";
import BrandedLoader, { rememberActiveBrand } from "../../components/BrandedLoader";
import ResellerNotificationBell, {
  playResellerNotificationChime,
  subscribeResellerPush,
  unsubscribeResellerPush,
} from "../../components/reseller/ResellerNotificationBell";

const ResellerFormulirWizard = dynamic(
  () => import("../../components/reseller/ResellerFormulirWizard"),
  { ssr: false }
);
const ResellerLandingTab = dynamic(
  () => import("../../components/reseller/ResellerLandingTab"),
  { ssr: false }
);
const InvitationDetailModal = dynamic(
  () => import("../../components/admin/InvitationDetailModal"),
  { ssr: false }
);
const GuestbookManager = dynamic(
  () => import("../../components/admin/GuestbookManager"),
  { ssr: false }
);
const ResellerInvoiceModal = dynamic(
  () => import("../../components/reseller/ResellerInvoiceModal"),
  { ssr: false }
);
import {
  type AdminInvitation,
  type MusicCatalogItem,
  DEFAULT_MUSIC_CATALOG,
  compressImage,
  formatFriendlyDate,
  formatFriendlyTime,
  formatRupiah,
  getAuthHeaders,
  getEffectiveEventDate,
  getUpcomingActiveEvent,
  getWhatsAppLink,
  isInvitationExpired,
} from "../../components/admin/types";
import { getResellerBaseOrigin, rewriteUrlToOrigin } from "../../utils/storefront";
import {
  Store,
  LayoutTemplate,
  MessageSquare,
  ReceiptText,
  Settings,
  LogOut,
  Menu,
  X,
  Plus,
  RefreshCw,
  Search,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Heart,
  Palette,
  Phone,
  Eye,
  Users,
  ExternalLink,
  ImageDown,
  Send,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Download,
  Clock,
  Camera,
  Save,
  Lock,
  EyeOff,
  Copy,
  Check,
  Globe,
  Inbox,
  Trash2,
  Edit2,
  Bell,
  BellRing,
  FileText,
} from "lucide-react";

type ResellerTab = "invitations" | "create" | "landing" | "guestbook" | "recap" | "brand";

interface RecapItem {
  id: string;
  fullName: string;
  type: string;
  theme: string;
  isPro: boolean;
  linkUndangan: string;
  unitPrice: number;
  billingStatus: "paid" | "unpaid";
  billingPaidAt: string | null;
  createdAt: string;
}

interface ResellerRecapResponse {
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
  items: RecapItem[];
  pricing: {
    priceRegular: number;
    pricePro: number;
  };
}

const NAV_ITEMS: { id: ResellerTab; label: string; shortLabel: string; icon: any }[] = [
  { id: "invitations", label: "Undangan Klien", shortLabel: "Undangan", icon: LayoutTemplate },
  { id: "create", label: "Buat Undangan", shortLabel: "Buat", icon: Plus },
  { id: "landing", label: "Landing Page", shortLabel: "Toko", icon: Globe },
  { id: "guestbook", label: "Buku Tamu / Ucapan", shortLabel: "Ucapan", icon: MessageSquare },
  { id: "recap", label: "Rekap Bulanan", shortLabel: "Rekap", icon: ReceiptText },
  { id: "brand", label: "Brand & Akun", shortLabel: "Brand", icon: Settings },
];

const TAB_HEADERS: Record<ResellerTab, { title: string; subtitle: string }> = {
  invitations: {
    title: "Undangan Klien Saya",
    subtitle: "Buat undangan baru langsung aktif, edit detail klien, dan bagikan tautan",
  },
  create: {
    title: "Buat Undangan Baru",
    subtitle: "Formulir lengkap 4 langkah (Wedding 1–8, Khitan, Aqiqah, Birthday) langsung aktif",
  },
  landing: {
    title: "Landing Page & Katalog Toko",
    subtitle: "Kelola website katalog white-label, pilih 3 tema, dan atur harga jual ke pelanggan",
  },
  guestbook: {
    title: "Buku Tamu & Ucapan",
    subtitle: "Moderasi dan ekspor ucapan tamu khusus dari undangan klien Anda",
  },
  recap: {
    title: "Rekap Tagihan Bulanan",
    subtitle: "Pantau jumlah order bulanan, tarif modal, dan status pelunasan",
  },
  brand: {
    title: "Pengaturan Brand & Akun",
    subtitle: "Atur nama brand, logo, footer white-label undangan, dan kata sandi akun",
  },
};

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

export default function ResellerPortalPage() {
  const [reseller, setReseller] = useState<ResellerProfile | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<ResellerTab>("invitations");

  // Toast
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const showToast = useCallback((message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  // Invitations state
  const [invitations, setInvitations] = useState<AdminInvitation[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [expiryFilter, setExpiryFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [isUpcomingExpanded, setIsUpcomingExpanded] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyPendingId, setBusyPendingId] = useState<string | null>(null);

  // Notification preferences (Web Push + Sound chime)
  const [soundEnabled, setSoundEnabled] = useState(true);
  const soundEnabledRef = useRef(true);
  const [pushSupported, setPushSupported] = useState(false);
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [isSubscribingPush, setIsSubscribingPush] = useState(false);

  // Silent auto-refresh guards & new-order detector
  const isFetchingInvRef = useRef(false);
  const isFetchingProfileRef = useRef(false);
  const isFetchingRecapRef = useRef(false);
  const hasLoadedInvOnceRef = useRef(false);
  const knownPendingIdsRef = useRef<Set<string>>(new Set());
  const lastAutoSyncMsRef = useRef<number>(0);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const savedSound = localStorage.getItem("reseller_notif_sound");
      if (savedSound === "0") {
        setSoundEnabled(false);
        soundEnabledRef.current = false;
      }
    } catch {
      // ignore
    }

    const supported = "serviceWorker" in navigator && "PushManager" in window;
    setPushSupported(supported);
    if (supported) {
      navigator.serviceWorker.ready
        .then((reg) => reg.pushManager.getSubscription())
        .then((sub) => setPushSubscribed(Boolean(sub)))
        .catch(() => {});
    }
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEnabledRef.current = next;
      try {
        localStorage.setItem("reseller_notif_sound", next ? "1" : "0");
      } catch {
        // ignore
      }
      if (next) playResellerNotificationChime();
      return next;
    });
  }, []);

  const handleTogglePush = useCallback(async () => {
    setIsSubscribingPush(true);
    try {
      if (pushSubscribed) {
        const res = await unsubscribeResellerPush();
        if (res.ok) setPushSubscribed(false);
        showToast(res.message, res.ok ? "success" : "error");
      } else {
        const res = await subscribeResellerPush();
        if (res.ok && res.subscribed) setPushSubscribed(true);
        showToast(res.message, res.ok ? "success" : "error");
      }
    } finally {
      setIsSubscribingPush(false);
    }
  }, [pushSubscribed, showToast]);

  // Modals & Download Cover
  const [selectedInvitation, setSelectedInvitation] = useState<AdminInvitation | null>(null);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const downloadCleanupRef = useRef<(() => void) | null>(null);

  // Music catalog
  const [musicCatalog, setMusicCatalog] = useState<MusicCatalogItem[]>(DEFAULT_MUSIC_CATALOG);

  // Monthly Recap state
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentJakartaMonth);
  const [recapData, setRecapData] = useState<ResellerRecapResponse | null>(null);
  const [isLoadingRecap, setIsLoadingRecap] = useState(false);

  // Brand & Account settings state
  const [brandForm, setBrandForm] = useState({
    ownerName: "",
    brandName: "",
    whatsapp: "",
    logoUrl: "",
    footerText: "",
    hideBrandFooter: false,
  });
  const [isSavingBrand, setIsSavingBrand] = useState(false);
  const [isCompressingLogo, setIsCompressingLogo] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsSidebarOpen(window.innerWidth >= 1024);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const syncBrandForm = useCallback((profile: ResellerProfile) => {
    setBrandForm({
      ownerName: profile.ownerName || "",
      brandName: profile.brandName || "",
      whatsapp: profile.whatsapp || "",
      logoUrl: profile.logoUrl || "",
      footerText: profile.footerText || "",
      hideBrandFooter: Boolean(profile.hideBrandFooter),
    });
  }, []);

  const loadMusicCatalog = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/music");
      if (res.ok) {
        const dbMusic = await res.json();
        const filtered = (Array.isArray(dbMusic) ? dbMusic : []).filter(
          (m: any) => m.url !== "" && m.url !== "custom"
        );
        setMusicCatalog([...DEFAULT_MUSIC_CATALOG, ...filtered]);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleForceSignOut = useCallback(
    async (msg?: string) => {
      await supabase.auth.signOut();
      setReseller(null);
      setInvitations([]);
      setRecapData(null);
      if (msg) showToast(msg, "error");
    },
    [showToast]
  );

  const fetchInvitations = useCallback(
    async (options?: { silent?: boolean }) => {
      const silent = Boolean(options?.silent);
      if (isFetchingInvRef.current) return;
      isFetchingInvRef.current = true;
      if (!silent) setIsLoadingData(true);
      try {
        const res = await fetch(`/api/reseller/invitations?_t=${Date.now()}`, {
          headers: await getAuthHeaders(),
          cache: "no-store",
        });
        if (res.status === 401 || res.status === 403) {
          const errData = await res.json().catch(() => ({}));
          await handleForceSignOut(
            errData?.error || "Sesi reseller berakhir. Silakan login ulang."
          );
          return;
        }
        if (res.ok) {
          const data = await res.json();
          const list: AdminInvitation[] = Array.isArray(data) ? data : [];
          const nextPendingIds = new Set(
            list.filter((item) => item.status === "Menunggu Konfirmasi").map((item) => item.id)
          );

          if (hasLoadedInvOnceRef.current && silent) {
            let newlyArrived = 0;
            nextPendingIds.forEach((id) => {
              if (!knownPendingIdsRef.current.has(id)) newlyArrived += 1;
            });
            if (newlyArrived > 0) {
              if (soundEnabledRef.current) {
                playResellerNotificationChime();
              }
              showToast(
                `Ada ${newlyArrived} pesanan baru masuk dari formulir toko!`,
                "success"
              );
            }
          }

          knownPendingIdsRef.current = nextPendingIds;
          hasLoadedInvOnceRef.current = true;
          setInvitations(list);
          lastAutoSyncMsRef.current = Date.now();
        }
      } catch (err) {
        console.error("Reseller fetch invitations error:", err);
        if (!silent) showToast("Gagal memuat daftar undangan.", "error");
      } finally {
        isFetchingInvRef.current = false;
        if (!silent) setIsLoadingData(false);
      }
    },
    [handleForceSignOut, showToast]
  );

  const fetchResellerProfileSilent = useCallback(async () => {
    if (isFetchingProfileRef.current) return;
    isFetchingProfileRef.current = true;
    try {
      const res = await fetch(`/api/reseller/me?_t=${Date.now()}`, {
        headers: await getAuthHeaders(),
        cache: "no-store",
      });
      if (res.status === 401 || res.status === 403) {
        const errData = await res.json().catch(() => ({}));
        await handleForceSignOut(
          errData?.error || "Sesi reseller berakhir. Silakan login ulang."
        );
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (data?.reseller) {
          const nextProfile = data.reseller as ResellerProfile;
          setReseller((prev) =>
            prev && JSON.stringify(prev) === JSON.stringify(nextProfile) ? prev : nextProfile
          );
        }
      }
    } catch {
      // silent background sync
    } finally {
      isFetchingProfileRef.current = false;
    }
  }, [handleForceSignOut]);

  const fetchRecap = useCallback(
    async (monthVal: string, options?: { silent?: boolean }) => {
      const silent = Boolean(options?.silent);
      if (isFetchingRecapRef.current) return;
      isFetchingRecapRef.current = true;
      if (!silent) setIsLoadingRecap(true);
      try {
        const res = await fetch(
          `/api/reseller/recap?month=${encodeURIComponent(monthVal)}&_t=${Date.now()}`,
          {
            headers: await getAuthHeaders(),
            cache: "no-store",
          }
        );
        if (res.status === 401 || res.status === 403) {
          const errData = await res.json().catch(() => ({}));
          await handleForceSignOut(errData?.error || "Sesi reseller berakhir.");
          return;
        }
        if (res.ok) {
          const data = await res.json();
          setRecapData(data as ResellerRecapResponse);
        }
      } catch (err) {
        console.error("Reseller fetch recap error:", err);
        if (!silent) showToast("Gagal memuat rekap bulanan.", "error");
      } finally {
        isFetchingRecapRef.current = false;
        if (!silent) setIsLoadingRecap(false);
      }
    },
    [handleForceSignOut, showToast]
  );

  useEffect(() => {
    loadMusicCatalog();
  }, [loadMusicCatalog]);

  useEffect(() => {
    let active = true;
    const initSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!active) return;

      if (session?.access_token) {
        try {
          const res = await fetch("/api/reseller/me", {
            headers: { Authorization: `Bearer ${session.access_token}` },
            cache: "no-store",
          });
          if (res.ok) {
            const data = await res.json();
            if (active && data.reseller) {
              const profile = data.reseller as ResellerProfile;
              setReseller(profile);
              syncBrandForm(profile);
              fetchInvitations();
            }
          }
        } catch {
          // stay logged out on portal
        }
      }
      if (active) setIsLoadingAuth(false);
    };

    initSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (!active) return;
      if (event === "SIGNED_OUT") {
        setReseller(null);
        setInvitations([]);
        setRecapData(null);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
      downloadCleanupRef.current?.();
    };
  }, [fetchInvitations, syncBrandForm]);

  useEffect(() => {
    if (reseller?.id && activeTab === "recap") {
      fetchRecap(selectedMonth);
    }
  }, [reseller?.id, activeTab, selectedMonth, fetchRecap]);

  // Silent auto-refresh: polls every 15s while tab is visible + instant sync on window focus
  useEffect(() => {
    if (!reseller?.id) return;

    const runSilentSync = (minGapMs = 0) => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      if (selectedInvitation) return;
      if (minGapMs > 0 && Date.now() - lastAutoSyncMsRef.current < minGapMs) return;

      fetchInvitations({ silent: true });
      if (activeTab !== "landing" && activeTab !== "brand") {
        fetchResellerProfileSilent();
      }
      if (activeTab === "recap") {
        fetchRecap(selectedMonth, { silent: true });
      }
    };

    const intervalId = window.setInterval(() => runSilentSync(0), 15_000);
    const handleFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        runSilentSync(4_000);
      }
    };

    window.addEventListener("focus", handleFocusOrVisible);
    document.addEventListener("visibilitychange", handleFocusOrVisible);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleFocusOrVisible);
      document.removeEventListener("visibilitychange", handleFocusOrVisible);
    };
  }, [
    reseller?.id,
    activeTab,
    selectedMonth,
    selectedInvitation,
    fetchInvitations,
    fetchResellerProfileSilent,
    fetchRecap,
  ]);

  // Separate pending client self-orders from active/billable invitations
  const pendingOrders = useMemo(
    () => invitations.filter((inv) => inv.status === "Menunggu Konfirmasi"),
    [invitations]
  );
  const activeInvitations = useMemo(
    () => invitations.filter((inv) => inv.status !== "Menunggu Konfirmasi"),
    [invitations]
  );

  // Stats & Filters
  const currentMonthStr = getCurrentJakartaMonth();
  const stats = useMemo(() => {
    const nowJakarta = new Date(Date.now() + 7 * 60 * 60 * 1000);
    const y = nowJakarta.getUTCFullYear();
    const m = String(nowJakarta.getUTCMonth() + 1).padStart(2, "0");
    const monthStart = new Date(`${y}-${m}-01T00:00:00+07:00`).getTime();

    let activeCount = 0;
    let monthOrders = 0;
    let monthAmount = 0;
    activeInvitations.forEach((inv) => {
      if (!isInvitationExpired(inv.expiryDate)) activeCount += 1;
      const t = new Date(inv.createdAt).getTime();
      if (!isNaN(t) && t >= monthStart) {
        monthOrders += 1;
        monthAmount += Number(
          inv.resellerUnitPrice ||
            (inv.isPro ? reseller?.pricePro : reseller?.priceRegular) ||
            0
        );
      }
    });

    return {
      total: activeInvitations.length,
      active: activeCount,
      monthOrders,
      monthAmount,
    };
  }, [activeInvitations, reseller]);

  const upcomingWeekInvitations = useMemo(() => {
    return activeInvitations
      .map((item) => ({ item, upcoming: getUpcomingActiveEvent(item, 7) }))
      .filter(
        (
          e
        ): e is {
          item: AdminInvitation;
          upcoming: NonNullable<ReturnType<typeof getUpcomingActiveEvent>>;
        } => e.upcoming !== null
      )
      .sort((a, b) => a.upcoming.daysUntil - b.upcoming.daysUntil);
  }, [activeInvitations]);

  const filteredInvitations = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const list = activeInvitations.filter((item) => {
      const matchesSearch =
        !q ||
        (item.fullName || "").toLowerCase().includes(q) ||
        (item.nickname || "").toLowerCase().includes(q) ||
        (item.whatsapp || "").toLowerCase().includes(q) ||
        (item.theme || "").toLowerCase().includes(q) ||
        (item.id || "").toLowerCase().includes(q);
      const matchesType =
        typeFilter === "all" || (item.type || "").toLowerCase() === typeFilter.toLowerCase();

      let matchesExpiry = true;
      const expired = isInvitationExpired(item.expiryDate);
      if (expiryFilter === "active") matchesExpiry = !expired;
      else if (expiryFilter === "expired") matchesExpiry = expired;
      else if (expiryFilter === "upcoming7d") matchesExpiry = getUpcomingActiveEvent(item, 7) !== null;

      return matchesSearch && matchesType && matchesExpiry;
    });

    if (expiryFilter === "upcoming7d") {
      return [...list].sort((a, b) => {
        const ua = getUpcomingActiveEvent(a, 7)?.daysUntil ?? 99;
        const ub = getUpcomingActiveEvent(b, 7)?.daysUntil ?? 99;
        return ua - ub;
      });
    }
    return list;
  }, [activeInvitations, searchQuery, typeFilter, expiryFilter]);

  const itemsPerPage = 10;
  const totalPages = Math.max(1, Math.ceil(filteredInvitations.length / itemsPerPage));
  const paginatedInvitations = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredInvitations.slice(start, start + itemsPerPage);
  }, [filteredInvitations, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, typeFilter, expiryFilter]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const hasActiveFilter =
    searchQuery.trim() !== "" || typeFilter !== "all" || expiryFilter !== "all";
  const resetFilters = () => {
    setSearchQuery("");
    setTypeFilter("all");
    setExpiryFilter("all");
  };

  // Pending Client Order Actions (Approve -> Activates & bills; Reject -> Deletes draft Rp 0)
  const handleApprovePendingOrder = async (item: AdminInvitation) => {
    const modalCost = item.isPro
      ? reseller?.pricePro ?? 45000
      : reseller?.priceRegular ?? 25000;
    if (
      !confirm(
        `Aktifkan undangan "${item.fullName}" (${item.isPro ? "PRO" : "Reguler"}) sekarang?\n\nTarif modal sebesar ${formatRupiah(
          modalCost
        )} akan otomatis masuk ke Rekap Tagihan bulan ini.`
      )
    ) {
      return;
    }

    setBusyPendingId(item.id);
    try {
      const res = await fetch("/api/reseller/invitations", {
        method: "PATCH",
        headers: await getAuthHeaders(true),
        body: JSON.stringify({ id: item.id, action: "approve" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.formatted) {
        showToast(data?.error || "Gagal mengaktifkan undangan.", "error");
        return;
      }
      const activated = data.formatted as AdminInvitation;
      setInvitations((prev) => prev.map((x) => (x.id === item.id ? activated : x)));
      showToast(`Undangan "${item.fullName}" berhasil diaktifkan!`, "success");
    } catch {
      showToast("Terjadi kesalahan koneksi saat mengaktifkan pesanan.", "error");
    } finally {
      setBusyPendingId(null);
    }
  };

  const handleRejectPendingOrder = async (item: AdminInvitation) => {
    if (
      !confirm(
        `Tolak dan hapus pesanan masuk "${item.fullName}"?\n\nKarena pesanan belum diaktifkan, tidak ada biaya modal (Rp 0) yang masuk ke rekap.`
      )
    ) {
      return;
    }

    setBusyPendingId(item.id);
    try {
      const res = await fetch(`/api/reseller/invitations?id=${encodeURIComponent(item.id)}`, {
        method: "DELETE",
        headers: await getAuthHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast(data?.error || "Gagal menghapus pesanan pending.", "error");
        return;
      }
      setInvitations((prev) => prev.filter((x) => x.id !== item.id));
      showToast(`Pesanan "${item.fullName}" berhasil dihapus.`, "success");
    } catch {
      showToast("Terjadi kesalahan koneksi saat menghapus pesanan.", "error");
    } finally {
      setBusyPendingId(null);
    }
  };

  const resellerOrigin = useMemo(() => getResellerBaseOrigin(reseller), [reseller]);

  // Actions
  const handleCopyLink = async (item: AdminInvitation) => {
    const url = rewriteUrlToOrigin(item.linkUndangan, resellerOrigin, `/${item.id}`);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(item.id);
      showToast("Link undangan berhasil disalin.", "success");
      setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1800);
    } catch {
      showToast("Gagal menyalin link.", "error");
    }
  };

  const handleSendWhatsAppToClient = (item: AdminInvitation) => {
    const brand = reseller?.brandName || "Kami";
    const namaKlien = (item.fullName || "").split(" ")[0] || "Kak";
    const namaAcara = item.fullName || "Acara Anda";
    const invLink = rewriteUrlToOrigin(item.linkUndangan, resellerOrigin, `/${item.id}`);
    const manageLink = `${resellerOrigin}/cek-undangan/${item.id}`;
    const scannerLink = `${resellerOrigin}/checkin/scan?id=${item.id}`;
    const pinCode = item.receptionistPin || "(cek panel kelola)";

    const proBlock = item.isPro
      ? `\n\n*Fitur Scanner Penerima Tamu (PRO)*:\n🔗 ${scannerLink}\n🔑 PIN Penerima Tamu: *${pinCode}*`
      : "";

    const msg = `Halo *${namaKlien}*! 👋\n\nUndangan digital untuk acara *${namaAcara}* sudah *SELESAI* dan aktif! 🎉\n\nLink Undangan:\n🔗 ${invLink}\n\nPanel Kelola Daftar Tamu & Ucapan:\n🔗 ${manageLink}${proBlock}\n\nTerima kasih telah mempercayakan undangan digital Anda kepada *${brand}*! Semoga acara berjalan lancar. 🙏`;
    window.open(getWhatsAppLink(item.whatsapp, msg), "_blank", "noopener,noreferrer");
  };

  const handleDownloadCover = (item: AdminInvitation) => {
    if (downloadingId) {
      showToast("Sedang mengunduh cover lain. Tunggu hingga selesai.", "error");
      return;
    }
    setDownloadingId(item.id);
    const filename = encodeURIComponent(item.shopeeOrder || item.id);
    const popupUrl = `/sandbox-tema/${encodeURIComponent(item.id)}?downloadCover=true&filename=${filename}`;
    const popup = window.open(popupUrl, "ResellerCoverCapture", "width=450,height=1000,left=-10000");
    if (!popup) {
      setDownloadingId(null);
      showToast("Popup diblokir browser. Izinkan popup untuk mengunduh cover.", "error");
      return;
    }

    let timeoutId: ReturnType<typeof setTimeout>;
    const cleanup = () => {
      if (popup && !popup.closed) popup.close();
      setDownloadingId(null);
      window.removeEventListener("message", onMessage);
      clearTimeout(timeoutId);
      if (downloadCleanupRef.current === cleanup) downloadCleanupRef.current = null;
    };

    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (
        e.data === "DOWNLOAD_COVER_DONE_" + item.id ||
        e.data === "DOWNLOAD_COVER_ERROR_" + item.id
      ) {
        cleanup();
        showToast(
          e.data === "DOWNLOAD_COVER_ERROR_" + item.id
            ? "Gagal mengunduh gambar cover."
            : "Gambar cover berhasil diunduh.",
          e.data === "DOWNLOAD_COVER_ERROR_" + item.id ? "error" : "success"
        );
      }
    };

    downloadCleanupRef.current = cleanup;
    timeoutId = setTimeout(() => {
      cleanup();
      showToast("Proses download melebihi batas waktu (15 detik).", "error");
    }, 15000);
    window.addEventListener("message", onMessage);
  };

  const handleExportRecapCsv = () => {
    if (!recapData || recapData.items.length === 0) {
      showToast("Belum ada data rekap pada bulan ini.", "error");
      return;
    }
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const headers = [
      "Tanggal Dibuat",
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
    a.download = `rekap-${reseller?.brandName.replace(/[^a-z0-9]/gi, "-").toLowerCase() || "reseller"}-${recapData.month}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("Rekap bulanan berhasil diekspor.", "success");
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsCompressingLogo(true);
    try {
      const base64 = await compressImage(file);
      setBrandForm((prev) => ({ ...prev, logoUrl: base64 }));
    } catch (err: any) {
      showToast("Gagal memproses logo: " + (err?.message || String(err)), "error");
    } finally {
      setIsCompressingLogo(false);
      e.target.value = "";
    }
  };

  const handleSaveBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandForm.brandName.trim() || !brandForm.ownerName.trim()) {
      showToast("Nama Brand dan Nama Pemilik wajib diisi.", "error");
      return;
    }
    setIsSavingBrand(true);
    try {
      const res = await fetch("/api/reseller/me", {
        method: "PATCH",
        headers: await getAuthHeaders(true),
        body: JSON.stringify(brandForm),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data?.error || "Gagal menyimpan pengaturan brand.", "error");
        return;
      }
      if (data.reseller) {
        setReseller(data.reseller as ResellerProfile);
        syncBrandForm(data.reseller as ResellerProfile);
      }
      showToast("Pengaturan brand white-label berhasil disimpan.", "success");
    } catch (err) {
      console.error(err);
      showToast("Terjadi kesalahan koneksi.", "error");
    } finally {
      setIsSavingBrand(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast("Kata sandi baru minimal 6 karakter.", "error");
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast("Konfirmasi kata sandi tidak cocok.", "error");
      return;
    }
    setIsUpdatingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setIsUpdatingPassword(false);
    if (error) {
      showToast(error.message, "error");
    } else {
      setNewPassword("");
      setConfirmPassword("");
      showToast("Kata sandi akun berhasil diperbarui.", "success");
    }
  };

  useEffect(() => {
    if (!reseller) return;
    rememberActiveBrand({
      brandName: reseller.brandName,
      logoUrl: reseller.logoUrl,
      isWhiteLabel: true,
      slug: reseller.landingSlug,
    });
  }, [reseller]);

  if (isLoadingAuth) {
    return <BrandedLoader autoDetectBrand label="Memuat Portal Reseller" />;
  }

  if (!reseller) {
    return (
      <ResellerAuth
        onAuthSuccess={(profile) => {
          setReseller(profile);
          syncBrandForm(profile);
          fetchInvitations();
        }}
      />
    );
  }

  const currentHeader = TAB_HEADERS[activeTab];
  const getTypeBadgeClass = (type: string) => {
    const t = (type || "").toLowerCase();
    if (t.includes("wedding")) return "bg-slate-900 text-white";
    if (t === "khitan") return "bg-blue-100 text-blue-800";
    if (t === "aqiqah") return "bg-emerald-100 text-emerald-800";
    return "bg-pink-100 text-pink-800";
  };

  const sidebarContent = (
    <>
      <div className="h-16 flex items-center justify-between px-5 border-b border-slate-100 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-slate-900 text-white overflow-hidden flex items-center justify-center shrink-0">
            {reseller.logoUrl ? (
              <img
                src={reseller.logoUrl}
                alt={reseller.brandName}
                className="w-full h-full object-contain bg-white p-1"
              />
            ) : (
              <Store className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-black text-slate-900 truncate leading-tight">
              {reseller.brandName}
            </p>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider truncate">
              Portal Reseller
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                if (typeof window !== "undefined" && window.innerWidth < 1024) {
                  setIsSidebarOpen(false);
                }
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer ${
                active
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate flex-1 text-left">{item.label}</span>
              {item.id === "invitations" && pendingOrders.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-black leading-none shrink-0">
                  {pendingOrders.length}
                </span>
              )}
            </button>
          );
        })}

        <div className="pt-4">
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
            <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
              Tarif Modal Anda
            </p>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Reguler</span>
              <span className="font-bold text-slate-900">
                {formatRupiah(reseller.priceRegular)}
              </span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">PRO</span>
              <span className="font-bold text-slate-900">{formatRupiah(reseller.pricePro)}</span>
            </div>
          </div>
        </div>
      </nav>

      <div className="p-3 border-t border-slate-100 bg-slate-50/70 shrink-0 space-y-1.5">
        {pushSupported && (
          <button
            type="button"
            disabled={isSubscribingPush}
            onClick={handleTogglePush}
            className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold text-xs transition-colors cursor-pointer disabled:opacity-60 ${
              pushSubscribed
                ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
                : "bg-slate-900 hover:bg-slate-800 text-white"
            }`}
          >
            {isSubscribingPush ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : pushSubscribed ? (
              <BellRing className="w-4 h-4 shrink-0" />
            ) : (
              <Bell className="w-4 h-4 shrink-0" />
            )}
            <span className="truncate">
              {pushSubscribed ? "Notifikasi Aktif" : "Aktifkan Notifikasi"}
            </span>
          </button>
        )}
        <button
          type="button"
          onClick={() => handleForceSignOut()}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 font-bold text-xs transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Keluar</span>
        </button>
      </div>
    </>
  );

  return (
    <>
      {toast && (
        <div className="fixed top-4 right-4 left-4 sm:left-auto z-[70] flex justify-center sm:justify-end pointer-events-none">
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

      <div className="flex h-[100dvh] bg-slate-50 text-slate-900 font-sans overflow-hidden">
        {/* Desktop Sidebar */}
        <aside
          className={`hidden lg:flex flex-col bg-white border-r border-slate-200/80 z-20 shrink-0 transition-all duration-300 ${
            isSidebarOpen ? "w-64" : "w-0 overflow-hidden border-r-0"
          }`}
        >
          <div className="w-64 flex flex-col h-full">{sidebarContent}</div>
        </aside>

        {/* Mobile Slide-Over Drawer */}
        {isSidebarOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <div
              className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
              onClick={() => setIsSidebarOpen(false)}
            />
            <aside className="relative w-72 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col z-10">
              {sidebarContent}
            </aside>
          </div>
        )}

        {/* Mobile Bottom Navigation */}
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] px-1 pb-[env(safe-area-inset-bottom)]">
          <div className="grid grid-cols-6 h-16 items-center">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl cursor-pointer min-w-0 ${
                    active ? "text-primary" : "text-slate-500"
                  }`}
                >
                  <div className={`relative p-1 rounded-lg ${active ? "bg-primary/10" : ""}`}>
                    <Icon className="w-4 h-4" />
                    {item.id === "invitations" && pendingOrders.length > 0 && (
                      <span className="absolute -top-1 -right-1.5 min-w-[14px] h-[14px] px-0.5 rounded-full bg-amber-500 text-white text-[8px] font-black flex items-center justify-center leading-none">
                        {pendingOrders.length}
                      </span>
                    )}
                  </div>
                  <span className="text-[9px] font-bold leading-none truncate max-w-full px-0.5">
                    {item.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <header className="h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/80 flex items-center justify-between px-4 sm:px-6 lg:px-8 shrink-0 gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setIsSidebarOpen((p) => !p)}
                className="p-2 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-black text-slate-900 truncate leading-tight">
                  {currentHeader.title}
                </h1>
                <p className="text-[11px] font-medium text-slate-500 truncate hidden sm:block">
                  {currentHeader.subtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <ResellerNotificationBell
                reseller={reseller}
                pendingOrders={pendingOrders}
                upcomingEvents={upcomingWeekInvitations.map((u) => ({
                  item: u.item,
                  daysUntil: u.upcoming.daysUntil,
                  eventDateStr: formatFriendlyDate(u.upcoming.dateStr),
                }))}
                onNavigate={(tab, opts) => {
                  setActiveTab(tab);
                  if (opts?.filterUpcoming) {
                    setExpiryFilter("upcoming7d");
                  }
                }}
                onNotify={showToast}
                soundEnabled={soundEnabled}
                onToggleSound={handleToggleSound}
                pushSubscribed={pushSubscribed}
                isSubscribingPush={isSubscribingPush}
                pushSupported={pushSupported}
                onTogglePush={handleTogglePush}
              />

              {activeTab === "invitations" && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      fetchInvitations();
                      fetchResellerProfileSilent();
                    }}
                    className="p-2 sm:px-3 sm:py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 bg-white cursor-pointer inline-flex items-center gap-1.5 text-xs font-bold"
                  >
                    <RefreshCw className={`w-4 h-4 ${isLoadingData ? "animate-spin" : ""}`} />
                    <span className="hidden sm:inline">Segarkan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("create")}
                    className="px-3 sm:px-4 py-2 rounded-xl bg-primary hover:bg-blue-600 text-white font-bold text-xs shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span className="hidden sm:inline">Buat Undangan</span>
                    <span className="sm:hidden">Buat</span>
                  </button>
                </>
              )}
            </div>
          </header>

          <main className="flex-1 overflow-y-auto px-4 py-5 sm:p-6 lg:p-8 pb-24 md:pb-8">
            <div className="max-w-7xl mx-auto space-y-5">
              {/* TAB: INVITATIONS */}
              {activeTab === "invitations" && (
                <>
                  {/* Stats Cards */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="bg-white p-4 rounded-2xl border border-slate-200/80">
                      <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                        Total Undangan
                      </span>
                      <p className="text-2xl font-black text-slate-900 mt-1">{stats.total}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{stats.active} aktif</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setExpiryFilter((p) => (p === "upcoming7d" ? "all" : "upcoming7d"))
                      }
                      className={`text-left bg-white p-4 rounded-2xl border transition-all cursor-pointer ${
                        expiryFilter === "upcoming7d"
                          ? "border-indigo-500 ring-2 ring-indigo-500/15"
                          : "border-slate-200/80 hover:border-indigo-200"
                      }`}
                    >
                      <span className="text-[10px] font-extrabold text-indigo-500 uppercase tracking-wider">
                        Acara 7 Hari Ke Depan
                      </span>
                      <p className="text-2xl font-black text-indigo-700 mt-1">
                        {upcomingWeekInvitations.length}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">Klik untuk filter H-7</p>
                    </button>
                    <div className="bg-white p-4 rounded-2xl border border-slate-200/80">
                      <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                        Order {formatMonthLabel(currentMonthStr)}
                      </span>
                      <p className="text-2xl font-black text-primary mt-1">{stats.monthOrders}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">Langsung aktif</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab("recap")}
                      className="text-left bg-white p-4 rounded-2xl border border-slate-200/80 hover:border-slate-300 transition-colors cursor-pointer"
                    >
                      <span className="text-[10px] font-extrabold text-amber-600 uppercase tracking-wider">
                        Rekap Bulan Ini
                      </span>
                      <p className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
                        {formatRupiah(stats.monthAmount)}
                      </p>
                      <p className="text-[11px] text-primary font-semibold mt-0.5">
                        Lihat rincian rekap →
                      </p>
                    </button>
                  </div>

                  {/* Pending Client Self-Orders (From White-Label Storefront Form) */}
                  {pendingOrders.length > 0 && (
                    <div className="bg-white rounded-3xl border-2 border-amber-300 shadow-xs overflow-hidden">
                      <div className="px-4 sm:px-5 py-3.5 bg-amber-50/90 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                            <Inbox className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <h2 className="text-xs sm:text-sm font-black text-amber-950">
                              Pesanan Masuk dari Formulir Klien ({pendingOrders.length})
                            </h2>
                            <p className="text-[11px] text-amber-800/90">
                              Belum aktif &amp; <strong>belum masuk tagihan modal</strong>. Klik{" "}
                              <strong>Aktifkan</strong> setelah klien menyelesaikan pembayaran.
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="divide-y divide-amber-100">
                        {pendingOrders.map((item) => {
                          const isBusy = busyPendingId === item.id;
                          const modalCost = item.isPro
                            ? reseller.pricePro
                            : reseller.priceRegular;
                          const retailPrice = item.isPro
                            ? reseller.sellPricePro
                            : reseller.sellPriceRegular;
                          return (
                            <div
                              key={item.id}
                              className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white hover:bg-amber-50/20 transition-colors"
                            >
                              <div className="min-w-0 space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-black text-slate-900 text-sm">
                                    {item.fullName}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                                    {item.theme || item.type}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                                      item.isPro
                                        ? "bg-amber-100 text-amber-900"
                                        : "bg-slate-100 text-slate-600"
                                    }`}
                                  >
                                    {item.isPro ? "Paket PRO" : "Paket Reguler"}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-500">
                                  <span>WA: {item.whatsapp}</span>
                                  <span>•</span>
                                  <span>
                                    Harga Jual: <strong className="text-slate-800">{formatRupiah(retailPrice)}</strong>
                                  </span>
                                  <span>•</span>
                                  <span>
                                    Modal saat aktif: <strong>{formatRupiah(modalCost)}</strong>
                                  </span>
                                  <span>•</span>
                                  <span>
                                    {new Date(item.createdAt).toLocaleString("id-ID", {
                                      day: "numeric",
                                      month: "short",
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })}
                                  </span>
                                </div>
                                {item.shopeeOrder && (
                                  <p className="text-[11px] text-slate-600 italic">
                                    Catatan klien: &ldquo;{item.shopeeOrder}&rdquo;
                                  </p>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleApprovePendingOrder(item)}
                                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                                >
                                  {isBusy ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  )}
                                  Aktifkan Undangan
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setSelectedInvitation(item)}
                                  className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <Edit2 className="w-3.5 h-3.5" /> Cek / Edit
                                </button>
                                {item.whatsapp && (
                                  <a
                                    href={getWhatsAppLink(
                                      item.whatsapp,
                                      `Halo Kak, pesanan undangan digital *${item.fullName}* (${item.theme || item.type}) sudah kami terima di *${reseller.brandName}*. Total ${formatRupiah(retailPrice)}. Silakan konfirmasi pembayaran agar segera kami aktifkan ya!`
                                    )}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-bold inline-flex items-center gap-1"
                                  >
                                    <Send className="w-3.5 h-3.5" /> WA
                                  </a>
                                )}
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleRejectPendingOrder(item)}
                                  className="px-3 py-2 rounded-xl bg-red-50 hover:bg-red-600 text-red-600 hover:text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 transition-colors"
                                  title="Tolak dan hapus pesanan belum dibayar"
                                >
                                  <Trash2 className="w-3.5 h-3.5" /> Tolak
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Upcoming 7 Days Spotlight */}
                  {upcomingWeekInvitations.length > 0 && (
                    <div className="bg-white rounded-2xl border border-indigo-200/80 overflow-hidden shadow-xs">
                      <button
                        type="button"
                        onClick={() => setIsUpcomingExpanded((p) => !p)}
                        className="w-full px-4 py-3 flex items-center justify-between gap-2 bg-indigo-50/70 hover:bg-indigo-50 cursor-pointer text-left"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <CalendarClock className="w-4 h-4 text-indigo-600 shrink-0" />
                          <span className="text-xs font-black text-indigo-950 truncate">
                            Acara Klien Aktif dalam 7 Hari Ke Depan ({upcomingWeekInvitations.length})
                          </span>
                        </div>
                        {isUpcomingExpanded ? (
                          <ChevronUp className="w-4 h-4 text-indigo-500 shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-indigo-500 shrink-0" />
                        )}
                      </button>
                      {isUpcomingExpanded && (
                        <div className="divide-y divide-slate-100">
                          {upcomingWeekInvitations.slice(0, 5).map(({ item, upcoming }) => (
                            <div
                              key={item.id}
                              className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => setSelectedInvitation(item)}
                                  className="font-bold text-slate-900 hover:text-primary truncate block cursor-pointer"
                                >
                                  {item.fullName}
                                </button>
                                <span className="text-[11px] text-slate-500">
                                  {formatFriendlyDate(upcoming.dateStr)} • {item.theme || item.type}
                                </span>
                              </div>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-50 text-indigo-700 border border-indigo-200 shrink-0">
                                {upcoming.label}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Search & Filter */}
                  <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3 lg:space-y-0 lg:flex lg:items-center lg:justify-between lg:gap-3">
                    <div className="relative flex-1 lg:max-w-sm">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Cari nama klien, tema, WA, atau ID..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-9 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-slate-50/50 focus:bg-white"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery("")}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 sm:flex items-center gap-2">
                      <select
                        value={typeFilter}
                        onChange={(e) => setTypeFilter(e.target.value)}
                        className="px-3 py-2.5 text-xs rounded-xl border border-slate-200 bg-white font-semibold text-slate-700 cursor-pointer"
                      >
                        <option value="all">Semua Acara</option>
                        <option value="wedding">Wedding</option>
                        <option value="khitan">Khitan</option>
                        <option value="aqiqah">Aqiqah</option>
                        <option value="birthday">Birthday</option>
                      </select>
                      <select
                        value={expiryFilter}
                        onChange={(e) => setExpiryFilter(e.target.value)}
                        className="px-3 py-2.5 text-xs rounded-xl border border-slate-200 bg-white font-semibold text-slate-700 cursor-pointer"
                      >
                        <option value="all">Semua Masa Aktif</option>
                        <option value="active">Aktif</option>
                        <option value="upcoming7d">Acara 7 Hari Ke Depan</option>
                        <option value="expired">Kedaluwarsa</option>
                      </select>
                      {hasActiveFilter && (
                        <button
                          type="button"
                          onClick={resetFilters}
                          className="col-span-2 sm:col-span-1 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Reset
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Invitation List */}
                  {isLoadingData && invitations.length === 0 ? (
                    <div className="bg-white rounded-3xl border border-slate-200/80 py-14 flex flex-col items-center justify-center text-slate-400 gap-2">
                      <Loader2 className="w-6 h-6 animate-spin text-primary" />
                      <span className="text-xs font-semibold">Memuat undangan klien...</span>
                    </div>
                  ) : paginatedInvitations.length === 0 ? (
                    <div className="bg-white rounded-3xl border border-slate-200/80 py-14 px-6 text-center">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                        <LayoutTemplate className="w-6 h-6" />
                      </div>
                      <p className="text-sm font-bold text-slate-800">
                        {invitations.length === 0
                          ? "Belum ada undangan klien"
                          : "Undangan tidak ditemukan"}
                      </p>
                      <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                        {invitations.length === 0
                          ? "Klik tombol Buat Undangan untuk membuat undangan pertama klien Anda."
                          : "Coba ubah filter atau kata kunci pencarian."}
                      </p>
                      {invitations.length === 0 && (
                        <button
                          type="button"
                          onClick={() => setActiveTab("create")}
                          className="mt-4 px-4 py-2.5 rounded-xl bg-primary hover:bg-blue-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" /> Buat Undangan Pertama
                        </button>
                      )}
                    </div>
                  ) : (
                    <>
                      {/* Mobile Card View (< lg) */}
                      <div className="lg:hidden space-y-3">
                        {paginatedInvitations.map((item) => {
                          const expired = isInvitationExpired(item.expiryDate);
                          const effectiveDate = getEffectiveEventDate(item);
                          return (
                            <div
                              key={item.id}
                              className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3 shadow-xs"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0 space-y-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <h3 className="font-black text-slate-900 text-sm">
                                      {item.fullName}
                                    </h3>
                                    <span
                                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase inline-flex items-center gap-1 ${getTypeBadgeClass(
                                        item.type
                                      )}`}
                                    >
                                      {item.type?.toLowerCase().includes("wedding") && (
                                        <Heart className="w-2.5 h-2.5" />
                                      )}
                                      {item.type}
                                    </span>
                                    <span
                                      className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase border ${
                                        item.isPro
                                          ? "bg-amber-50 text-amber-800 border-amber-200"
                                          : "bg-slate-100 text-slate-600 border-slate-200"
                                      }`}
                                    >
                                      {item.isPro ? "PRO" : "Reguler"}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-slate-500">
                                    <Palette className="w-3 h-3 inline mr-1 text-slate-400" />
                                    {item.theme || "Default"}
                                    {effectiveDate ? ` • ${formatFriendlyDate(effectiveDate)}` : ""}
                                  </p>
                                </div>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase shrink-0 ${
                                    expired
                                      ? "bg-red-50 text-red-700"
                                      : "bg-emerald-50 text-emerald-700"
                                  }`}
                                >
                                  {expired ? "Expired" : "Aktif"}
                                </span>
                              </div>

                              <div className="grid grid-cols-2 gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setSelectedInvitation(item)}
                                  className="py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" /> Edit Detail
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSendWhatsAppToClient(item)}
                                  className="py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                  <Send className="w-3.5 h-3.5" /> Kirim WA Klien
                                </button>
                              </div>

                              <div className="grid grid-cols-4 gap-1.5 pt-1 border-t border-slate-100">
                                <button
                                  type="button"
                                  onClick={() => handleCopyLink(item)}
                                  className="py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  {copiedId === item.id ? (
                                    <Check className="w-3 h-3 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                  Link
                                </button>
                                <a
                                  href={rewriteUrlToOrigin(item.linkUndangan, resellerOrigin, `/${item.id}`)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold inline-flex items-center justify-center gap-1"
                                >
                                  <ExternalLink className="w-3 h-3" /> Buka
                                </a>
                                <a
                                  href={`${resellerOrigin}/cek-undangan/${item.id}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold inline-flex items-center justify-center gap-1"
                                >
                                  <Users className="w-3 h-3" /> Tamu
                                </a>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadCover(item)}
                                  disabled={downloadingId === item.id}
                                  className="py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                                >
                                  {downloadingId === item.id ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <ImageDown className="w-3 h-3" />
                                  )}
                                  Cover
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
                                <th className="px-5 py-3.5">Klien & Tema</th>
                                <th className="px-4 py-3.5">Tanggal Acara</th>
                                <th className="px-4 py-3.5">Paket & Rekap</th>
                                <th className="px-5 py-3.5 text-right">Aksi Cepat</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {paginatedInvitations.map((item) => {
                                const expired = isInvitationExpired(item.expiryDate);
                                const effectiveDate = getEffectiveEventDate(item);
                                return (
                                  <tr
                                    key={item.id}
                                    className="hover:bg-slate-50/70 transition-colors"
                                  >
                                    <td className="px-5 py-3.5">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <button
                                          type="button"
                                          onClick={() => setSelectedInvitation(item)}
                                          className="font-extrabold text-slate-900 text-sm hover:text-primary cursor-pointer text-left"
                                        >
                                          {item.fullName}
                                        </button>
                                        <span
                                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${getTypeBadgeClass(
                                            item.type
                                          )}`}
                                        >
                                          {item.type}
                                        </span>
                                        <span
                                          className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                                            expired
                                              ? "bg-red-100 text-red-700"
                                              : "bg-emerald-100 text-emerald-700"
                                          }`}
                                        >
                                          {expired ? "Expired" : "Aktif"}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-1">
                                        <span>{item.theme || "Default"}</span>
                                        <span>•</span>
                                        <span className="inline-flex items-center gap-1">
                                          <Phone className="w-3 h-3" /> {item.whatsapp}
                                        </span>
                                      </div>
                                    </td>
                                    <td className="px-4 py-3.5">
                                      <p className="font-bold text-slate-800">
                                        {effectiveDate ? formatFriendlyDate(effectiveDate) : "—"}
                                      </p>
                                      {item.eventTime && (
                                        <p className="text-[11px] text-slate-400">
                                          {formatFriendlyTime(item.eventTime)}
                                        </p>
                                      )}
                                    </td>
                                    <td className="px-4 py-3.5">
                                      <div className="flex items-center gap-1.5">
                                        <span
                                          className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                                            item.isPro
                                              ? "bg-amber-50 text-amber-800 border border-amber-200"
                                              : "bg-slate-100 text-slate-600"
                                          }`}
                                        >
                                          {item.isPro ? "PRO" : "Reguler"}
                                        </span>
                                        <span className="font-bold text-slate-800">
                                          {formatRupiah(
                                            item.resellerUnitPrice ||
                                              (item.isPro
                                                ? reseller.pricePro
                                                : reseller.priceRegular)
                                          )}
                                        </span>
                                      </div>
                                      <span
                                        className={`text-[10px] font-bold block mt-0.5 ${
                                          item.resellerBillingStatus === "paid"
                                            ? "text-emerald-600"
                                            : "text-amber-600"
                                        }`}
                                      >
                                        {item.resellerBillingStatus === "paid"
                                          ? "Lunas"
                                          : "Masuk Rekap"}
                                      </span>
                                    </td>
                                    <td className="px-5 py-3.5">
                                      <div className="flex items-center justify-end gap-1.5">
                                        <button
                                          type="button"
                                          onClick={() => handleCopyLink(item)}
                                          className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                                          title="Salin link undangan"
                                        >
                                          {copiedId === item.id ? (
                                            <Check className="w-4 h-4 text-emerald-600" />
                                          ) : (
                                            <Copy className="w-4 h-4" />
                                          )}
                                        </button>
                                        <a
                                          href={rewriteUrlToOrigin(
                                            item.linkUndangan,
                                            resellerOrigin,
                                            `/${item.id}`
                                          )}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                                          title="Buka undangan"
                                        >
                                          <ExternalLink className="w-4 h-4" />
                                        </a>
                                        <a
                                          href={`${resellerOrigin}/cek-undangan/${item.id}`}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="p-2 rounded-xl text-slate-500 hover:text-blue-600 hover:bg-blue-50"
                                          title="Panel Kelola Tamu"
                                        >
                                          <Users className="w-4 h-4" />
                                        </a>
                                        <button
                                          type="button"
                                          onClick={() => handleDownloadCover(item)}
                                          disabled={downloadingId === item.id}
                                          className="p-2 rounded-xl text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer disabled:opacity-50"
                                          title="Download Cover JPG"
                                        >
                                          {downloadingId === item.id ? (
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                          ) : (
                                            <ImageDown className="w-4 h-4" />
                                          )}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleSendWhatsAppToClient(item)}
                                          className="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                                          title="Kirim link ke WA klien"
                                        >
                                          <Send className="w-3.5 h-3.5" /> WA
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setSelectedInvitation(item)}
                                          className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                                        >
                                          <Eye className="w-3.5 h-3.5" /> Edit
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

                      {totalPages > 1 && (
                        <div className="bg-white rounded-2xl border border-slate-200/80 px-4 py-3 flex items-center justify-between text-xs">
                          <span className="text-slate-500">
                            Halaman <strong>{currentPage}</strong> dari <strong>{totalPages}</strong>
                          </span>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              disabled={currentPage === 1}
                              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white disabled:opacity-40 font-bold cursor-pointer"
                            >
                              Sebelumnya
                            </button>
                            <button
                              type="button"
                              disabled={currentPage === totalPages}
                              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white disabled:opacity-40 font-bold cursor-pointer"
                            >
                              Selanjutnya
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </>
              )}

              {/* TAB: CREATE (Official /formulir 4-step wizard) */}
              {activeTab === "create" && (
                <ResellerFormulirWizard
                  brandName={reseller.brandName}
                  baseOrigin={resellerOrigin}
                  priceInfo={{ regular: reseller.priceRegular, pro: reseller.pricePro }}
                  onCreated={(created) => {
                    setInvitations((prev) => [created, ...prev]);
                  }}
                  onBackToList={() => setActiveTab("invitations")}
                  onNotify={showToast}
                />
              )}

              {/* TAB: LANDING PAGE / STOREFRONT */}
              {activeTab === "landing" && (
                <ResellerLandingTab
                  reseller={reseller}
                  onUpdated={(updated) => {
                    setReseller(updated);
                    syncBrandForm(updated);
                  }}
                  onNotify={showToast}
                />
              )}

              {/* TAB: GUESTBOOK */}
              {activeTab === "guestbook" && (
                <GuestbookManager
                  onNotify={showToast}
                  apiBasePath="/api/reseller/comments"
                  baseOrigin={resellerOrigin}
                />
              )}

              {/* TAB: RECAP */}
              {activeTab === "recap" && (
                <div className="space-y-4">
                  <div className="bg-white p-4 rounded-2xl border border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="month"
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(e.target.value)}
                        className="px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-white text-slate-800 cursor-pointer"
                      />
                      <button
                        type="button"
                        onClick={() => fetchRecap(selectedMonth)}
                        className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
                      >
                        <RefreshCw className={`w-4 h-4 ${isLoadingRecap ? "animate-spin" : ""}`} />
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      {recapData && recapData.items.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setShowInvoiceModal(true)}
                          className="px-4 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <FileText className="w-4 h-4" /> Lihat / Cetak Invoice
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleExportRecapCsv}
                        className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-4 h-4" /> Ekspor CSV
                      </button>
                    </div>
                  </div>

                  {recapData && (
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                      <div className="bg-white p-4 rounded-2xl border border-slate-200/80">
                        <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                          Total Order ({formatMonthLabel(recapData.month)})
                        </span>
                        <p className="text-2xl font-black text-slate-900 mt-1">
                          {recapData.summary.totalOrders}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {recapData.summary.regularCount} Reguler • {recapData.summary.proCount}{" "}
                          PRO
                        </p>
                      </div>
                      <div className="bg-white p-4 rounded-2xl border border-slate-200/80">
                        <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                          Total Tagihan
                        </span>
                        <p className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
                          {formatRupiah(recapData.summary.totalAmount)}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Reg {formatRupiah(recapData.pricing.priceRegular)} / PRO{" "}
                          {formatRupiah(recapData.pricing.pricePro)}
                        </p>
                      </div>
                      <div className="bg-white p-4 rounded-2xl border border-emerald-200/80">
                        <span className="text-[10px] font-extrabold text-emerald-600 uppercase tracking-wider">
                          Sudah Lunas
                        </span>
                        <p className="text-xl sm:text-2xl font-black text-emerald-700 mt-1">
                          {formatRupiah(recapData.summary.paidAmount)}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {recapData.summary.paidCount} undangan
                        </p>
                      </div>
                      <div className="bg-white p-4 rounded-2xl border border-amber-200/80">
                        <span className="text-[10px] font-extrabold text-amber-600 uppercase tracking-wider">
                          Belum Dibayar
                        </span>
                        <p className="text-xl sm:text-2xl font-black text-amber-600 mt-1">
                          {formatRupiah(recapData.summary.unpaidAmount)}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {recapData.summary.unpaidCount} undangan
                        </p>
                      </div>
                    </div>
                  )}

                  {isLoadingRecap ? (
                    <div className="bg-white rounded-3xl border border-slate-200/80 py-14 flex flex-col items-center justify-center text-slate-400 gap-2">
                      <Loader2 className="w-6 h-6 animate-spin text-primary" />
                      <span className="text-xs font-semibold">Memuat rekap bulanan...</span>
                    </div>
                  ) : !recapData || recapData.items.length === 0 ? (
                    <div className="bg-white rounded-3xl border border-slate-200/80 py-14 px-6 text-center">
                      <p className="text-sm font-bold text-slate-800">
                        Belum ada undangan pada {formatMonthLabel(selectedMonth)}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Undangan yang Anda buat akan otomatis masuk ke rekap bulan berjalan.
                      </p>
                    </div>
                  ) : (
                    <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden divide-y divide-slate-100">
                      {recapData.items.map((item) => (
                        <div
                          key={item.id}
                          className="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-slate-900">{item.fullName}</span>
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">
                                {item.theme || item.type}
                              </span>
                              {item.isPro && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 text-[10px] font-extrabold">
                                  PRO
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              {new Date(item.createdAt).toLocaleDateString("id-ID", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </p>
                          </div>
                          <div className="flex items-center justify-between sm:justify-end gap-3">
                            <span className="font-extrabold text-slate-800">
                              {formatRupiah(item.unitPrice)}
                            </span>
                            <span
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold inline-flex items-center gap-1 ${
                                item.billingStatus === "paid"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-amber-50 text-amber-800 border border-amber-200"
                              }`}
                            >
                              {item.billingStatus === "paid" ? (
                                <>
                                  <CheckCircle2 className="w-3 h-3" /> Lunas
                                </>
                              ) : (
                                <>
                                  <Clock className="w-3 h-3" /> Belum Bayar
                                </>
                              )}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB: BRAND & ACCOUNT */}
              {activeTab === "brand" && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <form
                    onSubmit={handleSaveBrand}
                    className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-4 shadow-xs"
                  >
                    <div>
                      <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                        <Store className="w-4 h-4 text-primary" /> Branding White-Label
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Nama brand, logo, dan footer ini akan tampil pada seluruh undangan klien
                        Anda.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="text-[11px] font-bold text-slate-600 block mb-1">
                          Nama Brand / Toko *
                        </label>
                        <input
                          type="text"
                          required
                          value={brandForm.brandName}
                          onChange={(e) =>
                            setBrandForm((p) => ({ ...p, brandName: e.target.value }))
                          }
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-600 block mb-1">
                          Nama Pemilik *
                        </label>
                        <input
                          type="text"
                          required
                          value={brandForm.ownerName}
                          onChange={(e) =>
                            setBrandForm((p) => ({ ...p, ownerName: e.target.value }))
                          }
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-600 block mb-1">
                        No. WhatsApp Bisnis
                      </label>
                      <input
                        type="text"
                        value={brandForm.whatsapp}
                        onChange={(e) => setBrandForm((p) => ({ ...p, whatsapp: e.target.value }))}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-600 block mb-1">
                        Logo Brand
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={brandForm.logoUrl}
                          onChange={(e) => setBrandForm((p) => ({ ...p, logoUrl: e.target.value }))}
                          placeholder="https://... atau unggah"
                          className="flex-1 px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                        />
                        <input
                          type="file"
                          accept="image/*"
                          id="reseller-self-logo"
                          className="hidden"
                          onChange={handleLogoUpload}
                          disabled={isCompressingLogo}
                        />
                        <label
                          htmlFor="reseller-self-logo"
                          className="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          {isCompressingLogo ? "..." : "Unggah"}
                        </label>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-600 block mb-1">
                        Teks Footer Undangan
                      </label>
                      <input
                        type="text"
                        value={brandForm.footerText}
                        onChange={(e) =>
                          setBrandForm((p) => ({ ...p, footerText: e.target.value }))
                        }
                        placeholder={`© 2026 ${brandForm.brandName || "Brand Anda"}. All rights reserved.`}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>

                    <label className="flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={brandForm.hideBrandFooter}
                        onChange={(e) =>
                          setBrandForm((p) => ({ ...p, hideBrandFooter: e.target.checked }))
                        }
                        className="w-4 h-4 rounded accent-slate-900"
                      />
                      <span className="text-xs font-semibold text-slate-700">
                        Sembunyikan footer brand di halaman undangan klien
                      </span>
                    </label>

                    {/* Live Footer Preview */}
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-center space-y-2">
                      <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">
                        Pratinjau Footer Undangan
                      </span>
                      {brandForm.hideBrandFooter ? (
                        <p className="text-xs text-slate-400 italic">
                          Footer disembunyikan (tampilan polos tanpa nama brand)
                        </p>
                      ) : (
                        <div className="flex flex-col items-center gap-1.5 py-2">
                          {brandForm.logoUrl && (
                            <img
                              src={brandForm.logoUrl}
                              alt="Logo Preview"
                              className="h-7 w-auto object-contain"
                            />
                          )}
                          <p className="text-[11px] text-slate-600 font-medium">
                            {brandForm.footerText.trim() ||
                              `© 2026 ${brandForm.brandName || "Brand Anda"}. All rights reserved.`}
                          </p>
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={isSavingBrand}
                      className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {isSavingBrand ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      Simpan Pengaturan Brand
                    </button>
                  </form>

                  {/* Password Change Card */}
                  <form
                    onSubmit={handleUpdatePassword}
                    className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-4 shadow-xs h-fit"
                  >
                    <div>
                      <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                        <Lock className="w-4 h-4 text-primary" /> Keamanan Kata Sandi
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Email login: <span className="font-mono font-bold">{reseller.email}</span>
                      </p>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-600 block mb-1">
                        Kata Sandi Baru
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? "text" : "password"}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Minimal 6 karakter"
                          className="w-full pl-3 pr-10 py-2.5 rounded-xl border border-slate-200 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((p) => !p)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-600 block mb-1">
                        Konfirmasi Kata Sandi Baru
                      </label>
                      <input
                        type={showPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Ketik ulang kata sandi baru"
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isUpdatingPassword || !newPassword}
                      className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-primary hover:bg-blue-600 disabled:bg-blue-300 text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {isUpdatingPassword ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      Perbarui Kata Sandi
                    </button>
                  </form>
                </div>
              )}
            </div>
          </main>
        </div>
      </div>

      {/* Edit Detail Modal (Reseller Mode -> No Sandbox / No Delete) */}
      {selectedInvitation && (
        <InvitationDetailModal
          invitation={selectedInvitation}
          musicCatalog={musicCatalog}
          apiBasePath="/api/reseller/invitations"
          isResellerMode={true}
          baseOrigin={resellerOrigin}
          onClose={() => setSelectedInvitation(null)}
          onNotify={showToast}
          onUpdated={(updated) => {
            setInvitations((prev) =>
              prev.map((item) => (item.id === updated.id ? updated : item))
            );
            setSelectedInvitation(updated);
          }}
        />
      )}

      {/* Monthly Invoice Modal (Reseller View) */}
      {showInvoiceModal && recapData && reseller && (
        <ResellerInvoiceModal
          mode="reseller"
          month={recapData.month}
          invoice={{
            resellerId: reseller.id,
            brandName: reseller.brandName,
            ownerName: reseller.ownerName,
            email: reseller.email,
            whatsapp: reseller.whatsapp,
            totalOrders: recapData.summary.totalOrders,
            regularCount: recapData.summary.regularCount,
            proCount: recapData.summary.proCount,
            totalAmount: recapData.summary.totalAmount,
            paidAmount: recapData.summary.paidAmount,
            unpaidAmount: recapData.summary.unpaidAmount,
            paidCount: recapData.summary.paidCount,
            unpaidCount: recapData.summary.unpaidCount,
            invitations: recapData.items,
          }}
          onClose={() => setShowInvoiceModal(false)}
          onNotify={showToast}
        />
      )}
    </>
  );
}
