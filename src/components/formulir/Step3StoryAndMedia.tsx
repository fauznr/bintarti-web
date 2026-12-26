"use client";

import { useState } from "react";
import {
  Camera,
  Plus,
  X,
  Users,
  Heart,
  Video,
  Upload,
  Loader2,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Info,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import {
  type FormTab,
  type FormulirData,
  type PhotoUploadsState,
  type SinglePhotoKey,
  WEDDING_6_BG_SLOTS,
  getWeddingThemeConfig,
} from "./config";

interface Step3Props {
  activeTab: Exclude<FormTab, "Custom">;
  formData: FormulirData;
  photos: PhotoUploadsState;
  uploadingKey: string | null;
  onInputChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => void;
  onUpdateFields?: (patch: Partial<FormulirData>) => void;
  onLoveStoryChange: (
    index: number,
    field: "year" | "title" | "description",
    value: string
  ) => void;
  onAddLoveStory: () => void;
  onRemoveLoveStory: (index: number) => void;
  onScheduleChange: (index: number, field: "time" | "description", value: string) => void;
  onAddSchedule: () => void;
  onRemoveSchedule: (index: number) => void;
  onSinglePhotoUpload: (key: SinglePhotoKey, file: File) => void;
  onRemoveSinglePhoto: (key: SinglePhotoKey) => void;
  onGalleryUpload: (files: FileList) => void;
  onRemoveGalleryPhoto: (index: number) => void;
}

export default function Step3StoryAndMedia({
  activeTab,
  formData,
  photos,
  uploadingKey,
  onInputChange,
  onUpdateFields,
  onLoveStoryChange,
  onAddLoveStory,
  onRemoveLoveStory,
  onScheduleChange,
  onAddSchedule,
  onRemoveSchedule,
  onSinglePhotoUpload,
  onRemoveSinglePhoto,
  onGalleryUpload,
  onRemoveGalleryPhoto,
}: Step3Props) {
  const isWedding = activeTab === "Wedding";
  const themeCfg = isWedding ? getWeddingThemeConfig(formData.theme) : null;
  const [showWedding6Bgs, setShowWedding6Bgs] = useState(false);

  const w6FilledCount = WEDDING_6_BG_SLOTS.filter((slot) => !!photos[slot.key]).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
            {isWedding ? <Heart className="w-4 h-4" /> : <Users className="w-4 h-4" />}
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 leading-tight">
              {isWedding ? "Kisah Cinta & Foto Undangan" : "Data Tambahan & Galeri (Opsional)"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isWedding
                ? `Semua slot foto di bawah disesuaikan khusus untuk tema ${formData.theme}.`
                : "Lengkapi susunan acara, daftar turut mengundang, dan galeri foto."}
            </p>
          </div>
        </div>
        {isWedding && (
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold shrink-0">
            {formData.theme}
          </span>
        )}
      </div>

      {/* PART A: Story (Wedding) OR Activities & Invited Guests (Non-Wedding) */}
      {isWedding && themeCfg ? (
        <div className="space-y-5">
          {/* Our Story Timeline */}
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  Our Story (Perjalanan Cinta) — Opsional
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Kosongkan atau hapus semua momen jika tidak ingin menampilkan bagian Kisah Cinta di undangan.
                </p>
              </div>
              <span className="text-[11px] font-semibold text-slate-500 shrink-0">
                {formData.loveStoryList.length}/10 momen
              </span>
            </div>

            {formData.loveStoryList.length === 0 ? (
              <div className="p-4 rounded-2xl bg-slate-50/80 border border-dashed border-slate-200 text-center text-xs text-slate-500">
                Belum ada momen cerita. Bagian <strong>Our Story</strong> tidak akan ditampilkan di undangan.
              </div>
            ) : (
            <div className="space-y-3">
              {formData.loveStoryList.map((story, index) => (
                <div
                  key={index}
                  className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wider">
                      Momen {index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveLoveStory(index)}
                      className="px-2 py-1 rounded-lg text-[11px] font-bold text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors inline-flex items-center gap-1 cursor-pointer"
                      title="Hapus momen"
                      aria-label={`Hapus momen ${index + 1}`}
                    >
                      <X className="w-3.5 h-3.5" /> Hapus
                    </button>
                  </div>

                  <div
                    className={`grid ${
                      themeCfg.hasLoveStoryYear ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-1"
                    } gap-2.5`}
                  >
                    {themeCfg.hasLoveStoryYear && (
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                          Tahun
                        </label>
                        <input
                          type="text"
                          value={story.year}
                          onChange={(e) => onLoveStoryChange(index, "year", e.target.value)}
                          placeholder="Contoh: 2021"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                      </div>
                    )}
                    <div className={themeCfg.hasLoveStoryYear ? "sm:col-span-2" : ""}>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                        Judul Momen
                      </label>
                      <input
                        type="text"
                        value={story.title}
                        onChange={(e) => onLoveStoryChange(index, "title", e.target.value)}
                        placeholder="Contoh: Awal Bertemu"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Cerita Singkat
                    </label>
                    <textarea
                      rows={2}
                      value={story.description}
                      onChange={(e) => onLoveStoryChange(index, "description", e.target.value)}
                      placeholder="Tuliskan cerita singkat momen ini..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>
              ))}
            </div>
            )}

            {formData.loveStoryList.length < 10 && (
              <button
                type="button"
                onClick={onAddLoveStory}
                className="w-full py-2.5 rounded-xl border border-dashed border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Tambah Momen Cerita
              </button>
            )}
          </div>

          {/* Background Video Stage (Khusus Wedding 10 — Opsional) */}
          {themeCfg.hasBgVideo && (
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 uppercase tracking-wider">
                  <Video className="w-3.5 h-3.5 text-slate-600" />
                  Video Background Panggung Utama (Khusus Wedding 10)
                </label>
                <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                  Portrait 9:16 • Opsional
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  {
                    id: "default",
                    title: "Video Bawaan Tema",
                    desc: "Sinematik & super ringan (direkomendasikan)",
                    active: !formData.bgVideoUrl,
                    onClick: () =>
                      onUpdateFields
                        ? onUpdateFields({ bgVideoUrl: "" })
                        : onInputChange({
                            target: { name: "bgVideoUrl", value: "" },
                          } as React.ChangeEvent<HTMLInputElement>),
                  },
                  {
                    id: "custom",
                    title: "Link Video Sendiri",
                    desc: "Tempel link MP4 / Google Drive (9:16)",
                    active: Boolean(formData.bgVideoUrl && formData.bgVideoUrl !== "none"),
                    onClick: () =>
                      onUpdateFields
                        ? onUpdateFields({
                            bgVideoUrl:
                              formData.bgVideoUrl && formData.bgVideoUrl !== "none"
                                ? formData.bgVideoUrl
                                : "https://",
                          })
                        : onInputChange({
                            target: { name: "bgVideoUrl", value: "https://" },
                          } as React.ChangeEvent<HTMLInputElement>),
                  },
                  {
                    id: "none",
                    title: "Tanpa Video (Foto)",
                    desc: "Pakai Foto Cover sebagai latar statis",
                    active: formData.bgVideoUrl === "none",
                    onClick: () =>
                      onUpdateFields
                        ? onUpdateFields({ bgVideoUrl: "none" })
                        : onInputChange({
                            target: { name: "bgVideoUrl", value: "none" },
                          } as React.ChangeEvent<HTMLInputElement>),
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={opt.onClick}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      opt.active
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                    }`}
                  >
                    <p className="text-xs font-extrabold">{opt.title}</p>
                    <p
                      className={`text-[10.5px] mt-0.5 leading-snug ${
                        opt.active ? "text-slate-300" : "text-slate-500"
                      }`}
                    >
                      {opt.desc}
                    </p>
                  </button>
                ))}
              </div>

              {formData.bgVideoUrl && formData.bgVideoUrl !== "none" && (
                <div className="space-y-1.5">
                  <input
                    type="url"
                    name="bgVideoUrl"
                    placeholder="https://drive.google.com/file/d/... atau https://.../video.mp4"
                    value={formData.bgVideoUrl}
                    onChange={onInputChange}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    <strong>Tips Video:</strong> Gunakan video vertikal <strong>9:16</strong>,
                    durasi 15–50 detik, ukuran ringan (&lt; 8 MB). Jika pakai Google Drive, pastikan
                    akses file diatur ke <em>&ldquo;Siapa saja yang memiliki link&rdquo;</em>.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* YouTube Video */}
          <div className="pt-4 border-t border-slate-100">
            <label
              htmlFor="youtubeVideo"
              className="flex items-center gap-1.5 text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5"
            >
              <Video className="w-3.5 h-3.5 text-slate-500" />
              Video Prewedding YouTube (Opsional)
            </label>
            <input
              type="url"
              id="youtubeVideo"
              name="youtubeVideo"
              placeholder="Contoh: https://youtube.com/watch?v=..."
              value={formData.youtubeVideo || ""}
              onChange={onInputChange}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              {themeCfg.isWedding10
                ? 'Tampil sebagai kartu "Play Film" di baris ke-2 Galeri. Kosongkan jika tidak ingin menampilkan video YouTube.'
                : themeCfg.isWedding11
                ? 'Tampil sebagai kartu "Putar Film Prewedding" di bawah Galeri Our Moments. Kosongkan jika tidak ingin menampilkan video YouTube.'
                : "Jika kosong, bagian video tidak akan ditampilkan pada undangan."}
            </p>
          </div>
        </div>
      ) : (
        /* Non-Wedding: Activities & Turut Mengundang */
        <div className="space-y-5">
          <div className="space-y-2.5">
            <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider">
              Activities & Highlights / Susunan Acara
            </label>

            <div className="space-y-2">
              {formData.scheduleList.map((item, index) => (
                <div key={index} className="flex gap-2 items-center">
                  <input
                    type="time"
                    value={item.time}
                    onChange={(e) => onScheduleChange(index, "time", e.target.value)}
                    className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 w-[112px] shrink-0"
                  />
                  <input
                    type="text"
                    placeholder="Keterangan acara (Contoh: Sambutan / Doa)"
                    value={item.description}
                    onChange={(e) => onScheduleChange(index, "description", e.target.value)}
                    className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                  {formData.scheduleList.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onRemoveSchedule(index)}
                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl cursor-pointer shrink-0"
                      aria-label="Hapus baris acara"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {formData.scheduleList.length < 15 && (
              <button
                type="button"
                onClick={onAddSchedule}
                className="text-xs font-bold text-slate-700 hover:bg-slate-100 py-2 px-3 rounded-xl border border-slate-200 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Tambah Aktivitas
              </button>
            )}
          </div>

          <div>
            <label
              htmlFor="invitedGuests"
              className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5"
            >
              Turut Mengundang (Opsional)
            </label>
            <textarea
              id="invitedGuests"
              name="invitedGuests"
              rows={4}
              placeholder={
                activeTab === "Khitan"
                  ? "Contoh:\n- Keluarga Besar Kakek H. Rahmat\n- Paman Budi & Bibi Sinta\n- Rekan Kerja Bapak"
                  : activeTab === "Aqiqah"
                  ? "Contoh:\n- Keluarga Besar Bapak H. Ahmad\n- Rekan Kerja Ayah & Ibu"
                  : "Contoh:\n1. Keluarga Besar Bapak H. Sutisno & Ibu Hj. Maemunah\n2. Rekan & Sahabat"
              }
              value={formData.invitedGuests}
              onChange={onInputChange}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Pisahkan nama keluarga atau kerabat dengan baris baru.
            </p>
          </div>
        </div>
      )}

      {/* PART B: Photo Uploads */}
      <div className="pt-5 border-t border-slate-100 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
            <ImageIcon className="w-4 h-4 text-slate-500" />
            Unggah Berkas Foto (Opsional)
          </h3>
          <span className="text-[11px] text-slate-400 font-medium">
            Otomatis dikompres saat diunggah
          </span>
        </div>

        {isWedding && themeCfg ? (
          <div className="space-y-4">
            {/* Panduan Lengkap Upload Foto Khusus Wedding 9 */}
            {themeCfg.isWedding9 && (
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 text-white space-y-3 border border-slate-800">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                    <h4 className="text-xs sm:text-sm font-black tracking-tight">
                      Panduan Upload Foto Wedding 9 (Agar Hasil Maksimal & HD)
                    </h4>
                  </div>
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-200 leading-relaxed">
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Foto 1 (Cover)</strong>: Vertikal <strong>9:16</strong>, sisakan ruang
                      di bagian bawah untuk teks nama & tombol.
                    </span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                    <span>
                      <strong>Foto 2 (Panggung 16:9)</strong>: WAJIB foto{" "}
                      <strong>melebar (Landscape)</strong> dengan <strong>Pria di kiri</strong> &{" "}
                      <strong>Wanita di kanan</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Foto 3 & 4 (Story & Penutup)</strong>: Vertikal <strong>3:4</strong>.
                      Jika kosong, otomatis pakai foto Cover/Panggung Anda.
                    </span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Galeri & Love Story</strong>: Opsional. Jika dibiarkan kosong, bagian
                      tersebut <strong>tidak akan muncul</strong> di undangan.
                    </span>
                  </li>
                </ul>
              </div>
            )}

            {/* Panduan Lengkap Upload Foto Khusus Wedding 10 */}
            {themeCfg.isWedding10 && (
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 text-white space-y-3 border border-slate-800">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                  <h4 className="text-xs sm:text-sm font-black tracking-tight">
                    Panduan Upload Foto Wedding 10 (Zen Royal Video Parallax)
                  </h4>
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-200 leading-relaxed">
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Foto 1 (Cover 9:16)</strong>: Tampil di layar sampul depan &amp; panel
                      kiri desktop. Pilih foto berdua vertikal yang tajam.
                    </span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                    <span>
                      <strong>Foto 2 (Profil Pria &amp; Wanita)</strong>: Foto solo kotak/portrait
                      dengan wajah di tengah. Jika kosong, bingkai foto tidak ditampilkan (hanya
                      tipografi nama).
                    </span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Foto 3 &amp; 4 (Dresscode &amp; Penutup)</strong>: Otomatis diberi efek
                      hitam-putih parallax elegan. Kosong = pakai Foto Cover Anda.
                    </span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Foto 5 (Galeri 2 Baris)</strong>: Opsional. Foto 1–4 juga otomatis
                      menghiasi kartu miring Love Story. Kosong = seksi Galeri tidak tampil.
                    </span>
                  </li>
                </ul>
              </div>
            )}

            {/* Panduan Lengkap Upload Foto Khusus Wedding 11 */}
            {themeCfg.isWedding11 && (
              <div className="p-4 sm:p-5 rounded-2xl bg-[#20364A] text-white space-y-3 border border-[#37516D]">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-sky-200 shrink-0" />
                  <h4 className="text-xs sm:text-sm font-black tracking-tight">
                    Panduan Upload Foto Wedding 11 (Azure Mist Botanical Parallax)
                  </h4>
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-100 leading-relaxed">
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-sky-300 shrink-0 mt-0.5" />
                    <span>
                      <strong>Foto 1 (Cover &amp; Panggung 9:16)</strong>: Paling penting! Pilih
                      foto berdua vertikal tajam dengan <strong>Pria di kiri</strong> &amp;{" "}
                      <strong>Wanita di kanan</strong> — 1 foto ini otomatis menggerakkan seluruh 7
                      babak zoom &amp; geser.
                    </span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-sky-300 shrink-0 mt-0.5" />
                    <span>
                      <strong>Ruang Atas &amp; Bawah Lega</strong>: Sisakan sedikit ruang langit /
                      latar di atas kepala agar latar <strong>Acara &amp; Dresscode</strong> menyatu
                      alami, serta ruang bawah untuk teks Cover.
                    </span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0 mt-0.5" />
                    <span>
                      <strong>Foto 2 &amp; 3 (Love Story &amp; Penutup)</strong>: Opsional (portrait
                      3:4 / 4:5). Jika kosong, otomatis memakai Foto Galeri atau Foto Cover Anda.
                    </span>
                  </li>
                  <li className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0 mt-0.5" />
                    <span>
                      <strong>Foto 4 (Galeri Our Moments)</strong>: Opsional. Foto 1 &amp; 2 otomatis
                      mengisi kolase polaroid atas. Jika Galeri &amp; YouTube kosong, seluruh seksi
                      Our Moments <strong>tidak ditampilkan</strong>.
                    </span>
                  </li>
                </ul>
              </div>
            )}

            {/* Panduan Lengkap Upload Foto Khusus Wedding 12 */}
            {themeCfg.isWedding12 && (
              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 space-y-3 shadow-2xs">
                <div className="flex items-center justify-between gap-2 flex-wrap border-b border-slate-100 pb-2.5">
                  <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 tracking-tight">
                    Panduan Upload Foto Wedding 12 — Velvet Mono Cinema
                  </h4>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Semua slot selain Cover opsional
                  </span>
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px] text-slate-600 leading-relaxed">
                  <li className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-slate-900 text-white text-[9px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <span>
                      <strong>Cover (9:16)</strong>: Foto berdua vertikal — sangat estetik bila
                      bernuansa hitam-putih atau moody kontras tinggi. Sisakan ruang atas &amp; bawah
                      untuk nama dan tombol buka.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-slate-900 text-white text-[9px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <span>
                      <strong>The Groom &amp; The Bride (9:16)</strong>: Tampil full-screen
                      parallax (boleh potret masa kecil seperti demo atau potret solo dewasa).
                      Kosong = latar gelap minimalis.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-slate-900 text-white text-[9px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <span>
                      <strong>Love Story (1:1), Dresscode (9:16), Gift (1:1) &amp; Penutup (9:16)</strong>
                      : Opsional — hanya tampil bila seksinya aktif. Jika kosong otomatis memakai
                      foto Galeri atau Cover Anda.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-4 h-4 rounded-full bg-slate-900 text-white text-[9px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      4
                    </span>
                    <span>
                      <strong>Galeri &amp; Slideshow Ken Burns</strong>: 5 foto pertama otomatis
                      menjadi background slideshow di belakang seluruh seksi, sekaligus mengisi
                      galeri 2 baris. Kosong = seksi Galeri disembunyikan.
                    </span>
                  </li>
                </ul>
              </div>
            )}

            {/* Foto A / Foto 1: Cover */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black text-slate-900">{themeCfg.coverLabel}</span>
                <span className="text-[10px] font-bold text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                  1 Foto • Portrait 9:16
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{themeCfg.coverDescription}</p>

              {(themeCfg.isWedding9 ||
                themeCfg.isWedding10 ||
                themeCfg.isWedding11 ||
                themeCfg.isWedding12) && (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-white border border-slate-200/90 text-[11px] text-slate-600">
                  {themeCfg.isWedding11 ? (
                    <div className="w-12 h-20 rounded-lg border-2 border-[#20364A] bg-gradient-to-b from-[#DDE8F3] via-slate-100 to-white flex flex-col justify-between p-1 shrink-0 text-center">
                      <span className="text-[6px] font-bold text-[#37516D] leading-tight">
                        Ruang Atas
                      </span>
                      <div className="flex items-center justify-center gap-0.5 my-0.5">
                        <span className="px-1 py-0.5 rounded bg-[#20364A] text-white text-[6.5px] font-black">
                          P
                        </span>
                        <span className="px-1 py-0.5 rounded bg-[#6890B9] text-white text-[6.5px] font-black">
                          W
                        </span>
                      </div>
                      <span className="text-[6px] font-black rounded px-0.5 py-0.5 bg-[#20364A] text-white">
                        BUKA
                      </span>
                    </div>
                  ) : (
                    <div
                      className={`w-10 h-16 rounded-lg border-2 border-slate-900 flex flex-col justify-between p-1 shrink-0 text-center ${
                        themeCfg.isWedding10 || themeCfg.isWedding12
                          ? "bg-gradient-to-b from-slate-800 via-slate-700 to-black text-white"
                          : "bg-gradient-to-b from-sky-100 via-amber-50 to-white"
                      }`}
                    >
                      <span className="text-[7px] font-extrabold leading-tight mt-1">Foto</span>
                      <span
                        className={`text-[6px] font-black rounded px-0.5 py-0.5 ${
                          themeCfg.isWedding12
                            ? "bg-white/30 text-white"
                            : themeCfg.isWedding10
                            ? "bg-[#B1C4CD] text-black"
                            : "bg-black text-white"
                        }`}
                      >
                        OPEN
                      </span>
                    </div>
                  )}
                  <p className="leading-relaxed">
                    <strong>Tips Framing Cover:</strong>{" "}
                    {themeCfg.isWedding12
                      ? "Pilih foto vertikal (9:16) berdua — misalnya potret hitam-putih atau moody kontras tinggi — dengan subjek di tengah agar nama mempelai di atas serta nama tamu & tombol OPEN INVITATION di bawah terbaca tajam."
                      : themeCfg.isWedding11
                      ? "Gunakan 1 foto berdua berdiri vertikal (9:16) dengan posisi Pria (P) di kiri dan Wanita (W) di kanan. Sisakan ruang latar di atas kepala agar saat kamera naik ke Acara & Dresscode background menyatu mulus, dan wajah tidak tertutup teks."
                      : themeCfg.isWedding10
                      ? "Gunakan foto vertikal (9:16) berdua dengan subjek di area tengah agar nama mempelai, nama tamu, dan tombol Open Invitation tetap kontras & tidak menutupi wajah."
                      : "Pilih foto berdua berdiri / setengah badan dengan posisi wajah di bagian atas–tengah agar tidak tertutup nama mempelai di bagian bawah."}
                  </p>
                </div>
              )}

              <div className="flex items-center gap-3.5 pt-1">
                <input
                  type="file"
                  accept="image/*"
                  id="photo-cover-input"
                  className="hidden"
                  disabled={uploadingKey === "photoCover"}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onSinglePhotoUpload("photoCover", f);
                    e.target.value = "";
                  }}
                />
                <label
                  htmlFor="photo-cover-input"
                  className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-2 transition-colors"
                >
                  {uploadingKey === "photoCover" ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Camera className="w-4 h-4" />
                  )}
                  {uploadingKey === "photoCover"
                    ? "Mengompres..."
                    : themeCfg.isWedding9 ||
                      themeCfg.isWedding10 ||
                      themeCfg.isWedding11 ||
                      themeCfg.isWedding12
                    ? "Pilih Foto Cover (9:16)"
                    : "Pilih Foto A"}
                </label>

                {photos.photoCover && (
                  <div className="relative w-14 h-20 rounded-xl overflow-hidden border border-slate-300 shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photos.photoCover}
                      alt="Preview Foto A"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => onRemoveSinglePhoto("photoCover")}
                      className="absolute top-1 right-1 w-5 h-5 bg-red-600 text-white rounded-full flex items-center justify-center cursor-pointer"
                      aria-label="Hapus Foto A"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Foto 2: Panggung Utama Scroll Motion (Landscape 16:9 - Khusus Wedding 9) */}
            {themeCfg.hasStageLandscapePhoto && (
              <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/60 border-2 border-amber-300/90 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black text-slate-900">
                    Foto 2: Panggung Utama Scroll Motion (Kunci Efek Wedding 9)
                  </span>
                  <span className="text-[10px] font-extrabold text-amber-900 bg-amber-200/80 px-2 py-0.5 rounded-md">
                    1 Foto • WAJIB Landscape 16:9 HD
                  </span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  Foto melebar ini dipakai untuk <strong>efek kamera zoom & geser kiri–kanan</strong>{" "}
                  dari slide Pembuka → Profil Pria (kiri) → Profil Wanita (kanan) → Jadwal Acara.
                  Gunakan foto asli beresolusi tinggi (bukan screenshot).
                </p>

                {/* Visual 16:9 Framing Diagram */}
                <div className="rounded-xl bg-white border border-amber-200 p-3 space-y-2">
                  <div className="aspect-[16/9] max-w-[300px] mx-auto rounded-lg border-2 border-dashed border-slate-800 bg-gradient-to-b from-sky-100 via-amber-50/70 to-emerald-100/70 relative overflow-hidden grid grid-cols-2">
                    <div className="border-r border-dashed border-slate-400/70 flex flex-col items-center justify-center p-2 text-center">
                      <span className="w-7 h-7 rounded-full bg-slate-900 text-white text-[10px] font-black flex items-center justify-center">
                        P
                      </span>
                      <span className="text-[10px] font-black text-slate-900 mt-1">
                        PRIA (Kiri)
                      </span>
                      <span className="text-[9px] text-slate-600">Zoom Slide 2</span>
                    </div>
                    <div className="flex flex-col items-center justify-center p-2 text-center">
                      <span className="w-7 h-7 rounded-full bg-slate-900 text-white text-[10px] font-black flex items-center justify-center">
                        W
                      </span>
                      <span className="text-[10px] font-black text-slate-900 mt-1">
                        WANITA (Kanan)
                      </span>
                      <span className="text-[9px] text-slate-600">Geser Slide 3</span>
                    </div>
                    <span className="absolute top-1 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-white/90 text-[8.5px] font-bold text-slate-700 shadow-2xs">
                      Ruang Atas (Ayat Pembuka)
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 text-center leading-relaxed">
                    Pastikan <strong>mempelai pria berada di sisi kiri</strong> dan{" "}
                    <strong>mempelai wanita di sisi kanan</strong> dalam 1 foto horizontal lebar.
                  </p>
                </div>

                <div className="flex items-center gap-3.5 pt-1">
                  <input
                    type="file"
                    accept="image/*"
                    id="photo-hero-input"
                    className="hidden"
                    disabled={uploadingKey === "photoHero"}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onSinglePhotoUpload("photoHero", f);
                      e.target.value = "";
                    }}
                  />
                  <label
                    htmlFor="photo-hero-input"
                    className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-2 transition-colors"
                  >
                    {uploadingKey === "photoHero" ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Camera className="w-4 h-4" />
                    )}
                    {uploadingKey === "photoHero"
                      ? "Mengompres HD..."
                      : "Pilih Foto Panggung (16:9)"}
                  </label>

                  {photos.photoHero && (
                    <div className="relative w-28 aspect-[16/9] rounded-xl overflow-hidden border border-slate-300 shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photos.photoHero}
                        alt="Preview Foto Panggung 16:9"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => onRemoveSinglePhoto("photoHero")}
                        className="absolute top-1 right-1 w-5 h-5 bg-red-600 text-white rounded-full flex items-center justify-center cursor-pointer"
                        aria-label="Hapus Foto Panggung"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Foto Our Story (Wedding 2, 3, 9, 11) */}
            {themeCfg.hasPhotoStory && (
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black text-slate-900 block">
                    {themeCfg.isWedding12
                      ? "Foto 2: Foto Kotak Love Story (Opsional)"
                      : themeCfg.isWedding11
                      ? "Foto 2: Bingkai Miring Love Story (Opsional)"
                      : themeCfg.isWedding9
                      ? "Foto 3: Latar Our Love Story (Opsional)"
                      : "Foto Our Story"}
                  </span>
                  {(themeCfg.isWedding9 || themeCfg.isWedding11 || themeCfg.isWedding12) && (
                    <span className="text-[10px] font-bold text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                      {themeCfg.isWedding12
                        ? "Square 1:1 • Overlap Judul"
                        : themeCfg.isWedding11
                        ? "Portrait 3:4 • Bingkai Ganda Miring"
                        : "Portrait 3:4 • Bingkai Arch"}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {themeCfg.isWedding12
                    ? "Tampil sebagai foto kotak 1:1 di kiri atas yang tumpang-tindih dengan judul Love Story. Hanya muncul jika Anda mengisi minimal 1 bab cerita di atas (jika kosong otomatis memakai foto Galeri pertama atau Cover Anda)."
                    : themeCfg.isWedding11
                    ? "Tampil di bingkai ganda miring beraksen mawar biru pada bagian Love Story. Hanya tampil jika Anda mengisi minimal 1 momen cerita (jika kosong, otomatis memakai foto Galeri pertama atau Foto Cover Anda)."
                    : themeCfg.isWedding9
                    ? "Tampil sebagai latar gelap di dalam bingkai lengkung bunga Our Love Story. Hanya muncul jika Anda mengisi minimal 1 momen cerita di atas (jika kosong, otomatis pakai foto Panggung/Cover Anda)."
                    : `Foto pendamping khusus untuk bagian cerita cinta (Love Story) di tema ${formData.theme}.`}
                </p>

                <div className="flex items-center gap-3.5 pt-1">
                  <input
                    type="file"
                    accept="image/*"
                    id="photo-story-input"
                    className="hidden"
                    disabled={uploadingKey === "photoStory"}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onSinglePhotoUpload("photoStory", f);
                      e.target.value = "";
                    }}
                  />
                  <label
                    htmlFor="photo-story-input"
                    className="px-4 py-2.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-2 transition-colors"
                  >
                    {uploadingKey === "photoStory" ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Camera className="w-4 h-4" />
                    )}
                    {uploadingKey === "photoStory" ? "Mengompres..." : "Pilih Foto Our Story"}
                  </label>

                  {photos.photoStory && (
                    <div className="relative w-20 h-14 rounded-xl overflow-hidden border border-slate-300 shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photos.photoStory}
                        alt="Preview Our Story"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => onRemoveSinglePhoto("photoStory")}
                        className="absolute top-1 right-1 w-5 h-5 bg-red-600 text-white rounded-full flex items-center justify-center cursor-pointer"
                        aria-label="Hapus Foto Our Story"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Foto Profil Mempelai (Pria & Wanita) — Disembunyikan pada Wedding 9 karena memakai zoom kiri-kanan Foto 2 */}
            {!themeCfg.hideSeparateCoupleProfiles && (
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black text-slate-900 block">
                  {themeCfg.isWedding12
                    ? "Foto 3: Potret Full-Screen The Groom & The Bride (Opsional)"
                    : themeCfg.isWedding10
                    ? "Foto 2: Profil Kedua Mempelai (Opsional)"
                    : "Foto Profil Kedua Mempelai (Opsional)"}
                </span>
                {(themeCfg.isWedding10 || themeCfg.isWedding12) && (
                  <span className="text-[10px] font-bold text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                    {themeCfg.isWedding12 ? "Portrait 9:16 Full-Bleed" : "Square 1:1 / Portrait 3:4"}
                  </span>
                )}
              </div>
              {themeCfg.isWedding12 && (
                <p className="text-xs text-slate-600 leading-relaxed">
                  Tampil penuh layar dengan efek parallax di seksi <strong>THE GROOM</strong> dan{" "}
                  <strong>THE BRIDE</strong> (seperti konsep demo, Anda dapat memakai potret masa
                  kecil atau foto solo dewasa berformat vertikal 9:16). Jika kosong, seksi tetap
                  tampil elegan dengan latar gelap transparan.
                </p>
              )}
              {themeCfg.isWedding10 && (
                <p className="text-xs text-slate-600 leading-relaxed">
                  Tampil di kotak sudut membulat pada seksi <strong>The Groom</strong> (kiri) dan{" "}
                  <strong>The Bride</strong> (kanan). Pilih foto solo dengan wajah di tengah. Jika
                  dibiarkan kosong, foto profil tidak akan ditampilkan dan hanya muncul tipografi
                  nama mempelai.
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Pria */}
                <div className="p-3 bg-white rounded-xl border border-slate-200/80 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-slate-800 mb-1.5">Foto Profil Pria</p>
                    <input
                      type="file"
                      accept="image/*"
                      id="photo-groom-input"
                      className="hidden"
                      disabled={uploadingKey === "photoGroom"}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) onSinglePhotoUpload("photoGroom", f);
                        e.target.value = "";
                      }}
                    />
                    <label
                      htmlFor="photo-groom-input"
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                    >
                      {uploadingKey === "photoGroom" ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Camera className="w-3.5 h-3.5" />
                      )}
                      {uploadingKey === "photoGroom" ? "Kompres..." : "Upload Pria"}
                    </label>
                  </div>

                  {photos.photoGroom && (
                    <div className="relative w-11 h-14 rounded-lg overflow-hidden border border-slate-200 shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photos.photoGroom}
                        alt="Profil Pria"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => onRemoveSinglePhoto("photoGroom")}
                        className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-600 text-white rounded-full flex items-center justify-center cursor-pointer"
                        aria-label="Hapus foto pria"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Wanita */}
                <div className="p-3 bg-white rounded-xl border border-slate-200/80 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-slate-800 mb-1.5">Foto Profil Wanita</p>
                    <input
                      type="file"
                      accept="image/*"
                      id="photo-bride-input"
                      className="hidden"
                      disabled={uploadingKey === "photoBride"}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) onSinglePhotoUpload("photoBride", f);
                        e.target.value = "";
                      }}
                    />
                    <label
                      htmlFor="photo-bride-input"
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                    >
                      {uploadingKey === "photoBride" ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Camera className="w-3.5 h-3.5" />
                      )}
                      {uploadingKey === "photoBride" ? "Kompres..." : "Upload Wanita"}
                    </label>
                  </div>

                  {photos.photoBride && (
                    <div className="relative w-11 h-14 rounded-lg overflow-hidden border border-slate-200 shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photos.photoBride}
                        alt="Profil Wanita"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => onRemoveSinglePhoto("photoBride")}
                        className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-600 text-white rounded-full flex items-center justify-center cursor-pointer"
                        aria-label="Hapus foto wanita"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
            )}

            {/* Wedding 6 Collapsible Section Backgrounds (10 Slots) */}
            {themeCfg.hasWedding6Backgrounds && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50/40 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowWedding6Bgs((prev) => !prev)}
                  className="w-full p-4 sm:p-5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-amber-50/70 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs sm:text-sm font-black text-slate-900">
                        Background Per Seksi (Khusus Wedding 6)
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold">
                        Terisi {w6FilledCount} / {WEDDING_6_BG_SLOTS.length}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Opsional. Jika dikosongkan, sistem otomatis memakai Foto A sebagai latar
                      pengganti.
                    </p>
                  </div>
                  <span className="p-1.5 rounded-lg bg-white border border-amber-200 text-slate-600 shrink-0">
                    {showWedding6Bgs ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </span>
                </button>

                {showWedding6Bgs && (
                  <div className="p-4 pt-0 grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-amber-200/60 mt-1 pt-4">
                    {WEDDING_6_BG_SLOTS.map((slot) => {
                      const val = photos[slot.key];
                      const isSlotLoading = uploadingKey === slot.key;

                      return (
                        <div
                          key={slot.key}
                          className="bg-white p-3.5 rounded-xl border border-amber-100 space-y-2"
                        >
                          <div>
                            <p className="text-[11px] font-extrabold text-slate-800">
                              {slot.label}
                            </p>
                            <p className="text-[10px] text-slate-400 mt-0.5">{slot.description}</p>
                          </div>

                          {val ? (
                            <div
                              className={`relative rounded-lg overflow-hidden bg-slate-100 ${
                                slot.portrait ? "aspect-[4/5] w-28 mx-auto" : "aspect-video"
                              }`}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={val}
                                alt={slot.label}
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() => onRemoveSinglePhoto(slot.key)}
                                className="absolute top-1.5 right-1.5 w-6 h-6 bg-slate-900/75 hover:bg-red-600 rounded-full flex items-center justify-center text-white cursor-pointer transition-colors"
                                aria-label={`Hapus ${slot.label}`}
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <label className="flex items-center justify-center gap-1.5 w-full py-3 rounded-xl border border-dashed border-slate-300 text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer text-xs font-bold">
                              {isSlotLoading ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Upload className="w-3.5 h-3.5" />
                              )}
                              {isSlotLoading ? "Mengompres..." : "Pilih Foto"}
                              <input
                                type="file"
                                accept="image/*"
                                disabled={isSlotLoading}
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) onSinglePhotoUpload(slot.key, f);
                                  e.target.value = "";
                                }}
                                className="hidden"
                              />
                            </label>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Foto Latar Dresscode (Khusus Wedding 10 & Wedding 12 — Opsional) */}
            {themeCfg.hasDresscodeBg && (
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black text-slate-900 block">
                    {themeCfg.isWedding12
                      ? "Foto 4: Kartu Vertikal Seksi Dresscode (Opsional)"
                      : "Foto 3: Latar Seksi Dresscode (Grayscale Parallax — Opsional)"}
                  </span>
                  <span className="text-[10px] font-bold text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                    1 Foto • Portrait 9:16
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {themeCfg.isWedding12
                    ? "Tampil sebagai kartu potret vertikal di belakang 4 bar warna Dresscode (cocok untuk siluet atau foto hitam-putih kontras gelap). Hanya muncul jika Dresscode diaktifkan di Langkah 2; jika kosong otomatis memakai foto Galeri/Cover Anda."
                    : "Tampil hitam-putih dengan efek parallax di belakang palet warna Dresscode (hanya muncul jika Dresscode diaktifkan di Langkah 2). Jika kosong, otomatis memakai Foto Cover Anda."}
                </p>
                <div className="flex items-center gap-3.5">
                  <input
                    type="file"
                    accept="image/*"
                    id="photo-dresscode-bg-input"
                    className="hidden"
                    disabled={uploadingKey === "dresscodeBg"}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onSinglePhotoUpload("dresscodeBg", f);
                      e.target.value = "";
                    }}
                  />
                  <label
                    htmlFor="photo-dresscode-bg-input"
                    className="px-4 py-2.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-2 transition-colors"
                  >
                    {uploadingKey === "dresscodeBg" ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Camera className="w-4 h-4" />
                    )}
                    {uploadingKey === "dresscodeBg" ? "Mengompres..." : "Pilih Foto Dresscode"}
                  </label>

                  {photos.dresscodeBg && (
                    <div className="relative w-14 h-20 rounded-xl overflow-hidden border border-slate-300 shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photos.dresscodeBg}
                        alt="Preview Dresscode BG"
                        className="w-full h-full object-cover grayscale"
                      />
                      <button
                        type="button"
                        onClick={() => onRemoveSinglePhoto("dresscodeBg")}
                        className="absolute top-1 right-1 w-5 h-5 bg-red-600 text-white rounded-full flex items-center justify-center cursor-pointer"
                        aria-label="Hapus foto dresscode"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Foto Kotak Wedding Gift (Khusus Wedding 12 — Opsional) */}
            {themeCfg.hasGiftBg && (
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black text-slate-900 block">
                    Foto 5: Foto Kotak Seksi Wedding Gift (Opsional)
                  </span>
                  <span className="text-[10px] font-bold text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                    1 Foto • Square 1:1
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Tampil sebagai foto kotak 1:1 di samping judul <strong>Wedding Gift</strong>{" "}
                  (hanya muncul jika Anda mengisi Rekening atau Alamat Kado di Langkah 4). Jika
                  kosong, otomatis memakai foto Galeri atau Cover Anda.
                </p>
                <div className="flex items-center gap-3.5">
                  <input
                    type="file"
                    accept="image/*"
                    id="photo-gift-bg-input"
                    className="hidden"
                    disabled={uploadingKey === "giftBg"}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onSinglePhotoUpload("giftBg", f);
                      e.target.value = "";
                    }}
                  />
                  <label
                    htmlFor="photo-gift-bg-input"
                    className="px-4 py-2.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-2 transition-colors"
                  >
                    {uploadingKey === "giftBg" ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Camera className="w-4 h-4" />
                    )}
                    {uploadingKey === "giftBg" ? "Mengompres..." : "Pilih Foto Wedding Gift"}
                  </label>

                  {photos.giftBg && (
                    <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-300 shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photos.giftBg}
                        alt="Preview Wedding Gift"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => onRemoveSinglePhoto("giftBg")}
                        className="absolute top-1 right-1 w-5 h-5 bg-red-600 text-white rounded-full flex items-center justify-center cursor-pointer"
                        aria-label="Hapus foto gift"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Foto Halaman Penutup (Wedding 3, Wedding 9, Wedding 10, Wedding 11 & Wedding 12) */}
            {themeCfg.hasClosingPhoto && (
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black text-slate-900 block">
                    {themeCfg.isWedding12
                      ? "Foto 6: Latar Halaman Penutup Full-Bleed (Opsional)"
                      : themeCfg.isWedding11
                      ? "Foto 3: Polaroid Kartu Penutup (Opsional)"
                      : themeCfg.isWedding10
                      ? "Foto 4: Latar Halaman Penutup (Grayscale Parallax — Opsional)"
                      : themeCfg.isWedding9
                      ? "Foto 4: Foto Penutup Bingkai Oval (Opsional)"
                      : "Foto Halaman Penutup (Khusus Wedding 3)"}
                  </span>
                  {(themeCfg.isWedding9 ||
                    themeCfg.isWedding10 ||
                    themeCfg.isWedding11 ||
                    themeCfg.isWedding12) && (
                    <span className="text-[10px] font-bold text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                      {themeCfg.isWedding10 || themeCfg.isWedding12
                        ? "1 Foto • Portrait 9:16"
                        : themeCfg.isWedding11
                        ? "1 Foto • Portrait 4:5"
                        : "1 Foto • Portrait 3:4"}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {themeCfg.isWedding12
                    ? "Tampil penuh layar dengan efek parallax di bagian penutup ucapan terima kasih (sangat estetik memakai foto candid / motion-blur vertikal). Jika dikosongkan, otomatis memakai foto terakhir Galeri atau Cover Anda."
                    : themeCfg.isWedding11
                    ? "Tampil sebagai kartu polaroid putih miring di pojok atas kartu penutup biru pastel bersama ucapan terima kasih. Jika dikosongkan, otomatis memakai foto terakhir Galeri atau Foto Cover Anda."
                    : themeCfg.isWedding10
                    ? "Tampil penuh layar hitam-putih (grayscale parallax) di bagian penutup bersama ucapan terima kasih. Jika dikosongkan, otomatis memakai Foto Cover Anda."
                    : themeCfg.isWedding9
                    ? "Tampil di bingkai oval elegan pada akhir undangan bersama nama kaligrafi mempelai. Jika dikosongkan, otomatis memakai Foto Cover Anda."
                    : "Unggah 1 foto untuk latar belakang bagian penutup / ucapan terima kasih."}
                </p>
                <div className="flex items-center gap-3.5">
                  <input
                    type="file"
                    accept="image/*"
                    id="photo-closing-input"
                    className="hidden"
                    disabled={uploadingKey === "photoClosing"}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onSinglePhotoUpload("photoClosing", f);
                      e.target.value = "";
                    }}
                  />
                  <label
                    htmlFor="photo-closing-input"
                    className="px-4 py-2.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 rounded-xl text-xs font-bold cursor-pointer inline-flex items-center gap-2 transition-colors"
                  >
                    {uploadingKey === "photoClosing" ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Camera className="w-4 h-4" />
                    )}
                    {uploadingKey === "photoClosing" ? "Mengompres..." : "Pilih Foto Penutup"}
                  </label>

                  {photos.photoClosing && (
                    <div className="relative w-20 h-14 rounded-xl overflow-hidden border border-slate-300 shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photos.photoClosing}
                        alt="Preview Foto Penutup"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => onRemoveSinglePhoto("photoClosing")}
                        className="absolute top-1 right-1 w-5 h-5 bg-red-600 text-white rounded-full flex items-center justify-center cursor-pointer"
                        aria-label="Hapus foto penutup"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Galeri Wedding */}
            <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/40 border border-emerald-200/80 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black text-slate-900">{themeCfg.galleryLabel}</span>
                <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                  {photos.gallery.length} / 10 Foto
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {themeCfg.galleryDescription}
              </p>

              {themeCfg.isWedding9 && (
                <div className="p-3 rounded-xl bg-white border border-emerald-200/80 flex items-center gap-3">
                  <div className="grid grid-cols-2 gap-1 w-16 shrink-0">
                    <div className="col-span-2 h-5 rounded bg-slate-900 text-white text-[8px] font-bold flex items-center justify-center">
                      1 (Lebar)
                    </div>
                    <div className="h-7 rounded bg-slate-200 text-slate-700 text-[8px] font-bold flex items-center justify-center">
                      2
                    </div>
                    <div className="h-7 rounded bg-slate-200 text-slate-700 text-[8px] font-bold flex items-center justify-center">
                      3
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed flex items-start gap-1.5">
                    <Info className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                    <span>
                      <strong>Tips Urutan Galeri:</strong> Urutan foto ke-1, 4, 7 cocok untuk foto
                      melebar (landscape), sedangkan urutan ke-2, 3, 5, 6 cocok untuk foto berdiri
                      (portrait). Jika tidak mengunggah foto galeri, seksi Our Moments otomatis
                      disembunyikan.
                    </span>
                  </p>
                </div>
              )}

              {themeCfg.isWedding10 && (
                <div className="p-3 rounded-xl bg-white border border-emerald-200/80 flex items-center gap-3">
                  <div className="flex flex-col gap-1 w-20 shrink-0">
                    <div className="grid grid-cols-3 gap-1">
                      <div className="h-6 rounded bg-slate-800 text-white text-[7px] font-bold flex items-center justify-center">
                        1
                      </div>
                      <div className="h-6 rounded bg-slate-700 text-white text-[7px] font-bold flex items-center justify-center">
                        3
                      </div>
                      <div className="h-6 rounded bg-slate-600 text-white text-[7px] font-bold flex items-center justify-center">
                        5
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      <div className="col-span-2 h-6 rounded bg-amber-600 text-white text-[7px] font-bold flex items-center justify-center">
                        YT Film
                      </div>
                      <div className="h-6 rounded bg-slate-700 text-white text-[7px] font-bold flex items-center justify-center">
                        2
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed flex items-start gap-1.5">
                    <Info className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                    <span>
                      <strong>Tips Galeri Wedding 10:</strong> Foto tampil bergantian di 2 baris
                      horizontal yang bisa digeser &amp; diklik perbesar. Urutan 1–4 juga otomatis
                      mengisi kartu miring <strong>Love Story</strong>. Jika Galeri &amp; YouTube
                      sama-sama kosong, seluruh seksi Galeri otomatis disembunyikan.
                    </span>
                  </p>
                </div>
              )}

              {themeCfg.isWedding11 && (
                <div className="p-3 rounded-xl bg-white border border-emerald-200/80 flex items-center gap-3">
                  <div className="grid grid-cols-12 gap-1 w-20 shrink-0">
                    <div className="col-span-12 h-4 rounded bg-[#20364A] text-white text-[7px] font-bold flex items-center justify-center">
                      1 (Lebar)
                    </div>
                    <div className="col-span-5 h-6 rounded bg-[#6890B9] text-white text-[7px] font-bold flex items-center justify-center">
                      2
                    </div>
                    <div className="col-span-7 h-6 rounded bg-slate-200 text-slate-700 text-[7px] font-bold flex items-center justify-center">
                      3 (Lebar)
                    </div>
                    <div className="col-span-12 h-4 rounded bg-[#37516D] text-white text-[7px] font-bold flex items-center justify-center">
                      4 (Lebar)
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed flex items-start gap-1.5">
                    <Info className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                    <span>
                      <strong>Tips Urutan Galeri Wedding 11:</strong> Foto ke-1 &amp; ke-2 juga
                      otomatis tampil di kolase polaroid atas (jika upload ≥ 2 foto). Urutan 1, 3, 4
                      cocok untuk foto melebar (landscape), sedangkan urutan 2 &amp; 5+ cocok untuk
                      foto berdiri (portrait). Kosongkan galeri &amp; YouTube agar seksi Our Moments
                      tidak tampil.
                    </span>
                  </p>
                </div>
              )}

              {themeCfg.isWedding12 && (
                <div className="p-3 rounded-xl bg-white border border-emerald-200/80 flex items-center gap-3">
                  <div className="flex flex-col gap-1 w-20 shrink-0">
                    <div className="grid grid-cols-3 gap-1">
                      <div className="h-6 rounded bg-slate-900 text-white text-[7px] font-bold flex items-center justify-center">
                        1
                      </div>
                      <div className="h-6 rounded bg-slate-800 text-white text-[7px] font-bold flex items-center justify-center">
                        3
                      </div>
                      <div className="h-6 rounded bg-slate-700 text-white text-[7px] font-bold flex items-center justify-center">
                        5
                      </div>
                    </div>
                    <div className="text-[6.5px] italic text-slate-400 text-center leading-none">
                      Quote
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      <div className="h-5 rounded bg-slate-700 text-white text-[7px] font-bold flex items-center justify-center">
                        2
                      </div>
                      <div className="h-5 rounded bg-slate-600 text-white text-[7px] font-bold flex items-center justify-center">
                        4
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed flex items-start gap-1.5">
                    <Info className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                    <span>
                      <strong>Tips Galeri &amp; Slideshow Wedding 12:</strong> Unggah 3–10 foto
                      prewedding bernuansa seragam. <strong>5 foto pertama</strong> otomatis dipakai
                      sebagai <strong>background slideshow Ken Burns</strong> di seluruh halaman,
                      dan semua foto tampil bergantian di 2 baris galeri <em>Frames of Forever</em>.
                      Jika Galeri &amp; YouTube kosong, seksi Galeri tidak ditampilkan.
                    </span>
                  </p>
                </div>
              )}

              <div className="space-y-3 pt-1">
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  id="wedding-gallery-upload-input"
                  className="hidden"
                  disabled={uploadingKey === "gallery" || photos.gallery.length >= 10}
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      onGalleryUpload(e.target.files);
                    }
                    e.target.value = "";
                  }}
                />
                <label
                  htmlFor="wedding-gallery-upload-input"
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-colors ${
                    photos.gallery.length >= 10
                      ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                      : "bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                  }`}
                >
                  {uploadingKey === "gallery" ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  {uploadingKey === "gallery"
                    ? "Mengompres foto..."
                    : themeCfg.galleryButtonLabel}
                </label>

                {photos.gallery.length > 0 && (
                  <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2 pt-1">
                    {photos.gallery.map((img, idx) => (
                      <div
                        key={idx}
                        className="relative aspect-[3/4] rounded-xl overflow-hidden border border-slate-200 bg-slate-100"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img}
                          alt={`Galeri ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => onRemoveGalleryPhoto(idx)}
                          className="absolute top-1 right-1 w-5 h-5 bg-red-600 text-white rounded-full flex items-center justify-center cursor-pointer"
                          aria-label={`Hapus foto galeri ${idx + 1}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Non-Wedding Gallery */
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-slate-900">
                Galeri Foto (Bisa pilih banyak sekaligus)
              </span>
              <span className="text-[10px] font-extrabold text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                {photos.gallery.length} / 10 Foto
              </span>
            </div>

            <input
              type="file"
              accept="image/*"
              multiple
              id="general-gallery-upload-input"
              className="hidden"
              disabled={uploadingKey === "gallery" || photos.gallery.length >= 10}
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  onGalleryUpload(e.target.files);
                }
                e.target.value = "";
              }}
            />
            <label
              htmlFor="general-gallery-upload-input"
              className={`px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 border transition-colors ${
                photos.gallery.length >= 10
                  ? "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed"
                  : "bg-white border-slate-200 hover:bg-slate-100 text-slate-800 cursor-pointer"
              }`}
            >
              {uploadingKey === "gallery" ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              {uploadingKey === "gallery" ? "Mengompres..." : "Pilih Galeri Foto"}
            </label>

            {photos.gallery.length > 0 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2 pt-1">
                {photos.gallery.map((img, idx) => (
                  <div
                    key={idx}
                    className="relative aspect-[3/4] rounded-xl overflow-hidden border border-slate-200 bg-slate-100"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img}
                      alt={`Galeri ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => onRemoveGalleryPhoto(idx)}
                      className="absolute top-1 right-1 w-5 h-5 bg-red-600 text-white rounded-full flex items-center justify-center cursor-pointer"
                      aria-label={`Hapus foto galeri ${idx + 1}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
