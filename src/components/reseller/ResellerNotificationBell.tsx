"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  BellOff,
  BellRing,
  CalendarClock,
  CheckCheck,
  CheckCircle2,
  Globe,
  Inbox,
  Loader2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { type AdminInvitation, getAuthHeaders } from "../admin/types";
import type { ResellerProfile } from "./ResellerAuth";

export interface ResellerNotifItem {
  id: string;
  kind: "pending_order" | "upcoming_event" | "landing_expiry";
  title: string;
  body: string;
  meta?: string;
  priority: "high" | "normal";
  actionTab: "invitations" | "landing";
  filterUpcoming?: boolean;
}

interface ResellerNotificationBellProps {
  reseller: ResellerProfile;
  pendingOrders: AdminInvitation[];
  upcomingEvents: { item: AdminInvitation; daysUntil: number; eventDateStr: string }[];
  onNavigate: (tab: "invitations" | "landing", opts?: { filterUpcoming?: boolean }) => void;
  onNotify: (msg: string, type?: "success" | "error") => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  pushSubscribed: boolean;
  isSubscribingPush: boolean;
  pushSupported: boolean;
  onTogglePush: () => void;
}

export function playResellerNotificationChime() {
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
    // ignore audio autoplay restriction
  }
}

export function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function subscribeResellerPush(): Promise<{
  ok: boolean;
  subscribed?: boolean;
  message: string;
}> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    return { ok: false, message: "Browser ini belum mendukung Notifikasi Push." };
  }

  try {
    if ("Notification" in window && Notification.permission === "denied") {
      return {
        ok: false,
        message: "Izin notifikasi diblokir browser. Aktifkan izin notifikasi di pengaturan situs.",
      };
    }

    if ("Notification" in window && Notification.permission === "default") {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        return { ok: false, message: "Izin notifikasi tidak diberikan." };
      }
    }

    await navigator.serviceWorker.register("/sw.js");
    const registration = await navigator.serviceWorker.ready;

    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      const publicVapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!publicVapidKey) {
        return { ok: false, message: "Konfigurasi VAPID server belum tersedia." };
      }
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicVapidKey),
      });
    }

    const res = await fetch("/api/reseller/push-subscribe", {
      method: "POST",
      headers: await getAuthHeaders(true),
      body: JSON.stringify({ subscription: subscription.toJSON() }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, message: data?.error || "Gagal menyimpan langganan notifikasi." };
    }

    return {
      ok: true,
      subscribed: true,
      message: "Notifikasi aktif! Anda akan diberi tahu setiap ada pesanan baru masuk.",
    };
  } catch (err: any) {
    console.error("Reseller push subscribe failed:", err);
    return {
      ok: false,
      message: "Gagal mengaktifkan notifikasi. Pastikan izin browser sudah diizinkan.",
    };
  }
}

