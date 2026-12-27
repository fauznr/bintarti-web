"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  Music,
  Plus,
  Edit2,
  Trash2,
  Loader2,
  Link as LinkIcon,
  Search,
  Play,
  Pause,
  Square,
  X,
  Copy,
  Check,
  RefreshCw,
  Volume2,
  SlidersHorizontal,
  ExternalLink,
  RotateCcw,
  Save,
  Sparkles,
} from "lucide-react";
import { getAuthHeaders } from "./types";

interface MusicManagerProps {
  onNotify?: (message: string, type?: "success" | "error") => void;
  onCatalogChanged?: () => void;
}

interface MusicItem {
  id: string;
  label: string;
  url: string;
}

interface DemoThemeMusicItem {
  id: string;
  name: string;
  category: "Wedding" | "Khitan" | "Aqiqah" | "Birthday";
  demoUrl: string;
  defaultMusic: string;
  customMusic: string;
  activeMusic: string;
  isCustom: boolean;
}

const CATEGORIES = ["Semua", "Wedding", "Khitan", "Aqiqah", "Birthday", "Umum"] as const;
const DEMO_CATEGORIES = ["Semua", "Wedding", "Khitan", "Aqiqah", "Birthday"] as const;

function parseMusicLabel(rawLabel: string) {
  if (rawLabel.includes("||")) {
    const [cat, ...rest] = rawLabel.split("||");
    return { cat: (cat || "Umum").trim(), title: rest.join("||").trim() || rawLabel };
  }
  return { cat: "Umum", title: rawLabel };
}

function isGoogleDriveUrl(url: string): boolean {
  const lower = url.toLowerCase();
  return (
    lower.includes("drive.google.com") ||
    lower.includes("docs.google.com") ||
    lower.includes("drive.usercontent.google.com")
  );
}

function resolvePlayableUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  if (isGoogleDriveUrl(trimmed)) {
    const dMatch = trimmed.match(/\/d\/([a-zA-Z0-9_-]{15,})/);
    if (dMatch?.[1]) return `/api/proxy-audio?id=${dMatch[1]}`;
    const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{15,})/);
    if (idParamMatch?.[1]) return `/api/proxy-audio?id=${idParamMatch[1]}`;
    const fallbackMatch = trimmed.match(/[-\w]{25,}/);
    if (fallbackMatch?.[0]) return `/api/proxy-audio?id=${fallbackMatch[0]}`;
  }
  return trimmed;
}

