"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, AlertCircle, Loader2, Home, Lock, ShieldCheck, Store } from "lucide-react";
import type { TenantBranding } from "@/utils/branding";
import { isPrimaryHostname } from "@/utils/storefront";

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
    <div className="w-full max-w-md bg-white rounded-3xl border border-slate-100 p-8 md:p-12 text-center shadow-2xl shadow-slate-200/50 flex flex-col items-center justify-center fade-in">
      {status === "loading" && (
        <div className="space-y-4">
          <Loader2 className="w-12 h-12 animate-spin text-emerald-500 mx-auto" />
          <h3 className="text-lg font-bold text-slate-800">Memuat Data Tamu</h3>
          <p className="text-slate-500 text-xs">
            Mencari data nama tamu di database...
          </p>
        </div>
      )}

      {status === "pin_required" && guest && (
        <form onSubmit={handleVerifyPin} className="space-y-5 w-full">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-800">Khusus Petugas Penerima Tamu</h3>
            <p className="text-slate-500 text-xs mt-1 leading-relaxed">
              Masukkan 4 digit PIN Resepsionis untuk mencatat kehadiran tamu. Tamu tidak perlu melakukan check-in sendiri.
            </p>
          </div>
          <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-center">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Tamu Terdeteksi</p>
            <p className="text-base font-black text-slate-800 mt-0.5 uppercase">{guest.name}</p>
          </div>
          <div className="space-y-2 text-left">
            <label className="text-xs font-bold text-slate-600 block">PIN Resepsionis (4 Digit)</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              required
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="••••"
              className="w-full px-4 py-3.5 rounded-xl border border-slate-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-center text-lg font-mono tracking-[0.4em] font-bold"
            />
            {pinError && (
              <p className="text-xs text-red-600 font-semibold text-center">{pinError}</p>
            )}
          </div>
          <button
            type="submit"
            disabled={isVerifyingPin || !pinInput.trim()}
            className="w-full py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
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
          <div className="w-20 h-20 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-500 mx-auto shadow-inner">
            <ShieldCheck className="w-10 h-10 text-blue-500" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-800">Konfirmasi Kehadiran</h3>
            <p className="text-slate-400 text-xs mt-1">Silakan konfirmasi kehadiran tamu berikut</p>
          </div>
          
          <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl text-center">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Nama Tamu</p>
            <p className="text-lg font-black text-slate-800 mt-1 uppercase">{guest.name}</p>
          </div>

          <button
            onClick={handleCheckin}
            disabled={isSubmitting}
            className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-300 text-white font-extrabold text-base flex items-center justify-center gap-2 shadow-lg shadow-emerald-100 hover:shadow-xl transition-all cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Memproses...
              </>
            ) : (
              "Konfirmasi Hadir"
            )}
          </button>
        </div>
      )}

      {status === "success" && guest && (
        <div className="space-y-5 w-full">
          <div className="w-20 h-20 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-500 mx-auto shadow-inner">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <div>
            <h3 className="text-2xl font-extrabold text-slate-800">Check-in Berhasil!</h3>
            <p className="text-slate-400 text-xs mt-1">Selamat Datang di Acara Kami</p>
          </div>
          
          <div className="p-4 bg-emerald-50/50 border border-emerald-100/50 rounded-2xl">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Nama Tamu</p>
            <p className="text-lg font-black text-slate-800 mt-1 uppercase">{guest.name}</p>
          </div>

          <div className="text-[10px] text-slate-400">
            Kehadiran tamu telah tercatat di database penerima tamu.
          </div>
        </div>
      )}

      {status === "error" && (
        <div className="space-y-5 w-full">
          <div className="w-20 h-20 rounded-full bg-red-50 border border-red-100 flex items-center justify-center text-red-500 mx-auto">
            <AlertCircle className="w-10 h-10" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-800">Check-in Gagal</h3>
            <p className="text-red-500 text-xs mt-2 font-semibold bg-red-50 px-3 py-1.5 rounded-lg inline-block border border-red-100">
              {errorMsg}
            </p>
          </div>
          <p className="text-slate-400 text-xs leading-relaxed max-w-xs mx-auto">
            Pastikan barcode/QR code yang di-scan berasal dari undangan resmi dan koneksi internet stabil.
          </p>
          <Link
            href="/"
            className="mt-6 px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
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

  return (
    <div className="min-h-screen text-slate-900 font-sans bg-slate-50/50 flex flex-col items-center justify-center p-6">
      {/* Header Logo */}
      <div className="flex items-center gap-2 mb-8">
        {logoUrl ? (
          <img
            src={logoUrl}
            alt={brandName}
            className="w-8 h-8 rounded-lg bg-white p-0.5 object-contain shadow-sm"
          />
        ) : (
          <div className="w-8 h-8 rounded-lg bg-white p-1.5 flex items-center justify-center shadow-sm border border-slate-200">
            <Store className="w-4 h-4 text-slate-600" />
          </div>
        )}
        <span className="font-bold tracking-wide bg-gradient-to-r from-primary to-blue-500 bg-clip-text text-transparent font-accent">
          {isWhiteLabel ? brandName : "Bintarti Undangan Digital"}
        </span>
      </div>

      <Suspense fallback={
        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-100 p-12 text-center shadow-xl shadow-slate-200/50 flex flex-col items-center justify-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm text-slate-500 font-semibold">Memuat halaman check-in...</p>
        </div>
      }>
        <CheckinContent onBrandingResolved={setBranding} />
      </Suspense>
    </div>
  );
}
