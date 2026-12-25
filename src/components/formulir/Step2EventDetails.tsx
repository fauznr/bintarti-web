"use client";

import {
  Heart,
  Calendar,
  AlertCircle,
  Camera,
  User,
  MapPin,
  Copy,
  Loader2,
  X,
  Video,
  Quote,
  Palette,
  Plus,
  Info,
} from "lucide-react";
import {
  type FormTab,
  type FormulirData,
  type PhotoUploadsState,
  type SinglePhotoKey,
  type DresscodeItem,
  getWeddingThemeConfig,
} from "./config";

const OPENING_QUOTE_PRESETS = [
  {
    label: "QS. Ar-Rum: 21",
    quote:
      '"Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup dari jenismu sendiri, supaya kamu merasa tenteram kepadanya, dan dijadikan-Nya di antaramu rasa kasih dan sayang."',
    source: "QS. Ar-Rum: 21",
  },
  {
    label: "Matius 19:6",
    quote:
      '"Demikianlah mereka bukan lagi dua, melainkan satu. Karena itu, apa yang telah dipersatukan Allah, tidak boleh diceraikan manusia."',
    source: "Matius 19:6",
  },
  {
    label: "Romantis Umum",
    quote:
      '"Dua jiwa dengan satu tujuan, melangkah bersama merajut cerita baru dalam cinta dan kebahagiaan selamanya."',
    source: "Our Forever",
  },
];

const CLOSING_QUOTE_PRESETS = [
  {
    label: "Dr. Seuss",
    quote:
      '"You know you\'re in love when you can\'t fall asleep because reality is finally better than your dreams."',
    source: "Dr. Seuss",
  },
  {
    label: "Doa Pengantin",
    quote:
      '"Semoga Allah memberkahi kalian berdua dalam suka maupun duka, dan mengumpulkan kalian berdua dalam kebaikan."',
    source: "Doa Pernikahan",
  },
];

const DRESSCODE_PRESETS: { label: string; items: DresscodeItem[] }[] = [
  {
    label: "Warm Earth & White",
    items: [
      { name: "Warm Taupe", hex: "#AD9078" },
      { name: "Ivory White", hex: "#FFFFFF" },
    ],
  },
  {
    label: "Sage & Cream",
    items: [
      { name: "Sage Green", hex: "#8FA38A" },
      { name: "Soft Cream", hex: "#F5EFE6" },
    ],
  },
  {
    label: "Monochrome",
    items: [
      { name: "Black", hex: "#171717" },
      { name: "White", hex: "#FFFFFF" },
    ],
  },
  {
    label: "Dusty Rose & Ivory",
    items: [
      { name: "Dusty Rose", hex: "#C89D9C" },
      { name: "Ivory", hex: "#FAF7F2" },
    ],
  },
];

interface Step2Props {
  activeTab: Exclude<FormTab, "Custom">;
  formData: FormulirData;
  errors: Record<string, string>;
  photos: PhotoUploadsState;
  uploadingKey: string | null;
  onInputChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => void;
  onUpdateFields?: (patch: Partial<FormulirData>) => void;
  onCopyAkadToResepsi: () => void;
  onSinglePhotoUpload: (key: SinglePhotoKey, file: File) => void;
  onRemoveSinglePhoto: (key: SinglePhotoKey) => void;
}