export async function unsubscribeResellerPush(): Promise<{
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
      await fetch("/api/reseller/push-subscribe", {
        method: "DELETE",
        headers: await getAuthHeaders(true),
        body: JSON.stringify({ endpoint: subscription.endpoint }),
      }).catch(() => {});
      await subscription.unsubscribe();
    }
    return { ok: true, message: "Notifikasi push pada perangkat ini dinonaktifkan." };
  } catch {
    return { ok: false, message: "Gagal menonaktifkan notifikasi." };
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

export default function ResellerNotificationBell({
  reseller,
  pendingOrders,
  upcomingEvents,
  onNavigate,
  soundEnabled,
  onToggleSound,
  pushSubscribed,
  isSubscribingPush,
  pushSupported,
  onTogglePush,
}: ResellerNotificationBellProps) {
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState<string[]>([]);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const storageKey = `reseller_read_notifs_${reseller.id}`;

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
  }, [storageKey]);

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

  const notifications = useMemo<ResellerNotifItem[]>(() => {
    const list: ResellerNotifItem[] = [];

    // 1. Incoming pending self-orders (highest priority)
    pendingOrders.forEach((order) => {
      list.push({
        id: `pending_${order.id}`,
        kind: "pending_order",
        title: `Pesanan Baru: ${order.fullName || order.id}`,
        body: `${order.theme || order.type}${order.isPro ? " • PRO" : " • Reguler"} menunggu konfirmasi & aktivasi.`,
        meta: formatRelativeTime(order.createdAt),
        priority: "high",
        actionTab: "invitations",
      });
    });

    // 2. Landing page expiry warning (if Paket 2/3 & <= 14 days left or expired)
    if (reseller.landingPlan !== "standard" && reseller.landingExpiresAt) {
      const expTs = new Date(reseller.landingExpiresAt).getTime();
      if (!isNaN(expTs)) {
        const daysLeft = Math.ceil((expTs - Date.now()) / (24 * 60 * 60 * 1000));
        if (daysLeft <= 14) {
          list.push({
            id: `lp_exp_${reseller.landingExpiresAt.split("T")[0]}`,
            kind: "landing_expiry",
            title:
              daysLeft < 0
                ? "Masa Aktif Landing Page Berakhir"
                : `Landing Page Habis dalam ${daysLeft} Hari`,
            body:
              daysLeft < 0
                ? "Website katalog Anda sedang nonaktif. Hubungi admin untuk perpanjangan."
                : "Segera perpanjang agar website katalog toko Anda tetap aktif tanpa jeda.",
            priority: "high",
            actionTab: "landing",
          });
        }
      }
    }

    // 3. Upcoming client events within 7 days
    upcomingEvents.slice(0, 6).forEach(({ item, daysUntil, eventDateStr }) => {
      const label =
        daysUntil === 0 ? "Hari Ini!" : daysUntil === 1 ? "Besok" : `${daysUntil} hari lagi`;
      list.push({
        id: `upcoming_${item.id}_${eventDateStr}`,
        kind: "upcoming_event",
        title: `Acara ${label} — ${item.fullName}`,
        body: `${item.type} (${item.theme || "Default"}) • Pastikan link & data sudah final.`,
        meta: eventDateStr,
        priority: daysUntil <= 1 ? "high" : "normal",
        actionTab: "invitations",
        filterUpcoming: true,
      });
    });

    return list;
  }, [pendingOrders, upcomingEvents, reseller.landingPlan, reseller.landingExpiresAt]);

  const readSet = useMemo(() => new Set(readIds), [readIds]);

  const unreadCount = useMemo(() => {
    return notifications.filter((n) => {
      // Pending orders stay counted until approved/rejected OR explicitly marked read
      return !readSet.has(n.id);
    }).length;
  }, [notifications, readSet]);

  const markAsRead = (id: string) => {
    if (readSet.has(id)) return;
    const next = Array.from(new Set([...readIds, id])).slice(-100);
    setReadIds(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const markAllAsRead = () => {
    const next = Array.from(new Set([...readIds, ...notifications.map((n) => n.id)])).slice(-100);
    setReadIds(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleSelectItem = (item: ResellerNotifItem) => {
    markAsRead(item.id);
    setOpen(false);
    onNavigate(item.actionTab, { filterUpcoming: item.filterUpcoming });
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`relative p-2 rounded-xl border transition-colors cursor-pointer ${
          open
            ? "bg-slate-900 border-slate-900 text-white"
            : "bg-white border-slate-200 hover:bg-slate-50 text-slate-600"
        }`}
        aria-label="Notifikasi"
        title="Notifikasi"
      >
        {unreadCount > 0 ? (
          <BellRing className="w-4 h-4" />
        ) : (
          <Bell className="w-4 h-4" />
        )}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-600 text-white text-[9px] font-black flex items-center justify-center ring-2 ring-white leading-none">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed sm:absolute right-3 sm:right-0 top-[4.25rem] sm:top-full sm:mt-2 w-[calc(100vw-1.5rem)] sm:w-96 max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl z-50 overflow-hidden">
          {/* Header */}
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/70">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-black text-slate-900">Notifikasi</h3>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-extrabold">
                  {unreadCount} baru
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="text-[11px] font-bold text-slate-500 hover:text-slate-900 inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-slate-200/60 cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" /> Tandai dibaca
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer sm:hidden"
                aria-label="Tutup notifikasi"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Push & Sound Controls */}
          <div className="px-4 py-2.5 border-b border-slate-100 bg-white flex items-center justify-between gap-2">
            {pushSupported ? (
              <button
                type="button"
                disabled={isSubscribingPush}
                onClick={onTogglePush}
                className={`flex-1 px-3 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 ${
                  pushSubscribed
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                    : "bg-slate-900 text-white hover:bg-slate-800"
                }`}
              >
                {isSubscribingPush ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : pushSubscribed ? (
                  <BellRing className="w-3.5 h-3.5" />
                ) : (
                  <BellOff className="w-3.5 h-3.5" />
                )}
                {pushSubscribed ? "Notif HP/Browser Aktif" : "Aktifkan Notif HP/Browser"}
              </button>
            ) : (
              <span className="text-[11px] text-slate-500 font-medium">
                Notifikasi langsung aktif di dashboard
              </span>
            )}

            <button
              type="button"
              onClick={onToggleSound}
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors ${
                soundEnabled
                  ? "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                  : "bg-white border-slate-200 text-slate-400 hover:text-slate-600"
              }`}
              title={soundEnabled ? "Suara notifikasi aktif" : "Suara notifikasi mati"}
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
              <span className="hidden xs:inline">{soundEnabled ? "Suara" : "Diam"}</span>
            </button>
          </div>

          {/* Notification List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <div className="px-5 py-9 text-center space-y-2">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <p className="text-xs font-bold text-slate-800">Belum ada notifikasi baru</p>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Pesanan baru dari formulir toko dan pengingat acara H-7 akan muncul otomatis di
                  sini.
                </p>
              </div>
            ) : (
              notifications.map((item) => {
                const isUnread = !readSet.has(item.id);
                const iconEl =
                  item.kind === "pending_order" ? (
                    <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                      <Inbox className="w-4 h-4" />
                    </div>
                  ) : item.kind === "landing_expiry" ? (
                    <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                      <Globe className="w-4 h-4" />
                    </div>
                  ) : (
                    <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                      <CalendarClock className="w-4 h-4" />
                    </div>
                  );

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectItem(item)}
                    className={`w-full px-4 py-3 text-left flex items-start gap-3 transition-colors cursor-pointer ${
                      isUnread ? "bg-amber-50/40 hover:bg-amber-50/80" : "bg-white hover:bg-slate-50"
                    }`}
                  >
                    {iconEl}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-bold text-slate-900 leading-snug">
                          {item.title}
                        </p>
                        {isUnread && (
                          <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0 mt-1" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                        {item.body}
                      </p>
                      {item.meta && (
                        <span className="text-[10px] font-semibold text-slate-400 block mt-1">
                          {item.meta}
                        </span>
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
