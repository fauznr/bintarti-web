"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  Trash2,
  ExternalLink,
  ChevronRight,
  ChevronLeft,
  Search,
  RefreshCw,
  Copy,
  Check,
  X,
  ArrowLeft,
  Maximize2,
  Sparkles,
  AlertTriangle,
  ShieldCheck,
  CheckSquare,
  Square,
  FolderX,
} from "lucide-react";
import Image from "next/image";
import { getAuthHeaders } from "./types";

interface MediaManagerProps {
  onNotify?: (message: string, type?: "success" | "error") => void;
}

interface MediaFile {
  id: string;
  name: string;
  created_at: string;
  publicUrl: string;
  folderPath: string;
  size?: number;
}

interface MediaFolder {
  name: string;
  fileCount?: number;
  totalBytes?: number;
}

interface OrphanMediaItem {
  folder: string;
  fileCount: number;
  totalBytes: number;
  reason: string;
  sampleUrls: string[];
  lastModified: string | null;
}

interface OrphanScanResult {
  scannedFolders: number;
  protectedFolders: number;
  orphanCount: number;
  totalOrphanFiles: number;
  totalOrphanBytes: number;
  orphans: OrphanMediaItem[];
}

function formatBytes(bytes?: number | null): string {
  const b = Math.max(0, Number(bytes || 0));
  if (b < 1024) return `${b} B`;
  const kb = b / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(2)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

interface InvitationLite {
  id: string;
  fullName?: string;
  type?: string;
  whatsapp?: string;
}

const CATEGORY_TABS = [
  { id: "all", label: "Semua" },
  { id: "wedding", label: "Pernikahan" },
  { id: "khitan", label: "Khitan" },
  { id: "birthday", label: "Ulang Tahun" },
  { id: "aqiqah", label: "Aqiqah" },
  { id: "custom", label: "Custom" },
] as const;

type MediaCategory = (typeof CATEGORY_TABS)[number]["id"];
type SourceTab = "customer" | "default";

const ITEMS_PER_PAGE = 12;

export default function MediaManager({ onNotify }: MediaManagerProps) {
  const [folders, setFolders] = useState<MediaFolder[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);

  // Batch WebP Migration state
  const [webpScan, setWebpScan] = useState<{
    totalImages: number;
    pendingCount: number;
    alreadyWebpCount: number;
  } | null>(null);
  const [isConvertingWebp, setIsConvertingWebp] = useState(false);
  const [webpProgress, setWebpProgress] = useState<{
    converted: number;
    remaining: number;
    savedBytes: number;
    dbRowsUpdated: number;
    failed: number;
    done: boolean;
  } | null>(null);
  const [deletingPath, setDeletingPath] = useState<string | null>(null);
  const [invitations, setInvitations] = useState<InvitationLite[]>([]);

  // Orphan Media Scanner & Bulk Cleaner state
  const [orphanScan, setOrphanScan] = useState<OrphanScanResult | null>(null);
  const [isScanningOrphans, setIsScanningOrphans] = useState(false);
  const [showOrphanPanel, setShowOrphanPanel] = useState(false);
  const [selectedOrphanFolders, setSelectedOrphanFolders] = useState<Set<string>>(new Set());
  const [isCleaningOrphans, setIsCleaningOrphans] = useState(false);

  const [sourceTab, setSourceTab] = useState<SourceTab>("customer");
  const [categoryTab, setCategoryTab] = useState<MediaCategory>("all");
  const [sortBy, setSortBy] = useState<"name" | "size">("size");
  const [searchQuery, setSearchQuery] = useState("");
  const [fileSearch, setFileSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);

  const invById = useMemo(() => {
    const map = new Map<string, InvitationLite>();
    invitations.forEach((i) => map.set(i.id, i));
    return map;
  }, [invitations]);

  const fetchInvitations = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/invitations", {
        headers: await getAuthHeaders(),
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setInvitations(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  const fetchFolders = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/media", {
        headers: await getAuthHeaders(),
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok) {
        setFolders(Array.isArray(data) ? data : []);
      } else {
        onNotify?.(data.error || "Gagal memuat folder media.", "error");
      }
    } catch (e) {
      console.error(e);
      onNotify?.("Terjadi kesalahan koneksi saat memuat media.", "error");
    } finally {
      setIsLoading(false);
    }
  }, [onNotify]);

  const fetchFiles = useCallback(
    async (folderName: string) => {
      setIsLoadingFiles(true);
      try {
        const res = await fetch(`/api/admin/media?folder=${encodeURIComponent(folderName)}`, {
          headers: await getAuthHeaders(),
          cache: "no-store",
        });
        const data = await res.json();
        if (res.ok) {
          setFiles(Array.isArray(data) ? data : []);
        } else {
          onNotify?.(data.error || "Gagal memuat isi folder.", "error");
        }
      } catch (e) {
        console.error(e);
        onNotify?.("Gagal mengambil daftar file.", "error");
      } finally {
        setIsLoadingFiles(false);
      }
    },
    [onNotify]
  );

  useEffect(() => {
    fetchFolders();
    fetchInvitations();
  }, [fetchFolders, fetchInvitations]);

  useEffect(() => {
    setCurrentPage(1);
  }, [sourceTab, categoryTab, searchQuery]);

  const isDefaultTheme = useCallback(
    (name: string) => /^(khitan|birthday|aqiqah|wedding)-\d+$/.test(name) || name.startsWith("theme-"),
    []
  );

  const getCategory = useCallback(
    (name: string, isDefault: boolean): Exclude<MediaCategory, "all"> => {
      if (isDefault) {
        if (name.startsWith("khitan-")) return "khitan";
        if (name.startsWith("birthday-")) return "birthday";
        if (name.startsWith("aqiqah-")) return "aqiqah";
        if (name.startsWith("wedding-")) return "wedding";
        return "custom";
      }
      const inv = invById.get(name);
      if (inv) {
        const typeLower = (inv.type || "").toLowerCase();
        if (typeLower.includes("khitan")) return "khitan";
        if (typeLower.includes("birthday") || typeLower.includes("ulang tahun")) return "birthday";
        if (typeLower.includes("aqiqah")) return "aqiqah";
        if (typeLower.includes("wedding") || typeLower.includes("pernikahan")) return "wedding";
        return "custom";
      }
      if (name.startsWith("wedding_") || name.startsWith("wedding-")) return "wedding";
      if (name.startsWith("khitan_") || name.startsWith("khitan-")) return "khitan";
      if (name.startsWith("birthday_") || name.startsWith("birthday-")) return "birthday";
      if (name.startsWith("aqiqah_") || name.startsWith("aqiqah-")) return "aqiqah";
      return "custom";
    },
    [invById]
  );

  const defaultFolders = useMemo(
    () => folders.filter((f) => isDefaultTheme(f.name)),
    [folders, isDefaultTheme]
  );
  const customerFolders = useMemo(
    () => folders.filter((f) => !isDefaultTheme(f.name)),
    [folders, isDefaultTheme]
  );

  const activeSourceFolders = sourceTab === "customer" ? customerFolders : defaultFolders;
  const isDefaultSource = sourceTab === "default";

  const categoryCounts = useMemo(() => {
    const counts: Record<MediaCategory, number> = {
      all: activeSourceFolders.length,
      wedding: 0,
      khitan: 0,
      birthday: 0,
      aqiqah: 0,
      custom: 0,
    };
    activeSourceFolders.forEach((f) => {
      const cat = getCategory(f.name, isDefaultSource);
      counts[cat]++;
    });
    return counts;
  }, [activeSourceFolders, getCategory, isDefaultSource]);

  const filteredFolders = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const list = activeSourceFolders.filter((f) => {
      if (categoryTab !== "all" && getCategory(f.name, isDefaultSource) !== categoryTab) {
        return false;
      }
      if (!q) return true;
      const inv = invById.get(f.name);
      return (
        f.name.toLowerCase().includes(q) ||
        (inv?.fullName || "").toLowerCase().includes(q) ||
        (inv?.whatsapp || "").toLowerCase().includes(q)
      );
    });
    if (sortBy === "size") {
      return [...list].sort((a, b) => (b.totalBytes || 0) - (a.totalBytes || 0));
    }
    return list;
  }, [activeSourceFolders, categoryTab, getCategory, isDefaultSource, searchQuery, invById, sortBy]);

  const totalFilteredBytes = useMemo(
    () => filteredFolders.reduce((sum, f) => sum + Number(f.totalBytes || 0), 0),
    [filteredFolders]
  );

  const totalSelectedFolderBytes = useMemo(
    () => files.reduce((sum, f) => sum + Number(f.size || 0), 0),
    [files]
  );

  const totalPages = Math.max(1, Math.ceil(filteredFolders.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedFolders = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredFolders.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredFolders, safePage]);

  const filteredFiles = useMemo(() => {
    const q = fileSearch.toLowerCase().trim();
    if (!q) return files;
    return files.filter((f) => f.name.toLowerCase().includes(q));
  }, [files, fileSearch]);

  const handleSelectFolder = (folderName: string) => {
    setSelectedFolder(folderName);
    setFileSearch("");
    setPreviewIndex(null);
    fetchFiles(folderName);
  };

  const handleCopyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      onNotify?.("URL media berhasil disalin.", "success");
      setTimeout(() => {
        setCopiedUrl((prev) => (prev === url ? null : prev));
      }, 2000);
    } catch {
      onNotify?.("Gagal menyalin URL ke clipboard.", "error");
    }
  };

  const handleDeleteFile = async (file: MediaFile) => {
    if (!confirm(`Hapus file "${file.name}" secara permanen? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }

    const path = `${file.folderPath}/${file.name}`;
    setDeletingPath(path);
    try {
      const res = await fetch("/api/admin/media", {
        method: "DELETE",
        headers: await getAuthHeaders(true),
        body: JSON.stringify({ path }),
      });
      const data = await res.json();
      if (res.ok) {
        setFiles((prev) => prev.filter((f) => f.name !== file.name));
        setPreviewIndex(null);
        onNotify?.(`File "${file.name}" berhasil dihapus.`, "success");
      } else {
        onNotify?.(data.error || "Gagal menghapus file.", "error");
      }
    } catch (e) {
      console.error(e);
      onNotify?.("Terjadi kesalahan koneksi saat menghapus file.", "error");
    } finally {
      setDeletingPath(null);
    }
  };

  const handleDeleteFolder = async (folderName: string) => {
    if (
      !confirm(
        `Hapus seluruh folder "${folderName}" beserta semua file di dalamnya? Tindakan ini tidak dapat dibatalkan.`
      )
    ) {
      return;
    }

    setDeletingPath(`folder_${folderName}`);
    try {
      const res = await fetch("/api/admin/media", {
        method: "DELETE",
        headers: await getAuthHeaders(true),
        body: JSON.stringify({ folder: true, folderPath: folderName }),
      });
      const data = await res.json();
      if (res.ok) {
        setFolders((prev) => prev.filter((f) => f.name !== folderName));
        if (selectedFolder === folderName) {
          setSelectedFolder(null);
          setFiles([]);
          setPreviewIndex(null);
        }
        onNotify?.(`Folder "${folderName}" berhasil dihapus.`, "success");
      } else {
        onNotify?.(data.error || "Gagal menghapus folder.", "error");
      }
    } catch (e) {
      console.error(e);
      onNotify?.("Terjadi kesalahan koneksi saat menghapus folder.", "error");
    } finally {
      setDeletingPath(null);
    }
  };

  const fetchWebpScan = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/media/convert-webp", {
        headers: await getAuthHeaders(),
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setWebpScan({
          totalImages: Number(data.totalImages || 0),
          pendingCount: Number(data.pendingCount || 0),
          alreadyWebpCount: Number(data.alreadyWebpCount || 0),
        });
      }
    } catch {
      // ignore scan error
    }
  }, []);

  const handleScanOrphans = useCallback(
    async (openPanel = true) => {
      if (isScanningOrphans) return;
      setIsScanningOrphans(true);
      try {
        const res = await fetch("/api/admin/media/orphans", {
          headers: await getAuthHeaders(),
          cache: "no-store",
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          onNotify?.(data?.error || "Gagal memindai orphan media.", "error");
          return;
        }
        const result: OrphanScanResult = {
          scannedFolders: Number(data.scannedFolders || 0),
          protectedFolders: Number(data.protectedFolders || 0),
          orphanCount: Number(data.orphanCount || 0),
          totalOrphanFiles: Number(data.totalOrphanFiles || 0),
          totalOrphanBytes: Number(data.totalOrphanBytes || 0),
          orphans: Array.isArray(data.orphans) ? data.orphans : [],
        };
        setOrphanScan(result);
        setSelectedOrphanFolders(new Set(result.orphans.map((o) => o.folder)));
        if (openPanel) {
          setShowOrphanPanel(true);
        }
        if (openPanel) {
          onNotify?.(
            result.orphanCount > 0
              ? `Ditemukan ${result.orphanCount} folder orphan (${result.totalOrphanFiles} file • ${formatBytes(result.totalOrphanBytes)}).`
              : `Storage bersih! Seluruh ${result.scannedFolders} folder masih aktif terpakai.`,
            "success"
          );
        }
      } catch (err) {
        console.error("Orphan scan error:", err);
        onNotify?.("Terjadi kesalahan koneksi saat memindai orphan media.", "error");
      } finally {
        setIsScanningOrphans(false);
      }
    },
    [isScanningOrphans, onNotify]
  );

  const handleToggleOrphanFolder = (folder: string) => {
    setSelectedOrphanFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folder)) next.delete(folder);
      else next.add(folder);
      return next;
    });
  };

  const handleToggleAllOrphans = () => {
    if (!orphanScan) return;
    if (selectedOrphanFolders.size === orphanScan.orphans.length) {
      setSelectedOrphanFolders(new Set());
    } else {
      setSelectedOrphanFolders(new Set(orphanScan.orphans.map((o) => o.folder)));
    }
  };

  const selectedOrphanStats = useMemo(() => {
    if (!orphanScan) return { count: 0, files: 0, bytes: 0 };
    let count = 0;
    let filesCount = 0;
    let bytes = 0;
    for (const o of orphanScan.orphans) {
      if (selectedOrphanFolders.has(o.folder)) {
        count += 1;
        filesCount += o.fileCount;
        bytes += o.totalBytes;
      }
    }
    return { count, files: filesCount, bytes };
  }, [orphanScan, selectedOrphanFolders]);

  const orphanFolderSet = useMemo(() => {
    return new Set((orphanScan?.orphans || []).map((o) => o.folder));
  }, [orphanScan]);

  const handleCleanSelectedOrphans = async () => {
    if (isCleaningOrphans || selectedOrphanStats.count === 0) return;
    const targets = Array.from(selectedOrphanFolders);
    if (
      !confirm(
        `Hapus permanen ${selectedOrphanStats.count} folder orphan (${selectedOrphanStats.files} file • ${formatBytes(
          selectedOrphanStats.bytes
        )})?\n\nServer akan memverifikasi ulang database sebelum menghapus agar media undangan/reseller aktif 100% aman.`
      )
    ) {
      return;
    }

    setIsCleaningOrphans(true);
    try {
      const res = await fetch("/api/admin/media/orphans", {
        method: "DELETE",
        headers: await getAuthHeaders(true),
        body: JSON.stringify({ folders: targets }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        onNotify?.(data?.error || "Gagal membersihkan orphan media.", "error");
        return;
      }

      const deletedFoldersCount = Number(data.deletedFolders || 0);
      const deletedFilesCount = Number(data.deletedFiles || 0);
      const freedBytes = Number(data.freedBytes || 0);

      onNotify?.(
        `Berhasil membersihkan ${deletedFoldersCount} folder orphan (${deletedFilesCount} file • hemat ${formatBytes(freedBytes)})!`,
        "success"
      );

      // Refresh everything cleanly
      await Promise.all([fetchFolders(), fetchWebpScan()]);
      const rescan = await fetch("/api/admin/media/orphans", {
        headers: await getAuthHeaders(),
        cache: "no-store",
      });
      if (rescan.ok) {
        const nextData = await rescan.json();
        const nextScan: OrphanScanResult = {
          scannedFolders: Number(nextData.scannedFolders || 0),
          protectedFolders: Number(nextData.protectedFolders || 0),
          orphanCount: Number(nextData.orphanCount || 0),
          totalOrphanFiles: Number(nextData.totalOrphanFiles || 0),
          totalOrphanBytes: Number(nextData.totalOrphanBytes || 0),
          orphans: Array.isArray(nextData.orphans) ? nextData.orphans : [],
        };
        setOrphanScan(nextScan);
        setSelectedOrphanFolders(new Set(nextScan.orphans.map((o) => o.folder)));
      }
    } catch (err) {
      console.error("Bulk orphan cleanup error:", err);
      onNotify?.("Terjadi kesalahan koneksi saat membersihkan orphan media.", "error");
    } finally {
      setIsCleaningOrphans(false);
    }
  };

  useEffect(() => {
    fetchWebpScan();
  }, [fetchWebpScan]);

  const handleConvertAllToWebp = async () => {
    if (isConvertingWebp) return;
    if (
      !confirm(
        "Konversi semua foto lama di Supabase Storage ke format WebP? Tautan foto di database undangan & reseller akan diperbarui otomatis tanpa memutus gambar."
      )
    ) {
      return;
    }

    setIsConvertingWebp(true);
    setWebpProgress({
      converted: 0,
      remaining: webpScan?.pendingCount ?? 0,
      savedBytes: 0,
      dbRowsUpdated: 0,
      failed: 0,
      done: false,
    });

    let totalConverted = 0;
    let totalSavedBytes = 0;
    let totalDbUpdated = 0;
    let totalFailed = 0;
    const skipPaths: string[] = [];

    try {
      while (true) {
        const res = await fetch("/api/admin/media/convert-webp", {
          method: "POST",
          headers: await getAuthHeaders(true),
          body: JSON.stringify({ batchSize: 12, skipPaths }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          onNotify?.(data?.error || "Gagal mengonversi media ke WebP.", "error");
          break;
        }

        totalConverted += Number(data.converted || 0);
        totalSavedBytes += Number(data.savedBytes || 0);
        totalDbUpdated += Number(data.dbRowsUpdated || 0);
        totalFailed += Number(data.failed || 0);
        if (Array.isArray(data.failedPaths)) {
          data.failedPaths.forEach((p: string) => skipPaths.push(p));
        }

        const remaining = Number(data.remaining || 0);
        setWebpProgress({
          converted: totalConverted,
          remaining,
          savedBytes: totalSavedBytes,
          dbRowsUpdated: totalDbUpdated,
          failed: totalFailed,
          done: remaining === 0,
        });

        if (remaining === 0 || Number(data.processedInBatch || 0) === 0) {
          break;
        }
      }

      const savedKb = (totalSavedBytes / 1024).toFixed(1);
      onNotify?.(
        totalConverted > 0
          ? `Selesai! ${totalConverted} foto berhasil dikonversi ke WebP (hemat ${savedKb} KB).`
          : "Semua foto di Storage sudah berformat WebP.",
        "success"
      );
      await fetchWebpScan();
      await fetchFolders();
    } catch (err) {
      console.error("Batch WebP conversion error:", err);
      onNotify?.("Koneksi terputus saat konversi WebP. Klik ulang untuk melanjutkan.", "error");
    } finally {
      setIsConvertingWebp(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[320px] text-slate-400 gap-2.5">
        <Loader2 className="w-7 h-7 animate-spin text-primary" />
        <span className="text-xs font-semibold">Memuat folder media...</span>
      </div>
    );
  }

  const selectedFolderInv = selectedFolder ? invById.get(selectedFolder) : undefined;
  const previewFile =
    previewIndex !== null && filteredFiles[previewIndex] ? filteredFiles[previewIndex] : null;

  return (
    <div className="space-y-4">
      {!selectedFolder ? (
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          {/* Top Switcher + Search + Refresh */}
          <div className="p-4 sm:p-5 border-b border-slate-100 space-y-3.5 bg-slate-50/60">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {/* Segmented Switch: Customer vs Default */}
              <div className="inline-grid grid-cols-2 p-1 rounded-xl bg-slate-200/70 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    setSourceTab("customer");
                    setCategoryTab("all");
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    sourceTab === "customer"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Undangan Klien ({customerFolders.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSourceTab("default");
                    setCategoryTab("all");
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    sourceTab === "default"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Tema Bawaan ({defaultFolders.length})
                </button>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder={
                      sourceTab === "customer"
                        ? "Cari nama klien / slug..."
                        : "Cari nama folder tema..."
                    }
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-white"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label="Hapus pencarian"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isScanningOrphans}
                  onClick={() => handleScanOrphans(true)}
                  className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 disabled:opacity-50 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                  title="Pindai folder/foto di Supabase Storage yang undangannya sudah dihapus"
                >
                  {isScanningOrphans ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FolderX className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">
                    {isScanningOrphans
                      ? "Memindai..."
                      : orphanScan && orphanScan.orphanCount > 0
                      ? `Orphan (${orphanScan.orphanCount})`
                      : "Pindai Orphan"}
                  </span>
                  <span className="sm:hidden">
                    Orphan{orphanScan && orphanScan.orphanCount > 0 ? ` (${orphanScan.orphanCount})` : ""}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isConvertingWebp}
                  onClick={handleConvertAllToWebp}
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                  title="Konversi semua foto lama di Storage ke format WebP dan perbarui link otomatis"
                >
                  {isConvertingWebp ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">
                    {isConvertingWebp
                      ? "Mengonversi..."
                      : webpScan && webpScan.pendingCount > 0
                      ? `Konversi ke WebP (${webpScan.pendingCount})`
                      : "Konversi Semua ke WebP"}
                  </span>
                  <span className="sm:hidden">WebP</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    fetchFolders();
                    fetchInvitations();
                    fetchWebpScan();
                  }}
                  className="p-2 sm:px-3 sm:py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  title="Segarkan folder"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Segarkan</span>
                </button>
              </div>
            </div>

            {/* Category Pills + Total Size & Sort */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex overflow-x-auto gap-1.5 no-scrollbar pb-0.5">
                {CATEGORY_TABS.map((tab) => {
                  const count = categoryCounts[tab.id];
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setCategoryTab(tab.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                        categoryTab === tab.id
                          ? "bg-slate-900 text-white"
                          : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-md ${
                          categoryTab === tab.id
                            ? "bg-white/20 text-white"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 text-[11px]">
                <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-bold text-slate-700">
                  Total: {formatBytes(totalFilteredBytes)}
                </span>
                <button
                  type="button"
                  onClick={() => setSortBy((s) => (s === "size" ? "name" : "size"))}
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 font-bold text-slate-600 cursor-pointer"
                  title="Ubah urutan folder"
                >
                  Urut: {sortBy === "size" ? "Terbesar" : "Nama A-Z"}
                </button>
              </div>
            </div>

            {/* WebP Status / Progress Banner */}
            {(webpProgress || (webpScan && webpScan.totalImages > 0)) && (
              <div
                className={`rounded-xl border px-3.5 py-2.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                  webpProgress && !webpProgress.done
                    ? "bg-blue-50 border-blue-200 text-blue-900"
                    : webpScan && webpScan.pendingCount === 0
                    ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                    : "bg-amber-50 border-amber-200 text-amber-900"
                }`}
              >
                <div className="flex items-center gap-2">
                  {isConvertingWebp ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0 text-blue-600" />
                  ) : (
                    <Sparkles className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {webpProgress && !webpProgress.done ? (
                      <>
                        Sedang mengonversi ke WebP...{" "}
                        <strong>{webpProgress.converted} selesai</strong>, tersisa{" "}
                        <strong>{webpProgress.remaining} file</strong> (hemat{" "}
                        {(webpProgress.savedBytes / 1024).toFixed(1)} KB)
                      </>
                    ) : webpProgress && webpProgress.done ? (
                      <>
                        Konversi selesai: <strong>{webpProgress.converted} foto</strong> diubah ke
                        WebP, hemat <strong>{(webpProgress.savedBytes / 1024).toFixed(1)} KB</strong>
                        {webpProgress.dbRowsUpdated > 0 && (
                          <> ({webpProgress.dbRowsUpdated} data undangan diperbarui)</>
                        )}
                        {webpProgress.failed > 0 && <> • {webpProgress.failed} gagal</>}
                      </>
                    ) : webpScan && webpScan.pendingCount === 0 ? (
                      <>
                        Semua <strong>{webpScan.totalImages} foto</strong> di Storage sudah
                        berformat WebP asli. Upload baru juga otomatis dikonversi ke WebP.
                      </>
                    ) : webpScan ? (
                      <>
                        Ditemukan <strong>{webpScan.pendingCount} foto</strong> dari total{" "}
                        {webpScan.totalImages} media yang belum berformat WebP asli. Klik{" "}
                        <strong>Konversi ke WebP</strong> untuk mengoptimalkan semuanya otomatis.
                      </>
                    ) : null}
                  </span>
                </div>
              </div>
            )}

            {/* Orphan Media Scanner & 1-Click Cleaner Panel */}
            {showOrphanPanel && orphanScan && (
              <div
                className={`rounded-2xl border overflow-hidden ${
                  orphanScan.orphanCount === 0
                    ? "bg-emerald-50/80 border-emerald-200"
                    : "bg-amber-50/70 border-amber-200"
                }`}
              >
                <div className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    {orphanScan.orphanCount === 0 ? (
                      <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-black text-slate-900">
                        {orphanScan.orphanCount === 0
                          ? "Storage Bersih — Tidak Ada Orphan Media"
                          : `Ditemukan ${orphanScan.orphanCount} Folder Orphan (${orphanScan.totalOrphanFiles} file • ${formatBytes(orphanScan.totalOrphanBytes)})`}
                      </p>
                      <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                        {orphanScan.orphanCount === 0
                          ? `Seluruh ${orphanScan.scannedFolders} folder di Supabase Storage terhubung dengan undangan, reseller, atau tema bawaan yang aktif.`
                          : `${orphanScan.protectedFolders} folder aktif aman terlindungi. Folder di bawah sudah tidak memiliki undangan/reseller di database dan aman dibersihkan.`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    {orphanScan.orphanCount > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={handleToggleAllOrphans}
                          className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-amber-200 text-slate-700 text-[11px] font-bold cursor-pointer"
                        >
                          {selectedOrphanFolders.size === orphanScan.orphans.length
                            ? "Batal Pilih"
                            : "Pilih Semua"}
                        </button>
                        <button
                          type="button"
                          disabled={isCleaningOrphans || selectedOrphanStats.count === 0}
                          onClick={handleCleanSelectedOrphans}
                          className="px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                        >
                          {isCleaningOrphans ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {isCleaningOrphans
                              ? "Membersihkan..."
                              : `Bersihkan ${selectedOrphanStats.count} Folder (${formatBytes(selectedOrphanStats.bytes)})`}
                          </span>
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowOrphanPanel(false)}
                      className="p-1.5 rounded-lg bg-white/80 hover:bg-white text-slate-500 border border-slate-200/80 cursor-pointer"
                      title="Tutup panel orphan"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {orphanScan.orphans.length > 0 && (
                  <div className="border-t border-amber-200/80 bg-white/90 max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {orphanScan.orphans.map((item) => {
                      const checked = selectedOrphanFolders.has(item.folder);
                      return (
                        <div
                          key={item.folder}
                          className="px-3.5 sm:px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-amber-50/40"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => handleToggleOrphanFolder(item.folder)}
                              className="text-slate-700 hover:text-slate-900 shrink-0 cursor-pointer"
                              aria-label={`Pilih folder ${item.folder}`}
                            >
                              {checked ? (
                                <CheckSquare className="w-4 h-4 text-red-600" />
                              ) : (
                                <Square className="w-4 h-4 text-slate-400" />
                              )}
                            </button>

                            {item.sampleUrls.length > 0 && (
                              <div className="hidden sm:flex items-center -space-x-1.5 shrink-0">
                                {item.sampleUrls.map((url, idx) => (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img
                                    key={idx}
                                    src={url}
                                    alt=""
                                    className="w-7 h-7 rounded-lg object-cover border border-white shadow-2xs bg-slate-100"
                                  />
                                ))}
                              </div>
                            )}

                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-mono text-xs font-bold text-slate-900 truncate max-w-[200px] sm:max-w-xs">
                                  {item.folder}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-extrabold shrink-0">
                                  {item.reason}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500">
                                {item.fileCount} file • <strong>{formatBytes(item.totalBytes)}</strong>
                                {item.lastModified
                                  ? ` • Terakhir: ${new Date(item.lastModified).toLocaleDateString("id-ID", {
                                      day: "numeric",
                                      month: "short",
                                      year: "numeric",
                                    })}`
                                  : ""}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleSelectFolder(item.folder)}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold shrink-0 cursor-pointer"
                          >
                            Lihat
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Folder List */}
          {paginatedFolders.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <FolderOpen className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-800">Folder tidak ditemukan</p>
              <p className="text-xs text-slate-500 mt-1">
                Coba ganti kategori atau ubah kata kunci pencarian.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {paginatedFolders.map((folder) => {
                const matchedInv = invById.get(folder.name);
                const cat = getCategory(folder.name, isDefaultSource);
                const isDeletingThis = deletingPath === `folder_${folder.name}`;

                return (
                  <div
                    key={folder.name}
                    className="flex items-center justify-between p-3.5 sm:px-5 sm:py-3.5 hover:bg-slate-50/80 transition-colors gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectFolder(folder.name)}
                      className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer"
                    >
                      <div className="w-10 h-10 bg-blue-50 border border-blue-100 text-blue-600 rounded-xl flex items-center justify-center shrink-0">
                        <FolderOpen className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                            {matchedInv?.fullName || folder.name}
                          </p>
                          <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 shrink-0 hidden sm:inline-block">
                            {cat}
                          </span>
                          {orphanFolderSet.has(folder.name) && (
                            <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 shrink-0">
                              Orphan
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                          <p className="text-[11px] text-slate-400 font-mono truncate max-w-[200px] sm:max-w-xs">
                            {folder.name}
                          </p>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 shrink-0">
                            {formatBytes(folder.totalBytes)} • {folder.fileCount ?? 0} file
                          </span>
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleSelectFolder(folder.name)}
                        className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer hidden sm:inline-flex items-center gap-1"
                      >
                        Buka <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteFolder(folder.name);
                        }}
                        disabled={isDeletingThis}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
                        title="Hapus Folder"
                        aria-label={`Hapus folder ${folder.name}`}
                      >
                        {isDeletingThis ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectFolder(folder.name)}
                        className="sm:hidden p-2 text-slate-400 hover:text-slate-700 cursor-pointer"
                        aria-label="Buka folder"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 bg-slate-50/70 border-t border-slate-100">
              <span className="text-xs text-slate-500 font-semibold">
                Hal. {safePage} / {totalPages} ({filteredFolders.length} folder)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={safePage === 1}
                  className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 disabled:opacity-40 cursor-pointer"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage === totalPages}
                  className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 disabled:opacity-40 cursor-pointer"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Folder Detail View */
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          {/* Folder Header */}
          <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/60 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedFolder(null);
                  setPreviewIndex(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Kembali
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fetchFiles(selectedFolder)}
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingFiles ? "animate-spin" : ""}`} />
                  <span className="hidden sm:inline">Segarkan</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteFolder(selectedFolder)}
                  disabled={deletingPath === `folder_${selectedFolder}`}
                  className="px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-600 text-red-600 hover:text-white border border-red-100 text-xs font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {deletingPath === `folder_${selectedFolder}` ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" />
                  )}
                  <span>Hapus Folder</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-black text-sm sm:text-base text-slate-900 flex items-center gap-2 truncate">
                  <FolderOpen className="w-4 h-4 text-blue-600 shrink-0" />
                  <span className="truncate">
                    {selectedFolderInv?.fullName || selectedFolder}
                  </span>
                </h3>
                <p className="text-[11px] text-slate-500 font-mono truncate mt-0.5">
                  {selectedFolder} • {files.length} file • {formatBytes(totalSelectedFolderBytes)}
                </p>
              </div>

              {files.length > 4 && (
                <div className="relative w-full sm:w-56">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Filter nama file..."
                    value={fileSearch}
                    onChange={(e) => setFileSearch(e.target.value)}
                    className="w-full pl-8 pr-7 py-1.5 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                  {fileSearch && (
                    <button
                      type="button"
                      onClick={() => setFileSearch("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* File Grid */}
          <div className="p-4 sm:p-5">
            {isLoadingFiles ? (
              <div className="flex flex-col items-center justify-center py-14 text-slate-400 gap-2">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
                <span className="text-xs font-semibold">Memuat daftar gambar...</span>
              </div>
            ) : filteredFiles.length === 0 ? (
              <div className="p-10 text-center text-slate-500 border-2 border-dashed border-slate-200 rounded-2xl text-xs font-medium">
                <ImageIcon className="w-7 h-7 text-slate-300 mx-auto mb-2" />
                {files.length === 0 ? "Folder ini kosong." : "Tidak ada file yang cocok."}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {filteredFiles.map((file, idx) => {
                  const isCopied = copiedUrl === file.publicUrl;
                  const isDeletingFile = deletingPath === `${file.folderPath}/${file.name}`;

                  return (
                    <div
                      key={file.name}
                      className="group bg-white rounded-2xl overflow-hidden border border-slate-200/90 flex flex-col shadow-2xs"
                    >
                      <button
                        type="button"
                        onClick={() => setPreviewIndex(idx)}
                        className="relative aspect-square bg-slate-100 w-full overflow-hidden cursor-pointer block"
                        title="Klik untuk perbesar"
                      >
                        <Image
                          src={file.publicUrl}
                          alt={file.name}
                          fill
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                        />
                        <span className="absolute top-2 right-2 p-1.5 rounded-lg bg-slate-900/65 text-white opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                          <Maximize2 className="w-3.5 h-3.5" />
                        </span>
                      </button>

                      <div className="p-2.5 border-t border-slate-100 space-y-2">
                        <div>
                          <p
                            className="text-slate-700 text-[11px] font-semibold truncate"
                            title={file.name}
                          >
                            {file.name}
                          </p>
                          {typeof file.size === "number" && file.size > 0 && (
                            <p className="text-[10px] font-semibold text-slate-400 mt-0.5">
                              {formatBytes(file.size)}
                            </p>
                          )}
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopyUrl(file.publicUrl)}
                            className={`py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center transition-colors cursor-pointer ${
                              isCopied
                                ? "bg-emerald-600 text-white"
                                : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                            }`}
                            title="Salin URL gambar"
                          >
                            {isCopied ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <a
                            href={file.publicUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 text-[11px] font-bold flex items-center justify-center transition-colors"
                            title="Buka di tab baru"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => handleDeleteFile(file)}
                            disabled={isDeletingFile}
                            className="py-1.5 bg-red-50 hover:bg-red-600 text-red-600 hover:text-white rounded-lg text-[11px] font-bold flex items-center justify-center transition-colors disabled:opacity-50 cursor-pointer"
                            title="Hapus gambar"
                          >
                            {isDeletingFile ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Lightbox Modal for Image Preview */}
      {previewFile && previewIndex !== null && (
        <div
          className="fixed inset-0 z-[65] bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          onClick={() => setPreviewIndex(null)}
        >
          <div
            className="bg-white rounded-2xl sm:rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl border border-slate-200 flex flex-col max-h-[90dvh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-black text-slate-900 truncate">
                  {previewFile.name}
                </p>
                <p className="text-[11px] text-slate-400">
                  {previewIndex + 1} dari {filteredFiles.length} gambar
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewIndex(null)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer shrink-0"
                aria-label="Tutup pratinjau"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative bg-slate-900 flex-1 min-h-[260px] sm:min-h-[420px] flex items-center justify-center overflow-hidden">
              <Image
                src={previewFile.publicUrl}
                alt={previewFile.name}
                fill
                className="object-contain p-2"
                sizes="90vw"
              />

              {filteredFiles.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewIndex(
                        (previewIndex - 1 + filteredFiles.length) % filteredFiles.length
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/90 hover:bg-white text-slate-900 shadow-lg cursor-pointer"
                    aria-label="Gambar sebelumnya"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewIndex((previewIndex + 1) % filteredFiles.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/90 hover:bg-white text-slate-900 shadow-lg cursor-pointer"
                    aria-label="Gambar berikutnya"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            <div className="p-3.5 sm:p-4 bg-white border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-1 sm:flex-none">
                <button
                  type="button"
                  onClick={() => handleCopyUrl(previewFile.publicUrl)}
                  className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedUrl === previewFile.publicUrl ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Salin URL
                    </>
                  )}
                </button>
                <a
                  href={previewFile.publicUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Buka Asli
                </a>
              </div>

              <button
                type="button"
                onClick={() => handleDeleteFile(previewFile)}
                disabled={deletingPath === `${previewFile.folderPath}/${previewFile.name}`}
                className="px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-600 text-red-600 hover:text-white border border-red-100 text-xs font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
