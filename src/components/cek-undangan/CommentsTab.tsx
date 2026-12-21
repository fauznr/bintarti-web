"use client";

import { useState, useMemo } from "react";
import { MessageSquare, RefreshCw, Loader2, Trash2, Search, X } from "lucide-react";
import type { GuestCommentItem } from "./types";

interface CommentsTabProps {
  comments: GuestCommentItem[];
  isLoading: boolean;
  onRefresh: () => void;
  onDeleteComment: (commentId: string) => Promise<void>;
}

type RsvpFilter = "all" | "hadir" | "tidak_hadir";

function classifyCommentRsvp(status?: string | null): "hadir" | "tidak_hadir" | "other" {
  const s = (status || "").toLowerCase().trim();
  if (!s) return "other";
  if (s.includes("tidak") || s.includes("berhalangan") || s.includes("absen")) return "tidak_hadir";
  if (s.includes("ragu")) return "other";
  if (s.includes("hadir") || s.includes("rawuh")) return "hadir";
  return "other";
}

export default function CommentsTab({
  comments,
  isLoading,
  onRefresh,
  onDeleteComment,
}: CommentsTabProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [rsvpFilter, setRsvpFilter] = useState<RsvpFilter>("all");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const counts = useMemo(() => {
    let hadir = 0;
    let tidakHadir = 0;
    comments.forEach((c) => {
      const cls = classifyCommentRsvp(c.rsvp_status);
      if (cls === "hadir") hadir++;
      else if (cls === "tidak_hadir") tidakHadir++;
    });
    return { all: comments.length, hadir, tidakHadir };
  }, [comments]);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return comments.filter((c) => {
      const cls = classifyCommentRsvp(c.rsvp_status);
      if (rsvpFilter === "hadir" && cls !== "hadir") return false;
      if (rsvpFilter === "tidak_hadir" && cls !== "tidak_hadir") return false;
      if (!q) return true;
      return (
        (c.name || "").toLowerCase().includes(q) || (c.comment || "").toLowerCase().includes(q)
      );
    });
  }, [comments, searchQuery, rsvpFilter]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-slate-100 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              Ucapan & Konfirmasi Kehadiran ({comments.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Pesan doa restu dan RSVP yang dikirim tamu melalui halaman undangan.
            </p>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Segarkan</span>
          </button>
        </div>

        {comments.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
              {(
                [
                  { id: "all", label: `Semua (${counts.all})` },
                  { id: "hadir", label: `Hadir (${counts.hadir})` },
                  { id: "tidak_hadir", label: `Tidak Hadir (${counts.tidakHadir})` },
                ] as { id: RsvpFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRsvpFilter(tab.id)}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    rsvpFilter === tab.id
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari pengirim atau isi ucapan..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-7 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 bg-slate-50/60 focus:bg-white"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Body */}
      {isLoading && comments.length === 0 ? (
        <div className="py-16 flex flex-col items-center justify-center text-slate-400 gap-2">
          <Loader2 className="w-6 h-6 animate-spin text-slate-600" />
          <span className="text-xs font-medium">Memuat ucapan tamu...</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 px-6 text-center flex flex-col items-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
            <MessageSquare className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-slate-800">
            {comments.length === 0 ? "Belum ada ucapan dari tamu" : "Ucapan tidak ditemukan"}
          </p>
          <p className="text-xs text-slate-500 mt-1 max-w-xs leading-relaxed">
            {comments.length === 0
              ? "Ucapan dan konfirmasi kehadiran yang dikirim tamu lewat undangan Anda akan tampil otomatis di sini."
              : "Coba ubah filter atau kata kunci pencarian Anda."}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {filtered.map((c) => {
            const statusLower = (c.rsvp_status || "").toLowerCase();
            return (
              <div key={c.id} className="p-4 sm:px-5 flex gap-3 hover:bg-slate-50/40 transition-colors">
                <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0 select-none">
                  {c.name ? c.name.charAt(0).toUpperCase() : "?"}
                </div>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                        {c.name || "Tamu"}
                      </span>
                      {c.rsvp_status && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${
                            classifyCommentRsvp(c.rsvp_status) === "hadir"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : classifyCommentRsvp(c.rsvp_status) === "tidak_hadir"
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : "bg-slate-100 text-slate-600 border-slate-200"
                          }`}
                        >
                          {c.rsvp_status}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {new Date(c.created_at).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed break-words">
                    {c.comment}
                  </p>
                </div>

                <div className="shrink-0">
                  <button
                    type="button"
                    disabled={deletingId === c.id}
                    onClick={async () => {
                      setDeletingId(c.id);
                      await onDeleteComment(c.id);
                      setDeletingId(null);
                    }}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors cursor-pointer disabled:opacity-50"
                    title="Hapus ucapan"
                    aria-label="Hapus ucapan"
                  >
                    {deletingId === c.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
