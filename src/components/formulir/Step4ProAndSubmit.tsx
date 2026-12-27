"use client";

import { Turnstile } from "@marsidev/react-turnstile";
import { Gift, CreditCard, ShieldCheck, CheckCircle2, QrCode } from "lucide-react";
import {
  type FormTab,
  type FormulirData,
  type PhotoUploadsState,
  countUploadedPhotos,
  getWeddingThemeConfig,
} from "./config";

interface Step4Props {
  activeTab: Exclude<FormTab, "Custom">;
  formData: FormulirData;
  photos: PhotoUploadsState;
  turnstileToken: string;
  onInputChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => void;
  onBankAccountChange: (
    index: number,
    field: "bankName" | "accountNumber" | "recipientName",
    value: string
  ) => void;
  onTurnstileSuccess: (token: string) => void;
  isResellerMode?: boolean;
  isStorefrontClientMode?: boolean;
  requireTurnstile?: boolean;
  isPro?: boolean;
  onTogglePro?: (val: boolean) => void;
  priceInfo?: { regular: number; pro: number };
}

function formatIdr(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function Step4ProAndSubmit({
  activeTab,
  formData,
  photos,
  turnstileToken,
  onInputChange,
  onBankAccountChange,
  onTurnstileSuccess,
  isResellerMode = false,
  isStorefrontClientMode = false,
  requireTurnstile = true,
  isPro = false,
  onTogglePro,
  priceInfo,
}: Step4Props) {
  const showPackageSelector = (isResellerMode || isStorefrontClientMode) && Boolean(onTogglePro) && Boolean(priceInfo);
  const showTurnstile = !isResellerMode && requireTurnstile;
  const isWedding = activeTab === "Wedding";
  const weddingCfg = isWedding ? getWeddingThemeConfig(formData.theme) : null;
  const totalPhotos = countUploadedPhotos(activeTab, photos);

  const summaryName = isWedding
    ? `${formData.groomNickname || formData.groomName || "-"} & ${
        formData.brideNickname || formData.brideName || "-"
      }`
    : formData.fullName || "-";

  const summaryDate = isWedding
    ? formData.akadDate || formData.resepsiDate || "-"
    : formData.eventDate || "-";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
        <div className="w-10 h-10 rounded-xl bg-[#EEECFF] text-[#6F65E8] flex items-center justify-center shrink-0">
          <Gift className="w-4 h-4" />
        </div>
        <div>
          <h2 className="text-base sm:text-lg font-medium text-[#1F2937] leading-tight">
            Amplop Digital &amp; Konfirmasi Kirim
          </h2>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Isi rekening amplop digital (opsional), periksa ringkasan, lalu kirim pesanan.
          </p>
        </div>
      </div>

      {/* Digital Envelope Bank Accounts */}
      <div className="space-y-3.5">
        <div>
          <label className="block text-xs font-extrabold text-slate-800 uppercase tracking-wider">
            No. Rekening / E-Wallet Amplop Digital (Opsional, Maks. 2)
          </label>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Biarkan kosong jika tidak ingin menampilkan fitur amplop digital pada undangan.
          </p>
        </div>

        <div className="space-y-3">
          {formData.bankAccounts.map((acc, index) => (
            <div
              key={index}
              className="bg-slate-50/80 p-4 rounded-2xl border border-slate-200/80 space-y-3"
            >
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-slate-700 uppercase tracking-wider">
                <CreditCard className="w-3.5 h-3.5 text-slate-500" />
                Rekening Penerima {index + 1}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    Nama Bank / E-Wallet
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: BCA, Mandiri, OVO"
                    value={acc.bankName}
                    onChange={(e) => onBankAccountChange(index, "bankName", e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    No. Rekening / No. HP
                  </label>
                  <input
                    type="text"
                    placeholder="Nomor rekening atau e-wallet"
                    value={acc.accountNumber}
                    onChange={(e) => onBankAccountChange(index, "accountNumber", e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                    Atas Nama
                  </label>
                  <input
                    type="text"
                    placeholder="Nama pemilik rekening"
                    value={acc.recipientName}
                    onChange={(e) => onBankAccountChange(index, "recipientName", e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Gift Address — Shown for Non-Wedding and Wedding themes with Send Gift (Wedding 6 & Wedding 9) */}
      {(!isWedding || weddingCfg?.hasGiftAddress) && (
        <div>
          <label
            htmlFor="giftAddress"
            className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5"
          >
            Alamat Penerima Kado (Opsional)
          </label>
          <textarea
            id="giftAddress"
            name="giftAddress"
            rows={3}
            placeholder="Contoh: Bapak Rahmat / Ibu Sinta - Jl. Sersan Bajuri No. 99, RT 002 RW 003, Bandung"
            value={formData.giftAddress}
            onChange={onInputChange}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
          <p className="text-[11px] text-slate-500 mt-1">
            {weddingCfg?.isWedding9 ||
            weddingCfg?.isWedding10 ||
            weddingCfg?.isWedding11 ||
            weddingCfg?.isWedding12
              ? "Kosongkan jika tidak mencantumkan alamat kado fisik. Jika Rekening & Alamat Kado sama-sama kosong, seksi Wedding Gift tidak akan tampil di undangan."
              : "Abaikan jika tidak ingin mencantumkan alamat pengiriman kado fisik."}
          </p>
        </div>
      )}

      {/* Package Selector (Reguler vs PRO) for Reseller Portal & Storefront Client Order */}
      {showPackageSelector && onTogglePro && priceInfo && (
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-extrabold text-slate-800 uppercase tracking-wider">
              {isStorefrontClientMode
                ? "Pilih Paket Undangan"
                : "Pilih Paket Undangan (Rekap Bulanan)"}
            </label>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {isStorefrontClientMode
                ? "Pilih paket yang sesuai dengan kebutuhan acara Anda."
                : "Undangan langsung berstatus Aktif (Selesai) begitu dibuat dan dicatat ke rekap bulanan."}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onTogglePro(false)}
              className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                !isPro
                  ? "border-slate-900 bg-slate-50 shadow-xs"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-slate-900 uppercase">Paket Reguler</span>
                <span className="text-sm font-black text-slate-900">
                  {formatIdr(priceInfo.regular)}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                Tema lengkap, musik, galeri foto, RSVP & buku tamu, amplop digital, serta panel
                kelola tamu.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onTogglePro(true)}
              className={`text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                isPro
                  ? "border-amber-500 bg-amber-50/60 shadow-xs"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-amber-900 uppercase inline-flex items-center gap-1">
                  <QrCode className="w-3.5 h-3.5 text-amber-600" /> Paket PRO
                </span>
                <span className="text-sm font-black text-amber-800">
                  {formatIdr(priceInfo.pro)}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                Semua fitur Reguler + QR Check-in Tamu, Scanner Penerima Tamu ber-PIN, dan analitik
                kehadiran real-time.
              </p>
            </button>
          </div>
        </div>
      )}

      {/* Pre-Submit Summary */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[#18162B] text-white space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-medium uppercase tracking-[0.1em] text-indigo-200/75">
            {isResellerMode ? "Ringkasan Undangan Klien" : "Ringkasan Pesanan Anda"}
          </h3>
          <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#6F65E8]/25 text-[#EEECFF]">
            {activeTab} • {formData.theme}
            {showPackageSelector ? ` • ${isPro ? "PRO" : "Reguler"}` : ""}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
          <div>
            <span className="text-[11px] text-indigo-200/70 block">Nama Acara</span>
            <span className="font-medium block truncate mt-0.5">{summaryName}</span>
          </div>
          <div>
            <span className="text-[11px] text-indigo-200/70 block">Tanggal Acara</span>
            <span className="font-medium block truncate mt-0.5">{summaryDate}</span>
          </div>
          <div>
            <span className="text-[11px] text-indigo-200/70 block">WhatsApp</span>
            <span className="font-medium block truncate mt-0.5">{formData.whatsapp || "-"}</span>
          </div>
          <div>
            <span className="text-[11px] text-indigo-200/70 block">
              {isStorefrontClientMode && priceInfo
                ? "Estimasi Harga"
                : isResellerMode && priceInfo
                ? "Tarif Modal"
                : "Foto Terunggah"}
            </span>
            <span className="font-medium block truncate mt-0.5 text-[#BDB8F4]">
              {showPackageSelector && priceInfo
                ? formatIdr(isPro ? priceInfo.pro : priceInfo.regular)
                : totalPhotos > 0
                ? `${totalPhotos} file`
                : "Kirim via WA / Template"}
            </span>
          </div>
        </div>
      </div>

      {/* Additional Media Notice & Turnstile */}
      {!isResellerMode && (
        <>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 leading-relaxed">
            Foto atau video tambahan juga tetap dapat dikirim langsung melalui chat WhatsApp admin
            setelah formulir ini terkirim.
          </div>

          {showTurnstile && (
            <div className="pt-2 flex flex-col items-center gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                {turnstileToken ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Verifikasi keamanan selesai</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                    <span>Verifikasi keamanan sebelum mengirim</span>
                  </>
                )}
              </div>
              <div className="flex justify-center w-full overflow-hidden">
                <Turnstile
                  siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "1x00000000000000000000AA"}
                  onSuccess={onTurnstileSuccess}
                  onExpire={() => onTurnstileSuccess("")}
                  onError={() => onTurnstileSuccess("")}
                />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
