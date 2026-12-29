"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import {
  Phone,
  AlertCircle,
  Music,
  ExternalLink,
  Play,
  Pause,
  Loader2,
  Trash2,
  Check,
  Info,
  Palette,
} from "lucide-react";
import {
  type FormTab,
  type FormulirData,
  type MusicCatalogEntry,
  THEMES_BY_TAB,
  getWeddingThemeConfig,
  resolvePlayableAudioUrl,
} from "./config";

const ZEN_ACCENT_PRESETS = [
  { name: "Zen Slate", hex: "#B1C4CD" },
  { name: "Champagne Gold", hex: "#D6C29F" },
  { name: "Mist Sage", hex: "#B8C9BA" },
  { name: "Dusty Rose", hex: "#D7B8B8" },
  { name: "Pearl Silver", hex: "#E2E8F0" },
];

interface Step1Props {
  activeTab: Exclude<FormTab, "Custom">;
  formData: FormulirData;
  errors: Record<string, string>;
  musicCatalog: MusicCatalogEntry[];
  hasSavedDraft: boolean;
  onInputChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => void;
  onUpdateFields?: (patch: Partial<FormulirData>) => void;
  onResetDraft: () => void;
  onNotify: (msg: string, type?: "success" | "error") => void;
  isResellerMode?: boolean;
  isStorefrontClientMode?: boolean;
  storefrontSlug?: string;
  lockedTheme?: string;
}

