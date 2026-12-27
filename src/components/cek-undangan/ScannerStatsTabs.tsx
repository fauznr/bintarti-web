"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Camera,
  Lock,
  Copy,
  Check,
  Users,
  CheckCircle2,
  Send,
  Clock,
  Download,
  Search,
  X,
  Phone,
  QrCode,
  ShieldCheck,
  Loader2,
  KeyRound,
} from "lucide-react";
import type { InvitationResult, GuestItem } from "./types";
import type { TenantBranding } from "../../utils/branding";

/* -------------------------------------------------------------------------- */
/* 1. SCANNER TAB                                                             */
/* -------------------------------------------------------------------------- */
interface ScannerTabProps {
  invitationId: string;
  result: InvitationResult;
  isExpired: boolean;
  copiedField: string | null;
  onCopy: (text: string, key: string) => void;
  onOpenUpgrade: () => void;
  onPinUnlocked?: (pin: string) => void;
}

export function ScannerTab({
  invitationId,
  result,
  isExpired,
  copiedField,
  onCopy,
  onOpenUpgrade,
  onPinUnlocked,
}: ScannerTabProps) {
  const origin =
    result.branding?.baseOrigin ||
    (typeof window !== "undefined" ? window.location.origin : "https://bintarti.store");
  const scannerUrl = `${origin.replace(/\/+$/, "")}/checkin/scan?id=${invitationId}`;
  const pinCode = (result.receptionistPin || "").trim();
  const isLocked = isExpired || !result.isPro;

  const [verifyWa, setVerifyWa] = useState("");
  const [isVerifyingPin, setIsVerifyingPin] = useState(false);
  const [verifyError, setVerifyError] = useState("");

  const handleVerifyOwnerWa = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = verifyWa.trim();
    if (cleaned.length < 8) {
      setVerifyError("Masukkan nomor WhatsApp pemesan yang valid.");
      return;
    }

    setIsVerifyingPin(true);
    setVerifyError("");
    try {
      const res = await fetch(
        `/api/invitations/search?type=whatsapp&query=${encodeURIComponent(
          cleaned
        )}&_t=${Date.now()}`,
        { cache: "no-store" }
      );
      const data = await res.json().catch(() => null);
      const list = Array.isArray(data) ? data : data?.found ? [data] : [];
      const matched = list.find(
        (item: any) => item?.id === invitationId && String(item?.receptionistPin || "").trim()
      );
      if (matched?.receptionistPin) {
        onPinUnlocked?.(String(matched.receptionistPin).trim());
        setVerifyWa("");
      } else {
        setVerifyError("Nomor WhatsApp tidak cocok dengan data pemesan undangan ini.");
      }
    } catch {
      setVerifyError("Gagal memeriksa nomor WhatsApp. Silakan coba lagi.");
    } finally {
      setIsVerifyingPin(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="neoxa-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-100">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <QrCode className="w-5 h-5 text-[#171717]" />
              <h3 className="text-base font-medium text-[#171717]">Scanner Penerima Tamu</h3>
              <span className="px-2 py-0.5 rounded-full bg-[#EBEBFC] text-[#171717] text-[10px] font-medium uppercase tracking-wider">
                PRO
              </span>
            </div>
            <p className="text-xs text-[#737373] max-w-xl leading-relaxed">
              Pindai QR Code tamu langsung dari kamera HP petugas penerima tamu di pintu masuk tanpa
              perlu menginstal aplikasi tambahan.
            </p>
          </div>

          <div className="shrink-0">
            {isExpired ? (
              <button
                type="button"
                disabled
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#F5F5F5] text-gray-400 border border-gray-200 font-medium text-xs inline-flex items-center justify-center gap-2 cursor-not-allowed"
              >
                <Lock className="w-4 h-4" /> Dinonaktifkan (Expired)
              </button>
            ) : !result.isPro ? (
              <button
                type="button"
                onClick={onOpenUpgrade}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#171717] hover:bg-[#404040] text-white font-medium text-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" /> Aktifkan Fitur PRO
              </button>
            ) : (
              <Link
                href={`/checkin/scan?id=${invitationId}`}
                target="_blank"
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Camera className="w-4 h-4" /> Buka Kamera Scanner
              </Link>
            )}
          </div>
        </div>

        {/* Credentials Box */}
        <div className="relative rounded-xl border border-gray-200/80 bg-[#F5F5F5] p-4 sm:p-5 overflow-hidden">
          <div
            className={`grid grid-cols-1 md:grid-cols-12 gap-4 items-end ${
              isLocked ? "blur-[3px] select-none pointer-events-none opacity-60" : ""
            }`}
          >
            <div className="md:col-span-8 space-y-1.5">
              <label className="text-[11px] font-bold text-slate-600 block">
                Tautan Scanner Petugas
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={scannerUrl}
                  className="flex-1 min-w-0 px-3 py-2 bg-white text-slate-700 font-mono text-xs rounded-xl border border-slate-200 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => onCopy(scannerUrl, "scanner-link")}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                    copiedField === "scanner-link"
                      ? "bg-slate-900 border-slate-900 text-white"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {copiedField === "scanner-link" ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Salin Link
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="md:col-span-4 space-y-1.5">
              <label className="text-[11px] font-bold text-slate-600 block">
                PIN Otorisasi Petugas
              </label>
              <div className="flex gap-2">
                <div className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono font-bold text-sm tracking-[0.25em] text-slate-900 text-center">
                  {pinCode || "••••"}
                </div>
                <button
                  type="button"
                  disabled={!pinCode}
                  onClick={() => pinCode && onCopy(pinCode, "scanner-pin")}
                  className={`px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 transition-colors shrink-0 ${
                    !pinCode
                      ? "bg-slate-100 border-slate-200 text-slate-300 cursor-not-allowed"
                      : copiedField === "scanner-pin"
                      ? "bg-slate-900 border-slate-900 text-white cursor-pointer"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                  }`}
                >
                  {copiedField === "scanner-pin" ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
              {!pinCode && !isLocked && (
                <form onSubmit={handleVerifyOwnerWa} className="pt-2 space-y-1.5">
                  <p className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                    <KeyRound className="w-3 h-3 text-slate-500 shrink-0" />
                    Verifikasi No. WhatsApp pemesan untuk menampilkan PIN:
                  </p>
                  <div className="flex gap-1.5">
                    <input
                      type="tel"
                      value={verifyWa}
                      onChange={(e) => {
                        setVerifyWa(e.target.value);
                        if (verifyError) setVerifyError("");
                      }}
                      placeholder="Contoh: 081234567890"
                      className="flex-1 min-w-0 px-2.5 py-1.5 bg-white text-slate-800 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                    />
                    <button
                      type="submit"
                      disabled={isVerifyingPin || !verifyWa.trim()}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      {isVerifyingPin ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        "Tampilkan"
                      )}
                    </button>
                  </div>
                  {verifyError && (
                    <p className="text-[10px] font-semibold text-red-600">{verifyError}</p>
                  )}
                </form>
              )}
            </div>
          </div>

          {isExpired && (
            <div className="absolute inset-0 bg-white/75 flex items-center justify-center p-4 text-center">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 shadow-xs">
                <Lock className="w-4 h-4 text-slate-500" />
                Fitur dinonaktifkan karena masa aktif undangan berakhir.
              </div>
            </div>
          )}

          {!isExpired && !result.isPro && (
            <div className="absolute inset-0 bg-white/70 flex flex-col sm:flex-row items-center justify-center gap-3 p-4 text-center">
              <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-slate-600" />
                Tautan & PIN Scanner tersedia di Paket PRO
              </span>
              <button
                type="button"
                onClick={onOpenUpgrade}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Upgrade ke PRO
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. STATS TAB                                                               */
/* -------------------------------------------------------------------------- */
interface StatsTabProps {
  result: InvitationResult;
  guests: GuestItem[];
  isExpired: boolean;
  onOpenUpgrade: () => void;
  onPrintPdf: () => void;
}

export function StatsTab({
  result,
  guests,
  isExpired,
  onOpenUpgrade,
  onPrintPdf,
}: StatsTabProps) {
  const totalGuests = guests.length;
  const presentGuests = guests.filter((g) => g.present).length;
  const absentGuests = totalGuests - presentGuests;
  const sentGuests = guests.filter((g) => g.sent).length;
  const unsentGuests = totalGuests - sentGuests;

  const presentPercent = totalGuests > 0 ? Math.round((presentGuests / totalGuests) * 100) : 0;
  const sentPercent = totalGuests > 0 ? Math.round((sentGuests / totalGuests) * 100) : 0;

  const svgCircumference = 226.2;
  const presentStrokeOffset = svgCircumference - (presentPercent / 100) * svgCircumference;
  const sentStrokeOffset = svgCircumference - (sentPercent / 100) * svgCircumference;

  const recentCheckins = useMemo(
    () =>
      [...guests]
        .filter((g) => g.present)
        .sort((a, b) => {
          const ta = a.checkinTime ? new Date(a.checkinTime).getTime() : 0;
          const tb = b.checkinTime ? new Date(b.checkinTime).getTime() : 0;
          return tb - ta;
        })
        .slice(0, 5),
    [guests]
  );

  return (
    <div className="neoxa-card p-5 sm:p-6 space-y-6 relative overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
        <div>
          <h3 className="text-base font-medium text-[#171717]">Statistik Kehadiran &amp; Pengiriman</h3>
          <p className="text-xs text-[#737373] mt-0.5">
            Pantau rasio kehadiran dan progres pengiriman undangan secara langsung.
          </p>
        </div>

        {guests.length > 0 && (
          <button
            type="button"
            disabled={isExpired}
            onClick={result.isPro ? onPrintPdf : onOpenUpgrade}
            className="self-start sm:self-auto px-3.5 py-2 rounded-xl border border-gray-200 bg-white hover:bg-[#F5F5F5] disabled:opacity-50 disabled:cursor-not-allowed text-[#171717] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {result.isPro ? (
              <Download className="w-3.5 h-3.5" />
            ) : (
              <Lock className="w-3.5 h-3.5 text-gray-400" />
            )}
            Cetak Laporan PDF {!result.isPro && "(PRO)"}
          </button>
        )}
      </div>

      <div
        className={
          !result.isPro
            ? "blur-[3px] select-none pointer-events-none opacity-60 space-y-5"
            : "space-y-5"
        }
      >
        {/* Top Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div className="p-4 rounded-xl bg-[#F5F5F5] border border-gray-200/70 space-y-2">
            <div className="flex items-center justify-between text-[#737373]">
              <span className="text-xs font-medium">Total Tamu</span>
              <Users className="w-4 h-4 text-[#171717]" />
            </div>
            <p className="text-2xl font-medium text-[#171717] tabular-nums">
              {totalGuests} <span className="text-xs font-normal text-[#737373]">tamu</span>
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#F5F5F5] border border-gray-200/70 space-y-2">
            <div className="flex items-center justify-between text-[#737373]">
              <span className="text-xs font-medium">Sudah Hadir</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-medium text-[#171717] tabular-nums">
              {presentGuests}{" "}
              <span className="text-xs font-medium text-emerald-600">({presentPercent}%)</span>
            </p>
            <div className="w-full bg-gray-200/80 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${presentPercent}%` }}
              />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#F5F5F5] border border-gray-200/70 space-y-2">
            <div className="flex items-center justify-between text-[#737373]">
              <span className="text-xs font-medium">WA Terkirim</span>
              <Send className="w-4 h-4 text-[#171717]" />
            </div>
            <p className="text-2xl font-medium text-[#171717] tabular-nums">
              {sentGuests}{" "}
              <span className="text-xs font-medium text-[#171717]">({sentPercent}%)</span>
            </p>
            <div className="w-full bg-gray-200/80 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-[#171717] h-full rounded-full transition-all duration-500"
                style={{ width: `${sentPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Charts + Recent Check-in */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl border border-slate-200/80 bg-white flex flex-row justify-around items-center gap-4">
            {/* Attendance Donut */}
            <div className="flex flex-col items-center">
              <span className="text-xs font-semibold text-slate-600 mb-3">Kehadiran</span>
              <div className="relative w-28 h-28 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 80 80">
                  <circle
                    cx="40"
                    cy="40"
                    r="36"
                    className="text-slate-100"
                    strokeWidth="7"
                    stroke="currentColor"
                    fill="transparent"
                  />
                  <circle
                    cx="40"
                    cy="40"
                    r="36"
                    className="text-emerald-600 transition-all duration-500"
                    strokeWidth="7"
                    strokeDasharray={svgCircumference}
                    strokeDashoffset={presentStrokeOffset}
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="transparent"
                  />
                </svg>
                <span className="absolute text-lg font-black text-slate-900">
                  {presentPercent}%
                </span>
              </div>
              <div className="flex gap-3 mt-3 text-[11px] text-slate-500">
                <span>Hadir: {presentGuests}</span>
                <span>Belum: {absentGuests}</span>
              </div>
            </div>

            {/* Delivery Donut */}
            <div className="flex flex-col items-center">
              <span className="text-xs font-semibold text-slate-600 mb-3">Pengiriman</span>
              <div className="relative w-28 h-28 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 80 80">
                  <circle
                    cx="40"
                    cy="40"
                    r="36"
                    className="text-slate-100"
                    strokeWidth="7"
                    stroke="currentColor"
                    fill="transparent"
                  />
                  <circle
                    cx="40"
                    cy="40"
                    r="36"
                    className="text-[#171717] transition-all duration-500"
                    strokeWidth="7"
                    strokeDasharray={svgCircumference}
                    strokeDashoffset={sentStrokeOffset}
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="transparent"
                  />
                </svg>
                <span className="absolute text-lg font-medium text-[#171717] tabular-nums">{sentPercent}%</span>
              </div>
              <div className="flex gap-3 mt-3 text-[11px] text-slate-500">
                <span>Terkirim: {sentGuests}</span>
                <span>Belum: {unsentGuests}</span>
              </div>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="p-5 rounded-2xl border border-slate-200/80 bg-white flex flex-col justify-between">
            <div>
              <h4 className="text-xs font-bold text-slate-800 mb-3">Check-in Terbaru</h4>
              {recentCheckins.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs flex flex-col items-center gap-1.5">
                  <Clock className="w-5 h-5 text-slate-300" />
                  <span>Belum ada tamu yang check-in</span>
                </div>
              ) : (
                <div className="space-y-2">
                  {recentCheckins.map((guest) => (
                    <div
                      key={guest.code}
                      className="flex items-center justify-between px-3 py-2 bg-slate-50 rounded-xl border border-slate-100"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                        <span className="text-xs font-semibold text-slate-800 truncate">
                          {guest.name}
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold text-emerald-700 shrink-0">
                        {guest.checkinTime
                          ? new Date(guest.checkinTime).toLocaleTimeString("id-ID", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "Hadir"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <p className="text-[11px] text-slate-400 mt-3">
              Diperbarui otomatis setiap kali tamu dipindai oleh penerima tamu.
            </p>
          </div>
        </div>
      </div>

      {/* Clean PRO Gate Overlay */}
      {!result.isPro && (
        <div className="absolute inset-x-4 bottom-4 top-20 bg-white/75 backdrop-blur-[1px] flex items-center justify-center p-4 rounded-2xl">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-lg p-6 max-w-sm text-center space-y-3">
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-slate-900 text-sm">Statistik Kehadiran (Paket PRO)</h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Pantau grafik persentase kehadiran, pengiriman undangan, dan aktivitas check-in
                secara real-time di hari acara.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenUpgrade}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors cursor-pointer"
            >
              Upgrade ke Paket PRO
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. ATTENDANCE LOG TAB                                                      */
/* -------------------------------------------------------------------------- */
interface AttendanceLogTabProps {
  result: InvitationResult;
  guests: GuestItem[];
  isExpired: boolean;
  onOpenUpgrade: () => void;
  onPrintPdf: () => void;
}

export function AttendanceLogTab({
  result,
  guests,
  isExpired,
  onOpenUpgrade,
  onPrintPdf,
}: AttendanceLogTabProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const presentList = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return [...guests]
      .filter((g) => g.present)
      .filter((g) => !q || g.name.toLowerCase().includes(q))
      .sort((a, b) => {
        const ta = a.checkinTime ? new Date(a.checkinTime).getTime() : 0;
        const tb = b.checkinTime ? new Date(b.checkinTime).getTime() : 0;
        return tb - ta;
      });
  }, [guests, searchQuery]);

  const totalPresent = guests.filter((g) => g.present).length;

  return (
    <div className="neoxa-card p-5 sm:p-6 space-y-4 relative overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
        <div>
          <h3 className="text-base font-medium text-[#171717]">
            Log Kehadiran Tamu ({totalPresent})
          </h3>
          <p className="text-xs text-[#737373] mt-0.5">
            Daftar lengkap seluruh tamu yang sudah dikonfirmasi hadir di lokasi acara.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {totalPresent > 0 && result.isPro && (
            <div className="relative flex-1 sm:w-56">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari tamu hadir..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="neoxa-focus w-full pl-8 pr-7 py-1.5 text-xs rounded-xl border border-gray-200 bg-white text-[#171717]"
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
          )}

          {guests.length > 0 && (
            <button
              type="button"
              disabled={isExpired}
              onClick={result.isPro ? onPrintPdf : onOpenUpgrade}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cetak PDF</span>
            </button>
          )}
        </div>
      </div>

      <div
        className={!result.isPro ? "blur-[3px] select-none pointer-events-none opacity-60" : ""}
      >
        {totalPresent === 0 ? (
          <div className="py-14 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
            <Clock className="w-6 h-6 text-slate-300" />
            <span className="font-semibold text-slate-600">Belum ada tamu yang check-in</span>
          </div>
        ) : presentList.length === 0 ? (
          <div className="py-10 text-center text-slate-500 text-xs">
            Nama tamu tidak ditemukan di daftar hadir.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
            {presentList.map((guest, idx) => (
              <div
                key={guest.code}
                className="flex items-center justify-between px-4 py-3 bg-white hover:bg-slate-50/70 transition-colors gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-xs font-mono font-semibold text-slate-400 w-7 shrink-0">
                    {idx + 1}.
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-slate-800 truncate">
                    {guest.name}
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full shrink-0">
                  {guest.checkinTime
                    ? new Date(guest.checkinTime).toLocaleTimeString("id-ID", {
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })
                    : "Hadir (Manual)"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {!result.isPro && (
        <div className="absolute inset-x-4 bottom-4 top-20 bg-white/75 backdrop-blur-[1px] flex items-center justify-center p-4 rounded-2xl">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-lg p-6 max-w-sm text-center space-y-3">
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-slate-900 text-sm">Log Kehadiran Lengkap (PRO)</h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Lihat riwayat lengkap tamu yang hadir beserta waktu kedatangan dan ekspor laporan
                PDF.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenUpgrade}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors cursor-pointer"
            >
              Upgrade ke Paket PRO
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. UPGRADE PRO MODAL                                                       */
/* -------------------------------------------------------------------------- */
interface UpgradeProModalProps {
  invitationId: string;
  branding?: TenantBranding | null;
  onClose: () => void;
}

export function UpgradeProModal({ invitationId, branding, onClose }: UpgradeProModalProps) {
  const isWhiteLabel = Boolean(branding?.isWhiteLabel);
  const brandName = branding?.brandName || "Bintarti";
  const rawWa = isWhiteLabel ? branding?.whatsapp || "" : "6285158573677";
  const waDigits = rawWa.replace(/\D/g, "");
  const normalizedWa = waDigits
    ? waDigits.startsWith("0")
      ? "62" + waDigits.slice(1)
      : waDigits
    : "";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-2xl border border-gray-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-gray-100 bg-[#F5F5F5] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#EBEBFC] text-[#171717] flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h3 className="font-semibold text-[#171717] text-sm sm:text-base">
              Upgrade ke Paket PRO {isWhiteLabel ? `(${brandName})` : "Bintarti"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-200/70 text-[#525252] cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-xs text-[#525252] leading-relaxed">
            Aktifkan paket PRO untuk membuka fitur buku tamu digital dan pelaporan lengkap pada hari
            acara Anda:
          </p>

          <div className="bg-[#F5F5F5] p-4 rounded-xl border border-gray-200/70 space-y-2.5 text-xs text-[#525252]">
            {[
              {
                title: "Scanner Penerima Tamu",
                desc: "Pindai QR Code tamu langsung dari kamera HP petugas.",
              },
              {
                title: "Statistik & Grafik Kehadiran",
                desc: "Pantau persentase tamu hadir dan pengiriman real-time.",
              },
              {
                title: "Log Kehadiran Lengkap",
                desc: "Catat daftar tamu hadir beserta jam kedatangan otomatis.",
              },
              {
                title: "Laporan PDF Siap Cetak",
                desc: "Unduh rekapitulasi daftar tamu & kehadiran dalam sekali klik.",
              },
            ].map((feat) => (
              <div key={feat.title} className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-[#171717] font-medium">{feat.title}:</strong> {feat.desc}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-gray-100 bg-[#F5F5F5] flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          {normalizedWa && (
            <a
              href={`https://wa.me/${normalizedWa}?text=${encodeURIComponent(
                `Halo Admin ${brandName}, saya ingin upgrade undangan saya (${invitationId}) ke paket PRO`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 px-4 py-2.5 rounded-xl bg-[#171717] hover:bg-[#404040] text-white font-medium text-xs text-center transition-colors inline-flex items-center justify-center gap-2"
            >
              <Phone className="w-4 h-4" /> Hubungi Admin via WA
            </a>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-white border border-gray-200 hover:bg-gray-100 text-[#525252] font-medium text-xs transition-colors cursor-pointer"
          >
            Nanti Saja
          </button>
        </div>
      </div>
    </div>
  );
}
