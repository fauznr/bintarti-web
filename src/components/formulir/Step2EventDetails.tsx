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
} from "lucide-react";
import {
  type FormTab,
  type FormulirData,
  type PhotoUploadsState,
  type SinglePhotoKey,
  getWeddingThemeConfig,
} from "./config";

interface Step2Props {
  activeTab: Exclude<FormTab, "Custom">;
  formData: FormulirData;
  errors: Record<string, string>;
  photos: PhotoUploadsState;
  uploadingKey: string | null;
  onInputChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => void;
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
  onCopyAkadToResepsi,
  onSinglePhotoUpload,
  onRemoveSinglePhoto,
}: Step2Props) {
  const isWedding = activeTab === "Wedding";
  const weddingCfg = isWedding ? getWeddingThemeConfig(formData.theme) : null;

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
                <input
                  type="time"
                  name="akadTime"
                  value={formData.akadTime}
                  onChange={onInputChange}
                  className={inputClass(errors.akadTime)}
                />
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
                placeholder="Contoh: Masjid Agung Jawa Barat, Jl. Asia Afrika No. 100, Bandung"
                value={formData.akadLocation}
                onChange={onInputChange}
                className={inputClass(errors.akadLocation)}
              />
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
            </div>
          </div>

          {/* Acara 2: Resepsi */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/60">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-slate-700" />
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                  Acara 2: Resepsi Pernikahan
                </h3>
              </div>

              {(formData.akadDate || formData.akadLocation) && (
                <button
                  type="button"
                  onClick={onCopyAkadToResepsi}
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Copy className="w-3 h-3" /> Samakan Tgl & Lokasi
                </button>
              )}
            </div>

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
                  <p className="text-xs text-rose-600 font-semibold mt-1">{errors.resepsiDate}</p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Waktu / Jam Resepsi *
                </label>
                <input
                  type="time"
                  name="resepsiTime"
                  value={formData.resepsiTime}
                  onChange={onInputChange}
                  className={inputClass(errors.resepsiTime)}
                />
                {errors.resepsiTime && (
                  <p className="text-xs text-rose-600 font-semibold mt-1">{errors.resepsiTime}</p>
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
                <p className="text-xs text-rose-600 font-semibold mt-1">{errors.resepsiLocation}</p>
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
          </div>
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
