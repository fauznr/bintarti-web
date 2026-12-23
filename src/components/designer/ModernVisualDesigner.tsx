"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  Loader2,
  Music,
  Palette,
  PanelLeft,
  PanelRight,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Smartphone,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Upload,
  X,
} from "lucide-react";
import { supabase } from "@/utils/supabase";

async function compressImageToWebP(
  file: File,
  maxDim = 1400,
  quality = 0.85
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca berkas gambar."));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error("Format gambar tidak valid."));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result || ""));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const webp = canvas.toDataURL("image/webp", quality);
        resolve(webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/png"));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}
import {
  createEmptyModernVisualConfig,
  DESIGNER_FONT_OPTIONS,
  DESIGNER_SECTION_META,
  getSectionEditorSpec,
  type BgPositionKey,
  type DesignerSectionKey,
  type ModernOrnament,
  type ModernSectionOverride,
  type ModernVisualConfig,
  type PhotoShapeKey,
  type SpacingModeKey,
} from "./designerConfig";

export interface DesignerDefaultsPreview {
  themeLabel: string;
  headingColor: string;
  accentColor: string;
  textPrimary: string;
  textSecondary: string;
  canvasBg: string;
  photoShape: PhotoShapeKey;
  sectionBgs: Record<DesignerSectionKey, string>;
  musicUrl: string;
}

interface ModernVisualDesignerProps {
  themeId: string;
  isCustomInvitation: boolean;
  invitationType: "Khitan" | "Birthday" | "Aqiqah";
  config: ModernVisualConfig;
  onChange: (next: ModernVisualConfig) => void;
  defaults: DesignerDefaultsPreview;
  previewWidth: number;
  onPreviewWidthChange: (w: number) => void;
  isOpened: boolean;
  onToggleCover: (opened: boolean) => void;
  onScrollToSection: (section: DesignerSectionKey) => void;
  onSaved?: (savedConfig: ModernVisualConfig) => void;
}

type StudioTab = "layout" | "style" | "media" | "ornaments";

interface MediaFolderItem {
  name: string;
  fileCount?: number;
}

interface MediaFileItem {
  name: string;
  publicUrl: string;
}

export default function ModernVisualDesigner({
  themeId,
  isCustomInvitation,
  invitationType,
  config,
  onChange,
  defaults,
  previewWidth,
  onPreviewWidthChange,
  isOpened,
  onToggleCover,
  onScrollToSection,
  onSaved,
}: ModernVisualDesignerProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [dockSide, setDockSide] = useState<"right" | "left">("right");
  const [activeTab, setActiveTab] = useState<StudioTab>("layout");
  const [activeSection, setActiveSection] = useState<DesignerSectionKey>("cover");
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Undo / Redo History Stack
  const [history, setHistory] = useState<ModernVisualConfig[]>([config]);
  const [historyIdx, setHistoryIdx] = useState(0);
  const isTimeTravelingRef = useRef(false);

  // Music catalog
  const [musicCatalog, setMusicCatalog] = useState<
    Array<{ label: string; url: string }>
  >([]);

  // Media Picker Modal
  const [mediaTarget, setMediaTarget] = useState<"bg" | "ornament" | null>(null);
  const [mediaFolders, setMediaFolders] = useState<MediaFolderItem[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [mediaFiles, setMediaFiles] = useState<MediaFileItem[]>([]);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  // Load music catalog once
  useEffect(() => {
    fetch("/api/admin/music")
      .then((res) => (res.ok ? res.json() : []))
      .then((rows) => {
        if (Array.isArray(rows)) {
          setMusicCatalog(
            rows.filter((m: any) => m?.url && m.url !== "custom")
          );
        }
      })
      .catch(() => {});
  }, []);

  // Push config mutations with undo/redo tracking
  const commitConfig = (next: ModernVisualConfig) => {
    onChange(next);
    setIsDirty(true);
    if (!isTimeTravelingRef.current) {
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIdx + 1);
        const updated = [...sliced, next].slice(-25);
        setHistoryIdx(updated.length - 1);
        return updated;
      });
    }
  };

  const canUndo = historyIdx > 0;
  const canRedo = historyIdx < history.length - 1;

  const handleUndo = () => {
    if (!canUndo) return;
    isTimeTravelingRef.current = true;
    const prevIdx = historyIdx - 1;
    setHistoryIdx(prevIdx);
    onChange(history[prevIdx]);
    setIsDirty(true);
    setTimeout(() => {
      isTimeTravelingRef.current = false;
    }, 0);
  };

  const handleRedo = () => {
    if (!canRedo) return;
    isTimeTravelingRef.current = true;
    const nextIdx = historyIdx + 1;
    setHistoryIdx(nextIdx);
    onChange(history[nextIdx]);
    setIsDirty(true);
    setTimeout(() => {
      isTimeTravelingRef.current = false;
    }, 0);
  };

  // Update helpers
  const updateGlobal = (patch: Partial<NonNullable<ModernVisualConfig["global"]>>) => {
    commitConfig({
      ...config,
      modernVisualDesignerV1: true,
      global: {
        ...(config.global || {}),
        ...patch,
      },
    });
  };

  const updateSection = (
    sec: DesignerSectionKey,
    patch: Partial<ModernSectionOverride>
  ) => {
    commitConfig({
      ...config,
      modernVisualDesignerV1: true,
      sections: {
        ...(config.sections || {}),
        [sec]: {
          ...(config.sections?.[sec] || {}),
          ...patch,
        },
      },
    });
  };

  const selectSection = (sec: DesignerSectionKey) => {
    setActiveSection(sec);
    if (sec === "cover") {
      onToggleCover(false);
    } else {
      if (!isOpened) {
        onToggleCover(true);
        setTimeout(() => onScrollToSection(sec), 260);
      } else {
        onScrollToSection(sec);
      }
    }
  };

  const handleResetAll = () => {
    if (
      !window.confirm(
        "Reset seluruh perubahan Visual Designer kembali ke tampilan bawaan tema?"
      )
    ) {
      return;
    }
    const fresh = createEmptyModernVisualConfig();
    commitConfig(fresh);
    showToast("success", "Pengaturan di-reset ke bawaan tema. Klik Simpan untuk menerapkan.");
  };

  // Upload image -> /api/admin/upload-bg (auto WebP)
  const handleFileUpload = async (
    file: File,
    purpose: "bg" | "ornament"
  ) => {
    setIsUploading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        showToast("error", "Sesi Admin belum aktif. Silakan login kembali di /admin.");
        return;
      }

      const compressed = await compressImageToWebP(
        file,
        purpose === "ornament" ? 900 : 1400,
        0.85
      );
      const res = await fetch("/api/admin/upload-bg", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          base64Data: compressed,
          invitationId: themeId,
          section:
            purpose === "ornament"
              ? `orn_${activeSection}`
              : activeSection,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.url) {
        showToast("error", data?.error || "Gagal mengunggah gambar.");
        return;
      }

      if (purpose === "bg") {
        updateSection(activeSection, { bgUrl: data.url });
        showToast("success", "Background berhasil diunggah (WebP)!");
      } else {
        const prevOrns = config.sections?.[activeSection]?.ornaments || [];
        const newOrn: ModernOrnament = {
          id: `orn_${Date.now()}`,
          url: data.url,
          x: 50,
          y: 12,
          scale: 0.9,
          opacity: 0.85,
          flipX: false,
        };
        updateSection(activeSection, { ornaments: [...prevOrns, newOrn] });
        showToast("success", "Ornamen ditambahkan!");
      }
    } catch (e: any) {
      showToast("error", e?.message || "Kesalahan saat mengunggah.");
    } finally {
      setIsUploading(false);
    }
  };

  // Media Library Picker
  const openMediaLibrary = async (target: "bg" | "ornament") => {
    setMediaTarget(target);
    setSelectedFolder(null);
    setMediaFiles([]);
    setMediaLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const res = await fetch("/api/admin/media", {
        headers: session?.access_token
          ? { Authorization: `Bearer ${session.access_token}` }
          : {},
      });
      const data = res.ok ? await res.json().catch(() => []) : [];
      setMediaFolders(Array.isArray(data) ? data : []);
    } catch {
      setMediaFolders([]);
    } finally {
      setMediaLoading(false);
    }
  };

  const openMediaFolder = async (folderName: string) => {
    setSelectedFolder(folderName);
    setMediaLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const res = await fetch(
        `/api/admin/media?folder=${encodeURIComponent(folderName)}`,
        {
          headers: session?.access_token
            ? { Authorization: `Bearer ${session.access_token}` }
            : {},
        }
      );
      const data = res.ok ? await res.json().catch(() => []) : [];
      setMediaFiles(Array.isArray(data) ? data : []);
    } catch {
      setMediaFiles([]);
    } finally {
      setMediaLoading(false);
    }
  };

  const pickMediaUrl = (url: string) => {
    if (mediaTarget === "bg") {
      updateSection(activeSection, { bgUrl: url });
      showToast("success", "Background dipilih dari Media Library.");
    } else if (mediaTarget === "ornament") {
      const prevOrns = config.sections?.[activeSection]?.ornaments || [];
      const newOrn: ModernOrnament = {
        id: `orn_${Date.now()}`,
        url,
        x: 50,
        y: 12,
        scale: 0.9,
        opacity: 0.85,
        flipX: false,
      };
      updateSection(activeSection, { ornaments: [...prevOrns, newOrn] });
      showToast("success", "Ornamen ditambahkan dari Media Library.");
    }
    setMediaTarget(null);
  };

  // Save to Supabase via PATCH /api/admin/invitations
  const handleSave = async () => {
    setIsSaving(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) {
        showToast("error", "Harus login sebagai Admin untuk menyimpan perubahan.");
        return;
      }

      const payload: Record<string, any> = {
        id: themeId,
        type: invitationType,
        layoutConfig: {
          ...config,
          modernVisualDesignerV1: true,
        },
      };
      if (config.global?.musicUrl !== undefined) {
        payload.music = config.global.musicUrl;
      }

      const res = await fetch("/api/admin/invitations", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(payload),
      });
      const resData = await res.json().catch(() => null);
      if (!res.ok || !resData?.success) {
        showToast("error", resData?.error || "Gagal menyimpan desain ke database.");
        return;
      }

      setIsDirty(false);
      onSaved?.(config);
      showToast(
        "success",
        isCustomInvitation
          ? "Desain undangan klien berhasil disimpan permanen!"
          : "Template default global berhasil disimpan ke database!"
      );
    } catch (e: any) {
      showToast("error", e?.message || "Kesalahan koneksi saat menyimpan.");
    } finally {
      setIsSaving(false);
    }
  };

  const secCfg = config.sections?.[activeSection] || {};
  const globCfg = config.global || {};
  const sectionSpec = getSectionEditorSpec(activeSection, invitationType);
  const currentBgPreview =
    secCfg.bgUrl || defaults.sectionBgs[activeSection] || defaults.sectionBgs.cover;
  const ornaments = secCfg.ornaments || [];

  const handleResetActiveSection = () => {
    const nextSections = { ...(config.sections || {}) };
    delete nextSections[activeSection];
    commitConfig({
      ...config,
      modernVisualDesignerV1: true,
      sections: nextSections,
    });
    showToast("success", `Seksi ${activeSection.toUpperCase()} dikembalikan ke bawaan.`);
  };

  const updateOrnament = (ornId: string, patch: Partial<ModernOrnament>) => {
    const nextOrns = ornaments.map((o) =>
      o.id === ornId ? { ...o, ...patch } : o
    );
    updateSection(activeSection, { ornaments: nextOrns });
  };

  const removeOrnament = (ornId: string) => {
    updateSection(activeSection, {
      ornaments: ornaments.filter((o) => o.id !== ornId),
    });
  };

  const applyBgToAllBodySections = () => {
    if (!secCfg.bgUrl) return;
    const nextSections = { ...(config.sections || {}) };
    for (const { key } of DESIGNER_SECTION_META) {
      if (key === "cover") continue;
      nextSections[key] = {
        ...(nextSections[key] || {}),
        bgUrl: secCfg.bgUrl,
      };
    }
    commitConfig({
      ...config,
      modernVisualDesignerV1: true,
      sections: nextSections,
    });
    showToast("success", "Background diterapkan ke seluruh seksi isi!");
  };

  return (
    <>
      {/* Floating Toast Notification */}
      {toast && (
        <div
          className={`fixed top-5 left-1/2 -translate-x-1/2 z-[120] px-4 py-2.5 rounded-2xl shadow-xl text-xs font-bold flex items-center gap-2 border backdrop-blur-md transition-all ${
            toast.type === "success"
              ? "bg-emerald-950/92 text-emerald-100 border-emerald-500/40"
              : "bg-rose-950/92 text-rose-100 border-rose-500/40"
          }`}
        >
          {toast.type === "success" ? (
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <X className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Collapsed Launcher Pill */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="fixed top-4 right-4 z-[90] px-4 py-2.5 rounded-full bg-slate-950/92 hover:bg-slate-900 text-white border border-white/15 shadow-2xl backdrop-blur-md text-xs font-bold inline-flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
        >
          <Palette className="w-4 h-4 text-sky-400" />
          <span>Visual Designer</span>
          {isDirty && (
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          )}
        </button>
      )}

      {/* Main Docked Modern Visual Designer Studio */}
      {isOpen && (
        <aside
          className={`fixed z-[90] font-sans text-slate-800 bg-white/96 backdrop-blur-xl border border-slate-200/90 shadow-[0_20px_60px_rgba(15,23,42,0.22)] flex flex-col overflow-hidden transition-all duration-200
            bottom-0 left-0 right-0 max-h-[54vh] rounded-t-[28px]
            lg:top-4 lg:bottom-4 lg:max-h-none lg:w-[372px] lg:rounded-[26px]
            ${dockSide === "right" ? "lg:right-4 lg:left-auto" : "lg:left-4 lg:right-auto"}
          `}
        >
          {/* Top Bar */}
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-950 text-white flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 to-indigo-500 flex items-center justify-center shrink-0">
                <Palette className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-xs font-extrabold tracking-wide truncate">
                    Visual Designer
                  </h2>
                  <span className="px-1.5 py-0.5 rounded-md bg-white/15 text-[9px] font-bold uppercase tracking-wider shrink-0">
                    {isCustomInvitation ? "Klien" : "Template"}
                  </span>
                </div>
                <p className="text-[10px] text-slate-300 truncate">
                  {defaults.themeLabel} • {themeId}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleUndo}
                disabled={!canUndo}
                title="Undo"
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-30 flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={!canRedo}
                title="Redo"
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-30 flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setDockSide((s) => (s === "right" ? "left" : "right"))
                }
                title="Pindah Sisi Panel"
                className="hidden lg:flex w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 items-center justify-center cursor-pointer"
              >
                {dockSide === "right" ? (
                  <PanelLeft className="w-3.5 h-3.5" />
                ) : (
                  <PanelRight className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Sembunyikan Panel"
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-rose-500/80 flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Viewport Switcher + Cover/Isi Toggle */}
          <div className="px-4 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1">
              <Smartphone className="w-3.5 h-3.5 text-slate-400 mr-0.5" />
              {[
                { label: "360", w: 360 },
                { label: "390", w: 390 },
                { label: "430", w: 430 },
              ].map((vp) => (
                <button
                  key={vp.w}
                  type="button"
                  onClick={() => onPreviewWidthChange(vp.w)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                    previewWidth === vp.w
                      ? "bg-slate-900 text-white"
                      : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {vp.label}px
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onToggleCover(!isOpened)}
              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[10px] font-bold text-slate-700 cursor-pointer"
            >
              {isOpened ? "Lihat Cover" : "Buka Isi"}
            </button>
          </div>

          {/* Section Selector Pills (All 11 sections visible at once) */}
          <div className="px-3 py-2.5 border-b border-slate-100 flex flex-wrap gap-1.5 shrink-0 bg-white">
            {DESIGNER_SECTION_META.map((sec) => {
              const selected = activeSection === sec.key;
              const isHidden = Boolean(config.sections?.[sec.key]?.hidden);
              return (
                <button
                  key={sec.key}
                  type="button"
                  onClick={() => selectSection(sec.key)}
                  className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold whitespace-nowrap inline-flex items-center gap-1 transition-all cursor-pointer ${
                    selected
                      ? "bg-slate-900 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  } ${isHidden ? "opacity-55 line-through" : ""}`}
                >
                  {sec.shortLabel}
                </button>
              );
            })}
          </div>

          {/* 4 Main Studio Tabs */}
          <div className="px-3 pt-2.5 pb-1 grid grid-cols-4 gap-1 border-b border-slate-100 shrink-0 bg-white">
            {[
              { id: "layout" as const, label: "Teks", icon: Type },
              { id: "style" as const, label: "Warna", icon: Palette },
              { id: "media" as const, label: "BG & Lagu", icon: ImageIcon },
              { id: "ornaments" as const, label: "Ornamen", icon: Sparkles },
            ].map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`py-2 px-1 rounded-xl text-[10px] font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                    active
                      ? "bg-sky-50 text-sky-700 border border-sky-200"
                      : "text-slate-500 hover:bg-slate-50 border border-transparent"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Scrollable Tab Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* ─── TAB 1: TEKS & TATA LETAK (TAILORED PER SECTION) ── */}
            {activeTab === "layout" && (
              <>
                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-800 truncate">
                        {
                          DESIGNER_SECTION_META.find(
                            (s) => s.key === activeSection
                          )?.label
                        }
                      </p>
                      <p className="text-[10px] text-slate-500 leading-snug mt-0.5">
                        {sectionSpec.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateSection(activeSection, { hidden: !secCfg.hidden })
                      }
                      className={`px-2.5 py-1.5 rounded-xl text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer border shrink-0 ${
                        secCfg.hidden
                          ? "bg-rose-50 border-rose-200 text-rose-700"
                          : "bg-emerald-50 border-emerald-200 text-emerald-700"
                      }`}
                    >
                      {secCfg.hidden ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" /> Sembunyi
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5" /> Tampil
                        </>
                      )}
                    </button>
                  </div>

                  {/* Section-specific quick toggles */}
                  {sectionSpec.hasPhotoControls && (
                    <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-700">
                        Tampilkan Foto di Seksi Ini
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateSection(activeSection, {
                            hidePhoto: !secCfg.hidePhoto,
                          })
                        }
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                          secCfg.hidePhoto
                            ? "bg-slate-200 border-slate-300 text-slate-600"
                            : "bg-slate-900 border-slate-900 text-white"
                        }`}
                      >
                        {secCfg.hidePhoto ? "Disembunyikan" : "Aktif"}
                      </button>
                    </div>
                  )}

                  {sectionSpec.hasCountdownToggle && (
                    <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-700">
                        Tampilkan Hitung Mundur
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateSection(activeSection, {
                            hideCountdown: !secCfg.hideCountdown,
                          })
                        }
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                          secCfg.hideCountdown
                            ? "bg-slate-200 border-slate-300 text-slate-600"
                            : "bg-slate-900 border-slate-900 text-white"
                        }`}
                      >
                        {secCfg.hideCountdown ? "Disembunyikan" : "Aktif"}
                      </button>
                    </div>
                  )}
                </div>

                {/* Tailored Text Inputs for Active Section */}
                <div className="space-y-3">
                  {sectionSpec.fields.map((ctrl) => (
                    <div key={`${activeSection}-${ctrl.field}`}>
                      <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                        {ctrl.label}
                      </label>
                      {ctrl.multiline ? (
                        <textarea
                          rows={3}
                          value={(secCfg[ctrl.field] as string) ?? ""}
                          onChange={(e) =>
                            updateSection(activeSection, {
                              [ctrl.field]: e.target.value || undefined,
                            })
                          }
                          placeholder={ctrl.placeholder}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs leading-relaxed resize-none focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                        />
                      ) : (
                        <input
                          type="text"
                          value={(secCfg[ctrl.field] as string) ?? ""}
                          onChange={(e) =>
                            updateSection(activeSection, {
                              [ctrl.field]: e.target.value || undefined,
                            })
                          }
                          placeholder={ctrl.placeholder}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                        />
                      )}
                    </div>
                  ))}
                </div>

                {/* Precision Sliders */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                      Proporsi &amp; Jarak Seksi Ini
                    </p>
                    <button
                      type="button"
                      onClick={handleResetActiveSection}
                      className="text-[10px] font-bold text-sky-600 hover:underline cursor-pointer"
                    >
                      Reset Seksi
                    </button>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] font-bold text-slate-700 mb-1">
                      <span>{sectionSpec.paddingLabel || "Padding Atas & Bawah"}</span>
                      <span>{secCfg.paddingY ?? 56}px</span>
                    </div>
                    <input
                      type="range"
                      min={24}
                      max={96}
                      step={4}
                      value={secCfg.paddingY ?? 56}
                      onChange={(e) =>
                        updateSection(activeSection, {
                          paddingY: Number(e.target.value),
                        })
                      }
                      className="w-full accent-slate-900 cursor-pointer"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] font-bold text-slate-700 mb-1">
                      <span>Skala Ukuran Judul</span>
                      <span>{Math.round((secCfg.titleScale ?? 1) * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.75}
                      max={1.45}
                      step={0.05}
                      value={secCfg.titleScale ?? 1}
                      onChange={(e) =>
                        updateSection(activeSection, {
                          titleScale: Number(e.target.value),
                        })
                      }
                      className="w-full accent-slate-900 cursor-pointer"
                    />
                  </div>

                  {sectionSpec.hasBodyScale && (
                    <div>
                      <div className="flex justify-between text-[11px] font-bold text-slate-700 mb-1">
                        <span>Skala Ukuran Teks Isi</span>
                        <span>{Math.round((secCfg.bodyScale ?? 1) * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0.85}
                        max={1.35}
                        step={0.05}
                        value={secCfg.bodyScale ?? 1}
                        onChange={(e) =>
                          updateSection(activeSection, {
                            bodyScale: Number(e.target.value),
                          })
                        }
                        className="w-full accent-slate-900 cursor-pointer"
                      />
                    </div>
                  )}

                  {sectionSpec.hasPhotoControls && (
                    <div>
                      <div className="flex justify-between text-[11px] font-bold text-slate-700 mb-1">
                        <span>Ukuran Foto (Cover / Profil / Penutup)</span>
                        <span>{Math.round((globCfg.photoScale ?? 1) * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0.75}
                        max={1.3}
                        step={0.05}
                        value={globCfg.photoScale ?? 1}
                        onChange={(e) =>
                          updateGlobal({ photoScale: Number(e.target.value) })
                        }
                        className="w-full accent-slate-900 cursor-pointer"
                      />
                    </div>
                  )}

                  <div>
                    <span className="block text-[11px] font-bold text-slate-700 mb-1.5">
                      Kerapatan Jarak Global
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: "compact", label: "Padat" },
                          { id: "normal", label: "Normal" },
                          { id: "spacious", label: "Lega" },
                        ] as Array<{ id: SpacingModeKey; label: string }>
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => updateGlobal({ spacingMode: m.id })}
                          className={`py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer ${
                            (globCfg.spacingMode || "normal") === m.id
                              ? "bg-slate-900 border-slate-900 text-white"
                              : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* ─── TAB 2: WARNA & FONT ────────────────────────────── */}
            {activeTab === "style" && (
              <>
                <div className="space-y-3">
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                      Font Judul (Display)
                    </label>
                    <select
                      value={globCfg.displayFont || ""}
                      onChange={(e) =>
                        updateGlobal({
                          displayFont: e.target.value || undefined,
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold cursor-pointer"
                    >
                      <option value="">Bawaan Tema ({defaults.themeLabel})</option>
                      {DESIGNER_FONT_OPTIONS.map((f) => (
                        <option key={f.key} value={f.key}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                      Font Paragraf &amp; Isi
                    </label>
                    <select
                      value={globCfg.bodyFont || ""}
                      onChange={(e) =>
                        updateGlobal({ bodyFont: e.target.value || undefined })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold cursor-pointer"
                    >
                      <option value="">Bawaan Tema</option>
                      {DESIGNER_FONT_OPTIONS.filter(
                        (f) => f.category === "both" || f.category === "body"
                      ).map((f) => (
                        <option key={f.key} value={f.key}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                      Bentuk Bingkai Foto
                    </span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(
                        [
                          { id: "arch", label: "Kubah" },
                          { id: "rounded", label: "Rounded" },
                          { id: "circle", label: "Bulat" },
                          { id: "cyber", label: "Modern" },
                        ] as Array<{ id: PhotoShapeKey; label: string }>
                      ).map((sh) => (
                        <button
                          key={sh.id}
                          type="button"
                          onClick={() => updateGlobal({ photoShape: sh.id })}
                          className={`py-1.5 rounded-xl text-[10px] font-bold border cursor-pointer ${
                            (globCfg.photoShape || defaults.photoShape) === sh.id
                              ? "bg-slate-900 border-slate-900 text-white"
                              : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          {sh.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Color Pickers */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    Palet Warna Global
                  </p>

                  {[
                    {
                      label: "Warna Judul & Aksen",
                      key: "headingColor" as const,
                      fallback: defaults.headingColor,
                    },
                    {
                      label: "Warna Teks Utama",
                      key: "textPrimary" as const,
                      fallback: defaults.textPrimary,
                    },
                    {
                      label: "Warna Teks Paragraf",
                      key: "textSecondary" as const,
                      fallback: defaults.textSecondary,
                    },
                    {
                      label: "Warna Latar Kanvas",
                      key: "canvasBg" as const,
                      fallback: defaults.canvasBg,
                    },
                  ].map((item) => {
                    const val = globCfg[item.key] || item.fallback;
                    return (
                      <div
                        key={item.key}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="text-[11px] font-bold text-slate-700">
                          {item.label}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={/^#[0-9a-fA-F]{6}$/.test(val) ? val : "#1e293b"}
                            onChange={(e) => {
                              const hex = e.target.value;
                              if (item.key === "headingColor") {
                                updateGlobal({
                                  headingColor: hex,
                                  accentColor: hex,
                                });
                              } else {
                                updateGlobal({ [item.key]: hex });
                              }
                            }}
                            className="w-7 h-7 rounded-lg border border-slate-200 cursor-pointer bg-white p-0.5"
                          />
                          <input
                            type="text"
                            value={val}
                            onChange={(e) => {
                              const hex = e.target.value;
                              if (item.key === "headingColor") {
                                updateGlobal({
                                  headingColor: hex,
                                  accentColor: hex,
                                });
                              } else {
                                updateGlobal({ [item.key]: hex });
                              }
                            }}
                            className="w-20 px-2 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-mono text-slate-700"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Per-Section Overlay Opacity */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <div className="flex justify-between text-[11px] font-bold text-slate-700">
                    <span>
                      Kepekatan Overlay BG ({activeSection.toUpperCase()})
                    </span>
                    <span>
                      {secCfg.overlayOpacity !== undefined
                        ? `${secCfg.overlayOpacity}%`
                        : "Otomatis"}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={92}
                    step={2}
                    value={secCfg.overlayOpacity ?? 68}
                    onChange={(e) =>
                      updateSection(activeSection, {
                        overlayOpacity: Number(e.target.value),
                      })
                    }
                    className="w-full accent-slate-900 cursor-pointer"
                  />
                  <div className="flex justify-between items-center text-[10px] text-slate-500">
                    <span>0% (BG Jelas Penuh)</span>
                    {secCfg.overlayOpacity !== undefined && (
                      <button
                        type="button"
                        onClick={() =>
                          updateSection(activeSection, {
                            overlayOpacity: undefined,
                          })
                        }
                        className="text-sky-600 font-bold hover:underline cursor-pointer"
                      >
                        Reset Auto
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* ─── TAB 3: BACKGROUND & LAGU ───────────────────────── */}
            {activeTab === "media" && (
              <>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-extrabold text-slate-800">
                      Background Seksi ({activeSection.toUpperCase()})
                    </p>
                    {secCfg.bgUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          updateSection(activeSection, { bgUrl: undefined })
                        }
                        className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                      >
                        Reset Bawaan
                      </button>
                    )}
                  </div>

                  {/* Preview */}
                  <div className="relative w-full h-36 rounded-xl overflow-hidden border border-slate-200 bg-slate-200">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={currentBgPreview}
                      alt="Preview background"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/65 text-white text-[9px] font-bold">
                      {secCfg.bgUrl ? "Custom" : "Bawaan Katalog"}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer">
                      {isUploading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>{isUploading ? "Mengunggah..." : "Unggah WebP"}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={isUploading}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleFileUpload(f, "bg");
                          e.target.value = "";
                        }}
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => openMediaLibrary("bg")}
                      className="py-2 px-3 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>Media Library</span>
                    </button>
                  </div>

                  {secCfg.bgUrl && (
                    <button
                      type="button"
                      onClick={applyBgToAllBodySections}
                      className="w-full py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      Terapkan BG Ini ke Semua Seksi Isi
                    </button>
                  )}

                  <div>
                    <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Fokus Posisi Background
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: "top", label: "Atas" },
                          { id: "center", label: "Tengah" },
                          { id: "bottom", label: "Bawah" },
                        ] as Array<{ id: BgPositionKey; label: string }>
                      ).map((pos) => (
                        <button
                          key={pos.id}
                          type="button"
                          onClick={() =>
                            updateSection(activeSection, { bgPosition: pos.id })
                          }
                          className={`py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer ${
                            (secCfg.bgPosition || "center") === pos.id
                              ? "bg-slate-900 border-slate-900 text-white"
                              : "bg-white border-slate-200 text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          {pos.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Music Selector */}
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-slate-800">
                    <Music className="w-3.5 h-3.5 text-sky-600" />
                    <span>Musik Background</span>
                  </div>

                  <select
                    value={
                      musicCatalog.some(
                        (m) => m.url === (globCfg.musicUrl || defaults.musicUrl)
                      )
                        ? globCfg.musicUrl || defaults.musicUrl
                        : "custom"
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val !== "custom") {
                        updateGlobal({ musicUrl: val });
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold cursor-pointer"
                  >
                    <option value="custom">Link Custom / Google Drive</option>
                    {musicCatalog.map((m, idx) => (
                      <option key={idx} value={m.url}>
                        {m.label.includes("||")
                          ? `[${m.label.split("||")[0]}] ${m.label.split("||")[1]}`
                          : m.label}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={globCfg.musicUrl ?? defaults.musicUrl}
                    onChange={(e) =>
                      updateGlobal({ musicUrl: e.target.value.trim() })
                    }
                    placeholder="Tempel link Google Drive (publik) atau .mp3"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-[11px] font-mono text-slate-700"
                  />
                </div>
              </>
            )}

            {/* ─── TAB 4: ORNAMEN ─────────────────────────────────── */}
            {activeTab === "ornaments" && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <label className="py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer">
                    {isUploading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                    <span>Unggah Ornamen</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={isUploading}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleFileUpload(f, "ornament");
                        e.target.value = "";
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => openMediaLibrary("ornament")}
                    className="py-2 px-3 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>Dari Media</span>
                  </button>
                </div>

                {ornaments.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center space-y-1">
                    <Sparkles className="w-5 h-5 text-slate-400 mx-auto" />
                    <p className="text-xs font-bold text-slate-600">
                      Belum ada ornamen di seksi ini
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Tambahkan ornamen PNG/WebP transparan untuk mempermanis sudut seksi tanpa menghalangi teks.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {ornaments.map((orn, idx) => (
                      <div
                        key={orn.id}
                        className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={orn.url}
                              alt={`Ornamen ${idx + 1}`}
                              className="w-9 h-9 rounded-lg object-contain bg-white border border-slate-200 p-0.5"
                            />
                            <span className="text-xs font-extrabold text-slate-800">
                              Ornamen #{idx + 1}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                updateOrnament(orn.id, { flipX: !orn.flipX })
                              }
                              title="Balik Horizontal"
                              className={`w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer ${
                                orn.flipX
                                  ? "bg-slate-900 border-slate-900 text-white"
                                  : "bg-white border-slate-200 text-slate-600"
                              }`}
                            >
                              <FlipHorizontal2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeOrnament(orn.id)}
                              title="Hapus Ornamen"
                              className="w-7 h-7 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 text-[10px] font-bold text-slate-600">
                          <div>
                            <div className="flex justify-between mb-0.5">
                              <span>Posisi X</span>
                              <span>{orn.x}%</span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={orn.x}
                              onChange={(e) =>
                                updateOrnament(orn.id, {
                                  x: Number(e.target.value),
                                })
                              }
                              className="w-full accent-slate-900"
                            />
                          </div>
                          <div>
                            <div className="flex justify-between mb-0.5">
                              <span>Posisi Y</span>
                              <span>{orn.y}%</span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={orn.y}
                              onChange={(e) =>
                                updateOrnament(orn.id, {
                                  y: Number(e.target.value),
                                })
                              }
                              className="w-full accent-slate-900"
                            />
                          </div>
                          <div>
                            <div className="flex justify-between mb-0.5">
                              <span>Ukuran</span>
                              <span>{Math.round(orn.scale * 100)}%</span>
                            </div>
                            <input
                              type="range"
                              min={0.3}
                              max={2.4}
                              step={0.1}
                              value={orn.scale}
                              onChange={(e) =>
                                updateOrnament(orn.id, {
                                  scale: Number(e.target.value),
                                })
                              }
                              className="w-full accent-slate-900"
                            />
                          </div>
                          <div>
                            <div className="flex justify-between mb-0.5">
                              <span>Opasitas</span>
                              <span>{Math.round(orn.opacity * 100)}%</span>
                            </div>
                            <input
                              type="range"
                              min={0.1}
                              max={1}
                              step={0.05}
                              value={orn.opacity}
                              onChange={(e) =>
                                updateOrnament(orn.id, {
                                  opacity: Number(e.target.value),
                                })
                              }
                              className="w-full accent-slate-900"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sticky Footer Actions */}
          <div className="p-3.5 border-t border-slate-100 bg-white flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetAll}
              className="h-10 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              title="Reset ke bawaan tema"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="flex-1 h-10 px-4 rounded-xl bg-slate-950 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow-md cursor-pointer transition-all active:scale-[0.98]"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 text-sky-400" />
                  <span>
                    {isDirty ? "Simpan Perubahan" : "Simpan ke Database"}
                  </span>
                </>
              )}
            </button>
          </div>
        </aside>
      )}

      {/* Media Library Modal */}
      {mediaTarget && (
        <div
          className="fixed inset-0 z-[110] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setMediaTarget(null)}
        >
          <div
            className="bg-white rounded-3xl w-full max-w-lg max-h-[80vh] flex flex-col overflow-hidden shadow-2xl font-sans text-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  {selectedFolder
                    ? `Folder: ${selectedFolder}`
                    : "Pilih dari Pengelola Media"}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {mediaTarget === "bg"
                    ? `Pilih background untuk seksi ${activeSection}`
                    : `Pilih gambar ornamen untuk seksi ${activeSection}`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {selectedFolder && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFolder(null);
                      setMediaFiles([]);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold cursor-pointer"
                  >
                    ← Folder
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMediaTarget(null)}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {mediaLoading ? (
                <div className="py-12 flex flex-col items-center gap-2 text-slate-400">
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span className="text-xs font-semibold">Memuat media...</span>
                </div>
              ) : !selectedFolder ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {mediaFolders.map((f) => (
                    <button
                      key={f.name}
                      type="button"
                      onClick={() => openMediaFolder(f.name)}
                      className="p-3 rounded-2xl border border-slate-200 hover:border-sky-400 hover:bg-sky-50/50 text-left transition-all cursor-pointer"
                    >
                      <FolderOpen className="w-5 h-5 text-sky-600 mb-1.5" />
                      <p className="text-xs font-bold text-slate-800 truncate">
                        {f.name}
                      </p>
                      {f.fileCount !== undefined && (
                        <p className="text-[10px] text-slate-400">
                          {f.fileCount} berkas
                        </p>
                      )}
                    </button>
                  ))}
                  {mediaFolders.length === 0 && (
                    <p className="col-span-full text-center text-xs text-slate-400 py-8">
                      Tidak ada folder media ditemukan.
                    </p>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2.5">
                  {mediaFiles.map((file) => (
                    <button
                      key={file.publicUrl}
                      type="button"
                      onClick={() => pickMediaUrl(file.publicUrl)}
                      className="group relative aspect-[3/4] rounded-xl overflow-hidden border border-slate-200 hover:border-sky-500 hover:ring-2 hover:ring-sky-500/30 bg-slate-100 cursor-pointer"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={file.publicUrl}
                        alt={file.name}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                  {mediaFiles.length === 0 && (
                    <p className="col-span-full text-center text-xs text-slate-400 py-8">
                      Folder ini kosong.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
