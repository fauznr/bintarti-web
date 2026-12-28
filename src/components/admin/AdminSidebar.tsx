"use client";

import Image from "next/image";
import Link from "next/link";
import {
  LayoutGrid,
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
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { type AdminTab, getAuthHeaders } from "./types";
import { subscribeAdminPush } from "./AdminNotificationBell";
import { AdminThemeToggle } from "./AdminThemeContext";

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

const MENU_NAV: { id: AdminTab; label: string; shortLabel: string; icon: any }[] = [
  { id: "dashboard", label: "Dashboard", shortLabel: "Beranda", icon: LayoutGrid },
  { id: "resellers", label: "Reseller & Rekap", shortLabel: "Reseller", icon: Store },
  { id: "analytics", label: "Analitik", shortLabel: "Analitik", icon: BarChart3 },
  { id: "guestbook", label: "Buku Tamu", shortLabel: "Ucapan", icon: MessageSquare },
];

const ASSET_NAV: { id: AdminTab; label: string; shortLabel: string; icon: any }[] = [
  { id: "media", label: "Pengelola Media", shortLabel: "Media", icon: ImageIcon },
  { id: "music", label: "Pengelola Musik", shortLabel: "Musik", icon: Music },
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
    if (typeof window !== "undefined" && window.innerWidth < 1280) {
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

  const renderNavContent = (collapsed = false) => (
    <div className="flex flex-col h-full bg-white">
      {/* Brand Header (Neoxa 64px lockup) */}
      <div
        className={`h-20 flex items-center justify-between shrink-0 ${
          collapsed ? "px-4 justify-center" : "px-6"
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#EBEBFC] border border-neutral-200/80 flex items-center justify-center p-1 shrink-0">
            <Image
              src="/logo.png"
              alt="Bintarti Logo"
              width={32}
              height={32}
              className="w-full h-full object-contain"
            />
          </div>
          {!collapsed && (
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-lg font-semibold text-[#171717] tracking-tight truncate">
                Bintarti
              </span>
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-[#EBEBFC] text-[#171717]">
                Admin
              </span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsSidebarOpen(false)}
          className="xl:hidden p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800 cursor-pointer"
          aria-label="Tutup menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Groups (Neoxa flat uppercase sections) */}
      <nav
        className={`flex-1 overflow-y-auto py-3 space-y-6 ${
          collapsed ? "px-3" : "px-5"
        }`}
      >
        {/* Group 1: MENU */}
        <div>
          {!collapsed && (
            <p className="px-3 mb-2 text-[11px] font-medium text-gray-400 uppercase tracking-wider">
              Menu
            </p>
          )}
          <div className="space-y-1">
            {MENU_NAV.map((item) => {
              const Icon = item.icon;
              const isActive = activeAdminTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabClick(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center ${
                    collapsed ? "justify-center px-0" : "gap-3 px-3.5"
                  } h-12 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? "bg-[#171717] text-white"
                      : "text-[#525252] hover:bg-[#171717] hover:text-white"
                  }`}
                >
                  <Icon className="w-5 h-5 stroke-[1.75] shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Group 2: KELOLA ASET */}
        <div>
          {!collapsed && (
            <p className="px-3 mb-2 text-[11px] font-medium text-gray-400 uppercase tracking-wider">
              Kelola Aset
            </p>
          )}
          <div className="space-y-1">
            {ASSET_NAV.map((item) => {
              const Icon = item.icon;
              const isActive = activeAdminTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTabClick(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center ${
                    collapsed ? "justify-center px-0" : "gap-3 px-3.5"
                  } h-12 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? "bg-[#171717] text-white"
                      : "text-[#525252] hover:bg-[#171717] hover:text-white"
                  }`}
                >
                  <Icon className="w-5 h-5 stroke-[1.75] shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}

            <Link
              href="/sandbox-tema?admin=true"
              target="_blank"
              title={collapsed ? "Desain Global" : undefined}
              onClick={() => {
                if (typeof window !== "undefined" && window.innerWidth < 1280) {
                  setIsSidebarOpen(false);
                }
              }}
              className={`w-full flex items-center ${
                collapsed ? "justify-center px-0" : "gap-3 px-3.5"
              } h-12 rounded-xl text-sm font-medium text-[#525252] hover:bg-[#171717] hover:text-white transition-colors cursor-pointer`}
            >
              <Palette className="w-5 h-5 stroke-[1.75] shrink-0" />
              {!collapsed && <span className="truncate">Desain Global</span>}
            </Link>
          </div>
        </div>

        {/* Group 3: PENGATURAN & SISTEM */}
        <div>
          {!collapsed && (
            <p className="px-3 mb-2 text-[11px] font-medium text-gray-400 uppercase tracking-wider">
              Pengaturan
            </p>
          )}
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => handleTabClick("settings")}
              title={collapsed ? "Pengaturan Akun" : undefined}
              className={`w-full flex items-center ${
                collapsed ? "justify-center px-0" : "gap-3 px-3.5"
              } h-12 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                activeAdminTab === "settings"
                  ? "bg-[#171717] text-white"
                  : "text-[#525252] hover:bg-[#171717] hover:text-white"
              }`}
            >
              <Lock className="w-5 h-5 stroke-[1.75] shrink-0" />
              {!collapsed && <span className="truncate">Keamanan Akun</span>}
            </button>

            <AdminThemeToggle variant="sidebar" collapsed={collapsed} />

            <button
              type="button"
              onClick={handleSubscribePush}
              disabled={isSubscribingPush}
              title={collapsed ? (pushSubscribed ? "Notifikasi Aktif" : "Aktifkan Notifikasi") : undefined}
              className={`w-full flex items-center ${
                collapsed ? "justify-center px-0" : "justify-between px-3.5"
              } h-11 rounded-xl text-sm font-medium transition-colors cursor-pointer disabled:opacity-60 text-gray-700 hover:bg-gray-100`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <BellRing
                  className={`w-5 h-5 stroke-[1.75] shrink-0 ${
                    pushSubscribed ? "text-emerald-500" : "text-gray-500"
                  }`}
                />
                {!collapsed && (
                  <span className="truncate">
                    {isSubscribingPush
                      ? "Menyinkronkan..."
                      : pushSubscribed
                      ? "Notifikasi Aktif"
                      : "Aktifkan Push"}
                  </span>
                )}
              </span>
              {!collapsed && (
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    pushSubscribed ? "bg-emerald-500" : "bg-gray-300"
                  }`}
                />
              )}
            </button>

            <button
              type="button"
              onClick={handleClearCache}
              title={collapsed ? "Bersihkan Cache" : undefined}
              className={`w-full flex items-center ${
                collapsed ? "justify-center px-0" : "gap-3 px-3.5"
              } h-11 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer`}
            >
              <Eraser className="w-5 h-5 stroke-[1.75] text-gray-500 shrink-0" />
              {!collapsed && <span className="truncate">Bersihkan Cache</span>}
            </button>

            <button
              type="button"
              onClick={onLogout}
              title={collapsed ? "Keluar" : undefined}
              className={`w-full flex items-center ${
                collapsed ? "justify-center px-0" : "gap-3 px-3.5"
              } h-11 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition-colors cursor-pointer`}
            >
              <LogOut className="w-5 h-5 stroke-[1.75] shrink-0" />
              {!collapsed && <span className="truncate">Keluar</span>}
            </button>
          </div>
        </div>
      </nav>
    </div>
  );

  return (
    <>
      {/* Desktop Collapsible Sidebar (xl+, Neoxa 280px <-> 84px with edge toggle pill) */}
      <aside
        className={`hidden xl:flex flex-col relative bg-white z-20 shrink-0 transition-all duration-300 ${
          isSidebarOpen ? "w-[272px]" : "w-[84px]"
        }`}
      >
        <button
          type="button"
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="absolute top-7 -right-3 z-30 w-6 h-6 rounded-md border border-neutral-200 bg-white text-[#737373] hover:bg-[#171717] hover:text-white hover:border-[#171717] flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
          title={isSidebarOpen ? "Perkecil sidebar" : "Perluas sidebar"}
          aria-label={isSidebarOpen ? "Perkecil sidebar" : "Perluas sidebar"}
        >
          {isSidebarOpen ? (
            <ChevronLeft className="w-3.5 h-3.5" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5" />
          )}
        </button>

        <div className="h-full overflow-hidden">{renderNavContent(!isSidebarOpen)}</div>
      </aside>

      {/* Mobile / Tablet Slide-over Drawer (< xl) */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-40 xl:hidden flex">
          <div
            className="fixed inset-0 bg-gray-900/35 backdrop-blur-xs transition-opacity"
            onClick={() => setIsSidebarOpen(false)}
          />
          <aside className="relative w-[280px] max-w-[85vw] bg-white h-full shadow-2xl flex flex-col z-10">
            {renderNavContent(false)}
          </aside>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar (< md) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-gray-100 px-1 pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-5 h-16 items-center">
          {MENU_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = activeAdminTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveAdminTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-colors cursor-pointer ${
                  isActive ? "text-[#171717]" : "text-[#737373] hover:text-[#171717]"
                }`}
              >
                <div
                  className={`p-1.5 rounded-lg transition-colors ${
                    isActive ? "bg-[#EBEBFC]" : ""
                  }`}
                >
                  <Icon className="w-4 h-4 stroke-[1.9]" />
                </div>
                <span className="text-[10px] font-medium leading-none">{item.shortLabel}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setIsSidebarOpen(true)}
            className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-colors cursor-pointer ${
              activeAdminTab === "media" ||
              activeAdminTab === "music" ||
              activeAdminTab === "settings"
                ? "text-[#171717]"
                : "text-[#737373] hover:text-[#171717]"
            }`}
          >
            <div
              className={`p-1.5 rounded-lg transition-colors ${
                activeAdminTab === "media" ||
                activeAdminTab === "music" ||
                activeAdminTab === "settings"
                  ? "bg-[#EBEBFC]"
                  : ""
              }`}
            >
              <Menu className="w-4 h-4 stroke-[1.9]" />
            </div>
            <span className="text-[10px] font-medium leading-none">Lainnya</span>
          </button>
        </div>
      </nav>
    </>
  );
}