export default function Step1ContactTheme({
  activeTab,
  formData,
  errors,
  musicCatalog,
  hasSavedDraft,
  onInputChange,
  onUpdateFields,
  onResetDraft,
  onNotify,
  isResellerMode = false,
  isStorefrontClientMode = false,
  storefrontSlug,
  lockedTheme,
}: Step1Props) {
  const themeList = THEMES_BY_TAB[activeTab] || [];
  const selectedTemplate = themeList.find((t) => t.name === formData.theme) || themeList[0];
  const weddingCfg = activeTab === "Wedding" ? getWeddingThemeConfig(formData.theme) : null;

  const filteredMusic = musicCatalog.filter(
    (opt) =>
      opt.category.toLowerCase() === activeTab.toLowerCase() ||
      opt.category.toLowerCase() === "umum"
  );

  // Audio preview state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handlePlaying = () => setLoadingId(null);
    const handleEnded = () => {
      setPlayingId(null);
      setLoadingId(null);
    };
    const handleError = () => {
      setPlayingId(null);
      setLoadingId(null);
      onNotify("Gagal memutar pratinjau lagu ini. Silakan pilih atau coba lagu lain.", "error");
    };

    audio.addEventListener("playing", handlePlaying);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);
    return () => {
      audio.removeEventListener("playing", handlePlaying);
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);
      audio.pause();
    };
  }, [onNotify]);

  const togglePreviewSong = (e: React.MouseEvent, opt: MusicCatalogEntry) => {
    e.preventDefault();
    e.stopPropagation();
    const audio = audioRef.current;
    if (!audio) return;

    if (playingId === opt.id) {
      audio.pause();
      setPlayingId(null);
      setLoadingId(null);
      return;
    }

    const playable = resolvePlayableAudioUrl(opt.url);
    if (!playable) return;

    setPlayingId(opt.id);
    setLoadingId(opt.id);
    audio.src = playable;
    audio.play().catch(() => {
      setPlayingId(null);
      setLoadingId(null);
      onNotify("Gagal memutar pratinjau audio.", "error");
    });
  };

  const tabLabelLower =
    activeTab === "Khitan"
      ? "khitan"
      : activeTab === "Aqiqah"
      ? "aqiqah"
      : activeTab === "Wedding"
      ? "pernikahan"
      : "ulang tahun";

  return (
    <div className="space-y-6">
      <audio ref={audioRef} className="hidden" preload="none" />

      {/* Section Header */}
      <div className="flex items-start justify-between gap-3 border-b border-neutral-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EBEBFC] text-[#171717] flex items-center justify-center shrink-0">
            <Phone className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-medium text-[#171717] leading-tight">
              Kontak, Tema &amp; Musik ({activeTab})
            </h2>
            <p className="text-xs text-[#737373] mt-0.5">
              Lengkapi kontak konfirmasi lalu pilih tema dan lagu latar undangan.
            </p>
          </div>
        </div>

        {hasSavedDraft && (
          <button
            type="button"
            onClick={onResetDraft}
            className="px-3 py-1.5 rounded-lg border border-red-200 hover:bg-red-50 text-red-600 font-medium text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            title="Hapus isian draf saat ini"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Hapus Draf</span>
            <span className="sm:hidden">Reset</span>
          </button>
        )}
      </div>

      {/* Contact Info Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="whatsapp"
            className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5"
          >
            Nomor WhatsApp *
          </label>
          <input
            type="tel"
            id="whatsapp"
            name="whatsapp"
            placeholder="Contoh: 081234567890"
            value={formData.whatsapp}
            onChange={onInputChange}
            className={`w-full px-4 py-3 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 transition-all ${
              errors.whatsapp
                ? "border-rose-400 focus:ring-rose-200 focus:border-rose-500"
                : "border-slate-200 focus:ring-primary/20 focus:border-primary"
            }`}
          />
          <p className="text-[11px] text-slate-500 mt-1.5">
            {isResellerMode
              ? `Nomor WhatsApp klien untuk pengiriman link undangan ${tabLabelLower}.`
              : `Nomor WhatsApp aktif untuk konfirmasi pesanan undangan ${tabLabelLower}.`}
          </p>
          {errors.whatsapp && (
            <p className="text-xs text-rose-600 font-semibold mt-1 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.whatsapp}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="shopeeOrder"
            className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5"
          >
            {isStorefrontClientMode
              ? "Catatan / Request Khusus (Opsional)"
              : isResellerMode
              ? "Kode Order / Catatan Klien (Opsional)"
              : "No. Pesanan / Akun Shopee *"}
          </label>
          <input
            type="text"
            id="shopeeOrder"
            name="shopeeOrder"
            placeholder={
              isStorefrontClientMode
                ? "Contoh: Request warna atau catatan tambahan (opsional)"
                : isResellerMode
                ? "Contoh: INV-014 atau nama pemesan (opsional)"
                : "Contoh: 260612ABC123 atau @akunshopee"
            }
            value={formData.shopeeOrder}
            onChange={onInputChange}
            className={`w-full px-4 py-3 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 transition-all ${
              errors.shopeeOrder
                ? "border-rose-400 focus:ring-rose-200 focus:border-rose-500"
                : "border-slate-200 focus:ring-primary/20 focus:border-primary"
            }`}
          />
          <p className="text-[11px] text-slate-500 mt-1.5">
            {isStorefrontClientMode
              ? "Opsional: tulis catatan singkat untuk admin jika ada permintaan khusus."
              : isResellerMode
              ? "Opsional: catatan internal nomor invoice atau referensi order toko Anda."
              : "Isi nomor pesanan Shopee jika sudah checkout, atau nama akun Shopee/pemesan."}
          </p>
          {errors.shopeeOrder && (
            <p className="text-xs text-rose-600 font-semibold mt-1 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.shopeeOrder}
            </p>
          )}
        </div>
      </div>

      {/* Theme Selection + Live Preview Card */}
      <div className="space-y-3 pt-2 border-t border-slate-100">
        <div>
          <label
            htmlFor="theme"
            className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5"
          >
            {lockedTheme ? "Tema Undangan Terpilih" : "Pilih Tema Undangan *"}
          </label>
          {lockedTheme ? (
            <div className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50/80 text-slate-900 text-sm font-semibold flex items-center justify-between gap-2">
              <span>
                {lockedTheme === "Wedding 12"
                  ? "Wedding 12 — Velvet Mono Cinema"
                  : lockedTheme === "Wedding 11"
                  ? "Wedding 11 — Azure Mist Botanical Parallax"
                  : lockedTheme === "Wedding 10"
                  ? "Wedding 10 — Noir Horizon Video Parallax"
                  : `${lockedTheme} — Golden Bloom Scroll Motion`}
              </span>
              <span className="text-[11px] font-semibold text-slate-500 shrink-0">
                Tema terpilih
              </span>
            </div>
          ) : (
            <select
              id="theme"
              name="theme"
              value={formData.theme}
              onChange={onInputChange}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary cursor-pointer"
            >
              {themeList.map((tpl) => (
                <option key={tpl.id} value={tpl.name}>
                  {tpl.name}{" "}
                  {tpl.name === "Wedding 1"
                    ? "(Terpopuler)"
                    : tpl.name === "Wedding 9"
                    ? "(Baru • Scroll Motion)"
                    : tpl.name === "Wedding 10"
                    ? "(Baru • Video Parallax)"
                    : tpl.name === "Wedding 11"
                    ? "(Baru • Azure Mist Parallax)"
                    : tpl.name === "Wedding 12"
                    ? "(Baru • Velvet Mono Cinema)"
                    : ""}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Selected Theme Preview Card */}
        {selectedTemplate && (
          <div className="rounded-2xl border border-neutral-200/80 bg-[#FAFAFA] p-3.5 sm:p-4 flex flex-col sm:flex-row gap-4">
            {selectedTemplate.previewImage && (
              <div className="relative w-full sm:w-28 h-40 sm:h-36 rounded-xl overflow-hidden border border-neutral-200 bg-[#F5F5F5] shrink-0">
                <Image
                  src={selectedTemplate.previewImage}
                  alt={selectedTemplate.name}
                  fill
                  className="object-cover"
                  sizes="(max-width: 640px) 100vw, 120px"
                />
              </div>
            )}

            <div className="flex-1 min-w-0 flex flex-col justify-between gap-2.5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-sm font-medium text-[#171717]">{selectedTemplate.name}</h3>
                  {selectedTemplate.demoUrl && (
                    <a
                      href={
                        storefrontSlug
                          ? `/${encodeURIComponent(
                              selectedTemplate.demoUrl.replace(/^\/+/, "")
                            )}?ref=${encodeURIComponent(storefrontSlug)}`
                          : selectedTemplate.demoUrl
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1 rounded-lg bg-white border border-neutral-200 hover:border-[#171717] text-[#171717] text-xs font-medium inline-flex items-center gap-1 transition-colors"
                    >
                      Lihat Demo <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <p className="text-xs text-[#737373] leading-relaxed">
                  {selectedTemplate.description}
                </p>
              </div>

              {weddingCfg && (
                <div className="bg-white rounded-xl border border-neutral-200/80 p-3 space-y-1.5">
                  <p className="text-xs font-medium text-[#171717] flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5 text-[#171717] shrink-0" />
                    Isian langkah berikutnya otomatis menyesuaikan {formData.theme}:
                  </p>
                  <ul className="space-y-1">
                    {weddingCfg.featureSummary.map((line) => (
                      <li
                        key={line}
                        className="text-xs text-[#737373] flex items-start gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Warna Aksen Tema (Khusus Wedding 10) */}
        {weddingCfg?.hasAccentColor && (
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-slate-700" />
                <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                  Warna Aksen Tema (Opsional — Wedding 10)
                </span>
              </div>
              <span className="text-[11px] font-mono font-bold text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded-md uppercase">
                {formData.accentColor || "#B1C4CD"}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Warna aksen dipakai pada judul elegan, garis bingkai tombol, dan tombol utama di atas
              latar gelap video. Pilih preset atau warna kustom sesuai nuansa acara Anda.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {ZEN_ACCENT_PRESETS.map((preset) => {
                const active =
                  (formData.accentColor || "#B1C4CD").toLowerCase() === preset.hex.toLowerCase();
                return (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={() => {
                      if (onUpdateFields) {
                        onUpdateFields({ accentColor: preset.hex });
                      } else {
                        onInputChange({
                          target: { name: "accentColor", value: preset.hex },
                        } as React.ChangeEvent<HTMLInputElement>);
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer ${
                      active
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                      style={{ backgroundColor: preset.hex }}
                    />
                    {preset.name}
                  </button>
                );
              })}
              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border border-slate-200 bg-white text-[11px] font-bold text-slate-700 cursor-pointer hover:bg-slate-100">
                <input
                  type="color"
                  name="accentColor"
                  value={formData.accentColor || "#B1C4CD"}
                  onChange={onInputChange}
                  className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                  aria-label="Pilih warna aksen kustom"
                />
                Custom
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Music Selection with Live Preview */}
      <div className="space-y-2.5 pt-2 border-t border-slate-100">
        <div className="flex items-center justify-between gap-2">
          <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider">
            Pilih Musik Latar
          </label>
          <span className="text-[11px] text-slate-400 font-medium">
            Klik tombol putar untuk pratinjau
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {filteredMusic.map((opt) => {
            const isSelected = formData.music === opt.url;
            const isPlayingThis = playingId === opt.id;
            const isLoadingThis = loadingId === opt.id;

            return (
              <label
                key={opt.id}
                className={`flex items-center justify-between gap-2.5 p-3 rounded-xl border cursor-pointer transition-all ${
                  isSelected
                    ? "border-slate-900 bg-slate-900/5 ring-1 ring-slate-900/10"
                    : "border-slate-200/80 bg-white hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <input
                    type="radio"
                    name="music"
                    value={opt.url}
                    checked={isSelected}
                    onChange={onInputChange}
                    className="w-4 h-4 text-slate-900 focus:ring-slate-900/20 shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-slate-800 block truncate">
                      {opt.label}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => togglePreviewSong(e, opt)}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    isPlayingThis
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                  title={isPlayingThis ? "Jeda pratinjau" : "Putar pratinjau"}
                  aria-label={`Putar ${opt.label}`}
                >
                  {isLoadingThis ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : isPlayingThis ? (
                    <Pause className="w-3.5 h-3.5" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                </button>
              </label>
            );
          })}

          {/* No Music Option (Optional) */}
          <label
            className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer transition-all sm:col-span-2 ${
              formData.music === "none"
                ? "border-slate-900 bg-slate-900/5 ring-1 ring-slate-900/10"
                : "border-slate-200/80 bg-white hover:bg-slate-50"
            }`}
          >
            <input
              type="radio"
              name="music"
              value="none"
              checked={formData.music === "none"}
              onChange={onInputChange}
              className="w-4 h-4 text-slate-900 focus:ring-slate-900/20 shrink-0"
            />
            <Music className="w-4 h-4 text-slate-400 shrink-0" />
            <span className="text-xs font-bold text-slate-800">
              Tanpa Musik Latar (Hening — tombol musik tidak ditampilkan)
            </span>
          </label>

          {/* Custom Music Option */}
          <label
            className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer transition-all sm:col-span-2 ${
              formData.music === "Lainnya"
                ? "border-slate-900 bg-slate-900/5 ring-1 ring-slate-900/10"
                : "border-slate-200/80 bg-white hover:bg-slate-50"
            }`}
          >
            <input
              type="radio"
              name="music"
              value="Lainnya"
              checked={formData.music === "Lainnya"}
              onChange={onInputChange}
              className="w-4 h-4 text-slate-900 focus:ring-slate-900/20 shrink-0"
            />
            <Music className="w-4 h-4 text-slate-400 shrink-0" />
            <span className="text-xs font-bold text-slate-800">
              Musik Lainnya / Request Judul Lagu Sendiri
            </span>
          </label>
        </div>

        {formData.music === "Lainnya" && (
          <div className="pt-1 space-y-2">
            <input
              type="text"
              name="customMusic"
              placeholder={
                isResellerMode
                  ? "Tempel link Google Drive (publik) atau link file .mp3 langsung"
                  : "Contoh: Maher Zain - Baraka Allahu Lakuma (atau link YouTube)"
              }
              value={formData.customMusic}
              onChange={onInputChange}
              className={`w-full px-4 py-2.5 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 transition-all ${
                errors.customMusic
                  ? "border-rose-400 focus:ring-rose-200 focus:border-rose-500"
                  : "border-slate-200 focus:ring-primary/20 focus:border-primary"
              }`}
            />
            {errors.customMusic && (
              <p className="text-xs text-rose-600 font-semibold flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.customMusic}
              </p>
            )}
            {isResellerMode && (() => {
              const trimmed = (formData.customMusic || "").trim();
              const lower = trimmed.toLowerCase();
              const isUrl =
                lower.startsWith("http://") ||
                lower.startsWith("https://") ||
                lower.startsWith("/");
              const isUnplayable =
                trimmed.length > 0 &&
                (!isUrl ||
                  lower.includes("youtube.com") ||
                  lower.includes("youtu.be") ||
                  lower.includes("spotify.com") ||
                  lower.includes("tiktok.com"));

              return (
                <>
                  {isUnplayable && (
                    <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3 py-2 text-[11px] leading-relaxed text-amber-900">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      <span>
                        Teks judul atau link YouTube/Spotify tidak bisa diputar langsung di undangan. Ganti dengan link <strong>Google Drive (.mp3)</strong> agar lagu berbunyi.
                      </span>
                    </div>
                  )}
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-600 space-y-1.5">
                    <p className="font-bold text-slate-800 flex items-center gap-1.5">
                      <Info className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      Cara tempel link Google Drive:
                    </p>
                    <ol className="list-decimal list-inside space-y-0.5 text-slate-600">
                      <li>Unggah file <code className="px-1 py-0.5 rounded bg-white border border-slate-200 text-slate-700 font-mono text-[10px]">.mp3</code> lagu request ke Google Drive Anda.</li>
                      <li>Klik kanan file &rarr; <strong>Bagikan (Share)</strong> &rarr; ubah akses menjadi <strong>&ldquo;Siapa saja yang memiliki link (Pelihat)&rdquo;</strong>.</li>
                      <li>Klik <strong>Salin link</strong>, lalu tempel di kolom atas <em>(atau tempel link file .mp3 langsung)</em>.</li>
                    </ol>
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
}
