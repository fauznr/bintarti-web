"use client";

import { useState, useEffect, useRef } from "react";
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
  X,
} from "lucide-react";
import { getAuthHeaders } from "./types";

interface MusicItem {
  id: string;
  label: string;
  url: string;
}

const CATEGORIES = ["Semua", "Wedding", "Khitan", "Aqiqah", "Birthday", "Umum"] as const;

export default function MusicManager() {
  const [musics, setMusics] = useState<MusicItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("Semua");
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [formData, setFormData] = useState({ id: "", category: "Wedding", label: "", url: "" });
  const [editingId, setEditingId] = useState<string | null>(null);

  const fetchMusics = async () => {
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
        alert(data.error || "Gagal memuat katalog musik");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMusics();
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleEnded = () => setPlayingId(null);
    audio.addEventListener("ended", handleEnded);
    return () => {
      audio.removeEventListener("ended", handleEnded);
      audio.pause();
    };
  }, []);

  const parseMusicLabel = (rawLabel: string) => {
    if (rawLabel.includes("||")) {
      const [cat, ...rest] = rawLabel.split("||");
      return { cat: cat || "Umum", title: rest.join("||") || rawLabel };
    }
    return { cat: "Umum", title: rawLabel };
  };

  const togglePlay = (music: MusicItem) => {
    if (playingId === music.id) {
      audioRef.current?.pause();
      setPlayingId(null);
    } else if (audioRef.current) {
      let audioUrl = music.url;
      if (audioUrl.includes("drive.google.com")) {
        const match = audioUrl.match(/[-\w]{25,}/);
        if (match) {
          audioUrl = `/api/proxy-audio?id=${match[0]}`;
        }
      }
      audioRef.current.src = audioUrl;
      audioRef.current.play().catch((e) => {
        console.error("Error playing audio:", e);
        alert("Gagal memutar audio. Pastikan format link benar dan dapat diakses.");
        setPlayingId(null);
      });
      setPlayingId(music.id);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.label.trim() || !formData.url.trim() || !formData.category) return;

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
        } else {
          setMusics((prev) => [...prev, data]);
        }
        setIsAdding(false);
        setEditingId(null);
        setFormData({ id: "", category: "Wedding", label: "", url: "" });
      } else {
        alert(data.error || "Gagal menyimpan musik");
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string, label: string) => {
    const { title } = parseMusicLabel(label);
    if (!confirm(`Hapus lagu "${title}" dari katalog global?`)) return;

    try {
      const res = await fetch("/api/admin/music", {
        method: "DELETE",
        headers: await getAuthHeaders(true),
        body: JSON.stringify({ id }),
      });

      if (res.ok) {
        if (playingId === id) {
          audioRef.current?.pause();
          setPlayingId(null);
        }
        setMusics((prev) => prev.filter((m) => m.id !== id));
      } else {
        const data = await res.json();
        alert(data.error || "Gagal menghapus musik");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const startEdit = (music: MusicItem) => {
    const { cat, title } = parseMusicLabel(music.label);
    setFormData({ id: music.id, category: cat, label: title, url: music.url });
    setEditingId(music.id);
    setIsAdding(true);
  };

  const filteredMusics = musics.filter((m) => {
    const { cat, title } = parseMusicLabel(m.label);
    const matchesCat =
      categoryFilter === "Semua" || cat.toLowerCase() === categoryFilter.toLowerCase();
    const matchesSearch =
      !searchQuery.trim() ||
      title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cat.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-16 text-slate-400 gap-2">
        <Loader2 className="w-7 h-7 animate-spin text-primary" />
        <span className="text-xs font-semibold">Memuat katalog musik...</span>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <audio ref={audioRef} className="hidden" />

      {/* Header & Controls */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Music className="w-5 h-5 text-primary" /> Katalog Musik ({musics.length})
            </h2>
            <p className="text-xs text-slate-500">
              Kelola lagu latar untuk formulir, dashboard, dan Visual Designer.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setIsAdding(true);
              setEditingId(null);
              setFormData({ id: "", category: "Wedding", label: "", url: "" });
            }}
            className="self-start sm:self-auto px-4 py-2.5 rounded-xl bg-primary hover:bg-blue-600 text-white font-bold text-xs transition-colors inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Tambah Lagu
          </button>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex overflow-x-auto gap-1.5 no-scrollbar">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  categoryFilter === cat
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari judul lagu..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-8 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-primary/20 w-full bg-slate-50/50 focus:bg-white"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Add/Edit Form */}
      {isAdding && (
        <form
          onSubmit={handleSave}
          className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-black text-slate-900 text-sm">
              {editingId ? "Edit Lagu" : "Tambah Lagu Baru"}
            </h3>
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="text-[11px] font-bold text-slate-500 block mb-1">Kategori</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData((prev) => ({ ...prev, category: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 text-xs bg-white font-semibold"
              >
                <option value="Wedding">Wedding</option>
                <option value="Aqiqah">Aqiqah</option>
                <option value="Khitan">Khitan</option>
                <option value="Birthday">Birthday</option>
                <option value="Umum">Umum (Semua)</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="text-[11px] font-bold text-slate-500 block mb-1">Judul Lagu</label>
              <input
                type="text"
                required
                value={formData.label}
                onChange={(e) => setFormData((prev) => ({ ...prev, label: e.target.value }))}
                placeholder="Contoh: Maher Zain - Rahmatun Lil Alameen"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="text-[11px] font-bold text-slate-500 block mb-1">
              URL (Google Drive / Direct Link MP3)
            </label>
            <input
              type="text"
              required
              value={formData.url}
              onChange={(e) => setFormData((prev) => ({ ...prev, url: e.target.value }))}
              placeholder="https://drive.google.com/file/d/..."
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 text-xs font-mono"
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-bold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-4 py-2 rounded-xl bg-primary hover:bg-blue-600 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {isSaving ? "Menyimpan..." : "Simpan Lagu"}
            </button>
          </div>
        </form>
      )}

      {/* Empty State */}
      {filteredMusics.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center text-slate-500 text-xs font-medium">
          {musics.length === 0
            ? "Katalog musik masih kosong. Klik Tambah Lagu untuk memulai."
            : "Lagu yang dicari tidak ditemukan."}
        </div>
      ) : (
        <>
          {/* Mobile Card List (< md) */}
          <div className="md:hidden space-y-2.5">
            {filteredMusics.map((music) => {
              const { cat, title } = parseMusicLabel(music.label);
              const isPlaying = playingId === music.id;
              return (
                <div
                  key={music.id}
                  className={`bg-white rounded-2xl border p-3.5 flex items-center justify-between gap-3 ${
                    isPlaying ? "border-primary bg-blue-50/30" : "border-slate-200/80"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => togglePlay(music)}
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        isPlaying
                          ? "bg-primary text-white"
                          : "bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-primary"
                      }`}
                      title={isPlaying ? "Jeda Lagu" : "Putar Lagu"}
                    >
                      {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    </button>
                    <div className="min-w-0">
                      <span className="inline-block px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[9px] uppercase font-extrabold tracking-wider mb-0.5">
                        {cat}
                      </span>
                      <p className="font-bold text-slate-900 text-xs truncate">{title}</p>
                      <p className="text-[10px] text-slate-400 font-mono truncate">{music.url}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(music)}
                      className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
                      title="Edit Lagu"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(music.id, music.label)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                      title="Hapus Lagu"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table (md+) */}
          <div className="hidden md:block bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-100 text-[10px] text-slate-500 font-extrabold uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3.5">Judul Lagu</th>
                    <th className="px-5 py-3.5">URL Sumber</th>
                    <th className="px-5 py-3.5 text-right w-36">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredMusics.map((music) => {
                    const { cat, title } = parseMusicLabel(music.label);
                    const isPlaying = playingId === music.id;

                    return (
                      <tr
                        key={music.id}
                        className={`transition-colors ${
                          isPlaying ? "bg-blue-50/40" : "hover:bg-slate-50/60"
                        }`}
                      >
                        <td className="px-5 py-3.5 font-bold text-slate-800">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] uppercase font-extrabold tracking-wider shrink-0">
                              {cat}
                            </span>
                            <span>{title}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2 text-slate-500 text-[11px] font-mono bg-slate-50 border border-slate-100 px-2.5 py-1.5 rounded-lg truncate max-w-sm">
                            <LinkIcon className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                            <span className="truncate">{music.url}</span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => togglePlay(music)}
                              className={`p-2 rounded-xl transition-colors cursor-pointer ${
                                isPlaying
                                  ? "text-white bg-primary"
                                  : "text-slate-500 hover:text-primary hover:bg-blue-50"
                              }`}
                              title={isPlaying ? "Jeda Lagu" : "Putar Lagu"}
                            >
                              {isPlaying ? (
                                <Pause className="w-4 h-4" />
                              ) : (
                                <Play className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => startEdit(music)}
                              className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
                              title="Edit Lagu"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(music.id, music.label)}
                              className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                              title="Hapus Lagu"
                            >
                              <Trash2 className="w-4 h-4" />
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
    </div>
  );
}
