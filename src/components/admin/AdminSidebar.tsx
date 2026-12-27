"use client";

import Image from "next/image";
import Link from "next/link";
import {
  LayoutTemplate,
  Image as ImageIcon,
  Music,
  Lock,
  Palette,
  LogOut,
  MessageSquare,
  BarChart3,
  BellRing,
  Eraser,
  X,
  Menu,
  Store,
} from "lucide-react";
import { type AdminTab, getAuthHeaders } from "./types";
import { subscribeAdminPush } from "./AdminNotificationBell";

interface AdminSidebarProps {
  isSidebarOpen: boolean;
  setIsSidebarOpen: (isOpen: boolean) => void;
  activeAdminTab: AdminTab;
  setActiveAdminTab: (tab: AdminTab) => void;
  onLogout: () => void;
  onNotify?: (message: string, type?: "success" | "error") => void;
  pushSubscribed?: boolean;
  isSubscribingPush?: boolean;
  onSyncPush?: () => void;
}

const PRIMARY_NAV: { id: AdminTab; label: string; shortLabel: string; icon: any }[] = [
  { id: "dashboard", label: "Manajemen Undangan", shortLabel: "Undangan", icon: LayoutTemplate },
  { id: "resellers", label: "Reseller & Rekap", shortLabel: "Reseller", icon: Store },
  { id: "analytics", label: "Analitik & Statistik", shortLabel: "Analitik", icon: BarChart3 },
  { id: "media", label: "Pengelola Media", shortLabel: "Media", icon: ImageIcon },
  { id: "music", label: "Pengelola Musik", shortLabel: "Musik", icon: Music },
  { id: "guestbook", label: "Buku Tamu / Ucapan", shortLabel: "Ucapan", icon: MessageSquare },
];

