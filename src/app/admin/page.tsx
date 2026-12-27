"use client";

import { useEffect, useState, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { supabase } from "../../utils/supabase";
import AdminAuth from "../../components/admin/AdminAuth";
import AdminSidebar from "../../components/admin/AdminSidebar";
import AdminNotificationBell, {
  playAdminNotificationChime,
  sendAdminTestPush,
  subscribeAdminPush,
  unsubscribeAdminPush,
} from "../../components/admin/AdminNotificationBell";
import BrandedLoader from "../../components/BrandedLoader";

const MediaManager = dynamic(() => import("../../components/admin/MediaManager"), { ssr: false });
const MusicManager = dynamic(() => import("../../components/admin/MusicManager"), { ssr: false });
const GuestbookManager = dynamic(() => import("../../components/admin/GuestbookManager"), {
  ssr: false,
});
const AnalyticsDashboard = dynamic(() => import("../../components/admin/AnalyticsDashboard"), {
  ssr: false,
});
const ResellerManager = dynamic(() => import("../../components/admin/ResellerManager"), {
  ssr: false,
});
const InvitationDetailModal = dynamic(
  () => import("../../components/admin/InvitationDetailModal"),
  { ssr: false }
);
const CreateInvitationModal = dynamic(
  () => import("../../components/admin/CreateInvitationModal"),
  { ssr: false }
);
import {
  type AdminInvitation,
  type AdminTab,
  type MusicCatalogItem,
  DEFAULT_MUSIC_CATALOG,
  formatFriendlyDate,
  formatFriendlyTime,
  getWhatsAppLink,
  getAuthHeaders,
  isInvitationExpired,
  getUpcomingActiveEvent,
  getEffectiveEventDate,
} from "../../components/admin/types";
import {
  Lock,
  Loader2,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  Save,
  Trash2,
  ExternalLink,
  Users,
  Eye,
  X,
  Plus,
  ImageDown,
  Menu,
  Heart,
  Palette,
  Phone,
  ShoppingBag,
  Link2,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  EyeOff,
  FileText,
  Calendar,
  CalendarClock,
  ShieldAlert,
  Send,
  Store,
} from "lucide-react";

const TAB_HEADERS: Record<AdminTab, { title: string; subtitle: string }> = {
  dashboard: {
    title: "Manajemen Undangan",
    subtitle: "Kelola pesanan, status pengerjaan, dan tautan undangan klien",
  },
  resellers: {
    title: "Reseller & Rekap Bulanan",
    subtitle: "Buat akun reseller manual, atur tarif modal & white-label, dan kelola rekap tagihan bulanan",
  },
  analytics: {
    title: "Analitik & Statistik",
    subtitle: "Pantau tren undangan, tema terpopuler, dan respon tamu",
  },
  media: {
    title: "Pengelola Media",
    subtitle: "Kelola folder foto bawaan dan unggahan undangan klien",
  },
  music: {
    title: "Pengelola Musik",
    subtitle: "Atur katalog lagu latar untuk semua tema undangan",
  },
  guestbook: {
    title: "Buku Tamu & Ucapan",
    subtitle: "Moderasi dan ekspor ucapan doa restu dari seluruh undangan",
  },
  settings: {
    title: "Pengaturan Akun",
    subtitle: "Perbarui kata sandi dan keamanan akses admin",
  },
};

export default function AdminDashboard() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [activeAdminTab, setActiveAdminTab] = useState<AdminTab>("dashboard");

  // Toast notification state
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const showToast = useCallback((message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Settings password state
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<{ text: string; type: "success" | "error" } | null>(
    null
  );

  // Dashboard Data States
  const [invitations, setInvitations] = useState<AdminInvitation[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [expiryFilter, setExpiryFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState<"all" | "direct" | "reseller">("all");
  const [currentPage, setCurrentPage] = useState(1);

  // Inline editing & expanded link section on mobile
  const [editedRows, setEditedRows] = useState<Record<string, Partial<AdminInvitation>>>({});
  const [savingRows, setSavingRows] = useState<Record<string, boolean>>({});
  const [expandedLinksId, setExpandedLinksId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const downloadCleanupRef = useRef<(() => void) | null>(null);
  const [isUpcomingExpanded, setIsUpcomingExpanded] = useState(true);

  // Modals
  const [selectedInvitation, setSelectedInvitation] = useState<AdminInvitation | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [invitationToDelete, setInvitationToDelete] = useState<{ id: string; name: string } | null>(
    null
  );
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  // Admin Notifications (Push + In-App Bell + Sound + Silent Auto-Sync)
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [pushSupported, setPushSupported] = useState(false);
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushPermission, setPushPermission] = useState<NotificationPermission | "unsupported">(
    "unsupported"
  );
  const [isSubscribingPush, setIsSubscribingPush] = useState(false);
  const [isTestingPush, setIsTestingPush] = useState(false);
  const knownOrderIdsRef = useRef<Set<string> | null>(null);
  const soundEnabledRef = useRef(true);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    try {
      const savedSound = localStorage.getItem("bintarti_admin_notif_sound");
      if (savedSound === "false") setSoundEnabled(false);
    } catch {
      // ignore
    }
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("bintarti_admin_notif_sound", String(next));
      } catch {
        // ignore
      }
      if (next) playAdminNotificationChime();
      return next;
    });
  }, []);

  // Detect push support, permission, and silently re-sync existing admin subscription (resets reseller_id = null!)
  useEffect(() => {
    if (!isAuthenticated || typeof window === "undefined") return;
    const supported = "serviceWorker" in navigator && "PushManager" in window;
    setPushSupported(supported);
    if ("Notification" in window) {
      setPushPermission(Notification.permission);
    }
    if (!supported) return;

    let cancelled = false;
    (async () => {
      try {
        await navigator.serviceWorker.register("/sw.js");
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (cancelled) return;
        const hasGranted = "Notification" in window && Notification.permission === "granted";
        setPushSubscribed(Boolean(sub && hasGranted));

        // Silently re-sync existing subscription to Admin endpoint (reseller_id = null)
        if (sub && hasGranted) {
          fetch("/api/push-subscribe", {
            method: "POST",
            headers: await getAuthHeaders(true),
            body: JSON.stringify({ subscription: sub.toJSON() }),
          }).catch(() => {});
        }
      } catch {
        // ignore
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const handleSyncAdminPush = useCallback(async () => {
    setIsSubscribingPush(true);
    try {
      const result = await subscribeAdminPush();
      if (result.permission) setPushPermission(result.permission);
      if (result.ok) {
        setPushSubscribed(true);
        showToast(result.message, "success");
      } else {
        showToast(result.message, "error");
      }
    } finally {
      setIsSubscribingPush(false);
    }
  }, [showToast]);

  const handleDisableAdminPush = useCallback(async () => {
    setIsSubscribingPush(true);
    try {
      const result = await unsubscribeAdminPush();
      if (result.ok) {
        setPushSubscribed(false);
        showToast(result.message, "success");
      } else {
        showToast(result.message, "error");
      }
    } finally {
      setIsSubscribingPush(false);
    }
  }, [showToast]);

  const handleTestAdminPush = useCallback(async () => {
    setIsTestingPush(true);
    try {
      const result = await sendAdminTestPush();
      showToast(result.message, result.ok ? "success" : "error");
    } finally {
      setIsTestingPush(false);
    }
  }, [showToast]);

  // Global Music Catalog
  const [musicCatalog, setMusicCatalog] = useState<MusicCatalogItem[]>(DEFAULT_MUSIC_CATALOG);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setIsSidebarOpen(false);
      } else {
        setIsSidebarOpen(true);
      }
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const loadMusicCatalog = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/music");
      if (res.ok) {
        const dbMusic = await res.json();
        const filteredDbMusic = (Array.isArray(dbMusic) ? dbMusic : []).filter(
          (m: any) => m.url !== "" && m.url !== "custom"
        );
        setMusicCatalog([...DEFAULT_MUSIC_CATALOG, ...filteredDbMusic]);
      }
    } catch (error) {
      console.error("Failed to load global music catalog", error);
    }
  }, []);

  const fetchInvitations = useCallback(
    async (silent = false) => {
      if (!silent) setIsLoadingData(true);
      try {
        const res = await fetch(`/api/admin/invitations?_t=${Date.now()}`, {
          headers: await getAuthHeaders(),
          cache: "no-store",
        });

        if (res.status === 401) {
          sessionStorage.removeItem("bintarti_admin_authenticated");
          setIsAuthenticated(false);
          setInvitations([]);
          if (!silent) showToast("Sesi admin telah berakhir. Silakan login ulang.", "error");
          return false;
        }

        if (res.ok) {
          const data = await res.json();
          const processedData: AdminInvitation[] = (Array.isArray(data) ? data : []).map(
            (item: any) => {
              let weddingData = item.weddingData || null;
              let cleanNotes = item.notes || "";
              if (item.type?.toLowerCase().includes("wedding") && item.notes) {
                try {
                  const parsed = JSON.parse(item.notes);
                  if (parsed && typeof parsed === "object") {
                    const { adminNoteText, ...rest } = parsed;
                    weddingData = rest;
                    cleanNotes = adminNoteText || "";
                  }
                } catch {
                  // notes is plain text
                }
              }
              return { ...item, notes: cleanNotes, weddingData };
            }
          );

          // Detect newly arrived orders during background sync
          const nextIds = new Set(processedData.map((it) => it.id));
          if (knownOrderIdsRef.current && silent) {
            const newlyArrived = processedData.filter(
              (it) => !knownOrderIdsRef.current!.has(it.id)
            );
            if (newlyArrived.length > 0) {
              const latest = newlyArrived[0];
              if (soundEnabledRef.current) {
                playAdminNotificationChime();
              }
              showToast(
                newlyArrived.length === 1
                  ? `Pesanan baru masuk: ${latest.fullName || latest.id} (${
                      latest.theme || latest.type
                    })`
                  : `${newlyArrived.length} pesanan baru masuk!`,
                "success"
              );
              if (
                typeof window !== "undefined" &&
                "Notification" in window &&
                Notification.permission === "granted" &&
                document.hidden
              ) {
                try {
                  new Notification("Pesanan Baru Masuk!", {
                    body: `${latest.fullName || latest.id} • ${latest.theme || latest.type}`,
                    icon: "/icon.png",
                  });
                } catch {
                  // ignore
                }
              }
            }
          }
          knownOrderIdsRef.current = nextIds;

          setInvitations(processedData);
          return true;
        }
        return false;
      } catch (err) {
        console.error("Error loading dashboard data:", err);
        if (!silent) showToast("Gagal memuat data undangan.", "error");
        return false;
      } finally {
        if (!silent) setIsLoadingData(false);
      }
    },
    [showToast]
  );

  // Silent background auto-sync every 30s & on tab focus so new orders appear & chime automatically
  useEffect(() => {
    if (!isAuthenticated) return;
    const poll = () => {
      if (document.visibilityState === "visible") {
        fetchInvitations(true);
      }
    };
    const intervalId = setInterval(poll, 30_000);
    window.addEventListener("focus", poll);
    return () => {
      clearInterval(intervalId);
      window.removeEventListener("focus", poll);
    };
  }, [isAuthenticated, fetchInvitations]);

  useEffect(() => {
    loadMusicCatalog();
  }, [loadMusicCatalog]);

  useEffect(() => {
    let active = true;
    const isResellerSession = (session: any) =>
      String(session?.user?.app_metadata?.role || "").toLowerCase() === "reseller";

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!active) return;
      if (session && !isResellerSession(session)) {
        setIsAuthenticated(true);
        fetchInvitations();
      }
      setIsLoadingAuth(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "SIGNED_OUT" || !session || isResellerSession(session)) {
        sessionStorage.removeItem("bintarti_admin_authenticated");
        setIsAuthenticated(false);
        setInvitations([]);
      } else if (event === "SIGNED_IN") {
        setIsAuthenticated(true);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
      downloadCleanupRef.current?.();
    };
  }, [fetchInvitations]);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsMsg(null);

    if (!newPassword.trim() || newPassword.length < 6) {
      setSettingsMsg({ text: "Kata sandi baru minimal 6 karakter.", type: "error" });
      return;
    }
    if (!confirmPassword || newPassword !== confirmPassword) {
      setSettingsMsg({ text: "Konfirmasi kata sandi wajib diisi dan harus cocok.", type: "error" });
      return;
    }

    setIsUpdatingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setIsUpdatingPassword(false);

    if (error) {
      setSettingsMsg({ text: error.message, type: "error" });
    } else {
      setSettingsMsg({ text: "Kata sandi berhasil diperbarui.", type: "success" });
      setNewPassword("");
      setConfirmPassword("");
      showToast("Kata sandi admin berhasil diperbarui.", "success");
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    sessionStorage.removeItem("bintarti_admin_authenticated");
    sessionStorage.removeItem("bintarti_admin_pin");
    setIsAuthenticated(false);
    setInvitations([]);
    setEditedRows({});
    setExpiryFilter("all");
    setStatusFilter("all");
    setTypeFilter("all");
    setSourceFilter("all");
    setSearchQuery("");
    setActiveAdminTab("dashboard");
  };

  const handleFieldChange = (id: string, field: keyof AdminInvitation, value: any) => {
    const original = invitations.find((item) => item.id === id);
    if (!original) return;

    setEditedRows((prev) => {
      const currentEdit = prev[id] || {};
      const updatedEdit = { ...currentEdit, [field]: value };

      const isStatusChanged =
        updatedEdit.status !== undefined && updatedEdit.status !== original.status;
      const isLinkUndanganChanged =
        updatedEdit.linkUndangan !== undefined &&
        updatedEdit.linkUndangan !== original.linkUndangan;
      const isLinkTamuChanged =
        updatedEdit.linkTamu !== undefined && updatedEdit.linkTamu !== original.linkTamu;
      const isProChanged =
        updatedEdit.isPro !== undefined && updatedEdit.isPro !== original.isPro;

      if (!isStatusChanged && !isLinkUndanganChanged && !isLinkTamuChanged && !isProChanged) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }

      return { ...prev, [id]: updatedEdit };
    });
  };

  const handleSendWhatsAppCompletion = (item: AdminInvitation) => {
    const namaKlien = (item.fullName || "").split(" ")[0] || "Klien";
    const namaAcara = item.fullName || "Acara Anda";
    const manageLink = `https://bintarti.store/cek-undangan/${item.id}`;
    const scannerLink = `https://bintarti.store/checkin/scan?id=${item.id}`;
    const pinCode = item.receptionistPin || "(cek panel admin)";

    const proMessage = item.isPro
      ? `*Fitur Scanner Penerima Tamu (PRO)*:\nGunakan link pemindai & PIN berikut untuk penerima tamu Anda di hari-H:\n🔗 ${scannerLink}\n🔑 PIN Otorisasi Receptionist: *${pinCode}*`
      : `*Catatan*: Untuk mengaktifkan fitur Scanner Penerima Tamu di pintu masuk dan analitik kehadiran real-time, silakan hubungi admin untuk upgrade ke versi PRO.`;

    let message = `Halo *${namaKlien}*! 👋\n\nKabar gembira, undangan digital Anda untuk acara *${namaAcara}* telah *SELESAI* dibuat dan aktif! 🎉`;

    if (item.linkUndangan) {
      message += `\n\nPratinjau Undangan Anda:\n🔗 ${item.linkUndangan}`;
    }

    message += `\n\nAnda sekarang dapat mengelola daftar tamu, memantau kehadiran, dan membagikan undangan Anda melalui tautan Panel Kelola berikut:\n🔗 ${manageLink}\n\n${proMessage}\n\nTerima kasih telah mempercayakan undangan digital Anda kepada Bintarti! Semoga acara berjalan lancar. 🙏`;

    window.open(getWhatsAppLink(item.whatsapp, message), "_blank");
  };

  const handleSaveRow = async (id: string) => {
    const edits = editedRows[id];
    if (!edits) return;

    setSavingRows((prev) => ({ ...prev, [id]: true }));
    try {
      const res = await fetch("/api/admin/invitations", {
        method: "PATCH",
        headers: await getAuthHeaders(true),
        body: JSON.stringify({ id, ...edits }),
      });

      if (res.status === 401) {
        sessionStorage.removeItem("bintarti_admin_authenticated");
        setIsAuthenticated(false);
        setInvitations([]);
        showToast("Sesi admin telah berakhir. Silakan login ulang.", "error");
        return;
      }

      if (res.ok) {
        const originalItem = invitations.find((item) => item.id === id);
        const mergedItem = originalItem ? { ...originalItem, ...edits } : null;

        setInvitations((prev) =>
          prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: edits.status !== undefined ? edits.status : item.status,
                  linkUndangan:
                    edits.linkUndangan !== undefined ? edits.linkUndangan : item.linkUndangan,
                  linkTamu: edits.linkTamu !== undefined ? edits.linkTamu : item.linkTamu,
                  isPro: edits.isPro !== undefined ? edits.isPro : item.isPro,
                }
              : item
          )
        );

        setEditedRows((prev) => {
          const copy = { ...prev };
          delete copy[id];
          return copy;
        });

        showToast("Perubahan berhasil disimpan.", "success");

        if (edits.status && edits.status.toLowerCase() === "selesai" && mergedItem) {
          setTimeout(() => {
            if (
              confirm(
                "Status undangan berhasil diubah menjadi 'Selesai'. Kirim pesan WhatsApp pemberitahuan otomatis ke klien sekarang?"
              )
            ) {
              handleSendWhatsAppCompletion(mergedItem);
            }
          }, 120);
        }
      } else {
        showToast("Gagal menyimpan perubahan.", "error");
      }
    } catch (err) {
      console.error("Save row error:", err);
      showToast("Terjadi kesalahan koneksi saat menyimpan.", "error");
    } finally {
      setSavingRows((prev) => ({ ...prev, [id]: false }));
    }
  };

  const handleDownloadCover = (item: AdminInvitation) => {
    if (downloadingId) {
      showToast("Sedang mengunduh cover lain. Tunggu hingga selesai.", "error");
      return;
    }

    setDownloadingId(item.id);

    const filename = encodeURIComponent(item.shopeeOrder || item.id);
    const encodedId = encodeURIComponent(item.id);
    const popupUrl = `/sandbox-tema/${encodedId}?downloadCover=true&filename=${filename}`;

    const popup = window.open(popupUrl, "BintartiScreenshot", "width=450,height=1000,left=-10000");

    if (!popup) {
      setDownloadingId(null);
      showToast("Popup diblokir browser. Izinkan popup untuk mengunduh cover.", "error");
      return;
    }

    let fallbackTimeout: ReturnType<typeof setTimeout>;

    const cleanup = () => {
      if (popup && !popup.closed) {
        popup.close();
      }
      setDownloadingId(null);
      window.removeEventListener("message", onMessage);
      clearTimeout(fallbackTimeout);
      if (downloadCleanupRef.current === cleanup) {
        downloadCleanupRef.current = null;
      }
    };

    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      if (
        e.data === "DOWNLOAD_COVER_DONE_" + item.id ||
        e.data === "DOWNLOAD_COVER_ERROR_" + item.id
      ) {
        cleanup();
        if (e.data === "DOWNLOAD_COVER_ERROR_" + item.id) {
          showToast("Gagal mengunduh gambar cover. Silakan coba lagi.", "error");
        } else {
          showToast("Gambar cover berhasil diunduh.", "success");
        }
      }
    };

    downloadCleanupRef.current = cleanup;
    fallbackTimeout = setTimeout(() => {
      cleanup();
      showToast("Proses download melebihi batas waktu (15 detik). Silakan coba lagi.", "error");
    }, 15000);

    window.addEventListener("message", onMessage);
  };

  const executeDeleteRow = async () => {
    if (!invitationToDelete) return;
    if (deleteConfirmText !== "HAPUS") {
      showToast("Ketik 'HAPUS' untuk mengonfirmasi penghapusan.", "error");
      return;
    }

    setIsDeleting(true);
    try {
      const res = await fetch(
        `/api/admin/invitations?id=${encodeURIComponent(invitationToDelete.id)}`,
        {
          method: "DELETE",
          headers: await getAuthHeaders(),
        }
      );

      if (res.status === 401) {
        sessionStorage.removeItem("bintarti_admin_authenticated");
        setIsAuthenticated(false);
        setInvitations([]);
        showToast("Sesi admin telah berakhir. Silakan login ulang.", "error");
        return;
      }

      if (res.ok) {
        setInvitations((prev) => prev.filter((item) => item.id !== invitationToDelete.id));
        setEditedRows((prev) => {
          const copy = { ...prev };
          delete copy[invitationToDelete.id];
          return copy;
        });
        setInvitationToDelete(null);
        showToast("Data undangan berhasil dihapus permanen.", "success");
      } else {
        showToast("Gagal menghapus data undangan.", "error");
      }
    } catch (err) {
      console.error("Delete error:", err);
      showToast("Terjadi kesalahan koneksi.", "error");
    } finally {
      setIsDeleting(false);
    }
  };

  // Active invitations whose event takes place within the next 7 days (today..H-7)
  const upcomingWeekInvitations = useMemo(() => {
    return invitations
      .filter((item) => !(item.fullName && item.fullName.includes("Default Theme")))
      .map((item) => ({
        item,
        upcoming: getUpcomingActiveEvent(item, 7),
      }))
      .filter(
        (entry): entry is { item: AdminInvitation; upcoming: NonNullable<ReturnType<typeof getUpcomingActiveEvent>> } =>
          entry.upcoming !== null
      )
      .sort((a, b) => a.upcoming.daysUntil - b.upcoming.daysUntil);
  }, [invitations]);

  // Filtered invitations
  const filteredInvitations = useMemo(() => {
    const list = invitations.filter((item) => {
      if (item.fullName && item.fullName.includes("Default Theme")) return false;
      const query = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        (item.fullName || "").toLowerCase().includes(query) ||
        (item.nickname || "").toLowerCase().includes(query) ||
        (item.whatsapp || "").toLowerCase().includes(query) ||
        (item.shopeeOrder || "").toLowerCase().includes(query) ||
        (item.theme || "").toLowerCase().includes(query) ||
        (item.id || "").toLowerCase().includes(query) ||
        (item.resellerBrandName || "").toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" || (item.status || "").toLowerCase() === statusFilter.toLowerCase();
      const matchesType =
        typeFilter === "all" || (item.type || "").toLowerCase() === typeFilter.toLowerCase();
      const matchesSource =
        sourceFilter === "all" ||
        (sourceFilter === "reseller" ? Boolean(item.resellerId) : !item.resellerId);

      let matchesExpiry = true;
      const expired = isInvitationExpired(item.expiryDate);
      if (expiryFilter === "active") matchesExpiry = !expired;
      else if (expiryFilter === "expired") matchesExpiry = expired;
      else if (expiryFilter === "upcoming7d") matchesExpiry = getUpcomingActiveEvent(item, 7) !== null;

      return matchesSearch && matchesStatus && matchesType && matchesExpiry && matchesSource;
    });

    if (expiryFilter === "upcoming7d") {
      return [...list].sort((a, b) => {
        const ua = getUpcomingActiveEvent(a, 7)?.daysUntil ?? 99;
        const ub = getUpcomingActiveEvent(b, 7)?.daysUntil ?? 99;
        return ua - ub;
      });
    }

    return list;
  }, [invitations, searchQuery, statusFilter, typeFilter, expiryFilter, sourceFilter]);

  const itemsPerPage = 10;
  const totalPages = Math.max(1, Math.ceil(filteredInvitations.length / itemsPerPage));

  const paginatedInvitations = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredInvitations.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredInvitations, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, typeFilter, expiryFilter, sourceFilter]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  // Statistics
  const stats = useMemo(() => {
    const realInvitations = invitations.filter(
      (i) => !(i.fullName && i.fullName.includes("Default Theme"))
    );
    return {
      total: realInvitations.length,
      active: realInvitations.filter((i) => !isInvitationExpired(i.expiryDate)).length,
      expired: realInvitations.filter((i) => isInvitationExpired(i.expiryDate)).length,
      processed: realInvitations.filter((i) => (i.status || "").toLowerCase() === "diproses").length,
      revised: realInvitations.filter((i) => (i.status || "").toLowerCase() === "revisi").length,
      completed: realInvitations.filter((i) => (i.status || "").toLowerCase() === "selesai").length,
    };
  }, [invitations]);

  const hasActiveFilter =
    searchQuery.trim() !== "" ||
    statusFilter !== "all" ||
    typeFilter !== "all" ||
    expiryFilter !== "all" ||
    sourceFilter !== "all";

  const resetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setTypeFilter("all");
    setExpiryFilter("all");
    setSourceFilter("all");
  };

  const getCountdownBadgeClass = (daysUntil: number) => {
    if (daysUntil === 0) return "bg-rose-600 text-white border-rose-600";
    if (daysUntil === 1) return "bg-amber-100 text-amber-800 border-amber-200";
    return "bg-indigo-50 text-indigo-700 border-indigo-200";
  };

  const getStatusBadgeClass = (status: string) => {
    const s = (status || "").toLowerCase();
    if (s === "selesai") return "bg-emerald-50 text-emerald-700 border-emerald-200";
    if (s === "revisi") return "bg-amber-50 text-amber-700 border-amber-200";
    return "bg-blue-50 text-blue-700 border-blue-200";
  };

  const getTypeBadgeClass = (type: string) => {
    const t = (type || "").toLowerCase();
    if (t.includes("wedding")) return "bg-slate-900 text-white";
    if (t === "khitan") return "bg-blue-100 text-blue-800";
    if (t === "aqiqah") return "bg-emerald-100 text-emerald-800";
    return "bg-pink-100 text-pink-800";
  };

  if (isLoadingAuth) {
    return (
      <BrandedLoader
        logoUrl="/logo.png"
        brandName="Bintarti"
        isWhiteLabel={false}
        label="Memuat Panel Admin"
      />
    );
  }

  if (!isAuthenticated) {
    return (
      <AdminAuth
        onAuthSuccess={() => {
          setIsAuthenticated(true);
          fetchInvitations();
        }}
      />
    );
  }

  const currentHeader = TAB_HEADERS[activeAdminTab];
  const unsavedCount = Object.keys(editedRows).length;

  return (
    <>
      {/* Non-blocking Toast Banner */}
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
              aria-label="Tutup notifikasi"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <div className="flex h-[100dvh] bg-slate-50 text-slate-900 font-sans overflow-hidden">
        {/* Sidebar + Mobile Drawer + Mobile Bottom Nav */}
        <AdminSidebar
          isSidebarOpen={isSidebarOpen}
          setIsSidebarOpen={setIsSidebarOpen}
          activeAdminTab={activeAdminTab}
          setActiveAdminTab={setActiveAdminTab}
          onLogout={handleLogout}
          onNotify={showToast}
          pushSubscribed={pushSubscribed}
          isSubscribingPush={isSubscribingPush}
          onSyncPush={handleSyncAdminPush}
        />

        {/* Main Content Wrapper */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-slate-50">
          {/* Top Bar */}
          <header className="h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/80 flex items-center justify-between px-4 sm:px-6 lg:px-8 sticky top-0 z-10 shrink-0 gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="p-2 rounded-xl bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200 transition-colors cursor-pointer shrink-0"
                title="Toggle Menu"
                aria-label="Buka/tutup sidebar"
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
              <AdminNotificationBell
                invitations={invitations}
                onSelectInvitation={(inv) => {
                  setActiveAdminTab("dashboard");
                  setSelectedInvitation(inv);
                }}
                onNotify={showToast}
                soundEnabled={soundEnabled}
                onToggleSound={handleToggleSound}
                pushSubscribed={pushSubscribed}
                pushPermission={pushPermission}
                isSubscribingPush={isSubscribingPush}
                pushSupported={pushSupported}
                onSyncPush={handleSyncAdminPush}
                onDisablePush={handleDisableAdminPush}
                onTestPush={handleTestAdminPush}
                isTestingPush={isTestingPush}
              />

              {activeAdminTab === "dashboard" && (
                <>
                  <button
                    type="button"
                    onClick={() => fetchInvitations()}
                    className="p-2 sm:px-3 sm:py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors bg-white cursor-pointer inline-flex items-center gap-1.5 text-xs font-bold"
                    title="Segarkan data"
                  >
                    <RefreshCw className={`w-4 h-4 ${isLoadingData ? "animate-spin" : ""}`} />
                    <span className="hidden sm:inline">Segarkan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCreateModalOpen(true)}
                    className="px-3 sm:px-4 py-2 rounded-xl bg-primary hover:bg-blue-600 text-white font-bold text-xs transition-colors shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span className="hidden sm:inline">Buat Undangan</span>
                    <span className="sm:hidden">Buat</span>
                  </button>
                </>
              )}
            </div>
          </header>

          {/* Scrollable Main Area (with extra bottom padding on mobile for bottom nav) */}
          <main className="flex-1 overflow-y-auto px-4 py-5 sm:p-6 lg:p-8 pb-24 md:pb-8">
            <div className="max-w-7xl mx-auto space-y-5">
              {/* TAB: SETTINGS */}
              {activeAdminTab === "settings" && (
                <div className="max-w-xl mx-auto bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-8">
                  <h2 className="text-lg font-black text-slate-900 mb-1.5 flex items-center gap-2">
                    <Lock className="w-5 h-5 text-primary" /> Pengaturan Akun Keamanan
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mb-6 pb-5 border-b border-slate-100">
                    Perbarui kata sandi akun admin Anda. Gunakan minimal 6 karakter kombinasi huruf
                    dan angka.
                  </p>

                  <form onSubmit={handleUpdatePassword} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Kata Sandi Baru
                      </label>
                      <div className="relative">
                        <input
                          type={showNewPassword ? "text" : "password"}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Minimal 6 karakter"
                          className="w-full pl-4 pr-11 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword((prev) => !prev)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                          aria-label="Lihat kata sandi"
                        >
                          {showNewPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Konfirmasi Kata Sandi Baru
                      </label>
                      <input
                        type={showNewPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Ketik ulang kata sandi baru"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      />
                    </div>

                    {settingsMsg && (
                      <div
                        className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                          settingsMsg.type === "error"
                            ? "bg-red-50 text-red-600 border border-red-100"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-100"
                        }`}
                      >
                        {settingsMsg.type === "error" ? (
                          <AlertCircle className="w-4 h-4 shrink-0" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                        )}
                        <span>{settingsMsg.text}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isUpdatingPassword || !newPassword}
                      className="w-full sm:w-auto px-6 py-3 rounded-xl bg-primary hover:bg-blue-600 disabled:bg-blue-300 text-white font-bold text-sm shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {isUpdatingPassword ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" /> Memperbarui...
                        </>
                      ) : (
                        <>
                          <Save className="w-4 h-4" /> Simpan Kata Sandi
                        </>
                      )}
                    </button>
                  </form>
                </div>
              )}

              {/* SUB-MANAGER TABS */}
              {activeAdminTab === "resellers" && <ResellerManager onNotify={showToast} />}
              {activeAdminTab === "media" && <MediaManager onNotify={showToast} />}
              {activeAdminTab === "music" && (
                <MusicManager onNotify={showToast} onCatalogChanged={loadMusicCatalog} />
              )}
              {activeAdminTab === "guestbook" && <GuestbookManager onNotify={showToast} />}
              {activeAdminTab === "analytics" && (
                <AnalyticsDashboard
                  onNotify={showToast}
                  onNavigateTab={setActiveAdminTab}
                />
              )}

              {/* TAB: DASHBOARD */}
              {activeAdminTab === "dashboard" && (
                <>
                  {/* Clickable Compact Statistics Cards */}
                  <div className="grid grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3.5">
                    <button
                      type="button"
                      onClick={resetFilters}
                      className={`text-left bg-white p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer ${
                        !hasActiveFilter
                          ? "border-slate-900 ring-1 ring-slate-900/10 shadow-sm"
                          : "border-slate-200/80 hover:border-slate-300"
                      }`}
                    >
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block truncate">
                        Total
                      </span>
                      <p className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
                        {stats.total}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setExpiryFilter((prev) => (prev === "active" ? "all" : "active"))
                      }
                      className={`text-left bg-white p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer ${
                        expiryFilter === "active"
                          ? "border-emerald-500 ring-2 ring-emerald-500/15 shadow-sm"
                          : "border-slate-200/80 hover:border-emerald-200"
                      }`}
                    >
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block truncate">
                        Aktif
                      </span>
                      <p className="text-xl sm:text-2xl font-black text-emerald-600 mt-1">
                        {stats.active}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setExpiryFilter((prev) => (prev === "expired" ? "all" : "expired"))
                      }
                      className={`text-left bg-white p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer ${
                        expiryFilter === "expired"
                          ? "border-red-500 ring-2 ring-red-500/15 shadow-sm"
                          : "border-slate-200/80 hover:border-red-200"
                      }`}
                    >
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block truncate">
                        Expired
                      </span>
                      <p className="text-xl sm:text-2xl font-black text-red-600 mt-1">
                        {stats.expired}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setStatusFilter((prev) => (prev === "diproses" ? "all" : "diproses"))
                      }
                      className={`text-left bg-white p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer ${
                        statusFilter === "diproses"
                          ? "border-blue-500 ring-2 ring-blue-500/15 shadow-sm"
                          : "border-slate-200/80 hover:border-blue-200"
                      }`}
                    >
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block truncate">
                        Diproses
                      </span>
                      <p className="text-xl sm:text-2xl font-black text-blue-600 mt-1">
                        {stats.processed}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setStatusFilter((prev) => (prev === "revisi" ? "all" : "revisi"))
                      }
                      className={`text-left bg-white p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer ${
                        statusFilter === "revisi"
                          ? "border-amber-500 ring-2 ring-amber-500/15 shadow-sm"
                          : "border-slate-200/80 hover:border-amber-200"
                      }`}
                    >
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block truncate">
                        Revisi
                      </span>
                      <p className="text-xl sm:text-2xl font-black text-amber-600 mt-1">
                        {stats.revised}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setStatusFilter((prev) => (prev === "selesai" ? "all" : "selesai"))
                      }
                      className={`text-left bg-white p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer ${
                        statusFilter === "selesai"
                          ? "border-emerald-600 ring-2 ring-emerald-600/15 shadow-sm"
                          : "border-slate-200/80 hover:border-emerald-200"
                      }`}
                    >
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block truncate">
                        Selesai
                      </span>
                      <p className="text-xl sm:text-2xl font-black text-emerald-700 mt-1">
                        {stats.completed}
                      </p>
                    </button>
                  </div>

                  {/* Upcoming Active Invitations (Next 7 Days) */}
                  <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                    <div className="px-4 py-3 sm:px-5 sm:py-3.5 flex flex-wrap items-center justify-between gap-2.5 bg-slate-50/70">
                      <button
                        type="button"
                        onClick={() => setIsUpcomingExpanded((prev) => !prev)}
                        className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                      >
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                            upcomingWeekInvitations.length > 0
                              ? "bg-indigo-600 text-white"
                              : "bg-slate-200/80 text-slate-500"
                          }`}
                        >
                          <CalendarClock className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h2 className="text-xs sm:text-sm font-black text-slate-900">
                              Acara 7 Hari Ke Depan
                            </h2>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                                upcomingWeekInvitations.length > 0
                                  ? "bg-indigo-100 text-indigo-700"
                                  : "bg-slate-200 text-slate-600"
                              }`}
                            >
                              {upcomingWeekInvitations.length} Undangan Aktif
                            </span>
                            {(() => {
                              const pendingUpcoming = upcomingWeekInvitations.filter(
                                (u) => (u.item.status || "").toLowerCase() !== "selesai"
                              ).length;
                              if (pendingUpcoming === 0) return null;
                              return (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800">
                                  {pendingUpcoming} Belum Selesai
                                </span>
                              );
                            })()}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {upcomingWeekInvitations.length > 0
                              ? "Daftar undangan aktif yang jadwal acaranya berlangsung hari ini hingga 7 hari ke depan."
                              : "Tidak ada acara undangan aktif dalam 7 hari ke depan."}
                          </p>
                        </div>
                      </button>

                      {upcomingWeekInvitations.length > 0 && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setExpiryFilter((prev) =>
                                prev === "upcoming7d" ? "all" : "upcoming7d"
                              )
                            }
                            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                              expiryFilter === "upcoming7d"
                                ? "bg-indigo-600 border-indigo-600 text-white"
                                : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            {expiryFilter === "upcoming7d" ? "Menampilkan 7 Hari" : "Filter Daftar"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsUpcomingExpanded((prev) => !prev)}
                            className="p-1.5 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-900 cursor-pointer"
                            aria-label="Tampilkan atau sembunyikan daftar acara 7 hari ke depan"
                          >
                            {isUpcomingExpanded ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      )}
                    </div>

                    {upcomingWeekInvitations.length > 0 && isUpcomingExpanded && (
                      <div className="p-3 sm:p-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                        {upcomingWeekInvitations.map(({ item, upcoming }) => {
                          const statusLower = (item.status || "").toLowerCase();
                          return (
                            <div
                              key={item.id}
                              className="flex items-center justify-between gap-2.5 p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-white transition-colors"
                            >
                              <div className="min-w-0 space-y-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span
                                    className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border shrink-0 ${getCountdownBadgeClass(
                                      upcoming.daysUntil
                                    )}`}
                                  >
                                    {upcoming.label}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedInvitation(item)}
                                    className="font-extrabold text-xs text-slate-900 hover:text-primary truncate text-left cursor-pointer"
                                  >
                                    {item.fullName}
                                  </button>
                                </div>

                                <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-slate-500">
                                  <span className="font-semibold text-slate-700">
                                    {formatFriendlyDate(upcoming.dateStr)}
                                  </span>
                                  {upcoming.eventKind && (
                                    <span className="text-[10px] font-bold text-slate-500">
                                      ({upcoming.eventKind})
                                    </span>
                                  )}
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${getStatusBadgeClass(
                                      item.status
                                    )}`}
                                  >
                                    {item.status || "Diproses"}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setSelectedInvitation(item)}
                                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-bold cursor-pointer"
                                  title="Buka detail undangan"
                                >
                                  Detail
                                </button>
                                {item.whatsapp && (
                                  <a
                                    href={getWhatsAppLink(
                                      item.whatsapp,
                                      statusLower === "selesai"
                                        ? `Halo ${item.fullName}, mengingatkan bahwa acara Anda akan berlangsung pada ${formatFriendlyDate(
                                            upcoming.dateStr
                                          )}. Semoga persiapan berjalan lancar!`
                                        : undefined
                                    )}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                                    title="Hubungi klien via WhatsApp"
                                  >
                                    <Phone className="w-3.5 h-3.5" />
                                  </a>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Unsaved Changes Reminder */}
                  {unsavedCount > 0 && (
                    <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl px-4 py-2.5 flex items-center justify-between gap-3 text-xs font-bold">
                      <span className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                        Ada {unsavedCount} undangan yang diubah tetapi belum disimpan. Klik tombol
                        Simpan pada baris/kartu terkait.
                      </span>
                    </div>
                  )}

                  {/* Search & Filter Toolbar */}
                  <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3 lg:space-y-0 lg:flex lg:items-center lg:justify-between lg:gap-3">
                    <div className="relative flex-1 lg:max-w-sm">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Cari nama, tema, WA, Shopee, atau ID..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-9 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-slate-50/50 focus:bg-white transition-colors"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery("")}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                          aria-label="Hapus pencarian"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                      <select
                        value={sourceFilter}
                        onChange={(e) => setSourceFilter(e.target.value as any)}
                        className="px-2.5 sm:px-3 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-white font-semibold text-slate-700 cursor-pointer"
                      >
                        <option value="all">Semua Sumber</option>
                        <option value="direct">Langsung Bintarti</option>
                        <option value="reseller">Dari Reseller</option>
                      </select>

                      <select
                        value={typeFilter}
                        onChange={(e) => setTypeFilter(e.target.value)}
                        className="px-2.5 sm:px-3 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-white font-semibold text-slate-700 cursor-pointer"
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
                        className="px-2.5 sm:px-3 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-white font-semibold text-slate-700 cursor-pointer"
                      >
                        <option value="all">Masa Aktif</option>
                        <option value="active">Aktif</option>
                        <option value="upcoming7d">Acara 7 Hari Ke Depan</option>
                        <option value="expired">Kedaluwarsa</option>
                      </select>

                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="px-2.5 sm:px-3 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-white font-semibold text-slate-700 cursor-pointer"
                      >
                        <option value="all">Semua Status</option>
                        <option value="diproses">Diproses</option>
                        <option value="revisi">Revisi</option>
                        <option value="selesai">Selesai</option>
                      </select>

                      {hasActiveFilter && (
                        <button
                          type="button"
                          onClick={resetFilters}
                          className="col-span-3 sm:col-span-1 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Reset ({filteredInvitations.length})
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Loading / Empty State */}
                  {isLoadingData && invitations.length === 0 ? (
                    <div className="bg-white rounded-3xl border border-slate-200/80 py-16 flex flex-col items-center justify-center text-slate-400">
                      <Loader2 className="w-7 h-7 animate-spin text-primary mb-2" />
                      <span className="text-xs font-semibold">
                        Memuat data undangan dari database...
                      </span>
                    </div>
                  ) : paginatedInvitations.length === 0 ? (
                    <div className="bg-white rounded-3xl border border-slate-200/80 py-14 px-6 flex flex-col items-center justify-center text-center">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                        <AlertCircle className="w-6 h-6" />
                      </div>
                      <p className="font-bold text-slate-700 text-sm">
                        Tidak ada undangan ditemukan
                      </p>
                      <p className="text-xs text-slate-500 mt-1 max-w-xs">
                        Coba ubah filter atau kata kunci pencarian, atau buat undangan baru.
                      </p>
                      {hasActiveFilter && (
                        <button
                          type="button"
                          onClick={resetFilters}
                          className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
                        >
                          Tampilkan Semua Undangan
                        </button>
                      )}
                    </div>
                  ) : (
                    <>
                      {/* ===================================================== */}
                      {/* MOBILE & TABLET CARD VIEW (< lg)                      */}
                      {/* ===================================================== */}
                      <div className="lg:hidden space-y-3.5">
                        {paginatedInvitations.map((item) => {
                          const id = item.id;
                          const edits = editedRows[id] || {};
                          const isDirty =
                            edits.status !== undefined ||
                            edits.linkUndangan !== undefined ||
                            edits.linkTamu !== undefined ||
                            edits.isPro !== undefined;
                          const isSaving = savingRows[id] || false;

                          const currentStatus =
                            edits.status !== undefined ? edits.status : item.status;
                          const currentLinkUndangan =
                            edits.linkUndangan !== undefined
                              ? edits.linkUndangan
                              : item.linkUndangan;
                          const currentLinkTamu =
                            edits.linkTamu !== undefined ? edits.linkTamu : item.linkTamu;
                          const currentIsPro =
                            edits.isPro !== undefined ? edits.isPro : item.isPro;
                          const expired = isInvitationExpired(item.expiryDate);
                          const upcomingInfo = getUpcomingActiveEvent(item, 7);
                          const effectiveDate = getEffectiveEventDate(item);
                          const linksOpen = expandedLinksId === id;

                          return (
                            <div
                              key={id}
                              className={`bg-white rounded-2xl border p-4 shadow-xs space-y-3.5 transition-all ${
                                isDirty
                                  ? "border-emerald-400 ring-2 ring-emerald-500/15"
                                  : "border-slate-200/80"
                              }`}
                            >
                              {/* Top Identity Row */}
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0 space-y-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <h3 className="font-black text-slate-900 text-sm leading-snug">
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
                                        currentIsPro
                                          ? "bg-amber-50 text-amber-800 border-amber-200"
                                          : "bg-slate-100 text-slate-600 border-slate-200"
                                      }`}
                                    >
                                      {currentIsPro ? "PRO" : "Regular"}
                                    </span>
                                    {item.resellerId && (
                                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 inline-flex items-center gap-1">
                                        <Store className="w-2.5 h-2.5" />
                                        {item.resellerBrandName || "Reseller"}
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-500">
                                    <span className="font-semibold text-slate-700">
                                      {item.theme || "Tanpa Tema"}
                                    </span>
                                    {effectiveDate && (
                                      <span className="inline-flex items-center gap-1">
                                        <Calendar className="w-3 h-3 text-slate-400" />
                                        {formatFriendlyDate(effectiveDate)}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {/* Expiry & Upcoming 7-Day Pill */}
                                <div className="flex flex-col items-end gap-1 shrink-0">
                                  {item.expiryDate && (
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                                        expired
                                          ? "bg-red-100 text-red-700"
                                          : "bg-emerald-100 text-emerald-700"
                                      }`}
                                    >
                                      {expired ? "Expired" : "Aktif"}
                                    </span>
                                  )}
                                  {upcomingInfo && (
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${getCountdownBadgeClass(
                                        upcomingInfo.daysUntil
                                      )}`}
                                    >
                                      Acara {upcomingInfo.label}
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Contact & Order Info */}
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                {item.whatsapp && (
                                  <a
                                    href={getWhatsAppLink(item.whatsapp)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/70 font-semibold text-[11px]"
                                  >
                                    <Phone className="w-3 h-3" />
                                    {item.whatsapp}
                                  </a>
                                )}
                                {item.shopeeOrder && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 font-semibold text-[11px]">
                                    <ShoppingBag className="w-3 h-3 text-slate-400" />
                                    {item.shopeeOrder}
                                  </span>
                                )}
                              </div>

                              {item.notes && (
                                <div className="flex items-start gap-1.5 text-[11px] text-amber-800 bg-amber-50 border border-amber-200/70 rounded-xl px-3 py-2 font-medium">
                                  <FileText className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
                                  <span className="line-clamp-2">{item.notes}</span>
                                </div>
                              )}

                              {/* Inline Status & Paket Selectors */}
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                                    Status
                                  </label>
                                  <select
                                    value={currentStatus}
                                    onChange={(e) => handleFieldChange(id, "status", e.target.value)}
                                    className={`w-full px-2.5 py-2 rounded-xl border text-xs font-bold focus:outline-none focus:ring-2 focus:ring-primary/20 ${getStatusBadgeClass(
                                      currentStatus
                                    )}`}
                                  >
                                    <option value="Diproses">Diproses</option>
                                    <option value="Revisi">Revisi</option>
                                    <option value="Selesai">Selesai</option>
                                  </select>
                                </div>
                                <div>
                                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                                    Paket
                                  </label>
                                  <select
                                    value={currentIsPro ? "pro" : "regular"}
                                    onChange={(e) =>
                                      handleFieldChange(id, "isPro", e.target.value === "pro")
                                    }
                                    className={`w-full px-2.5 py-2 rounded-xl border text-xs font-bold focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                                      currentIsPro
                                        ? "bg-amber-50 text-amber-800 border-amber-200"
                                        : "bg-slate-50 text-slate-700 border-slate-200"
                                    }`}
                                  >
                                    <option value="regular">Regular</option>
                                    <option value="pro">PRO</option>
                                  </select>
                                </div>
                              </div>

                              {/* Collapsible Link Editor */}
                              <div className="border-t border-slate-100 pt-2.5">
                                <button
                                  type="button"
                                  onClick={() => setExpandedLinksId(linksOpen ? null : id)}
                                  className="w-full flex items-center justify-between text-xs font-bold text-slate-600 hover:text-slate-900 py-1 cursor-pointer"
                                >
                                  <span className="inline-flex items-center gap-1.5">
                                    <Link2 className="w-3.5 h-3.5 text-slate-400" />
                                    Edit Link Undangan & Tamu
                                  </span>
                                  {linksOpen ? (
                                    <ChevronUp className="w-4 h-4 text-slate-400" />
                                  ) : (
                                    <ChevronDown className="w-4 h-4 text-slate-400" />
                                  )}
                                </button>

                                {linksOpen && (
                                  <div className="mt-2.5 space-y-2.5">
                                    <div>
                                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                                        Link Preview
                                      </label>
                                      <div className="flex gap-1.5">
                                        <input
                                          type="text"
                                          value={currentLinkUndangan}
                                          onChange={(e) =>
                                            handleFieldChange(id, "linkUndangan", e.target.value)
                                          }
                                          placeholder="https://..."
                                          className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono text-slate-700 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                                        />
                                        {currentLinkUndangan && (
                                          <a
                                            href={currentLinkUndangan}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="p-2 bg-slate-100 rounded-xl text-slate-600 hover:bg-slate-200 flex items-center justify-center shrink-0"
                                            title="Buka Link Preview"
                                          >
                                            <ExternalLink className="w-4 h-4" />
                                          </a>
                                        )}
                                      </div>
                                    </div>
                                    <div>
                                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                                        Link Tamu (Spread)
                                      </label>
                                      <div className="flex gap-1.5">
                                        <input
                                          type="text"
                                          value={currentLinkTamu}
                                          onChange={(e) =>
                                            handleFieldChange(id, "linkTamu", e.target.value)
                                          }
                                          placeholder="https://..."
                                          className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono text-slate-700 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                                        />
                                        {currentLinkTamu && (
                                          <a
                                            href={currentLinkTamu}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="p-2 bg-slate-100 rounded-xl text-slate-600 hover:bg-slate-200 flex items-center justify-center shrink-0"
                                            title="Buka Link Tamu"
                                          >
                                            <ExternalLink className="w-4 h-4" />
                                          </a>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* Prominent Save Bar if Dirty */}
                              {isDirty && (
                                <button
                                  type="button"
                                  onClick={() => handleSaveRow(id)}
                                  disabled={isSaving}
                                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                                >
                                  {isSaving ? (
                                    <>
                                      <Loader2 className="w-4 h-4 animate-spin" /> Menyimpan...
                                    </>
                                  ) : (
                                    <>
                                      <Save className="w-4 h-4" /> Simpan Perubahan
                                    </>
                                  )}
                                </button>
                              )}

                              {/* Direct 1-Tap Action Buttons */}
                              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100">
                                <button
                                  type="button"
                                  onClick={() => setSelectedInvitation(item)}
                                  className="py-2 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" /> Detail
                                </button>

                                <Link
                                  href={`/sandbox-tema/${id}?admin=true`}
                                  target="_blank"
                                  className="py-2 px-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 text-[11px] font-bold flex items-center justify-center gap-1.5"
                                >
                                  <Palette className="w-3.5 h-3.5" /> Desain
                                </Link>

                                <Link
                                  href={`/cek-undangan/${id}`}
                                  target="_blank"
                                  className="py-2 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold flex items-center justify-center gap-1.5"
                                >
                                  <Users className="w-3.5 h-3.5" /> Tamu
                                </Link>

                                {currentStatus.toLowerCase() === "selesai" && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleSendWhatsAppCompletion({ ...item, ...edits })
                                    }
                                    className="py-2 px-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                                  >
                                    <Send className="w-3.5 h-3.5" /> WA Selesai
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => handleDownloadCover(item)}
                                  disabled={downloadingId === id}
                                  className="py-2 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                                >
                                  {downloadingId === id ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <ImageDown className="w-3.5 h-3.5" />
                                  )}
                                  Cover
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setInvitationToDelete({ id, name: item.fullName });
                                    setDeleteConfirmText("");
                                  }}
                                  className="py-2 px-2.5 rounded-xl bg-red-50 border border-red-200/70 text-red-600 hover:bg-red-100 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" /> Hapus
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* ===================================================== */}
                      {/* DESKTOP / LAPTOP TABLE VIEW (lg+)                     */}
                      {/* ===================================================== */}
                      <div className="hidden lg:block bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse text-left">
                            <thead>
                              <tr className="bg-slate-50 border-b border-slate-200/80 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                                <th className="px-5 py-3.5 w-[30%]">Undangan & Klien</th>
                                <th className="px-4 py-3.5 w-[16%]">Status & Paket</th>
                                <th className="px-4 py-3.5 w-[32%]">Link Preview & Tamu</th>
                                <th className="px-5 py-3.5 text-right w-[22%]">Aksi</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-xs">
                              {paginatedInvitations.map((item) => {
                                const id = item.id;
                                const edits = editedRows[id] || {};
                                const isDirty =
                                  edits.status !== undefined ||
                                  edits.linkUndangan !== undefined ||
                                  edits.linkTamu !== undefined ||
                                  edits.isPro !== undefined;
                                const isSaving = savingRows[id] || false;

                                const currentStatus =
                                  edits.status !== undefined ? edits.status : item.status;
                                const currentLinkUndangan =
                                  edits.linkUndangan !== undefined
                                    ? edits.linkUndangan
                                    : item.linkUndangan;
                                const currentLinkTamu =
                                  edits.linkTamu !== undefined ? edits.linkTamu : item.linkTamu;
                                const currentIsPro =
                                  edits.isPro !== undefined ? edits.isPro : item.isPro;
                                const expired = isInvitationExpired(item.expiryDate);
                                const upcomingInfo = getUpcomingActiveEvent(item, 7);
                                const effectiveDate = getEffectiveEventDate(item);

                                return (
                                  <tr
                                    key={id}
                                    className={`transition-colors ${
                                      isDirty ? "bg-emerald-50/30" : "hover:bg-slate-50/70"
                                    }`}
                                  >
                                    {/* Column 1: Undangan & Klien */}
                                    <td className="px-5 py-4 align-top">
                                      <div className="space-y-1.5">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          <button
                                            type="button"
                                            onClick={() => setSelectedInvitation(item)}
                                            className="font-extrabold text-slate-900 text-sm hover:text-primary text-left cursor-pointer"
                                          >
                                            {item.fullName}
                                          </button>
                                          <span
                                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase inline-flex items-center gap-1 ${getTypeBadgeClass(
                                              item.type
                                            )}`}
                                          >
                                            {item.type?.toLowerCase().includes("wedding") && (
                                              <Heart className="w-2.5 h-2.5" />
                                            )}
                                            {item.type}
                                          </span>
                                          {item.resellerId && (
                                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 inline-flex items-center gap-1">
                                              <Store className="w-2.5 h-2.5" />
                                              {item.resellerBrandName || "Reseller"}
                                            </span>
                                          )}
                                          {item.expiryDate && (
                                            <span
                                              className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                                                expired
                                                  ? "bg-red-100 text-red-700"
                                                  : "bg-emerald-100 text-emerald-700"
                                              }`}
                                            >
                                              {expired ? "Expired" : "Aktif"}
                                            </span>
                                          )}
                                          {upcomingInfo && (
                                            <span
                                              className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold border ${getCountdownBadgeClass(
                                                upcomingInfo.daysUntil
                                              )}`}
                                            >
                                              Acara {upcomingInfo.label}
                                            </span>
                                          )}
                                        </div>

                                        <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                          <span className="font-semibold text-slate-700">
                                            {item.theme || "Tanpa Tema"}
                                          </span>
                                          <span className="text-slate-300">•</span>
                                          <span>
                                            {formatFriendlyDate(effectiveDate) || "Tgl belum set"}
                                            {item.eventTime
                                              ? ` (${formatFriendlyTime(item.eventTime)})`
                                              : ""}
                                          </span>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                                          {item.whatsapp && (
                                            <a
                                              href={getWhatsAppLink(item.whatsapp)}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="inline-flex items-center gap-1 text-emerald-700 hover:underline font-semibold"
                                              title="Chat WhatsApp Klien"
                                            >
                                              <Phone className="w-3 h-3" />
                                              {item.whatsapp}
                                            </a>
                                          )}
                                          {item.shopeeOrder && (
                                            <span className="inline-flex items-center gap-1 text-slate-500">
                                              <ShoppingBag className="w-3 h-3 text-slate-400" />
                                              {item.shopeeOrder}
                                            </span>
                                          )}
                                        </div>

                                        {item.notes && (
                                          <p
                                            className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200/70 rounded-lg px-2 py-1 font-medium line-clamp-1 max-w-xs"
                                            title={item.notes}
                                          >
                                            Catatan: {item.notes}
                                          </p>
                                        )}
                                      </div>
                                    </td>

                                    {/* Column 2: Status & Paket */}
                                    <td className="px-4 py-4 align-top">
                                      <div className="space-y-2 max-w-[140px]">
                                        <select
                                          value={currentStatus}
                                          onChange={(e) =>
                                            handleFieldChange(id, "status", e.target.value)
                                          }
                                          className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-bold focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer ${getStatusBadgeClass(
                                            currentStatus
                                          )}`}
                                        >
                                          <option value="Diproses">Diproses</option>
                                          <option value="Revisi">Revisi</option>
                                          <option value="Selesai">Selesai</option>
                                        </select>

                                        <select
                                          value={currentIsPro ? "pro" : "regular"}
                                          onChange={(e) =>
                                            handleFieldChange(id, "isPro", e.target.value === "pro")
                                          }
                                          className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-bold focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer ${
                                            currentIsPro
                                              ? "bg-amber-50 text-amber-800 border-amber-200"
                                              : "bg-slate-50 text-slate-700 border-slate-200"
                                          }`}
                                        >
                                          <option value="regular">Regular</option>
                                          <option value="pro">PRO</option>
                                        </select>
                                      </div>
                                    </td>

                                    {/* Column 3: Link Preview & Link Tamu */}
                                    <td className="px-4 py-4 align-top">
                                      <div className="space-y-2">
                                        <div className="flex items-center gap-1.5">
                                          <span className="text-[10px] font-bold text-slate-400 w-12 shrink-0">
                                            Preview
                                          </span>
                                          <input
                                            type="text"
                                            value={currentLinkUndangan}
                                            onChange={(e) =>
                                              handleFieldChange(id, "linkUndangan", e.target.value)
                                            }
                                            placeholder="Belum ada link preview"
                                            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 text-[11px] font-mono bg-white text-slate-700"
                                          />
                                          {currentLinkUndangan && (
                                            <a
                                              href={currentLinkUndangan}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="p-1.5 bg-slate-100 rounded-lg text-slate-500 hover:bg-slate-200 hover:text-slate-800 transition-colors shrink-0"
                                              title="Buka Link Preview"
                                            >
                                              <ExternalLink className="w-3.5 h-3.5" />
                                            </a>
                                          )}
                                        </div>

                                        <div className="flex items-center gap-1.5">
                                          <span className="text-[10px] font-bold text-slate-400 w-12 shrink-0">
                                            Tamu
                                          </span>
                                          <input
                                            type="text"
                                            value={currentLinkTamu}
                                            onChange={(e) =>
                                              handleFieldChange(id, "linkTamu", e.target.value)
                                            }
                                            placeholder="Belum ada link tamu"
                                            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 text-[11px] font-mono bg-white text-slate-700"
                                          />
                                          {currentLinkTamu && (
                                            <a
                                              href={currentLinkTamu}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="p-1.5 bg-slate-100 rounded-lg text-slate-500 hover:bg-slate-200 hover:text-slate-800 transition-colors shrink-0"
                                              title="Buka Link Tamu"
                                            >
                                              <ExternalLink className="w-3.5 h-3.5" />
                                            </a>
                                          )}
                                        </div>
                                      </div>
                                    </td>

                                    {/* Column 4: Direct Actions */}
                                    <td className="px-5 py-4 align-top text-right">
                                      <div className="flex flex-col items-end gap-2">
                                        <div className="flex items-center gap-1.5">
                                          {isDirty && (
                                            <button
                                              type="button"
                                              onClick={() => handleSaveRow(id)}
                                              disabled={isSaving}
                                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 shadow-xs cursor-pointer"
                                              title="Simpan Perubahan"
                                            >
                                              {isSaving ? (
                                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                              ) : (
                                                <Save className="w-3.5 h-3.5" />
                                              )}
                                              Simpan
                                            </button>
                                          )}

                                          <button
                                            type="button"
                                            onClick={() => setSelectedInvitation(item)}
                                            className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                            title="Lihat & Edit Detail Undangan"
                                          >
                                            <Eye className="w-3.5 h-3.5" /> Detail
                                          </button>
                                        </div>

                                        <div className="flex items-center gap-1">
                                          <Link
                                            href={`/sandbox-tema/${id}?admin=true`}
                                            target="_blank"
                                            className="p-1.5 bg-indigo-50 border border-indigo-200 rounded-lg text-indigo-600 hover:bg-indigo-100 transition-colors"
                                            title="Edit Desain Visual (Sandbox)"
                                          >
                                            <Palette className="w-3.5 h-3.5" />
                                          </Link>

                                          <Link
                                            href={`/cek-undangan/${id}`}
                                            target="_blank"
                                            className="p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-600 hover:text-primary hover:border-primary/40 transition-colors"
                                            title="Buka Panel Kelola Tamu"
                                          >
                                            <Users className="w-3.5 h-3.5" />
                                          </Link>

                                          {currentStatus.toLowerCase() === "selesai" && (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleSendWhatsAppCompletion({ ...item, ...edits })
                                              }
                                              className="p-1.5 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-600 hover:bg-emerald-100 transition-colors cursor-pointer"
                                              title="Kirim WA Undangan Selesai"
                                            >
                                              <Send className="w-3.5 h-3.5" />
                                            </button>
                                          )}

                                          <button
                                            type="button"
                                            onClick={() => handleDownloadCover(item)}
                                            disabled={downloadingId === id}
                                            className="p-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-600 hover:text-primary hover:border-primary/40 transition-colors cursor-pointer disabled:opacity-50"
                                            title="Download Gambar Cover"
                                          >
                                            {downloadingId === id ? (
                                              <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                                            ) : (
                                              <ImageDown className="w-3.5 h-3.5" />
                                            )}
                                          </button>

                                          <button
                                            type="button"
                                            onClick={() => {
                                              setInvitationToDelete({ id, name: item.fullName });
                                              setDeleteConfirmText("");
                                            }}
                                            className="p-1.5 bg-red-50 border border-red-200/70 rounded-lg text-red-500 hover:bg-red-500 hover:text-white transition-colors cursor-pointer"
                                            title="Hapus Undangan Permanen"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      {/* Shared Pagination Controls */}
                      {totalPages > 1 && (
                        <div className="bg-white rounded-2xl border border-slate-200/80 px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
                          <div className="text-xs text-slate-500 font-medium">
                            Menampilkan{" "}
                            <span className="font-bold text-slate-800">
                              {Math.min(
                                filteredInvitations.length,
                                (currentPage - 1) * itemsPerPage + 1
                              )}
                              –{Math.min(filteredInvitations.length, currentPage * itemsPerPage)}
                            </span>{" "}
                            dari{" "}
                            <span className="font-bold text-slate-800">
                              {filteredInvitations.length}
                            </span>{" "}
                            undangan
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap justify-center">
                            <button
                              type="button"
                              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                              disabled={currentPage === 1}
                              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed text-xs font-bold text-slate-700 cursor-pointer"
                            >
                              Sebelumnya
                            </button>

                            {Array.from({ length: totalPages }).map((_, idx) => {
                              const pageNum = idx + 1;
                              const isNearCurrent = Math.abs(pageNum - currentPage) <= 1;
                              const isEnd = pageNum === 1 || pageNum === totalPages;

                              if (!isNearCurrent && !isEnd) {
                                if (pageNum === 2 || pageNum === totalPages - 1) {
                                  return (
                                    <span key={pageNum} className="px-1 text-slate-400 font-bold">
                                      …
                                    </span>
                                  );
                                }
                                return null;
                              }

                              return (
                                <button
                                  key={pageNum}
                                  type="button"
                                  onClick={() => setCurrentPage(pageNum)}
                                  className={`w-8 h-8 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center justify-center ${
                                    currentPage === pageNum
                                      ? "bg-slate-900 border-slate-900 text-white"
                                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                                  }`}
                                >
                                  {pageNum}
                                </button>
                              );
                            })}

                            <button
                              type="button"
                              onClick={() =>
                                setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                              }
                              disabled={currentPage === totalPages}
                              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed text-xs font-bold text-slate-700 cursor-pointer"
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
            </div>
          </main>
        </div>
      </div>

      {/* Detail & Edit Modal */}
      {selectedInvitation && (
        <InvitationDetailModal
          invitation={selectedInvitation}
          musicCatalog={musicCatalog}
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

      {/* Create New Invitation Modal */}
      {isCreateModalOpen && (
        <CreateInvitationModal
          musicCatalog={musicCatalog}
          onClose={() => setIsCreateModalOpen(false)}
          onNotify={showToast}
          onCreated={(created) => {
            setInvitations((prev) => [created, ...prev]);
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      {invitationToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          onClick={() => !isDeleting && setInvitationToDelete(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 pb-4 flex flex-col items-center text-center">
              <div className="w-14 h-14 rounded-full bg-red-50 flex items-center justify-center border border-red-200 mb-3">
                <Trash2 className="w-6 h-6 text-red-500" />
              </div>
              <h3 className="text-base font-black text-slate-900">Hapus Undangan Permanen?</h3>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Anda akan menghapus undangan{" "}
                <span className="font-bold text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">
                  &ldquo;{invitationToDelete.name}&rdquo;
                </span>{" "}
                secara permanen dari database.
              </p>
              <div className="mt-4 p-3 bg-amber-50 rounded-2xl border border-amber-200 text-left w-full">
                <span className="text-[10px] font-extrabold text-amber-800 uppercase tracking-wider flex items-center gap-1 mb-1">
                  <ShieldAlert className="w-3.5 h-3.5" /> Penting
                </span>
                <p className="text-[11px] text-amber-800 leading-relaxed font-medium">
                  Tindakan ini tidak dapat dibatalkan. Seluruh data RSVP tamu, ucapan doa restu,
                  foto terunggah, dan log check-in QR Code dari undangan ini akan ikut terhapus.
                </p>
              </div>
            </div>

            <div className="px-6 py-2">
              <label className="text-[11px] font-bold text-slate-600 block mb-1.5">
                Ketik{" "}
                <span className="text-red-600 font-black bg-red-50 px-1.5 py-0.5 rounded">
                  HAPUS
                </span>{" "}
                untuk mengonfirmasi:
              </label>
              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="Ketik HAPUS"
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 text-slate-900 font-bold bg-white"
              />
            </div>

            <div className="px-6 py-4 mt-3 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setInvitationToDelete(null)}
                disabled={isDeleting}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={executeDeleteRow}
                disabled={isDeleting || deleteConfirmText !== "HAPUS"}
                className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-white font-bold text-xs transition-colors flex items-center justify-center gap-1.5 ${
                  deleteConfirmText === "HAPUS"
                    ? "bg-red-600 hover:bg-red-700 cursor-pointer"
                    : "bg-slate-300 text-slate-500 cursor-not-allowed"
                }`}
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Menghapus...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus Permanen
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