export default function Step2EventDetails({
  activeTab,
  formData,
  errors,
  photos,
  uploadingKey,
  onInputChange,
  onUpdateFields,
  onCopyAkadToResepsi,
  onSinglePhotoUpload,
  onRemoveSinglePhoto,
}: Step2Props) {
  const isWedding = activeTab === "Wedding";
  const weddingCfg = isWedding ? getWeddingThemeConfig(formData.theme) : null;
  const isWedding9 = Boolean(weddingCfg?.isWedding9);
  const hasResepsi = !isWedding9 || formData.hasResepsi !== false;

  const patchFields = (patch: Partial<FormulirData>) => {
    if (onUpdateFields) {
      onUpdateFields(patch);
      return;
    }
    Object.entries(patch).forEach(([k, v]) => {
      if (typeof v === "string") {
        onInputChange({
          target: { name: k, value: v },
        } as React.ChangeEvent<HTMLInputElement>);
      }
    });
  };

  const inputClass = (hasError?: string) =>
    `w-full px-3.5 py-2.5 rounded-xl border text-sm bg-white focus:outline-none focus:ring-2 transition-all ${
      hasError
        ? "border-rose-400 focus:ring-rose-200 focus:border-rose-500"
        : "border-slate-200 focus:ring-primary/20 focus:border-primary"
    }`;

  const dateLabelNonWedding =
    activeTab === "Khitan"
      ? "Tanggal Acara Khitan *"
      : activeTab === "Aqiqah"
      ? "Tanggal Acara Aqiqah *"
      : "Tanggal Acara Ulang Tahun *";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
        <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
          {isWedding ? <Heart className="w-4 h-4" /> : <Calendar className="w-4 h-4" />}
        </div>
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 leading-tight">
            {isWedding ? "Data Mempelai & Jadwal Acara" : `Data Utama Acara ${activeTab}`}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isWedding
              ? `Lengkapi biodata kedua mempelai serta waktu dan lokasi ${weddingCfg?.ceremonyShort} & Resepsi.`
              : `Isi data anak, orang tua, serta jadwal dan lokasi acara ${activeTab}.`}
          </p>
        </div>
      </div>

      {isWedding && weddingCfg ? (
        <div className="space-y-5">
          {/* Wedding 9 Customer Quick Guide Banner */}
          {isWedding9 && (
            <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-1.5">
              <p className="text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
                <Info className="w-4 h-4 text-amber-300 shrink-0" />
                Panduan Pengisian Wedding 9 (Sunny Meadow)
              </p>
              <p className="text-[11.5px] text-slate-200 leading-relaxed">
                Kolom bertanda <strong>(*)</strong> wajib diisi. Semua bagian{" "}
                <strong>Opsional</strong> (Instagram, Link Maps, Resepsi, Live Streaming, Ayat
                Pembuka, Dresscode, Kutipan Penutup) <strong>otomatis tidak akan muncul</strong>{" "}
                di undangan apabila Anda biarkan kosong — jadi undangan tetap bersih & rapi.
              </p>
            </div>
          )}

          {/* Groom & Bride 2-Column on Desktop */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Mempelai Pria */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-3.5">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-200/60">
                <User className="w-4 h-4 text-slate-700" />
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                  Data Mempelai Pria
                </h3>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Nama Lengkap Pria *
                </label>
                <input
                  type="text"
                  name="groomName"
                  placeholder="Contoh: Muhammad Irfan Pratama, S.Kom"
                  value={formData.groomName}
                  onChange={onInputChange}
                  className={inputClass(errors.groomName)}
                />
                {errors.groomName && (
                  <p className="text-xs text-rose-600 font-semibold mt-1">{errors.groomName}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Nama Panggilan *
                  </label>
                  <input
                    type="text"
                    name="groomNickname"
                    placeholder="Contoh: Irfan"
                    value={formData.groomNickname}
                    onChange={onInputChange}
                    className={inputClass(errors.groomNickname)}
                  />
                  {errors.groomNickname && (
                    <p className="text-xs text-rose-600 font-semibold mt-1">
                      {errors.groomNickname}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Instagram (Opsional)
                  </label>
                  <input
                    type="text"
                    name="groomInstagram"
                    placeholder="@username"
                    value={formData.groomInstagram}
                    onChange={onInputChange}
                    className={inputClass()}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Nama Kedua Orang Tua Pria *
                </label>
                <input
                  type="text"
                  name="groomParents"
                  placeholder="Contoh: Putra dari Bpk. H. Ahmad & Ibu Hj. Suminah"
                  value={formData.groomParents}
                  onChange={onInputChange}
                  className={inputClass(errors.groomParents)}
                />
                {errors.groomParents && (
                  <p className="text-xs text-rose-600 font-semibold mt-1">{errors.groomParents}</p>
                )}
              </div>
            </div>

            {/* Mempelai Wanita */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-3.5">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-200/60">
                <User className="w-4 h-4 text-rose-600" />
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                  Data Mempelai Wanita
                </h3>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Nama Lengkap Wanita *
                </label>
                <input
                  type="text"
                  name="brideName"
                  placeholder="Contoh: Annisa Rahmawati, S.Ked"
                  value={formData.brideName}
                  onChange={onInputChange}
                  className={inputClass(errors.brideName)}
                />
                {errors.brideName && (
                  <p className="text-xs text-rose-600 font-semibold mt-1">{errors.brideName}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Nama Panggilan *
                  </label>
                  <input
                    type="text"
                    name="brideNickname"
                    placeholder="Contoh: Annisa"
                    value={formData.brideNickname}
                    onChange={onInputChange}
                    className={inputClass(errors.brideNickname)}
                  />
                  {errors.brideNickname && (
                    <p className="text-xs text-rose-600 font-semibold mt-1">
                      {errors.brideNickname}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Instagram (Opsional)
                  </label>
                  <input
                    type="text"
                    name="brideInstagram"
                    placeholder="@username"
                    value={formData.brideInstagram}
                    onChange={onInputChange}
                    className={inputClass()}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Nama Kedua Orang Tua Wanita *
                </label>
                <input
                  type="text"
                  name="brideParents"
                  placeholder="Contoh: Putri dari Bpk. Ir. H. Bambang & Ibu Hj. Yuli"
                  value={formData.brideParents}
                  onChange={onInputChange}
                  className={inputClass(errors.brideParents)}
                />
                {errors.brideParents && (
                  <p className="text-xs text-rose-600 font-semibold mt-1">{errors.brideParents}</p>
                )}
              </div>
            </div>
          </div>

          {/* Acara 1: Akad / Pemberkatan */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-3.5">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-200/60">
              <Calendar className="w-4 h-4 text-slate-700" />
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                Acara 1: {weddingCfg.ceremonyHeading}
              </h3>
            </div>

            {isWedding9 && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Judul Acara 1 (Opsional — Default: Akad Nikah)
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {["Akad Nikah", "Pemberkatan", "Holy Matrimony"].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => patchFields({ akadTitle: preset })}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                        (formData.akadTitle || "Akad Nikah") === preset
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  name="akadTitle"
                  placeholder="Contoh: Akad Nikah / Pemberkatan"
                  value={formData.akadTitle}
                  onChange={onInputChange}
                  className={inputClass()}
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Tanggal {weddingCfg.ceremonyShort} *
                </label>
                <input
                  type="date"
                  name="akadDate"
                  value={formData.akadDate}
                  onChange={onInputChange}
                  className={inputClass(errors.akadDate)}
                />
                {errors.akadDate && (
                  <p className="text-xs text-rose-600 font-semibold mt-1">{errors.akadDate}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Waktu / Jam {weddingCfg.ceremonyShort} *
                </label>
                {isWedding9 ? (
                  <input
                    type="text"
                    name="akadTime"
                    placeholder="Contoh: 09.00 - 11.00 WIB"
                    value={formData.akadTime}
                    onChange={onInputChange}
                    className={inputClass(errors.akadTime)}
                  />
                ) : (
                  <input
                    type="time"
                    name="akadTime"
                    value={formData.akadTime}
                    onChange={onInputChange}
                    className={inputClass(errors.akadTime)}
                  />
                )}
                {errors.akadTime && (
                  <p className="text-xs text-rose-600 font-semibold mt-1">{errors.akadTime}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                Tempat / Alamat {weddingCfg.ceremonyShort} *
              </label>
              <textarea
                name="akadLocation"
                rows={2}
                placeholder={
                  isWedding9
                    ? "Baris 1: Nama Gedung/Masjid/Gereja\nBaris 2: Alamat lengkap (Contoh: Plaza Rafaela Garden\nJl. Suryalaya Indah No. 28, Bandung)"
                    : "Contoh: Masjid Agung Jawa Barat, Jl. Asia Afrika No. 100, Bandung"
                }
                value={formData.akadLocation}
                onChange={onInputChange}
                className={inputClass(errors.akadLocation)}
              />
              {isWedding9 && (
                <p className="text-[11px] text-slate-500 mt-1">
                  Tips: Tulis nama tempat di baris pertama dan alamat lengkap di baris kedua agar
                  tampil rapi bertingkat di undangan.
                </p>
              )}
              {errors.akadLocation && (
                <p className="text-xs text-rose-600 font-semibold mt-1">{errors.akadLocation}</p>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                Link Google Maps {weddingCfg.ceremonyShort} (Opsional)
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="url"
                  name="akadGmaps"
                  placeholder="https://maps.app.goo.gl/..."
                  value={formData.akadGmaps}
                  onChange={onInputChange}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
              {isWedding9 && (
                <p className="text-[11px] text-slate-500 mt-1">
                  Kosongkan jika tidak ingin menampilkan tombol Google Maps untuk acara ini.
                </p>
              )}
            </div>
          </div>

          {/* Acara 2: Resepsi */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/60">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-slate-700" />
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                  Acara 2: Resepsi Pernikahan {isWedding9 ? "(Opsional)" : ""}
                </h3>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {isWedding9 && (
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 bg-white border border-slate-200 px-2.5 py-1 rounded-lg cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasResepsi}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        patchFields(
                          checked
                            ? { hasResepsi: true }
                            : {
                                hasResepsi: false,
                                resepsiDate: "",
                                resepsiTime: "",
                                resepsiLocation: "",
                                resepsiGmaps: "",
                              }
                        );
                      }}
                      className="w-3.5 h-3.5 rounded text-slate-900"
                    />
                    Tampilkan Resepsi
                  </label>
                )}

                {hasResepsi && (formData.akadDate || formData.akadLocation) && (
                  <button
                    type="button"
                    onClick={onCopyAkadToResepsi}
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Copy className="w-3 h-3" /> Samakan Tgl & Lokasi
                  </button>
                )}
              </div>
            </div>

            {!hasResepsi ? (
              <p className="text-xs text-slate-500">
                Bagian <strong>Resepsi</strong> dinonaktifkan dan tidak akan tampil di undangan.
              </p>
            ) : (
              <>
                {isWedding9 && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Judul Acara 2 (Opsional — Default: Resepsi)
                    </label>
                    <input
                      type="text"
                      name="resepsiTitle"
                      placeholder="Contoh: Resepsi / Wedding Reception"
                      value={formData.resepsiTitle}
                      onChange={onInputChange}
                      className={inputClass()}
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Tanggal Resepsi *
                    </label>
                    <input
                      type="date"
                      name="resepsiDate"
                      value={formData.resepsiDate}
                      onChange={onInputChange}
                      className={inputClass(errors.resepsiDate)}
                    />
                    {errors.resepsiDate && (
                      <p className="text-xs text-rose-600 font-semibold mt-1">
                        {errors.resepsiDate}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Waktu / Jam Resepsi *
                    </label>
                    {isWedding9 ? (
                      <input
                        type="text"
                        name="resepsiTime"
                        placeholder="Contoh: 11.00 - 14.00 WIB"
                        value={formData.resepsiTime}
                        onChange={onInputChange}
                        className={inputClass(errors.resepsiTime)}
                      />
                    ) : (
                      <input
                        type="time"
                        name="resepsiTime"
                        value={formData.resepsiTime}
                        onChange={onInputChange}
                        className={inputClass(errors.resepsiTime)}
                      />
                    )}
                    {errors.resepsiTime && (
                      <p className="text-xs text-rose-600 font-semibold mt-1">
                        {errors.resepsiTime}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Tempat / Alamat Resepsi *
                  </label>
                  <textarea
                    name="resepsiLocation"
                    rows={2}
                    placeholder="Contoh: Grand Ballroom Hotel Savoy Homann, Jl. Asia Afrika No. 112, Bandung"
                    value={formData.resepsiLocation}
                    onChange={onInputChange}
                    className={inputClass(errors.resepsiLocation)}
                  />
                  {errors.resepsiLocation && (
                    <p className="text-xs text-rose-600 font-semibold mt-1">
                      {errors.resepsiLocation}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Link Google Maps Resepsi (Opsional)
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      name="resepsiGmaps"
                      placeholder="https://maps.app.goo.gl/..."
                      value={formData.resepsiGmaps}
                      onChange={onInputChange}
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                  </div>
                </div>
              </>
            )}
          </div>

          {/* WEDDING 9 OPTIONAL SCENES: LIVE STREAMING, QUOTES, DRESSCODE */}
          {isWedding9 && (
            <div className="space-y-4">
              {/* Live Streaming (Opsional) */}
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Video className="w-4 h-4 text-slate-700" />
                    <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                      Live Streaming Acara (Opsional)
                    </h3>
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                    Kosong = Tidak Tampil
                  </span>
                </div>
                <input
                  type="url"
                  name="liveStreamingUrl"
                  placeholder="Contoh: https://youtube.com/live/... atau https://instagram.com/..."
                  value={formData.liveStreamingUrl}
                  onChange={onInputChange}
                  className={inputClass()}
                />
                <p className="text-[11px] text-slate-500">
                  Jika kosong, teks & tombol Live Streaming tidak akan muncul di slide Jadwal Acara.
                </p>
              </div>

              {/* Ayat / Kutipan Pembuka (Slide 1 - Opsional) */}
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Quote className="w-4 h-4 text-slate-700" />
                    <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                      Ayat / Kutipan Pembuka (Slide 1 — Opsional)
                    </h3>
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                    Kosong = Tidak Tampil
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {OPENING_QUOTE_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        patchFields({
                          openingQuote: preset.quote,
                          openingQuoteSource: preset.source,
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-900 hover:text-white text-slate-700 text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      Pakai {preset.label}
                    </button>
                  ))}
                  {(formData.openingQuote || formData.openingQuoteSource) && (
                    <button
                      type="button"
                      onClick={() =>
                        patchFields({ openingQuote: "", openingQuoteSource: "" })
                      }
                      className="px-2.5 py-1 rounded-lg bg-red-50 border border-red-200 text-red-600 text-[11px] font-bold cursor-pointer"
                    >
                      Kosongkan
                    </button>
                  )}
                </div>

                <textarea
                  name="openingQuote"
                  rows={2}
                  placeholder="Isi ayat suci atau kutipan pembuka (kosongkan jika tidak ingin menampilkan teks di slide pembuka)..."
                  value={formData.openingQuote}
                  onChange={onInputChange}
                  className={inputClass()}
                />
                <input
                  type="text"
                  name="openingQuoteSource"
                  placeholder="Sumber ayat / penulis (Contoh: QS. Ar-Rum: 21 atau Matius 19:6)"
                  value={formData.openingQuoteSource}
                  onChange={onInputChange}
                  className={inputClass()}
                />
              </div>

              {/* Dresscode (Slide Dresscode - Opsional) */}
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Palette className="w-4 h-4 text-slate-700" />
                    <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                      Panduan Busana / Dresscode (Opsional)
                    </h3>
                  </div>

                  <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 bg-white border border-slate-200 px-2.5 py-1 rounded-lg cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(formData.enableDresscode)}
                      onChange={(e) => patchFields({ enableDresscode: e.target.checked })}
                      className="w-3.5 h-3.5 rounded text-slate-900"
                    />
                    Tampilkan Slide Dresscode
                  </label>
                </div>

                {!formData.enableDresscode ? (
                  <p className="text-xs text-slate-500">
                    Nonaktif — slide <strong>Dresscode</strong> otomatis dilewati dan tidak tampil
                    di undangan.
                  </p>
                ) : (
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-1.5">
                      {DRESSCODE_PRESETS.map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => patchFields({ dresscodes: p.items })}
                          className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-900 hover:text-white text-slate-700 text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-2">
                      {(formData.dresscodes || []).map((dc, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="color"
                            value={dc.hex || "#AD9078"}
                            onChange={(e) => {
                              const next = [...formData.dresscodes];
                              next[idx] = { ...next[idx], hex: e.target.value };
                              patchFields({ dresscodes: next });
                            }}
                            className="w-10 h-10 rounded-xl border border-slate-200 bg-white p-1 cursor-pointer shrink-0"
                            aria-label={`Warna dresscode ${idx + 1}`}
                          />
                          <input
                            type="text"
                            placeholder="Nama warna (Contoh: Warm Taupe / Ivory White)"
                            value={dc.name}
                            onChange={(e) => {
                              const next = [...formData.dresscodes];
                              next[idx] = { ...next[idx], name: e.target.value };
                              patchFields({ dresscodes: next });
                            }}
                            className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                          />
                          {formData.dresscodes.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                patchFields({
                                  dresscodes: formData.dresscodes.filter((_, i) => i !== idx),
                                })
                              }
                              className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl cursor-pointer"
                              aria-label="Hapus warna"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}

                      {(formData.dresscodes || []).length < 4 && (
                        <button
                          type="button"
                          onClick={() =>
                            patchFields({
                              dresscodes: [
                                ...(formData.dresscodes || []),
                                { name: "Cream", hex: "#EFE7DC" },
                              ],
                            })
                          }
                          className="text-[11px] font-bold text-slate-700 hover:bg-slate-100 py-1.5 px-3 rounded-lg border border-slate-200 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Tambah Warna
                        </button>
                      )}
                    </div>

                    <input
                      type="text"
                      name="dresscodeNote"
                      placeholder="Catatan dresscode (Opsional, contoh: Mohon mengenakan busana nuansa hangat/putih)"
                      value={formData.dresscodeNote}
                      onChange={onInputChange}
                      className={inputClass()}
                    />
                  </div>
                )}
              </div>

              {/* Kutipan Penutup (Slide Quote 2 - Opsional) */}
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Quote className="w-4 h-4 text-slate-700" />
                    <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                      Kutipan Penutup (Slide Quote — Opsional)
                    </h3>
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                    Kosong = Slide Dilewati
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {CLOSING_QUOTE_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        patchFields({
                          closingQuote: preset.quote,
                          closingQuoteSource: preset.source,
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-900 hover:text-white text-slate-700 text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      Pakai {preset.label}
                    </button>
                  ))}
                  {(formData.closingQuote || formData.closingQuoteSource) && (
                    <button
                      type="button"
                      onClick={() =>
                        patchFields({ closingQuote: "", closingQuoteSource: "" })
                      }
                      className="px-2.5 py-1 rounded-lg bg-red-50 border border-red-200 text-red-600 text-[11px] font-bold cursor-pointer"
                    >
                      Kosongkan
                    </button>
                  )}
                </div>

                <textarea
                  name="closingQuote"
                  rows={2}
                  placeholder="Kosongkan jika tidak ingin menampilkan slide kutipan kedua sebelum countdown..."
                  value={formData.closingQuote}
                  onChange={onInputChange}
                  className={inputClass()}
                />
                <input
                  type="text"
                  name="closingQuoteSource"
                  placeholder="Penulis / sumber kutipan (Opsional)"
                  value={formData.closingQuoteSource}
                  onChange={onInputChange}
                  className={inputClass()}
                />
              </div>
            </div>
          )}
        </div>
      ) : (
        /* KHITAN / AQIQAH / BIRTHDAY */
        <div className="space-y-4">
          {activeTab === "Birthday" && (
            <div>
              <label
                htmlFor="birthdayAge"
                className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5"
              >
                Ulang Tahun Ke? *
              </label>
              <input
                type="text"
                id="birthdayAge"
                name="birthdayAge"
                placeholder="Contoh: Kesatu (1) atau Ke-5"
                value={formData.birthdayAge}
                onChange={onInputChange}
                className={inputClass(errors.birthdayAge)}
              />
              {errors.birthdayAge && (
                <p className="text-xs text-rose-600 font-semibold mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.birthdayAge}
                </p>
              )}
            </div>
          )}

          {/* Profile Photo Upload */}
          <div className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
                Foto Profil Anak (Opsional)
              </label>
              <span className="text-[11px] text-slate-400 font-medium">Intro & Penutup</span>
            </div>

            <div className="flex items-center gap-3.5">
              <input
                type="file"
                accept="image/*"
                id="profile-upload-input"
                className="hidden"
                disabled={uploadingKey === "profile"}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onSinglePhotoUpload("profile", f);
                  e.target.value = "";
                }}
              />
              <label
                htmlFor="profile-upload-input"
                className="px-4 py-2.5 bg-white hover:bg-slate-100 text-slate-800 rounded-xl text-xs font-bold border border-slate-200 cursor-pointer transition-colors inline-flex items-center gap-2"
              >
                {uploadingKey === "profile" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Camera className="w-4 h-4" />
                )}
                {uploadingKey === "profile" ? "Mengompres..." : "Pilih Foto Profil"}
              </label>

              {photos.profile && (
                <div className="relative w-12 h-14 rounded-xl overflow-hidden border border-slate-200 shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photos.profile}
                    alt="Pratinjau profil"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => onRemoveSinglePhoto("profile")}
                    className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-600 text-white rounded-full flex items-center justify-center cursor-pointer"
                    aria-label="Hapus foto profil"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              )}
            </div>
            <p className="text-[11px] text-slate-500">
              Ditampilkan di halaman awal dan bagian penutup undangan.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="fullName"
                className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5"
              >
                Nama Lengkap Anak *
              </label>
              <input
                type="text"
                id="fullName"
                name="fullName"
                placeholder="Contoh: Saka Mahendra"
                value={formData.fullName}
                onChange={onInputChange}
                className={inputClass(errors.fullName)}
              />
              {errors.fullName && (
                <p className="text-xs text-rose-600 font-semibold mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.fullName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="nickname"
                className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5"
              >
                Nama Panggilan *
              </label>
              <input
                type="text"
                id="nickname"
                name="nickname"
                placeholder="Contoh: Saka"
                value={formData.nickname}
                onChange={onInputChange}
                className={inputClass(errors.nickname)}
              />
              {errors.nickname && (
                <p className="text-xs text-rose-600 font-semibold mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.nickname}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="parentsName"
              className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5"
            >
              Nama Kedua Orang Tua *
            </label>
            <input
              type="text"
              id="parentsName"
              name="parentsName"
              placeholder="Contoh: Bapak Rahmat, S.Kom & Ibu Sinta"
              value={formData.parentsName}
              onChange={onInputChange}
              className={inputClass(errors.parentsName)}
            />
            {errors.parentsName && (
              <p className="text-xs text-rose-600 font-semibold mt-1 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.parentsName}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="childOrder"
              className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5"
            >
              Anak ke- (Opsional)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                name="childGender"
                value={formData.childGender}
                onChange={onInputChange}
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              >
                <option value="Putra">Putra</option>
                <option value="Putri">Putri</option>
              </select>
              <input
                type="text"
                id="childOrder"
                name="childOrder"
                placeholder="Contoh: Pertama (1) atau Kedua dari tiga bersaudara"
                value={formData.childOrder}
                onChange={onInputChange}
                className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="eventDate"
                className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5"
              >
                {dateLabelNonWedding}
              </label>
              <input
                type="date"
                id="eventDate"
                name="eventDate"
                value={formData.eventDate}
                onChange={onInputChange}
                className={inputClass(errors.eventDate)}
              />
              {errors.eventDate && (
                <p className="text-xs text-rose-600 font-semibold mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.eventDate}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="eventTime"
                className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5"
              >
                Waktu Acara *
              </label>
              <input
                type="time"
                id="eventTime"
                name="eventTime"
                value={formData.eventTime}
                onChange={onInputChange}
                className={inputClass(errors.eventTime)}
              />
              {errors.eventTime && (
                <p className="text-xs text-rose-600 font-semibold mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.eventTime}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="eventLocation"
              className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5"
            >
              Tempat / Alamat Acara *
            </label>
            <textarea
              id="eventLocation"
              name="eventLocation"
              rows={3}
              placeholder={
                activeTab === "Khitan"
                  ? "Contoh: Aula Serbaguna Masjid Raya Al-Hikmah, Jl. Soekarno-Hatta No. 123"
                  : "Contoh: Jl. Sersan Bajuri No. 99, Bandung"
              }
              value={formData.eventLocation}
              onChange={onInputChange}
              className={inputClass(errors.eventLocation)}
            />
            {errors.eventLocation && (
              <p className="text-xs text-rose-600 font-semibold mt-1 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" /> {errors.eventLocation}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
