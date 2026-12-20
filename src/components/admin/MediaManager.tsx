"use client";

import { useState, useEffect, useCallback } from "react";
import {
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  Trash2,
  ExternalLink,
  ChevronRight,
  Search,
  RefreshCw,
} from "lucide-react";
import Image from "next/image";
import { getAuthHeaders } from "./types";

interface MediaFile {
  id: string;
  name: string;
  created_at: string;
  publicUrl: string;
  folderPath: string;
}

interface MediaFolder {
  name: string;
}

const TABS = [
  { id: "khitan", label: "Khitan" },
  { id: "birthday", label: "Ulang Tahun" },
  { id: "aqiqah", label: "Aqiqah" },
  { id: "wedding", label: "Pernikahan" },
  { id: "custom", label: "Custom" },
] as const;

type MediaCategory = (typeof TABS)[number]["id"];

export default function MediaManager() {
  const [folders, setFolders] = useState<MediaFolder[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [deletingPath, setDeletingPath] = useState<string | null>(null);
  const [invitations, setInvitations] = useState<any[]>([]);

  const [activeDefaultTab, setActiveDefaultTab] = useState<MediaCategory>("wedding");
  const [activeCustomerTab, setActiveCustomerTab] = useState<MediaCategory>("wedding");

  const [defaultSearch, setDefaultSearch] = useState("");
  const [customerSearch, setCustomerSearch] = useState("");
  const [defaultPage, setDefaultPage] = useState(1);
  const [customerPage, setCustomerPage] = useState(1);

  useEffect(() => {
    setDefaultPage(1);
  }, [activeDefaultTab, defaultSearch]);

  useEffect(() => {
    setCustomerPage(1);
  }, [activeCustomerTab, customerSearch]);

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
        alert(data.error || "Gagal memuat folder media");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchFiles = async (folderName: string) => {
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
        alert(data.error || "Gagal memuat isi folder");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingFiles(false);
    }
  };

  useEffect(() => {
    fetchFolders();
    fetchInvitations();
  }, [fetchFolders, fetchInvitations]);

  const handleSelectFolder = (folderName: string) => {
    setSelectedFolder(folderName);
    fetchFiles(folderName);
  };

  const handleDelete = async (file: MediaFile) => {
    if (
      !confirm(
        `Hapus file ${file.name} secara permanen? Tindakan ini tidak dapat dibatalkan.`
      )
    )
      return;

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
      } else {
        alert(data.error || "Gagal menghapus file");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setDeletingPath(null);
    }
  };

  const handleDeleteFolder = async (folderName: string) => {
    if (
      !confirm(
        `Hapus seluruh folder ${folderName} beserta isinya? Tindakan ini tidak dapat dibatalkan.`
      )
    )
      return;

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
      } else {
        alert(data.error || "Gagal menghapus folder");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setDeletingPath(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-16 text-slate-400 gap-2">
        <Loader2 className="w-7 h-7 animate-spin text-primary" />
        <span className="text-xs font-semibold">Memuat folder media...</span>
      </div>
    );
  }

  const isDefaultTheme = (name: string) =>
    /^(khitan|birthday|aqiqah|wedding)-\d+$/.test(name) || name.startsWith("theme-");

  const getCategory = (name: string, isDefault: boolean): MediaCategory => {
    if (isDefault) {
      if (name.startsWith("khitan-")) return "khitan";
      if (name.startsWith("birthday-")) return "birthday";
      if (name.startsWith("aqiqah-")) return "aqiqah";
      if (name.startsWith("wedding-")) return "wedding";
      return "custom";
    } else {
      const inv = invitations.find((i) => i.id === name);
      if (inv) {
        const typeLower = (inv.type || "").toLowerCase();
        if (typeLower.includes("khitan")) return "khitan";
        if (typeLower.includes("birthday") || typeLower.includes("ulang tahun"))
          return "birthday";
        if (typeLower.includes("aqiqah")) return "aqiqah";
        if (typeLower.includes("wedding") || typeLower.includes("pernikahan"))
          return "wedding";
        return "custom";
      }
      if (name.startsWith("wedding_") || name.startsWith("wedding-")) return "wedding";
      if (name.startsWith("khitan_") || name.startsWith("khitan-")) return "khitan";
      if (name.startsWith("birthday_") || name.startsWith("birthday-")) return "birthday";
      if (name.startsWith("aqiqah_") || name.startsWith("aqiqah-")) return "aqiqah";
      return "custom";
    }
  };

  const defaultFolders = folders.filter((f) => isDefaultTheme(f.name));
  const customerFolders = folders.filter((f) => !isDefaultTheme(f.name));

  const filteredDefault = defaultFolders
    .filter((f) => getCategory(f.name, true) === activeDefaultTab)
    .filter((f) => f.name.toLowerCase().includes(defaultSearch.toLowerCase()));

  const filteredCustomer = customerFolders
    .filter((f) => getCategory(f.name, false) === activeCustomerTab)
    .filter((f) => f.name.toLowerCase().includes(customerSearch.toLowerCase()));

  const renderTabs = (
    activeTab: MediaCategory,
    setActiveTab: (tab: MediaCategory) => void,
    sourceFolders: MediaFolder[],
    isDefault: boolean
  ) => (
    <div className="flex overflow-x-auto gap-1.5 px-4 py-3 bg-white border-b border-slate-100 no-scrollbar">
      {TABS.map((tab) => {
        const count = sourceFolders.filter((f) => getCategory(f.name, isDefault) === tab.id).length;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
              activeTab === tab.id
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {tab.label}
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                activeTab === tab.id ? "bg-white/20 text-white" : "bg-white text-slate-500"
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );

  const renderFolderList = (
    folderList: MediaFolder[],
    page: number,
    setPage: (p: number) => void
  ) => {
    const totalPages = Math.ceil(folderList.length / 10);
    const startIndex = (page - 1) * 10;
    const paginatedList = folderList.slice(startIndex, startIndex + 10);

    return (
      <div className="divide-y divide-slate-100">
        {paginatedList.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-xs font-medium">
            Tidak ada folder di kategori ini.
          </div>
        ) : (
          paginatedList.map((folder) => {
            const matchedInv = invitations.find((i) => i.id === folder.name);
            return (
              <div
                key={folder.name}
                className="w-full flex items-center justify-between p-3.5 sm:p-4 hover:bg-slate-50 transition-colors gap-3"
              >
                <button
                  type="button"
                  onClick={() => handleSelectFolder(folder.name)}
                  className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer"
                >
                  <div className="p-2 bg-blue-50 text-blue-600 rounded-xl shrink-0">
                    <FolderOpen className="w-4 h-4 sm:w-5 sm:h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-slate-800 text-xs sm:text-sm truncate">
                      {matchedInv?.fullName || folder.name}
                    </p>
                    <p className="text-[11px] text-slate-400 font-mono truncate">{folder.name}</p>
                  </div>
                </button>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteFolder(folder.name);
                    }}
                    disabled={deletingPath === `folder_${folder.name}`}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
                    title="Hapus Folder"
                  >
                    {deletingPath === `folder_${folder.name}` ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectFolder(folder.name)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label="Buka folder"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between p-4 bg-slate-50/70">
            <span className="text-xs text-slate-500 font-medium">
              Hal. {page} / {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 disabled:opacity-50 cursor-pointer"
              >
                Sebelumnya
              </button>
              <button
                type="button"
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
                className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 disabled:opacity-50 cursor-pointer"
              >
                Berikutnya
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-primary" /> Pengelola Media
          </h2>
          <p className="text-xs text-slate-500">
            Kelola foto bawaan tema dan foto unggahan undangan klien.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            fetchFolders();
            fetchInvitations();
          }}
          className="self-start sm:self-auto px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Segarkan
        </button>
      </div>

      {!selectedFolder ? (
        <div className="space-y-5">
          {/* Customer Media First (most frequently managed) */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="font-extrabold text-slate-800 text-sm">
                Media Undangan Klien ({customerFolders.length})
              </div>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari folder klien..."
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  className="pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 w-full sm:w-64 bg-white"
                />
              </div>
            </div>
            {renderTabs(activeCustomerTab, setActiveCustomerTab, customerFolders, false)}
            {renderFolderList(filteredCustomer, customerPage, setCustomerPage)}
          </div>

          {/* Default Theme Media */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="font-extrabold text-slate-800 text-sm">
                Media Tema Bawaan ({defaultFolders.length})
              </div>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari folder tema..."
                  value={defaultSearch}
                  onChange={(e) => setDefaultSearch(e.target.value)}
                  className="pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 w-full sm:w-64 bg-white"
                />
              </div>
            </div>
            {renderTabs(activeDefaultTab, setActiveDefaultTab, defaultFolders, true)}
            {renderFolderList(filteredDefault, defaultPage, setDefaultPage)}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-4 sm:p-6">
          <button
            type="button"
            onClick={() => setSelectedFolder(null)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-primary mb-4 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4 rotate-180" /> Kembali ke Daftar Folder
          </button>

          <h3 className="font-black text-base sm:text-lg text-slate-900 mb-4 flex items-center gap-2 break-all">
            <FolderOpen className="w-5 h-5 text-blue-500 shrink-0" /> {selectedFolder}
          </h3>

          {isLoadingFiles ? (
            <div className="flex items-center justify-center p-10 text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : files.length === 0 ? (
            <div className="p-8 text-center text-slate-500 border-2 border-dashed border-slate-200 rounded-2xl text-xs font-medium">
              Folder ini kosong.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
              {files.map((file) => (
                <div
                  key={file.name}
                  className="group bg-slate-50 rounded-2xl overflow-hidden border border-slate-200 flex flex-col"
                >
                  <div className="relative aspect-square bg-slate-100">
                    <Image
                      src={file.publicUrl}
                      alt={file.name}
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 50vw, 25vw"
                    />
                  </div>
                  {/* Always visible compact footer so touch/mobile works effortlessly */}
                  <div className="p-2.5 bg-white border-t border-slate-100 space-y-2">
                    <p className="text-slate-700 text-[11px] font-semibold truncate" title={file.name}>
                      {file.name}
                    </p>
                    <div className="flex gap-1.5">
                      <a
                        href={file.publicUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 text-xs font-bold flex items-center justify-center gap-1 transition-colors"
                        title="Buka gambar"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleDelete(file)}
                        disabled={deletingPath === `${file.folderPath}/${file.name}`}
                        className="flex-1 py-1.5 bg-red-50 hover:bg-red-500 text-red-600 hover:text-white rounded-lg text-xs font-bold flex items-center justify-center transition-colors disabled:opacity-50 cursor-pointer"
                        title="Hapus gambar"
                      >
                        {deletingPath === `${file.folderPath}/${file.name}` ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
