"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  BellOff,
  BellRing,
  CalendarClock,
  CheckCheck,
  CheckCircle2,
  Inbox,
  Loader2,
  Send,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  type AdminInvitation,
  getAuthHeaders,
  getUpcomingActiveEvent,
} from "./types";

export interface AdminNotifItem {
  id: string;
  kind: "pending_order" | "upcoming_event";
  title: string;
  body: string;
  meta?: string;
  priority: "high" | "normal";
  invitation: AdminInvitation;
}

interface AdminNotificationBellProps {
  invitations: AdminInvitation[];
  onSelectInvitation: (inv: AdminInvitation) => void;
  onNotify: (msg: string, type?: "success" | "error") => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  pushSubscribed: boolean;
  pushPermission: NotificationPermission | "unsupported";
  isSubscribingPush: boolean;
  pushSupported: boolean;
  onSyncPush: () => void;
  onDisablePush: () => void;
  onTestPush: () => void;
  isTestingPush: boolean;
}

export function playAdminNotificationChime() {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [880, 1174.66]; // A5 -> D6 soft notification chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.11 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.26);
    });

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 600);
  } catch {
    // ignore browser autoplay restrictions
  }
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * Subscribe OR re-sync existing browser push subscription to /api/push-subscribe
 * with reseller_id = null so admin devices always receive Bintarti Admin pushes.
 */
export async function subscribeAdminPush(): Promise<{
  ok: boolean;
  subscribed?: boolean;
  permission?: NotificationPermission | "unsupported";
  message: string;
}> {
  if (
    typeof window === "undefined" ||
    !("serviceWorker" in navigator) ||
    !("PushManager" in window)
  ) {
    return {
      ok: false,
      permission: "unsupported",
      message: "Browser ini belum mendukung Notifikasi Push (coba Chrome / Edge / Safari PWA).",
    };
  }

  try {
    if ("Notification" in window && Notification.permission === "denied") {
      return {
        ok: false,
        permission: "denied",
        message:
          "Izin notifikasi diblokir browser. Buka pengaturan situs (ikon gembok di address bar) lalu ubah Notifications menjadi Allow.",
      };
    }

    if ("Notification" in window && Notification.permission === "default") {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        return {
          ok: false,
          permission: perm,
          message: "Izin notifikasi tidak diberikan oleh browser.",
        };
      }
    }

    const reg = await navigator.serviceWorker.register("/sw.js");
    if (reg.waiting) {
      reg.waiting.postMessage({ type: "SKIP_WAITING" });
    }
    const registration = await navigator.serviceWorker.ready;

    const publicVapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!publicVapidKey) {
      return {
        ok: false,
        permission: "Notification" in window ? Notification.permission : "unsupported",
        message: "Konfigurasi server belum lengkap (NEXT_PUBLIC_VAPID_PUBLIC_KEY kosong).",
      };
    }

    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicVapidKey),
      });
    }

    const res = await fetch("/api/push-subscribe", {
      method: "POST",
      headers: await getAuthHeaders(true),
      body: JSON.stringify({ subscription: subscription.toJSON() }),
    });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return {
        ok: false,
        permission: "Notification" in window ? Notification.permission : "unsupported",
        message: data?.error || "Gagal menyimpan langganan notifikasi ke server.",
      };
    }

    return {
      ok: true,
      subscribed: true,
      permission: "granted",
      message: "Notifikasi Push Admin aktif & tersinkronisasi di perangkat ini!",
    };
  } catch (err: any) {
    console.error("Admin push subscribe failed:", err);
    return {
      ok: false,
      permission: "Notification" in window ? Notification.permission : "unsupported",
      message:
        "Gagal mengaktifkan notifikasi (" +
        (err?.name || "Error") +
        "). Pastikan izin notifikasi browser aktif & situs dibuka lewat HTTPS.",
    };
  }
}

export async function unsubscribeAdminPush(): Promise<{
  ok: boolean;
  message: string;
}> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return { ok: false, message: "Service worker tidak tersedia." };
  }
  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    if (subscription) {
      await fetch("/api/push-subscribe", {
        method: "DELETE",
        headers: await getAuthHeaders(true),
        body: JSON.stringify({ endpoint: subscription.endpoint }),
      }).catch(() => {});
      await subscription.unsubscribe();
    }
    return { ok: true, message: "Notifikasi push admin pada perangkat ini dinonaktifkan." };
  } catch {
    return { ok: false, message: "Gagal menonaktifkan notifikasi push." };
  }
}

