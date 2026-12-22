"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import {
  Search,
  Loader2,
  Trash2,
  MessageSquare,
  Download,
  ChevronDown,
  ChevronUp,
  Filter,
  RefreshCw,
  X,
  ExternalLink,
  List,
  FolderKanban,
  Send,
} from "lucide-react";
import { getWhatsAppLink, getAuthHeaders } from "./types";

interface GuestbookManagerProps {
  onNotify?: (message: string, type?: "success" | "error") => void;
  apiBasePath?: string;
  baseOrigin?: string;
}

interface GuestComment {
  id: number;
  invitation_id: string;
  name: string;
  comment: string;
  rsvp_status: string | null;
  created_at: string;
  invitations?: {
    id: string;
    full_name: string;
    type: string;
    whatsapp?: string;
  } | null;
}

type ViewMode = "grouped" | "feed";
type RsvpFilter = "all" | "hadir" | "tidak_hadir" | "other";

function escapeCsvCell(val: string | number | null | undefined): string {
  const str = String(val ?? "");
  return `"${str.replace(/"/g, '""')}"`;
}

function classifyRsvp(status: string | null | undefined): Exclude<RsvpFilter, "all"> {
  const s = (status || "").toLowerCase().trim();
  if (!s) return "other";
  if (s.includes("tidak") || s.includes("berhalangan") || s.includes("absen")) return "tidak_hadir";
  if (s.includes("ragu")) return "other";
  if (s.includes("hadir") || s.includes("rawuh")) return "hadir";
  return "other";
}