export default function AdminSidebar({
  isSidebarOpen,
  setIsSidebarOpen,
  activeAdminTab,
  setActiveAdminTab,
  onLogout,
  onNotify,
  pushSubscribed = false,
  isSubscribingPush = false,
  onSyncPush,
}: AdminSidebarProps) {
  const handleTabClick = (tab: AdminTab) => {
    setActiveAdminTab(tab);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setIsSidebarOpen(false);
    }
  };

  const notify = (msg: string, type: "success" | "error" = "success") => {
    if (onNotify) onNotify(msg, type);
    else alert(msg);
  };

  const handleClearCache = async () => {
    if (
      !confirm(
        "Apakah Anda yakin ingin membersihkan cache seluruh situs? Ini akan memaksa semua halaman memuat data terbaru."
      )
    ) {
      return;
    }

    try {
      const res = await fetch("/api/admin/revalidate", {
        method: "POST",
        headers: await getAuthHeaders(),
      });
      const data = await res.json();

      if (res.ok) {
        notify(data.message || "Cache situs berhasil dibersihkan.", "success");
      } else {
        throw new Error(data.error || "Gagal membersihkan cache");
      }
    } catch (error: any) {
      notify("Terjadi kesalahan: " + error.message, "error");
    }
  };

  const handleSubscribePush = async () => {
    if (onSyncPush) {
      onSyncPush();
      return;
    }
    const result = await subscribeAdminPush();
    notify(result.message, result.ok ? "success" : "error");
  };

  const navContent = (
    <>
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-5 border-b border-slate-100 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg overflow-hidden shadow-xs border border-slate-100 flex items-center justify-center bg-white p-0.5">
            <Image
              src="/logo.png"
              alt="Bintarti Logo"
              width={32}
              height={32}
              className="w-full h-full object-contain"
            />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-black tracking-wide text-slate-900 font-accent leading-tight">
              Bintarti
            </span>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Admin Panel
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label="Tutup menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <p className="px-3 pb-1.5 text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
          Menu Utama
        </p>
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          const isActive = activeAdminTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleTabClick(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer ${
                isActive
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}

        <div className="pt-4 pb-1.5">
          <p className="px-3 text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
            Sistem & Desain
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleTabClick("settings")}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer ${
            activeAdminTab === "settings"
              ? "bg-slate-900 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          }`}
        >
          <Lock className="w-4 h-4 shrink-0" />
          <span className="truncate">Pengaturan Akun</span>
        </button>

        <Link
          href="/sandbox-tema?admin=true"
          target="_blank"
          onClick={() => {
            if (typeof window !== "undefined" && window.innerWidth < 1024) {
              setIsSidebarOpen(false);
            }
          }}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-bold text-xs text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
        >
          <Palette className="w-4 h-4 shrink-0" />
          <span className="truncate">Edit Desain Global</span>
        </Link>
      </nav>

      {/* Footer Utilities */}
      <div className="p-3 border-t border-slate-100 bg-slate-50/70 space-y-1.5 shrink-0">
        <button
          type="button"
          onClick={handleSubscribePush}
          disabled={isSubscribingPush}
          className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl border font-bold text-xs transition-colors cursor-pointer disabled:opacity-60 ${
            pushSubscribed
              ? "bg-emerald-50/70 border-emerald-200 text-emerald-800 hover:bg-emerald-100/70"
              : "bg-white border-slate-200 hover:bg-blue-50 hover:border-blue-200 text-slate-700 hover:text-blue-700"
          }`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <BellRing
              className={`w-4 h-4 shrink-0 ${pushSubscribed ? "text-emerald-600" : "text-blue-500"}`}
            />
            <span className="truncate">
              {isSubscribingPush
                ? "Menyinkronkan..."
                : pushSubscribed
                ? "Notifikasi Aktif"
                : "Aktifkan Notifikasi"}
            </span>
          </span>
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              pushSubscribed ? "bg-emerald-500" : "bg-slate-300"
            }`}
          />
        </button>
        <button
          type="button"
          onClick={handleClearCache}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-amber-50 hover:border-amber-200 text-slate-700 hover:text-amber-700 font-bold text-xs transition-colors cursor-pointer"
        >
          <Eraser className="w-4 h-4 text-amber-500 shrink-0" />
          <span>Bersihkan Cache</span>
        </button>
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 font-bold text-xs transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Keluar</span>
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Collapsible Sidebar (lg+) */}
      <aside
        className={`hidden lg:flex flex-col bg-white border-r border-slate-200/80 z-20 shrink-0 transition-all duration-300 ${
          isSidebarOpen ? "w-64" : "w-0 overflow-hidden border-r-0"
        }`}
      >
        <div className="w-64 flex flex-col h-full">{navContent}</div>
      </aside>

      {/* Mobile / Tablet Slide-over Drawer (< lg) */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"
            onClick={() => setIsSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col z-10">
            {navContent}
          </aside>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar (< md) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] px-1 pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-5 h-16 items-center">
          {PRIMARY_NAV.slice(0, 4).map((item) => {
            const Icon = item.icon;
            const isActive = activeAdminTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveAdminTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-colors cursor-pointer ${
                  isActive ? "text-primary" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <div
                  className={`p-1 rounded-lg transition-colors ${
                    isActive ? "bg-primary/10" : ""
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold leading-none">{item.shortLabel}</span>
              </button>
            );
          })}

          {/* 5th slot: More / Menu (gives access to Musik, Ucapan, Pengaturan, Cache, Logout) */}
          <button
            type="button"
            onClick={() => setIsSidebarOpen(true)}
            className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-colors cursor-pointer ${
              activeAdminTab === "music" ||
              activeAdminTab === "guestbook" ||
              activeAdminTab === "settings"
                ? "text-primary"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <div
              className={`p-1 rounded-lg transition-colors ${
                activeAdminTab === "music" ||
                activeAdminTab === "guestbook" ||
                activeAdminTab === "settings"
                  ? "bg-primary/10"
                  : ""
              }`}
            >
              <Menu className="w-4 h-4" />
            </div>
            <span className="text-[10px] font-bold leading-none">Lainnya</span>
          </button>
        </div>
      </nav>
    </>
  );
}