export async function sendAdminTestPush(): Promise<{
  ok: boolean;
  message: string;
}> {
  try {
    const res = await fetch("/api/push-subscribe", {
      method: "POST",
      headers: await getAuthHeaders(true),
      body: JSON.stringify({ action: "test" }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, message: data?.error || "Gagal mengirim tes notifikasi." };
    }
    return {
      ok: true,
      message: data?.message || "Tes notifikasi berhasil dikirim ke perangkat Anda!",
    };
  } catch {
    return { ok: false, message: "Koneksi terganggu saat mengirim tes notifikasi." };
  }
}

function formatRelativeTime(iso?: string | null): string {
  if (!iso) return "";
  const ts = new Date(iso).getTime();
  if (isNaN(ts)) return "";
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 1) return "Baru saja";
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay} hari lalu`;
}

export default function AdminNotificationBell({
  invitations,
  onSelectInvitation,
  soundEnabled,
  onToggleSound,
  pushSubscribed,
  pushPermission,
  isSubscribingPush,
  pushSupported,
  onSyncPush,
  onDisablePush,
  onTestPush,
  isTestingPush,
}: AdminNotificationBellProps) {
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState<string[]>([]);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const storageKey = "bintarti_admin_read_notifs";

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setReadIds(parsed.map(String));
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const notifications = useMemo<AdminNotifItem[]>(() => {
    const list: AdminNotifItem[] = [];

    // 1. Incoming pending orders (Diproses / Menunggu Konfirmasi) — newest first
    const pendingOrders = invitations.filter(
      (inv) =>
        inv.status === "Diproses" ||
        inv.status === "Menunggu Konfirmasi" ||
        inv.status === "Pending"
    );
    pendingOrders.slice(0, 12).forEach((order) => {
      list.push({
        id: `pending_${order.id}`,
        kind: "pending_order",
        title: `Pesanan Baru: ${order.fullName || order.id}`,
        body: `${order.theme || order.type}${order.isPro ? " • PRO" : ""}${
          order.resellerBrandName ? ` • ${order.resellerBrandName}` : ""
        } (${order.status})`,
        meta: formatRelativeTime(order.createdAt),
        priority: "high",
        invitation: order,
      });
    });

    // 2. Upcoming active events within H-7
    invitations.forEach((inv) => {
      const upcoming = getUpcomingActiveEvent(inv, 7);
      if (upcoming) {
        list.push({
          id: `upcoming_${inv.id}_${upcoming.dateStr}`,
          kind: "upcoming_event",
          title: `Acara ${upcoming.label}: ${inv.fullName || inv.id}`,
          body: `${inv.theme || inv.type} — ${upcoming.dateStr}`,
          meta: upcoming.label,
          priority: upcoming.daysUntil <= 1 ? "high" : "normal",
          invitation: inv,
        });
      }
    });

    return list;
  }, [invitations]);

  const readSet = useMemo(() => new Set(readIds), [readIds]);
  const unreadCount = useMemo(
    () => notifications.filter((n) => !readSet.has(n.id)).length,
    [notifications, readSet]
  );

  const persistRead = (next: string[]) => {
    const trimmed = next.slice(-150);
    setReadIds(trimmed);
    try {
      localStorage.setItem(storageKey, JSON.stringify(trimmed));
    } catch {
      // ignore
    }
  };

  const markRead = (id: string) => {
    if (readSet.has(id)) return;
    persistRead([...readIds, id]);
  };

  const markAllRead = () => {
    const allIds = Array.from(new Set([...readIds, ...notifications.map((n) => n.id)]));
    persistRead(allIds);
  };

  const handleItemClick = (item: AdminNotifItem) => {
    markRead(item.id);
    setOpen(false);
    onSelectInvitation(item.invitation);
  };

  const hasHighUnread = notifications.some((n) => n.priority === "high" && !readSet.has(n.id));

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`relative p-2 rounded-xl border transition-colors cursor-pointer ${
          open
            ? "bg-slate-900 text-white border-slate-900"
            : "bg-white hover:bg-slate-50 text-slate-700 border-slate-200"
        }`}
        title="Notifikasi Admin"
        aria-label="Buka notifikasi admin"
      >
        {hasHighUnread ? (
          <BellRing className="w-4 h-4 text-amber-500" />
        ) : (
          <Bell className="w-4 h-4" />
        )}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center ring-2 ring-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] sm:w-96 max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl z-50 overflow-hidden">
          {/* Header */}
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/70">
            <div className="flex items-center gap-2">
              <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                Notifikasi Admin
              </span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-extrabold">
                  {unreadCount} baru
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="px-2 py-1 rounded-lg hover:bg-slate-200/70 text-[10px] font-bold text-slate-600 inline-flex items-center gap-1 cursor-pointer"
                  title="Tandai semua sudah dibaca"
                >
                  <CheckCheck className="w-3 h-3" /> Baca semua
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-200/70 text-slate-500 cursor-pointer"
                aria-label="Tutup panel notifikasi"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Push & Sound Controls */}
          <div className="px-4 py-3 border-b border-slate-100 bg-white space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    pushSubscribed
                      ? "bg-emerald-500"
                      : pushPermission === "denied"
                      ? "bg-rose-500"
                      : "bg-slate-300"
                  }`}
                />
                <span className="text-[11px] font-bold text-slate-700">
                  {pushSubscribed
                    ? "Push Perangkat Aktif"
                    : pushPermission === "denied"
                    ? "Izin Push Diblokir Browser"
                    : "Push Perangkat Nonaktif"}
                </span>
              </div>

              <button
                type="button"
                onClick={onToggleSound}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border transition-colors cursor-pointer ${
                  soundEnabled
                    ? "bg-slate-100 text-slate-800 border-slate-200"
                    : "bg-white text-slate-400 border-slate-200"
                }`}
              >
                {soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-slate-700" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
                {soundEnabled ? "Suara Aktif" : "Senyap"}
              </button>
            </div>

            {pushSupported && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={onSyncPush}
                  disabled={isSubscribingPush}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 border transition-colors cursor-pointer disabled:opacity-50 ${
                    pushSubscribed
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                      : "bg-slate-900 text-white border-slate-900 hover:bg-slate-800"
                  }`}
                >
                  {isSubscribingPush ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <BellRing className="w-3.5 h-3.5" />
                  )}
                  {pushSubscribed ? "Sinkronkan Ulang" : "Aktifkan Push"}
                </button>

                {pushSubscribed && (
                  <>
                    <button
                      type="button"
                      onClick={onTestPush}
                      disabled={isTestingPush}
                      className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isTestingPush ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3 h-3" />
                      )}
                      Tes Notif
                    </button>

                    <button
                      type="button"
                      onClick={onDisablePush}
                      disabled={isSubscribingPush}
                      className="px-2 py-1.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-slate-500 transition-colors cursor-pointer disabled:opacity-50"
                      title="Nonaktifkan push pada perangkat ini"
                    >
                      <BellOff className="w-3 h-3" />
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Notification List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <div className="py-10 px-6 text-center space-y-1.5">
                <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto" />
                <p className="text-xs font-bold text-slate-700">Semua terpantau aman</p>
                <p className="text-[11px] text-slate-400">
                  Belum ada pesanan menunggu proses atau acara mendekati hari-H.
                </p>
              </div>
            ) : (
              notifications.map((item) => {
                const isRead = readSet.has(item.id);
                const Icon = item.kind === "pending_order" ? Inbox : CalendarClock;
                const badgeStyle =
                  item.kind === "pending_order"
                    ? "bg-amber-100 text-amber-700"
                    : "bg-sky-100 text-sky-700";

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleItemClick(item)}
                    className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-slate-50 transition-colors cursor-pointer ${
                      isRead ? "opacity-65" : "bg-amber-50/25"
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${badgeStyle}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-extrabold text-slate-900 leading-snug line-clamp-1">
                          {item.title}
                        </p>
                        {!isRead && (
                          <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0 mt-1" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed line-clamp-2">
                        {item.body}
                      </p>
                      {item.meta && (
                        <p className="text-[10px] font-semibold text-slate-400 mt-1">{item.meta}</p>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
