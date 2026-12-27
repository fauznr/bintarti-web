"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, AlertCircle, Loader2, Home, Lock, ShieldCheck, Store } from "lucide-react";
import type { TenantBranding } from "@/utils/branding";
import { isPrimaryHostname } from "@/utils/storefront";
import BrandedLoader from "@/components/BrandedLoader";

function CheckinContent({
  onBrandingResolved,
}: {
  onBrandingResolved?: (branding: TenantBranding) => void;
}) {
  const searchParams = useSearchParams();
  const invitationId = searchParams.get("id") || "";
  const code = searchParams.get("code") || "";
  const typeHint = searchParams.get("type") || "";

  const [status, setStatus] = useState<"loading" | "pin_required" | "ready" | "success" | "error">("loading");
  const [guest, setGuest] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");
  const [isVerifyingPin, setIsVerifyingPin] = useState(false);

  const pinStorageKey = `bintarti_checkin_pin_ok_${invitationId}`;

  useEffect(() => {
    if (!invitationId || !code) {
      setStatus("error");
      setErrorMsg("Parameter check-in tidak lengkap.");
      return;
    }

    const loadGuestDetails = async () => {
      try {
        // Check invitation existence, PRO status, and expiry first
        const invRes = await fetch(`/api/invitations/search?type=slug&query=${encodeURIComponent(invitationId)}&_t=${Date.now()}`, {
          cache: "no-store"
        });
        if (invRes.ok) {
          const invData = await invRes.json();
          if (invData && invData.found) {
            if (invData.branding) {
              onBrandingResolved?.(invData.branding as TenantBranding);
            }
            if (!invData.isPro) {
              setStatus("error");
              setErrorMsg("Fitur Check-in QR hanya aktif untuk paket PRO.");
              return;
            }
            if (invData.expiryDate) {
              const expiry = new Date(invData.expiryDate);
              if (expiry < new Date()) {
                setStatus("error");
                setErrorMsg("Undangan telah kedaluwarsa. Masa aktif check-in sudah habis.");
                return;
              }
            }
          }
        }

        const res = await fetch(`/api/guests?invitationId=${encodeURIComponent(invitationId)}&type=${encodeURIComponent(typeHint)}&_t=${Date.now()}`, {
          cache: "no-store"
        });
        if (res.ok) {
          const list = await res.json();
          const found = Array.isArray(list) ? list.find((g: any) => g.code === code) : null;
          let resolvedGuest: any;
          if (found) {
            resolvedGuest = found;
          } else {
            let decodedName = "";
            try {
              const normalized = code.replace(/ /g, "+").replace(/-/g, "+").replace(/_/g, "/");
              const binaryStr = atob(normalized);
              const bytes = Uint8Array.from(binaryStr, (c) => c.charCodeAt(0));
              decodedName = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
            } catch {
              try {
                decodedName = decodeURIComponent(escape(atob(code.replace(/ /g, "+"))));
              } catch {}
            }
            resolvedGuest = {
              invitationId,
              code,
              name:
                decodedName && decodedName.trim() && !/[\uFFFD\u0000-\u001F\u007F-\u009F]/.test(decodedName)
                  ? decodedName.trim()
                  : "Tamu Undangan",
              present: false,
            };
          }

          setGuest(resolvedGuest);
          if (resolvedGuest.present) {
            setStatus("success");
            return;
          }

          const hasVerifiedPin =
            typeof window !== "undefined" && sessionStorage.getItem(pinStorageKey) === "true";
          setStatus(hasVerifiedPin ? "ready" : "pin_required");
        } else {
          setStatus("error");
          setErrorMsg("Gagal memuat data undangan.");
        }
      } catch (err) {
        console.error("Error loading guest:", err);
        setStatus("error");
        setErrorMsg("Terjadi kesalahan koneksi server.");
      }
    };

    loadGuestDetails();
  }, [invitationId, code, typeHint, pinStorageKey]);

  const handleVerifyPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinInput.trim()) return;
    setIsVerifyingPin(true);
    setPinError("");
    try {
      const res = await fetch("/api/checkin/verify-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invitationId, pin: pinInput.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        if (typeof window !== "undefined") {
          sessionStorage.setItem(pinStorageKey, "true");
        }
        setStatus("ready");
      } else {
        setPinError(data.error || "PIN panitia salah.");
      }
    } catch {
      setPinError("Gagal memverifikasi PIN. Periksa koneksi internet.");
    } finally {
      setIsVerifyingPin(false);
    }
  };

  const handleCheckin = async () => {
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/guests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invitationId,
          code,
          present: true,
          type: typeHint
        }),
        cache: "no-store"
      });

      if (res.ok) {
        setStatus("success");
      } else {
        const data = await res.json();
        setErrorMsg(data.error || "Gagal melakukan check-in.");
        setStatus("error");
      }
    } catch (err) {
      console.error("Check-in error:", err);
      setErrorMsg("Terjadi kesalahan koneksi.");
      setStatus("error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-white/95 backdrop-blur-md rounded-2xl border border-white p-7 sm:p-10 text-center shadow-[0_14px_38px_-16px_rgba(23,23,23,0.12)] flex flex-col items-center justify-center fade-in">
      {status === "loading" && (
        <BrandedLoader fullScreen={false} label="Memuat data tamu" className="py-6" />
      )}

      {status === "pin_required" && guest && (
        <form onSubmit={handleVerifyPin} className="space-y-5 w-full">
          <div className="w-14 h-14 rounded-2xl bg-[#EBEBFC] text-[#171717] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#737373]">
              Otorisasi Panitia
            </p>
            <h3 className="text-xl sm:text-2xl font-medium tracking-[-0.02em] text-[#171717] mt-1">
              Khusus Petugas Penerima Tamu
            </h3>
            <p className="text-[#737373] text-xs mt-1.5 leading-relaxed">
              Masukkan 4 digit PIN Resepsionis untuk mencatat kehadiran tamu. Tamu tidak perlu melakukan check-in sendiri.
            </p>
          </div>
          <div className="p-4 bg-[#FAFAFA] border border-neutral-200/80 rounded-xl text-center">
            <p className="text-[10px] text-[#737373] font-medium uppercase tracking-[0.1em]">Tamu Terdeteksi</p>
            <p className="text-base font-medium text-[#171717] mt-1 uppercase tracking-tight">{guest.name}</p>
          </div>
          <div className="space-y-2 text-left">
            <label className="text-xs font-medium text-[#171717] block text-center">PIN Resepsionis (4 Digit)</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              required
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Masukkan 4 digit PIN"
              className={`w-full h-13 px-4 rounded-xl border border-neutral-200 bg-[#FAFAFA] focus:bg-white focus:border-[#171717] focus:ring-4 focus:ring-[#EBEBFC] outline-none text-center text-[#171717] transition-all placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-neutral-400 ${
                pinInput
                  ? "text-xl font-semibold tracking-[0.35em]"
                  : "text-sm font-normal tracking-normal"
              }`}
            />
            {pinError && (
              <p className="text-xs text-red-600 font-medium text-center">{pinError}</p>
            )}
          </div>
          <button
            type="submit"
            disabled={isVerifyingPin || !pinInput.trim()}
            className="w-full py-3.5 rounded-lg bg-black hover:bg-[#404040] disabled:opacity-45 text-white font-medium text-xs sm:text-sm uppercase tracking-[0.06em] flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {isVerifyingPin ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Memverifikasi...
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                Verifikasi PIN Panitia
              </>
            )}
          </button>
        </form>
      )}

      {status === "ready" && guest && (
        <div className="space-y-6 w-full">
          <div className="w-16 h-16 rounded-2xl bg-[#EBEBFC] text-[#171717] flex items-center justify-center mx-auto">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#737373]">
              Presensi Digital
            </p>
            <h3 className="text-xl sm:text-2xl font-medium tracking-[-0.02em] text-[#171717] mt-1">
              Konfirmasi Kehadiran
            </h3>
            <p className="text-[#737373] text-xs mt-1">Silakan konfirmasi kehadiran tamu berikut</p>
          </div>
          
          <div className="p-4 bg-[#FAFAFA] border border-neutral-200/80 rounded-xl text-center">
            <p className="text-[10px] text-[#737373] font-medium uppercase tracking-[0.1em]">Nama Tamu</p>
            <p className="text-lg font-medium text-[#171717] mt-1 uppercase tracking-tight">{guest.name}</p>
          </div>

          <button
            onClick={handleCheckin}
            disabled={isSubmitting}
            className="w-full py-3.5 rounded-lg bg-black hover:bg-[#404040] disabled:opacity-50 text-white font-medium text-xs sm:text-sm uppercase tracking-[0.06em] flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Memproses...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Konfirmasi Hadir
              </>
            )}
          </button>
        </div>
      )}

      {status === "success" && guest && (
        <div className="space-y-5 w-full">
          <div className="w-16 h-16 rounded-2xl bg-[#EDF4EA] text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-emerald-700">
              Tercatat di Buku Tamu
            </p>
            <h3 className="text-2xl font-medium tracking-[-0.02em] text-[#171717] mt-1">
              Check-in Berhasil!
            </h3>
            <p className="text-[#737373] text-xs mt-1">Selamat Datang di Acara Kami</p>
          </div>
          
          <div className="p-4 bg-[#EDF4EA]/75 border border-emerald-200/60 rounded-xl">
            <p className="text-[10px] text-[#525252] font-medium uppercase tracking-[0.1em]">Nama Tamu</p>
            <p className="text-lg font-medium text-[#171717] mt-1 uppercase tracking-tight">{guest.name}</p>
          </div>

          <p className="text-[11px] text-[#737373]">
            Kehadiran tamu telah tercatat di database penerima tamu.
          </p>
        </div>
      )}

      {status === "error" && (
        <div className="space-y-5 w-full">
          <div className="w-16 h-16 rounded-2xl bg-red-50 border border-red-100 flex items-center justify-center text-red-600 mx-auto">
            <AlertCircle className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-xl font-medium tracking-[-0.02em] text-[#171717]">Check-in Gagal</h3>
            <p className="text-red-600 text-xs mt-2 font-medium bg-red-50 px-3.5 py-2 rounded-xl inline-block border border-red-100">
              {errorMsg}
            </p>
          </div>
          <p className="text-[#737373] text-xs leading-relaxed max-w-xs mx-auto">
            Pastikan barcode/QR code yang di-scan berasal dari undangan resmi dan koneksi internet stabil.
          </p>
          <Link
            href="/"
            className="w-full py-3 px-5 rounded-lg border border-[#171717] bg-white hover:bg-[#F5F5F5] text-[#171717] font-medium text-xs uppercase tracking-[0.06em] transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" /> Kembali ke Beranda
          </Link>
        </div>
      )}
    </div>
  );
}