function downloadCommentsCsv(rowsData: GuestComment[], filenamePrefix: string) {
  const headers = [
    "ID Undangan",
    "Nama Klien (Undangan)",
    "Tipe Acara",
    "Nama Tamu",
    "Status RSVP",
    "Ucapan",
    "Tanggal Kirim",
  ];

  const rows = rowsData.map((c) => [
    escapeCsvCell(c.invitation_id),
    escapeCsvCell(c.invitations?.full_name || c.invitation_id),
    escapeCsvCell(c.invitations?.type || "Lainnya"),
    escapeCsvCell(c.name || "Tamu Anonim"),
    escapeCsvCell(c.rsvp_status || ""),
    escapeCsvCell(c.comment || ""),
    escapeCsvCell(new Date(c.created_at).toLocaleString("id-ID")),
  ]);

  const csvContent = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute(
    "download",
    `${filenamePrefix.replace(/[^a-z0-9_-]/gi, "_")}_${new Date().toISOString().split("T")[0]}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const FEED_PER_PAGE = 20;
const GROUPS_PER_PAGE = 10;

export default function GuestbookManager({
  onNotify,
  apiBasePath = "/api/admin/comments",
  baseOrigin,
}: GuestbookManagerProps) {
  const buildPanelHref = (invId: string) => {
    const path = `/cek-undangan/${encodeURIComponent(invId)}`;
    return baseOrigin ? `${baseOrigin.replace(/\/+$/, "")}${path}` : path;
  };
  const [comments, setComments] = useState<GuestComment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isDeleting, setIsDeleting] = useState<number | null>(null);
  const [selectedThemeType, setSelectedThemeType] = useState<string>("all");
  const [rsvpFilter, setRsvpFilter] = useState<RsvpFilter>("all");
  const [viewMode, setViewMode] = useState<ViewMode>("grouped");
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [currentPage, setCurrentPage] = useState(1);

  const fetchComments = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch(apiBasePath, {
        headers: await getAuthHeaders(),
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Failed to fetch comments");
      const data = await res.json();
      setComments(Array.isArray(data) ? (data as GuestComment[]) : []);
    } catch (err) {
      console.error("Error fetching comments:", err);
      onNotify?.("Gagal memuat ucapan tamu.", "error");
    } finally {
      setIsLoading(false);
    }
  }, [onNotify, apiBasePath]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedThemeType, rsvpFilter, viewMode]);

  const handleDelete = async (comment: GuestComment) => {
    if (
      !confirm(
        `Hapus ucapan dari "${comment.name || "Tamu Anonim"}" secara permanen? Tindakan ini tidak dapat dibatalkan.`
      )
    ) {
      return;
    }

    setIsDeleting(comment.id);
    try {
      const res = await fetch(`${apiBasePath}?id=${encodeURIComponent(String(comment.id))}`, {
        method: "DELETE",
        headers: await getAuthHeaders(),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData?.error || "Gagal menghapus ucapan");
      }
      setComments((prev) => prev.filter((c) => c.id !== comment.id));
      onNotify?.("Ucapan berhasil dihapus.", "success");
    } catch (err) {
      console.error("Error deleting comment:", err);
      onNotify?.("Gagal menghapus ucapan.", "error");
    } finally {
      setIsDeleting(null);
    }
  };

  // Derive unique event types from all comments so filter dropdown stays stable
  const uniqueThemeTypes = useMemo(() => {
    const set = new Set<string>();
    comments.forEach((c) => set.add(c.invitations?.type || "Lainnya"));
    return Array.from(set).sort();
  }, [comments]);

  const stats = useMemo(() => {
    let hadir = 0;
    let tidakHadir = 0;
    let other = 0;
    const invSet = new Set<string>();
    comments.forEach((c) => {
      invSet.add(c.invitation_id);
      const cls = classifyRsvp(c.rsvp_status);
      if (cls === "hadir") hadir++;
      else if (cls === "tidak_hadir") tidakHadir++;
      else other++;
    });
    return {
      total: comments.length,
      hadir,
      tidakHadir,
      other,
      invitationsCount: invSet.size,
    };
  }, [comments]);

  const filteredComments = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return comments.filter((c) => {
      const themeType = c.invitations?.type || "Lainnya";
      if (selectedThemeType !== "all" && themeType !== selectedThemeType) {
        return false;
      }
      if (rsvpFilter !== "all" && classifyRsvp(c.rsvp_status) !== rsvpFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (c.name || "").toLowerCase().includes(q) ||
        (c.comment || "").toLowerCase().includes(q) ||
        (c.invitations?.full_name || "").toLowerCase().includes(q) ||
        (c.invitation_id || "").toLowerCase().includes(q) ||
        (c.invitations?.whatsapp || "").toLowerCase().includes(q)
      );
    });
  }, [comments, selectedThemeType, rsvpFilter, searchQuery]);

  const groupedComments = useMemo(() => {
    const map: Record<
      string,
      {
        invitationId: string;
        invitationName: string;
        whatsapp: string;
        themeType: string;
        latestAt: number;
        comments: GuestComment[];
      }
    > = {};

    filteredComments.forEach((curr) => {
      const id = curr.invitation_id;
      const ts = new Date(curr.created_at).getTime() || 0;
      if (!map[id]) {
        map[id] = {
          invitationId: id,
          invitationName: curr.invitations?.full_name || id,
          whatsapp: curr.invitations?.whatsapp || "",
          themeType: curr.invitations?.type || "Lainnya",
          latestAt: ts,
          comments: [],
        };
      }
      map[id].comments.push(curr);
      if (ts > map[id].latestAt) map[id].latestAt = ts;
    });

    return Object.values(map).sort((a, b) => b.latestAt - a.latestAt);
  }, [filteredComments]);

  const totalPages =
    viewMode === "feed"
      ? Math.max(1, Math.ceil(filteredComments.length / FEED_PER_PAGE))
      : Math.max(1, Math.ceil(groupedComments.length / GROUPS_PER_PAGE));

  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const paginatedFeed = useMemo(() => {
    const start = (safePage - 1) * FEED_PER_PAGE;
    return filteredComments.slice(start, start + FEED_PER_PAGE);
  }, [filteredComments, safePage]);

  const paginatedGroups = useMemo(() => {
    const start = (safePage - 1) * GROUPS_PER_PAGE;
    return groupedComments.slice(start, start + GROUPS_PER_PAGE);
  }, [groupedComments, safePage]);

  const isSearching = searchQuery.trim().length > 0;

  const allVisibleExpanded =
    paginatedGroups.length > 0 &&
    paginatedGroups.every((g) => isSearching || expandedGroups[g.invitationId] === true);

  const toggleAllVisibleGroups = () => {
    const nextValue = !allVisibleExpanded;
    setExpandedGroups((prev) => {
      const next = { ...prev };
      paginatedGroups.forEach((g) => {
        next[g.invitationId] = nextValue;
      });
      return next;
    });
  };

  const toggleGroup = (id: string) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleExportGroup = (group: {
    invitationName: string;
    comments: GuestComment[];
  }) => {
    if (group.comments.length === 0) {
      onNotify?.("Tidak ada data ucapan untuk diekspor.", "error");
      return;
    }
    downloadCommentsCsv(group.comments, `Buku_Tamu_${group.invitationName}`);
    onNotify?.(`CSV ucapan "${group.invitationName}" berhasil diunduh.`, "success");
  };

  const handleExportAllFiltered = () => {
    if (filteredComments.length === 0) {
      onNotify?.("Tidak ada data ucapan untuk diekspor.", "error");
      return;
    }
    downloadCommentsCsv(filteredComments, "Buku_Tamu_Semua");
    onNotify?.(`${filteredComments.length} ucapan berhasil diekspor ke CSV.`, "success");
  };

  const getRsvpBadgeClass = (status: string | null | undefined) => {
    const cls = classifyRsvp(status);
    if (cls === "hadir") return "bg-emerald-50 text-emerald-700 border-emerald-200";
    if (cls === "tidak_hadir") return "bg-red-50 text-red-700 border-red-200";
    return "bg-amber-50 text-amber-700 border-amber-200";
  };

  return (
    <div className="space-y-4">
      {/* Clickable Compact Stats Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
        <button
          type="button"
          onClick={() => setRsvpFilter("all")}
          className={`text-left bg-white p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer ${
            rsvpFilter === "all"
              ? "border-slate-900 ring-1 ring-slate-900/10 shadow-xs"
              : "border-slate-200/80 hover:border-slate-300"
          }`}
        >
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Total Ucapan
          </span>
          <p className="text-xl sm:text-2xl font-black text-slate-900 mt-1">{stats.total}</p>
          <span className="text-[10px] text-slate-400 font-medium">
            Dari {stats.invitationsCount} undangan
          </span>
        </button>

        <button
          type="button"
          onClick={() => setRsvpFilter((prev) => (prev === "hadir" ? "all" : "hadir"))}
          className={`text-left bg-white p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer ${
            rsvpFilter === "hadir"
              ? "border-emerald-500 ring-2 ring-emerald-500/15 shadow-xs"
              : "border-slate-200/80 hover:border-emerald-200"
          }`}
        >
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Hadir
          </span>
          <p className="text-xl sm:text-2xl font-black text-emerald-600 mt-1">{stats.hadir}</p>
          <span className="text-[10px] text-slate-400 font-medium">Konfirmasi hadir</span>
        </button>

        <button
          type="button"
          onClick={() => setRsvpFilter((prev) => (prev === "tidak_hadir" ? "all" : "tidak_hadir"))}
          className={`text-left bg-white p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer ${
            rsvpFilter === "tidak_hadir"
              ? "border-red-500 ring-2 ring-red-500/15 shadow-xs"
              : "border-slate-200/80 hover:border-red-200"
          }`}
        >
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Tidak Hadir
          </span>
          <p className="text-xl sm:text-2xl font-black text-red-600 mt-1">{stats.tidakHadir}</p>
          <span className="text-[10px] text-slate-400 font-medium">Berhalangan hadir</span>
        </button>

        <button
          type="button"
          onClick={() => setRsvpFilter((prev) => (prev === "other" ? "all" : "other"))}
          className={`text-left bg-white p-3.5 sm:p-4 rounded-2xl border transition-all cursor-pointer ${
            rsvpFilter === "other"
              ? "border-amber-500 ring-2 ring-amber-500/15 shadow-xs"
              : "border-slate-200/80 hover:border-amber-200"
          }`}
        >
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Ragu / Lainnya
          </span>
          <p className="text-xl sm:text-2xl font-black text-amber-600 mt-1">{stats.other}</p>
          <span className="text-[10px] text-slate-400 font-medium">Belum pasti / ucapan saja</span>
        </button>
      </div>

      {/* Main Card */}
      <div className="bg-white rounded-2xl sm:rounded-3xl shadow-xs border border-slate-200/80 overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/60 space-y-3">
          {/* Top Row: View Switch + Action Buttons */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="inline-grid grid-cols-2 p-1 rounded-xl bg-slate-200/70 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setViewMode("grouped")}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === "grouped"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <FolderKanban className="w-3.5 h-3.5" />
                Per Undangan ({groupedComments.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode("feed")}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === "feed"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <List className="w-3.5 h-3.5" />
                Semua Terbaru ({filteredComments.length})
              </button>
            </div>

            <div className="flex items-center gap-2">
              {viewMode === "grouped" && paginatedGroups.length > 0 && !isSearching && (
                <button
                  type="button"
                  onClick={toggleAllVisibleGroups}
                  className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  {allVisibleExpanded ? "Tutup Semua" : "Buka Semua"}
                </button>
              )}
              <button
                type="button"
                onClick={handleExportAllFiltered}
                disabled={filteredComments.length === 0}
                className="flex-1 sm:flex-none px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Ekspor CSV
              </button>
              <button
                type="button"
                onClick={fetchComments}
                className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer shrink-0"
                title="Segarkan ucapan"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          {/* Second Row: Search + Type Filter */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Cari nama tamu, isi ucapan, nama klien, atau WA..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-8 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-xs bg-white"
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

            <div className="relative sm:w-48">
              <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <select
                value={selectedThemeType}
                onChange={(e) => setSelectedThemeType(e.target.value)}
                className="w-full pl-9 pr-8 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-xs font-semibold bg-white appearance-none cursor-pointer text-slate-700"
              >
                <option value="all">Semua Tipe Acara</option>
                {uniqueThemeTypes.map((theme) => (
                  <option key={theme} value={theme}>
                    {theme}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-5">
          {isLoading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-400">
              <Loader2 className="w-7 h-7 text-primary animate-spin" />
              <span className="text-xs font-semibold">Memuat ucapan...</span>
            </div>
          ) : filteredComments.length === 0 ? (
            <div className="py-14 flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center mb-3">
                <MessageSquare className="w-6 h-6 text-slate-400" />
              </div>
              <h3 className="text-sm font-black text-slate-800">Tidak ada ucapan ditemukan</h3>
              <p className="text-slate-500 text-xs mt-1 max-w-xs">
                Coba ubah filter RSVP, kategori acara, atau kata kunci pencarian.
              </p>
            </div>
          ) : viewMode === "feed" ? (
            /* Chronological Feed Mode (fast moderation across all invitations) */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {paginatedFeed.map((comment) => (
                <div
                  key={comment.id}
                  className="border border-slate-200/90 rounded-2xl p-4 bg-slate-50/40 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                          {comment.name || "Tamu Anonim"}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          Untuk{" "}
                          <span className="font-semibold text-slate-700">
                            {comment.invitations?.full_name || comment.invitation_id}
                          </span>
                        </p>
                      </div>
                      {comment.rsvp_status && (
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${getRsvpBadgeClass(
                            comment.rsvp_status
                          )}`}
                        >
                          {comment.rsvp_status}
                        </span>
                      )}
                    </div>

                    <div className="bg-white border border-slate-100 rounded-xl p-3">
                      <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap break-words">
                        &ldquo;{comment.comment}&rdquo;
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[10px] font-medium text-slate-400">
                      {new Date(comment.created_at).toLocaleString("id-ID", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <a
                        href={buildPanelHref(comment.invitation_id)}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 text-[11px] font-bold inline-flex items-center gap-1"
                        title="Buka panel undangan"
                      >
                        <ExternalLink className="w-3 h-3" /> Panel
                      </a>
                      <button
                        type="button"
                        onClick={() => handleDelete(comment)}
                        disabled={isDeleting === comment.id}
                        className="px-2.5 py-1.5 bg-red-50 hover:bg-red-600 text-red-600 hover:text-white rounded-lg transition-colors border border-red-100 text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                      >
                        {isDeleting === comment.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                        Hapus
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* Grouped by Invitation Mode */
            <div className="space-y-3.5">
              {paginatedGroups.map((group) => {
                const isExpanded = isSearching || expandedGroups[group.invitationId] === true;

                return (
                  <div
                    key={group.invitationId}
                    className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
                  >
                    <div
                      className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 sm:p-4 bg-slate-50/70 hover:bg-slate-50 cursor-pointer transition-colors gap-3"
                      onClick={() => toggleGroup(group.invitationId)}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 shrink-0">
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-sm font-black text-slate-900 truncate">
                            {group.invitationName}
                          </h3>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                            <span className="px-2 py-0.5 bg-slate-200/70 text-slate-700 font-bold text-[10px] rounded-md">
                              {group.themeType}
                            </span>
                            <span className="px-2 py-0.5 bg-blue-50 text-blue-700 font-bold text-[10px] rounded-md">
                              {group.comments.length} Ucapan
                            </span>
                            {group.whatsapp && (
                              <span className="text-[11px] font-medium text-slate-500">
                                {group.whatsapp}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-1.5 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <a
                          href={buildPanelHref(group.invitationId)}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl border border-slate-200 inline-flex items-center gap-1"
                          title="Buka panel kelola undangan"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Panel</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => handleExportGroup(group)}
                          className="flex-1 sm:flex-none px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5 border border-emerald-200 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          CSV
                        </button>
                        {group.whatsapp && (
                          <a
                            href={getWhatsAppLink(
                              group.whatsapp,
                              `Halo ${group.invitationName}, berikut adalah data buku tamu dari undangan Anda. Silakan cek dokumen CSV yang kami lampirkan ya.`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 sm:flex-none px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-colors flex items-center justify-center gap-1.5"
                          >
                            <Send className="w-3.5 h-3.5" />
                            Kirim WA
                          </a>
                        )}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="p-3.5 sm:p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 bg-white border-t border-slate-100">
                        {group.comments.map((comment) => (
                          <div
                            key={comment.id}
                            className="border border-slate-200/90 rounded-2xl p-3.5 flex flex-col justify-between bg-slate-50/50 gap-3"
                          >
                            <div>
                              <div className="flex justify-between items-start gap-2 mb-2">
                                <div className="min-w-0">
                                  <span className="font-bold text-slate-900 text-xs block truncate">
                                    {comment.name || "Tamu Anonim"}
                                  </span>
                                  <span className="text-[10px] font-medium text-slate-400">
                                    {new Date(comment.created_at).toLocaleString("id-ID", {
                                      dateStyle: "medium",
                                      timeStyle: "short",
                                    })}
                                  </span>
                                </div>
                                {comment.rsvp_status && (
                                  <span
                                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${getRsvpBadgeClass(
                                      comment.rsvp_status
                                    )}`}
                                  >
                                    {comment.rsvp_status}
                                  </span>
                                )}
                              </div>

                              <div className="bg-white border border-slate-100 rounded-xl p-3">
                                <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap break-words">
                                  &ldquo;{comment.comment}&rdquo;
                                </p>
                              </div>
                            </div>

                            <div className="flex justify-end">
                              <button
                                type="button"
                                onClick={() => handleDelete(comment)}
                                disabled={isDeleting === comment.id}
                                className="px-2.5 py-1.5 bg-red-50 hover:bg-red-600 text-red-600 hover:text-white rounded-lg transition-colors border border-red-100 text-[11px] font-bold inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                                title="Hapus Ucapan"
                              >
                                {isDeleting === comment.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="w-3.5 h-3.5" />
                                )}
                                Hapus
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 bg-slate-50/70 border-t border-slate-100">
            <span className="text-xs text-slate-500 font-semibold">
              Hal. {safePage} / {totalPages}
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
    </div>
  );
}