function formatTime(sec: number): string {
  if (!isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function MusicManager({ onNotify, onCatalogChanged }: MusicManagerProps) {
  const [activeView, setActiveView] = useState<"catalog" | "demo-defaults">("catalog");
  const [musics, setMusics] = useState<MusicItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("Semua");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Demo catalog default music state
  const [demoThemes, setDemoThemes] = useState<DemoThemeMusicItem[]>([]);
  const [demoDrafts, setDemoDrafts] = useState<Record<string, string>>({});
  const [demoCustomMode, setDemoCustomMode] = useState<Record<string, boolean>>({});
  const [isLoadingDemos, setIsLoadingDemos] = useState(false);
  const [savingDemoId, setSavingDemoId] = useState<string | null>(null);
  const [demoCategoryFilter, setDemoCategoryFilter] = useState<string>("Semua");
  const [bulkCategory, setBulkCategory] = useState<"Wedding" | "Khitan" | "Aqiqah" | "Birthday">("Wedding");
  const [bulkMusicUrl, setBulkMusicUrl] = useState<string>("");
  const [isApplyingBulk, setIsApplyingBulk] = useState(false);

  // Audio player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeTrack, setActiveTrack] = useState<{
    id: string;
    title: string;
    cat: string;
    url: string;
  } | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // Add/Edit form state
  const [formData, setFormData] = useState({ id: "", category: "Wedding", label: "", url: "" });
  const [editingId, setEditingId] = useState<string | null>(null);

  const fetchMusics = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/music", { cache: "no-store" });
      const data = await res.json();
      if (res.ok) {
        setMusics(
          (Array.isArray(data) ? data : []).filter(
            (m: MusicItem) => m.url !== "" && m.url !== "custom"
          )
        );
      } else {
        onNotify?.(data.error || "Gagal memuat katalog musik.", "error");
      }
    } catch (e) {
      console.error(e);
      onNotify?.("Terjadi kesalahan koneksi saat memuat musik.", "error");
    } finally {
      setIsLoading(false);
    }
  }, [onNotify]);

  const fetchDemoDefaults = useCallback(async () => {
    setIsLoadingDemos(true);
    try {
      const res = await fetch("/api/admin/music/defaults", {
        headers: await getAuthHeaders(false),
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data?.items)) {
        const list = data.items as DemoThemeMusicItem[];
        setDemoThemes(list);
        const nextDrafts: Record<string, string> = {};
        list.forEach((item) => {
          nextDrafts[item.id] = item.activeMusic;
        });
        setDemoDrafts(nextDrafts);
      } else {
        onNotify?.(data?.error || "Gagal memuat lagu bawaan demo katalog.", "error");
      }
    } catch (e) {
      console.error(e);
      onNotify?.("Gagal terhubung saat memuat lagu bawaan demo.", "error");
    } finally {
      setIsLoadingDemos(false);
    }
  }, [onNotify]);

  useEffect(() => {
    fetchMusics();
    fetchDemoDefaults();
  }, [fetchMusics, fetchDemoDefaults]);

  const handleSaveDemoTheme = async (themeId: string, musicUrl: string, isReset = false) => {
    setSavingDemoId(themeId);
    try {
      const res = await fetch("/api/admin/music/defaults", {
        method: "PUT",
        headers: await getAuthHeaders(true),
        body: JSON.stringify({ themeId, musicUrl: isReset ? "" : musicUrl.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.success) {
        setDemoThemes((prev) =>
          prev.map((item) => {
            if (item.id !== themeId) return item;
            const nextCustom = isReset ? "" : musicUrl.trim();
            return {
              ...item,
              customMusic: nextCustom,
              activeMusic: nextCustom || item.defaultMusic,
              isCustom: Boolean(nextCustom),
            };
          })
        );
        if (isReset) {
          const target = demoThemes.find((t) => t.id === themeId);
          setDemoDrafts((prev) => ({
            ...prev,
            [themeId]: target?.defaultMusic || "",
          }));
          setDemoCustomMode((prev) => ({ ...prev, [themeId]: false }));
          onNotify?.(`Lagu demo ${target?.name || themeId} dikembalikan ke default sistem.`, "success");
        } else {
          const target = demoThemes.find((t) => t.id === themeId);
          onNotify?.(`Lagu bawaan demo ${target?.name || themeId} berhasil diperbarui!`, "success");
        }
      } else {
        onNotify?.(data?.error || "Gagal menyimpan lagu bawaan demo.", "error");
      }
    } catch (e) {
      console.error(e);
      onNotify?.("Kesalahan koneksi saat menyimpan lagu bawaan demo.", "error");
    } finally {
      setSavingDemoId(null);
    }
  };

  const handleApplyBulkDemoMusic = async () => {
    const cleanUrl = bulkMusicUrl.trim();
    if (!cleanUrl) {
      onNotify?.("Pilih lagu atau masukkan URL terlebih dahulu.", "error");
      return;
    }
    const targetThemes = demoThemes.filter((t) => t.category === bulkCategory);
    if (targetThemes.length === 0) return;

    if (
      !confirm(
        `Terapkan lagu ini ke seluruh ${targetThemes.length} tema demo kategori ${bulkCategory}?`
      )
    ) {
      return;
    }

    setIsApplyingBulk(true);
    try {
      const themeIds = targetThemes.map((t) => t.id);
      const res = await fetch("/api/admin/music/defaults", {
        method: "PUT",
        headers: await getAuthHeaders(true),
        body: JSON.stringify({ themeIds, musicUrl: cleanUrl }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.success) {
        const idSet = new Set(themeIds);
        setDemoThemes((prev) =>
          prev.map((item) =>
            idSet.has(item.id)
              ? { ...item, customMusic: cleanUrl, activeMusic: cleanUrl, isCustom: true }
              : item
          )
        );
        setDemoDrafts((prev) => {
          const next = { ...prev };
          themeIds.forEach((id) => {
            next[id] = cleanUrl;
          });
          return next;
        });
        onNotify?.(
          `Lagu berhasil diterapkan ke seluruh ${themeIds.length} tema demo ${bulkCategory}!`,
          "success"
        );
      } else {
        onNotify?.(data?.error || "Gagal menerapkan lagu massal.", "error");
      }
    } catch (e) {
      console.error(e);
      onNotify?.("Kesalahan koneksi saat menyimpan massal.", "error");
    } finally {
      setIsApplyingBulk(false);
    }
  };

  useEffect(() => {
    if (isLoading) return;
    const audio = audioRef.current;
    if (!audio) return;

    const handlePlaying = () => {
      setIsPlaying(true);
      setLoadingAudioId(null);
    };
    const handlePause = () => {
      setIsPlaying(false);
    };
    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };
    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime || 0);
    };
    const handleLoadedMetadata = () => {
      setDuration(audio.duration || 0);
    };
    const handleError = () => {
      setLoadingAudioId(null);
      setIsPlaying(false);
      onNotify?.("Audio gagal dimuat. Periksa format URL atau izin akses file.", "error");
    };

    audio.addEventListener("playing", handlePlaying);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("error", handleError);

    return () => {
      audio.removeEventListener("playing", handlePlaying);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("error", handleError);
      audio.pause();
    };
  }, [onNotify, isLoading]);

  const stopAudio = () => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    setActiveTrack(null);
    setIsPlaying(false);
    setLoadingAudioId(null);
    setCurrentTime(0);
    setDuration(0);
  };

  const playTrack = (track: { id: string; title: string; cat: string; url: string }) => {
    const audio = audioRef.current;
    if (!audio) return;

    if (activeTrack?.id === track.id && activeTrack?.url === track.url) {
      if (isPlaying) {
        audio.pause();
      } else {
        setLoadingAudioId(track.id);
        audio.play().catch(() => {
          setLoadingAudioId(null);
          onNotify?.("Gagal melanjutkan audio.", "error");
        });
      }
      return;
    }

    const playableUrl = resolvePlayableUrl(track.url);
    if (!playableUrl) {
      onNotify?.("URL lagu kosong atau tidak valid.", "error");
      return;
    }

    setActiveTrack(track);
    setCurrentTime(0);
    setDuration(0);
    setLoadingAudioId(track.id);
    audio.src = playableUrl;
    audio.play().catch((err) => {
      console.error("Audio play error:", err);
      setLoadingAudioId(null);
      setIsPlaying(false);
      onNotify?.("Gagal memutar audio. Pastikan link dapat diakses publik.", "error");
    });
  };

  const handleTogglePlayItem = (music: MusicItem) => {
    const { cat, title } = parseMusicLabel(music.label);
    playTrack({ id: music.id, title, cat, url: music.url });
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = Number(e.target.value);
    if (audioRef.current && isFinite(nextTime)) {
      audioRef.current.currentTime = nextTime;
      setCurrentTime(nextTime);
    }
  };

  const handleCopyUrl = async (music: MusicItem) => {
    try {
      await navigator.clipboard.writeText(music.url);
      setCopiedId(music.id);
      onNotify?.("URL lagu berhasil disalin.", "success");
      setTimeout(() => {
        setCopiedId((prev) => (prev === music.id ? null : prev));
      }, 2000);
    } catch {
      onNotify?.("Gagal menyalin URL.", "error");
    }
  };

  const openAddModal = () => {
    setEditingId(null);
    setFormData({ id: "", category: "Wedding", label: "", url: "" });
    setIsModalOpen(true);
  };

  const openEditModal = (music: MusicItem) => {
    const { cat, title } = parseMusicLabel(music.label);
    setFormData({ id: music.id, category: cat, label: title, url: music.url });
    setEditingId(music.id);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.label.trim() || !formData.url.trim() || !formData.category) {
      onNotify?.("Lengkapi kategori, judul lagu, dan URL.", "error");
      return;
    }

    setIsSaving(true);
    try {
      const isEdit = !!editingId;
      const method = isEdit ? "PUT" : "POST";
      const fullLabel = `${formData.category}||${formData.label.trim()}`;
      const body = isEdit
        ? { id: editingId, label: fullLabel, url: formData.url.trim() }
        : { label: fullLabel, url: formData.url.trim() };

      const res = await fetch("/api/admin/music", {
        method,
        headers: await getAuthHeaders(true),
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (res.ok) {
        if (isEdit) {
          setMusics((prev) => prev.map((m) => (m.id === editingId ? data : m)));
          if (activeTrack?.id === editingId) {
            const nextUrl = formData.url.trim();
            if (activeTrack.url !== nextUrl) {
              stopAudio();
            } else {
              setActiveTrack({
                id: editingId,
                title: formData.label.trim(),
                cat: formData.category,
                url: nextUrl,
              });
            }
          }
          onNotify?.("Lagu berhasil diperbarui.", "success");
        } else {
          setMusics((prev) => [...prev, data]);
          onNotify?.("Lagu baru berhasil ditambahkan ke katalog.", "success");
        }
        setIsModalOpen(false);
        setEditingId(null);
        setFormData({ id: "", category: "Wedding", label: "", url: "" });
        onCatalogChanged?.();
      } else {
        onNotify?.(data.error || "Gagal menyimpan musik.", "error");
      }
    } catch (e) {
      console.error(e);
      onNotify?.("Terjadi kesalahan koneksi saat menyimpan.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (music: MusicItem) => {
    const { title } = parseMusicLabel(music.label);
    if (!confirm(`Hapus lagu "${title}" dari katalog global?`)) return;

    setDeletingId(music.id);
    try {
      const res = await fetch("/api/admin/music", {
        method: "DELETE",
        headers: await getAuthHeaders(true),
        body: JSON.stringify({ id: music.id }),
      });

      if (res.ok) {
        if (activeTrack?.id === music.id) {
          stopAudio();
        }
        setMusics((prev) => prev.filter((m) => m.id !== music.id));
        onNotify?.(`Lagu "${title}" berhasil dihapus.`, "success");
        onCatalogChanged?.();
      } else {
        const data = await res.json();
        onNotify?.(data.error || "Gagal menghapus musik.", "error");
      }
    } catch (e) {
      console.error(e);
      onNotify?.("Terjadi kesalahan koneksi saat menghapus.", "error");
    } finally {
      setDeletingId(null);
    }
  };

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = { Semua: musics.length };
    CATEGORIES.slice(1).forEach((c) => {
      map[c] = 0;
    });
    musics.forEach((m) => {
      const { cat } = parseMusicLabel(m.label);
      const matched = CATEGORIES.find((c) => c.toLowerCase() === cat.toLowerCase());
      const key = matched || "Umum";
      map[key] = (map[key] || 0) + 1;
    });
    return map;
  }, [musics]);

  const filteredMusics = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return musics.filter((m) => {
      const { cat, title } = parseMusicLabel(m.label);
      const matchesCat =
        categoryFilter === "Semua" || cat.toLowerCase() === categoryFilter.toLowerCase();
      const matchesSearch =
        !q ||
        title.toLowerCase().includes(q) ||
        cat.toLowerCase().includes(q) ||
        m.url.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [musics, categoryFilter, searchQuery]);

  const customDemoCount = useMemo(
    () => demoThemes.filter((t) => t.isCustom).length,
    [demoThemes]
  );

  const filteredDemoThemes = useMemo(() => {
    if (demoCategoryFilter === "Semua") return demoThemes;
    return demoThemes.filter((t) => t.category === demoCategoryFilter);
  }, [demoThemes, demoCategoryFilter]);

  const musicLabelByUrl = useMemo(() => {
    const map = new Map<string, string>();
    musics.forEach((m) => {
      const { cat, title } = parseMusicLabel(m.label);
      map.set(m.url.trim(), `[${cat}] ${title}`);
    });
    return map;
  }, [musics]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[320px] text-gray-400 gap-2.5">
        <Loader2 className="w-7 h-7 animate-spin text-[#171717]" />
        <span className="text-xs font-medium">Memuat katalog musik...</span>
      </div>
    );
  }

  const isPreviewGdrive = isGoogleDriveUrl(formData.url);

  return (
    <div className="space-y-4">
      <audio ref={audioRef} className="hidden" preload="none" />

      {/* Active Mini Audio Player Bar */}
      {activeTrack && (
        <div className="sticky top-0 z-20 bg-[#1F2937] text-white rounded-xl p-3.5 sm:px-5 sm:py-3.5 shadow-lg border border-gray-800 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => playTrack(activeTrack)}
                className="w-9 h-9 rounded-xl bg-[#171717] text-white hover:bg-[#404040] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                aria-label={isPlaying ? "Jeda lagu" : "Putar lagu"}
              >
                {loadingAudioId === activeTrack.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                  <p className="text-xs sm:text-sm font-medium truncate">{activeTrack.title}</p>
                </div>
                <p className="text-[11px] text-gray-400">
                  {activeTrack.cat} •{" "}
                  {loadingAudioId === activeTrack.id
                    ? "Memuat audio..."
                    : isPlaying
                    ? "Sedang diputar"
                    : "Dijeda"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={stopAudio}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-gray-200 cursor-pointer shrink-0"
              title="Hentikan & tutup pemutar"
              aria-label="Hentikan audio"
            >
              <Square className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-[10px] font-mono text-gray-400 w-9 text-right shrink-0">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={1}
              value={Math.min(currentTime, duration || 100)}
              onChange={handleSeek}
              disabled={!duration}
              className="flex-1 h-1.5 accent-[#171717] bg-white/20 rounded-full cursor-pointer"
              aria-label="Posisi audio"
            />
            <span className="text-[10px] font-mono text-gray-400 w-9 shrink-0">
              {formatTime(duration)}
            </span>
          </div>
        </div>
      )}

      {/* Mode Switcher: Katalog Lagu vs Lagu Bawaan Demo Katalog */}
      <div className="neoxa-card p-1 inline-flex flex-wrap gap-1">
        <button
          type="button"
          onClick={() => setActiveView("catalog")}
          className={`px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
            activeView === "catalog"
              ? "bg-[#171717] text-white"
              : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
          }`}
        >
          <Music className="w-3.5 h-3.5" />
          Daftar Katalog Lagu
          <span
            className={`text-[11px] px-1.5 py-0.5 rounded-full ${
              activeView === "catalog" ? "bg-white/20 text-white" : "bg-gray-100 text-gray-600"
            }`}
          >
            {musics.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveView("demo-defaults")}
          className={`px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
            activeView === "demo-defaults"
              ? "bg-[#171717] text-white"
              : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Lagu Bawaan Demo Katalog
          <span
            className={`text-[11px] px-1.5 py-0.5 rounded-full ${
              activeView === "demo-defaults"
                ? "bg-white/20 text-white"
                : "bg-[#EBEBFC] text-[#171717]"
            }`}
          >
            {customDemoCount > 0 ? `${customDemoCount} Custom` : `${demoThemes.length} Tema`}
          </span>
        </button>
      </div>

      {activeView === "demo-defaults" ? (
        <div className="space-y-3">
          {/* Header & Bulk Apply Panel */}
          <div className="neoxa-card p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#EBEBFC] text-[#171717] flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-medium text-gray-800 leading-tight">
                    Lagu Bawaan Demo Katalog Resmi ({demoThemes.length} Tema)
                  </h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Ganti lagu yang otomatis berputar pada halaman demo Wedding, Khitan, Aqiqah, dan Birthday.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={fetchDemoDefaults}
                disabled={isLoadingDemos}
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingDemos ? "animate-spin" : ""}`} />
                Segarkan
              </button>
            </div>

            {/* Bulk Apply 1 Song to Entire Category */}
            <div className="p-3.5 sm:p-4 rounded-xl bg-[#F5F5F5] border border-gray-100 space-y-2.5">
              <p className="text-xs font-medium text-gray-600">
                Terapkan 1 lagu ke seluruh kategori sekaligus
              </p>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                <select
                  value={bulkCategory}
                  onChange={(e) =>
                    setBulkCategory(
                      e.target.value as "Wedding" | "Khitan" | "Aqiqah" | "Birthday"
                    )
                  }
                  className="md:col-span-3 px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-xs font-medium text-gray-800 cursor-pointer neoxa-focus"
                >
                  <option value="Wedding">Semua Wedding</option>
                  <option value="Khitan">Semua Khitan (8 Tema)</option>
                  <option value="Aqiqah">Aqiqah (1 Tema)</option>
                  <option value="Birthday">Semua Birthday (8 Tema)</option>
                </select>

                <select
                  value={bulkMusicUrl}
                  onChange={(e) => setBulkMusicUrl(e.target.value)}
                  className="md:col-span-6 px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-xs font-medium text-gray-800 cursor-pointer neoxa-focus"
                >
                  <option value="">— Pilih lagu dari Katalog Musik —</option>
                  {musics.map((m) => {
                    const { cat, title } = parseMusicLabel(m.label);
                    return (
                      <option key={m.id} value={m.url}>
                        [{cat}] {title}
                      </option>
                    );
                  })}
                </select>

                <button
                  type="button"
                  onClick={handleApplyBulkDemoMusic}
                  disabled={!bulkMusicUrl || isApplyingBulk}
                  className="md:col-span-3 px-4 py-2.5 rounded-xl bg-[#171717] hover:bg-[#404040] disabled:opacity-50 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  {isApplyingBulk ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  Terapkan Massal
                </button>
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex overflow-x-auto gap-1.5 no-scrollbar pt-1">
              {DEMO_CATEGORIES.map((cat) => {
                const count =
                  cat === "Semua"
                    ? demoThemes.length
                    : demoThemes.filter((t) => t.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setDemoCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                      demoCategoryFilter === cat
                        ? "bg-[#171717] text-white"
                        : "bg-gray-100/80 text-gray-600 hover:bg-gray-200/70"
                    }`}
                  >
                    <span>{cat}</span>
                    <span
                      className={`text-[11px] px-1.5 py-0.2 rounded-full ${
                        demoCategoryFilter === cat
                          ? "bg-white/20 text-white"
                          : "bg-white text-gray-500"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Per-Theme Demo Music Cards */}
          {isLoadingDemos && demoThemes.length === 0 ? (
            <div className="neoxa-card p-12 text-center text-gray-400">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#171717] mb-2" />
              <p className="text-xs font-medium">Memuat daftar tema katalog...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
              {filteredDemoThemes.map((item) => {
                const draftUrl = demoDrafts[item.id] ?? item.activeMusic;
                const isInCatalog = musics.some((m) => m.url.trim() === draftUrl.trim());
                const isCustomInputOpen = demoCustomMode[item.id] ?? !isInCatalog;
                const isDirty = draftUrl.trim() !== item.activeMusic.trim();
                const isSavingThis = savingDemoId === item.id;
                const trackId = `demo-${item.id}`;
                const isCurrentPlaying = activeTrack?.id === trackId && isPlaying;
                const isCurrentLoading = loadingAudioId === trackId;

                return (
                  <div
                    key={item.id}
                    className="neoxa-card p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() =>
                            playTrack({
                              id: trackId,
                              title: `Demo ${item.name} — ${
                                musicLabelByUrl.get(draftUrl.trim()) || "Custom URL"
                              }`,
                              cat: item.category,
                              url: draftUrl,
                            })
                          }
                          disabled={!draftUrl.trim()}
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-40 ${
                            activeTrack?.id === trackId
                              ? "bg-[#171717] text-white"
                              : "bg-[#EBEBFC] text-[#171717] hover:bg-[#DFDFFA]"
                          }`}
                          title="Pratinjau lagu tema ini"
                        >
                          {isCurrentLoading ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : isCurrentPlaying ? (
                            <Pause className="w-4 h-4" />
                          ) : (
                            <Play className="w-4 h-4" />
                          )}
                        </button>

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="text-sm font-medium text-gray-800">{item.name}</h3>
                            <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 text-[10px] font-medium">
                              {item.category}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                                item.isCustom
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-gray-100 text-gray-500"
                              }`}
                            >
                              {item.isCustom ? "Custom Admin" : "Default"}
                            </span>
                          </div>
                          <p className="text-xs text-gray-500 truncate mt-0.5">
                            {musicLabelByUrl.get(item.activeMusic.trim()) ||
                              "URL Bawaan / Custom"}
                          </p>
                        </div>
                      </div>

                      <a
                        href={item.demoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 text-xs font-medium inline-flex items-center gap-1 shrink-0 transition-colors"
                        title={`Buka demo ${item.name}`}
                      >
                        Demo <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>

                    {/* Music Picker */}
                    <div className="space-y-2">
                      <select
                        value={isCustomInputOpen ? "__custom__" : draftUrl}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === "__custom__") {
                            setDemoCustomMode((prev) => ({ ...prev, [item.id]: true }));
                          } else {
                            setDemoCustomMode((prev) => ({ ...prev, [item.id]: false }));
                            setDemoDrafts((prev) => ({ ...prev, [item.id]: val }));
                          }
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs font-medium text-gray-800 cursor-pointer neoxa-focus"
                      >
                        {musics.map((m) => {
                          const { cat, title } = parseMusicLabel(m.label);
                          return (
                            <option key={m.id} value={m.url}>
                              [{cat}] {title}
                            </option>
                          );
                        })}
                        <option value="__custom__">🔗 Tempel URL Custom (Google Drive / .mp3)</option>
                      </select>

                      {isCustomInputOpen && (
                        <input
                          type="text"
                          value={draftUrl}
                          onChange={(e) =>
                            setDemoDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          placeholder="https://drive.google.com/file/d/... atau https://.../lagu.mp3"
                          className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-[11px] font-mono text-gray-700 neoxa-focus"
                        />
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-100">
                      {item.isCustom ? (
                        <button
                          type="button"
                          onClick={() => handleSaveDemoTheme(item.id, "", true)}
                          disabled={isSavingThis}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-gray-500 hover:text-red-600 hover:bg-red-50 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 transition-colors"
                        >
                          <RotateCcw className="w-3 h-3" /> Reset Default
                        </button>
                      ) : (
                        <span className="text-[11px] text-gray-400">
                          Memakai lagu bawaan sistem
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => handleSaveDemoTheme(item.id, draftUrl, false)}
                        disabled={isSavingThis || !draftUrl.trim() || (!isDirty && item.isCustom)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 ${
                          isDirty
                            ? "bg-[#171717] hover:bg-[#404040] text-white"
                            : "bg-gray-800 hover:bg-gray-900 text-white"
                        }`}
                      >
                        {isSavingThis ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Save className="w-3.5 h-3.5" />
                        )}
                        {isSavingThis ? "Menyimpan..." : "Simpan"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
      <>
      {/* Controls Card */}
      <div className="neoxa-card p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EBEBFC] text-[#171717] flex items-center justify-center shrink-0">
              <Music className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-medium text-gray-800 leading-tight">
                Katalog Lagu ({musics.length})
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Tersedia otomatis di formulir klien, panel admin, dan editor tema.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchMusics}
              className="p-2.5 rounded-xl bg-white hover:bg-gray-50 border border-gray-200 text-gray-600 cursor-pointer shrink-0 transition-colors"
              title="Segarkan katalog"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={openAddModal}
              className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-[#171717] hover:bg-[#404040] text-white font-medium text-xs transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Tambah Lagu
            </button>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t border-gray-100">
          <div className="flex overflow-x-auto gap-1.5 no-scrollbar pb-0.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  categoryFilter === cat
                    ? "bg-[#171717] text-white"
                    : "bg-gray-100/80 text-gray-600 hover:bg-gray-200/70"
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`text-[11px] px-1.5 py-0.2 rounded-full ${
                    categoryFilter === cat
                      ? "bg-white/20 text-white"
                      : "bg-white text-gray-500"
                  }`}
                >
                  {categoryCounts[cat] ?? 0}
                </span>
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari judul atau kategori..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-8 py-2 rounded-xl border border-gray-200 text-xs text-gray-800 placeholder:text-gray-400 neoxa-focus w-full bg-white"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                aria-label="Hapus pencarian"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Track List */}
      {filteredMusics.length === 0 ? (
        <div className="neoxa-card p-12 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#EBEBFC] text-[#171717] flex items-center justify-center mx-auto mb-3">
            <Music className="w-6 h-6" />
          </div>
          <p className="text-sm font-medium text-gray-800">
            {musics.length === 0 ? "Katalog musik masih kosong" : "Lagu tidak ditemukan"}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            {musics.length === 0
              ? "Klik Tambah Lagu untuk mengisi daftar musik undangan."
              : "Coba ubah kategori atau kata kunci pencarian."}
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Card List (< md) */}
          <div className="md:hidden space-y-2">
            {filteredMusics.map((music) => {
              const { cat, title } = parseMusicLabel(music.label);
              const isCurrent = activeTrack?.id === music.id;
              const isThisPlaying = isCurrent && isPlaying;
              const isThisLoading = loadingAudioId === music.id;
              const isDeletingThis = deletingId === music.id;

              return (
                <div
                  key={music.id}
                  className={`neoxa-card p-3.5 space-y-2.5 transition-colors ${
                    isCurrent ? "!border-[#171717] bg-[#EBEBFC]/20" : ""
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleTogglePlayItem(music)}
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        isCurrent
                          ? "bg-[#171717] text-white"
                          : "bg-[#EBEBFC] text-[#171717] hover:bg-[#DFDFFA]"
                      }`}
                      title={isThisPlaying ? "Jeda Lagu" : "Putar Lagu"}
                    >
                      {isThisLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : isThisPlaying ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <span className="inline-block px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 text-[10px] font-medium mb-0.5">
                        {cat}
                      </span>
                      <p className="font-medium text-gray-800 text-xs truncate">{title}</p>
                      <p className="text-[11px] text-gray-400 font-mono truncate">{music.url}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(music)}
                      className={`py-1.5 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                        copiedId === music.id
                          ? "bg-emerald-600 text-white"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      {copiedId === music.id ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Tersalin
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" /> Salin
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(music)}
                      className="py-1.5 rounded-lg bg-[#EBEBFC] hover:bg-[#DFDFFA] text-[#171717] text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(music)}
                      disabled={isDeletingThis}
                      className="py-1.5 rounded-lg bg-red-50 hover:bg-red-600 text-red-600 hover:text-white text-xs font-medium inline-flex items-center justify-center gap-1 disabled:opacity-50 cursor-pointer transition-colors"
                    >
                      {isDeletingThis ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                      Hapus
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table (md+) */}
          <div className="hidden md:block neoxa-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-gray-100 text-xs text-gray-500 font-medium">
                  <tr>
                    <th className="px-5 py-3.5 w-16 font-medium">Putar</th>
                    <th className="px-4 py-3.5 font-medium">Judul Lagu</th>
                    <th className="px-4 py-3.5 font-medium">URL Sumber</th>
                    <th className="px-5 py-3.5 text-right w-40 font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {filteredMusics.map((music) => {
                    const { cat, title } = parseMusicLabel(music.label);
                    const isCurrent = activeTrack?.id === music.id;
                    const isThisPlaying = isCurrent && isPlaying;
                    const isThisLoading = loadingAudioId === music.id;
                    const isDeletingThis = deletingId === music.id;

                    return (
                      <tr
                        key={music.id}
                        className={`transition-colors ${
                          isCurrent ? "bg-[#EBEBFC]/35" : "hover:bg-gray-50/60"
                        }`}
                      >
                        <td className="px-5 py-3.5">
                          <button
                            type="button"
                            onClick={() => handleTogglePlayItem(music)}
                            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                              isCurrent
                                ? "bg-[#171717] text-white"
                                : "bg-[#EBEBFC] text-[#171717] hover:bg-[#DFDFFA]"
                            }`}
                            title={isThisPlaying ? "Jeda Lagu" : "Putar Lagu"}
                          >
                            {isThisLoading ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : isThisPlaying ? (
                              <Pause className="w-4 h-4" />
                            ) : (
                              <Play className="w-4 h-4" />
                            )}
                          </button>
                        </td>
                        <td className="px-4 py-3.5 font-medium text-gray-800">
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-600 text-[11px] font-medium shrink-0">
                              {cat}
                            </span>
                            <span className="truncate max-w-xs">{title}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2 text-gray-500 text-xs font-mono bg-gray-50 border border-gray-100 px-2.5 py-1.5 rounded-lg truncate max-w-sm">
                            <LinkIcon className="w-3.5 h-3.5 shrink-0 text-gray-400" />
                            <span className="truncate">{music.url}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => handleCopyUrl(music)}
                              className={`p-2 rounded-xl transition-colors cursor-pointer ${
                                copiedId === music.id
                                  ? "bg-emerald-600 text-white"
                                  : "text-gray-500 hover:text-gray-800 hover:bg-gray-100"
                              }`}
                              title="Salin URL"
                            >
                              {copiedId === music.id ? (
                                <Check className="w-4 h-4" />
                              ) : (
                                <Copy className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(music)}
                              className="p-2 text-gray-500 hover:text-[#171717] hover:bg-[#EBEBFC] rounded-xl transition-colors cursor-pointer"
                              title="Edit Lagu"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(music)}
                              disabled={isDeletingThis}
                              className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
                              title="Hapus Lagu"
                            >
                              {isDeletingThis ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Trash2 className="w-4 h-4" />
                              )}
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
      </>
      )}

      {/* Add / Edit Modal (works comfortably on HP & Laptop without losing scroll position) */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-[65] bg-gray-900/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setIsModalOpen(false)}
        >
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl border border-gray-100 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-semibold text-gray-800 text-base">
                {editingId ? "Edit Lagu" : "Tambah Lagu Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-xl bg-gray-100 text-gray-500 hover:text-gray-800 cursor-pointer transition-colors"
                aria-label="Tutup modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="text-xs font-medium text-gray-600 block mb-1.5">
                    Kategori
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, category: e.target.value }))
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 neoxa-focus text-xs bg-white font-medium text-gray-800"
                  >
                    <option value="Wedding">Wedding</option>
                    <option value="Khitan">Khitan</option>
                    <option value="Aqiqah">Aqiqah</option>
                    <option value="Birthday">Birthday</option>
                    <option value="Umum">Umum (Semua)</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-medium text-gray-600 block mb-1.5">
                    Judul Lagu
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.label}
                    onChange={(e) => setFormData((prev) => ({ ...prev, label: e.target.value }))}
                    placeholder="Contoh: Maher Zain - Baraka Allahu Lakuma"
                    className="w-full px-3 py-2.5 rounded-xl border border-gray-200 neoxa-focus text-xs text-gray-800"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-gray-600">
                    URL (Google Drive / Direct Link MP3)
                  </label>
                  {isPreviewGdrive && (
                    <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                      Google Drive terdeteksi
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  required
                  value={formData.url}
                  onChange={(e) => setFormData((prev) => ({ ...prev, url: e.target.value }))}
                  placeholder="https://drive.google.com/file/d/... atau https://.../lagu.mp3"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 neoxa-focus text-xs font-mono text-gray-800"
                />
                <p className="text-xs text-gray-400 mt-1.5">
                  Pastikan file Google Drive diatur ke &ldquo;Siapa saja yang memiliki link&rdquo;.
                </p>
              </div>

              {/* Test Audio Preview inside Modal */}
              {formData.url.trim() && (
                <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#F5F5F5] border border-gray-100">
                  <span className="text-xs font-medium text-gray-600">
                    Uji putar link sebelum disimpan
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      playTrack({
                        id: editingId || "__preview__",
                        title: formData.label.trim() || "Pratinjau Lagu",
                        cat: formData.category,
                        url: formData.url.trim(),
                      })
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#171717] hover:bg-[#404040] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                  >
                    {loadingAudioId === (editingId || "__preview__") ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : activeTrack?.id === (editingId || "__preview__") && isPlaying ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    {activeTrack?.id === (editingId || "__preview__") && isPlaying
                      ? "Jeda"
                      : "Tes Putar"}
                  </button>
                </div>
              )}
            </div>

            <div className="px-5 py-4 bg-[#F5F5F5] border-t border-gray-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-600 text-xs font-medium cursor-pointer transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2.5 rounded-xl bg-[#171717] hover:bg-[#404040] text-white text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer transition-colors"
              >
                {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {isSaving ? "Menyimpan..." : editingId ? "Simpan Perubahan" : "Simpan Lagu"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