export default function CheckinPage() {
  const [branding, setBranding] = useState<TenantBranding | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (isPrimaryHostname(window.location.hostname)) return;
    let cancelled = false;
    fetch("/api/branding")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.isWhiteLabel) {
          setBranding((prev) => prev || (data as TenantBranding));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const isWhiteLabel = Boolean(branding?.isWhiteLabel);
  const brandName = branding?.brandName || "Bintarti";
  const logoUrl = isWhiteLabel ? branding?.logoUrl || "" : "/logo.png";
  const footerText =
    branding?.footerText ||
    `© ${new Date().getFullYear()} ${isWhiteLabel ? brandName : "Bintarti"}. All rights reserved.`;

  return (
    <div className="min-h-screen bg-[#F5F5F5] text-[#171717] flex flex-col">
      {/* Floating Glass Pill Navbar — Matching Bintarti Landing Page */}
      <header className="fixed top-3 sm:top-4 inset-x-0 z-40 px-3 sm:px-6 pointer-events-none">
        <div className="relative pointer-events-auto max-w-4xl mx-auto h-14 sm:h-[60px] px-3 sm:px-4 rounded-2xl sm:rounded-full bg-white/85 backdrop-blur-xl border border-slate-200/85 shadow-[0_12px_32px_-12px_rgba(15,23,42,0.14)] flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0 pl-0.5">
            <div className="w-9 h-9 rounded-full overflow-hidden border border-slate-200/90 flex items-center justify-center bg-white p-0.5 shadow-2xs">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={brandName}
                  className="w-full h-full object-contain"
                />
              ) : (
                <Store className="w-4 h-4 text-[#171717]" />
              )}
            </div>
            <div className="flex flex-col">
              <span className="text-[15px] font-semibold tracking-tight text-slate-950 leading-none">
                {brandName}
              </span>
              <span className="text-[10px] text-slate-500 font-medium mt-0.5">
                Presensi Buku Tamu
              </span>
            </div>
          </Link>

          <span className="px-3 py-1 rounded-full bg-[#EBEBFC] text-[#171717] text-[11px] font-medium">
            Check-in QR
          </span>
        </div>
      </header>

      {/* SynthAI Outer Bento Frame */}
      <div className="p-2.5 sm:p-3 space-y-3 flex-1 flex flex-col">
        <main className="synthai-hero-surface rounded-xl flex-1 flex flex-col items-center justify-center px-4 pt-24 pb-10 sm:pt-28 sm:pb-14">
          <Suspense
            fallback={
              <div className="w-full max-w-md bg-white/95 rounded-2xl border border-white p-8 text-center shadow-[0_14px_38px_-16px_rgba(23,23,23,0.12)]">
                <BrandedLoader fullScreen={false} delayed className="py-6" />
              </div>
            }
          >
            <CheckinContent onBrandingResolved={setBranding} />
          </Suspense>
        </main>

        {/* Compact SynthAI Dark Footer Frame (hidden if white-label hides footer) */}
        {!branding?.hideFooter && (
          <footer className="bg-black rounded-[22px] px-5 sm:px-8 py-5 text-neutral-400">
            <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
              <span className="font-medium text-white">
                {isWhiteLabel ? brandName : "Bintarti Undangan Digital"}
              </span>
              <p className="text-neutral-500">{footerText}</p>
            </div>
          </footer>
        )}
      </div>
    </div>
  );
}
