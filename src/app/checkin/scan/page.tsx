"use client";

import { useEffect, useRef, useState, useMemo, useCallback, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Camera,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Lock,
  LogOut,
  Volume2,
  VolumeX,
  RefreshCw,
  Home,
  SwitchCamera,
  QrCode,
  UserCheck,
  Search,
  UserPlus,
  X,
  Users,
} from "lucide-react";
import type { TenantBranding } from "../../../utils/branding";
import { isPrimaryHostname } from "../../../utils/storefront";

interface GuestItem {
  id?: string;
  invitationId?: string;
  name: string;
  code: string;
  sent?: boolean;
  present?: boolean;
  checkinTime?: string | null;
}

interface InvitationDetails {
  found?: boolean;
  id?: string;
  source?: string;
  namaAnak?: string;
  expiryDate?: string | null;
  branding?: TenantBranding;
}

type ScannerMode = "qr" | "manual";
type ScanStatus = "idle" | "starting" | "scanning" | "processing" | "success" | "error" | "duplicate";

// Persistent AudioContext helper (Safari iOS requires creation/resume on user tap)
const createOrResumeAudioCtx = async (ref: React.MutableRefObject<AudioContext | null>) => {
  if (!ref.current) {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return null;
    ref.current = new AudioCtx();
  }
  if (ref.current.state === "suspended") {
    await ref.current.resume();
  }
  return ref.current;
};

const playTone = async (
  audioCtxRef: React.MutableRefObject<AudioContext | null>,
  type: "success" | "warn" = "success"
) => {
  try {
    const ctx = await createOrResumeAudioCtx(audioCtxRef);
    if (!ctx) return;

    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.type = type === "success" ? "sine" : "triangle";
    oscillator.frequency.setValueAtTime(type === "success" ? 880 : 440, ctx.currentTime);
    gainNode.gain.setValueAtTime(0.12, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.18);
  } catch (err) {
    console.error("Audio tone failed:", err);
  }
};

function encodeGuestCode(name: string): string {
  try {
    return btoa(unescape(encodeURIComponent(name.trim())));
  } catch {
    return btoa(name.trim());
  }
}

function decodeGuestCode(code: string): string {
  try {
    return decodeURIComponent(escape(atob(code)));
  } catch {
    try {
      return atob(code);
    } catch {
      return "Tamu Undangan";
    }
  }
}

function ScannerContent({
  onBrandingResolved,
}: {
  onBrandingResolved?: (branding: TenantBranding | null) => void;
}) {
  const searchParams = useSearchParams();
  const invitationId = searchParams.get("id") || "";

  // Auth state
  const [pin, setPin] = useState("");
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [resolvedId, setResolvedId] = useState("");
  const [pinErrorMsg, setPinErrorMsg] = useState<string | null>(null);
  const [isSubmittingPin, setIsSubmittingPin] = useState(false);

  // Mode & Camera state
  const [activeMode, setActiveMode] = useState<ScannerMode>("qr");
  const [isHtml5QrcodeLoaded, setIsHtml5QrcodeLoaded] = useState(false);
  const [scanStatus, setScanStatus] = useState<ScanStatus>("idle");
  const [scannedGuest, setScannedGuest] = useState<{ name: string } | null>(null);
  const [duplicateGuest, setDuplicateGuest] = useState<{
    name: string;
    checkinTime?: string;
  } | null>(null);
  const [scanErrorMsg, setScanErrorMsg] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("environment");

  // Guest data & manual check-in state
  const [allGuests, setAllGuests] = useState<GuestItem[]>([]);
  const [isLoadingGuests, setIsLoadingGuests] = useState(false);
  const [invitationDetails, setInvitationDetails] = useState<InvitationDetails | null>(null);
  const [manualSearch, setManualSearch] = useState("");
  const [manualFilter, setManualFilter] = useState<"pending" | "all">("pending");
  const [checkingInCode, setCheckingInCode] = useState<string | null>(null);
  const [walkInName, setWalkInName] = useState("");
  const [isAddingWalkIn, setIsAddingWalkIn] = useState(false);
  const [logSearch, setLogSearch] = useState("");

  // Non-blocking toast
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const isExpired = invitationDetails?.expiryDate
    ? new Date(invitationDetails.expiryDate) < new Date()
    : false;

  const qrScannerRef = useRef<any>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const startTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isHandlingScanRef = useRef(false);
  const soundEnabledRef = useRef(soundEnabled);
  const scannerContainerId = "qr-reader-viewport";

  useEffect(() => {
    onBrandingResolved?.(invitationDetails?.branding || null);
  }, [invitationDetails?.branding, onBrandingResolved]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const showToast = useCallback((message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
  }, []);

  const clearTimers = useCallback(() => {
    if (resumeTimerRef.current) {
      clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
    if (startTimerRef.current) {
      clearTimeout(startTimerRef.current);
      startTimerRef.current = null;
    }
  }, []);

  const getTypeHint = useCallback(() => {
    if (invitationDetails?.source) return invitationDetails.source;
    const activeId = resolvedId || invitationId || "";
    const prefix = activeId.split("_")[0]?.toLowerCase();
    if (["khitan", "birthday", "aqiqah", "wedding"].includes(prefix)) return prefix;
    return "";
  }, [invitationDetails, resolvedId, invitationId]);

  const loadGuests = useCallback(async (targetId: string) => {
    setIsLoadingGuests(true);
    try {
      const res = await fetch(
        `/api/guests?invitationId=${encodeURIComponent(targetId)}&_t=${Date.now()}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const list: GuestItem[] = await res.json();
        setAllGuests(Array.isArray(list) ? list : []);
      }
    } catch (err) {
      console.error("Error loading guests:", err);
    } finally {
      setIsLoadingGuests(false);
    }
  }, []);

  const loadInvitationDetails = useCallback(async (targetId: string) => {
    try {
      const res = await fetch(
        `/api/invitations/search?type=slug&query=${encodeURIComponent(targetId)}&_t=${Date.now()}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = await res.json();
        if (data && data.found) {
          setInvitationDetails(data);
        }
      }
    } catch (err) {
      console.error("Error loading invitation details:", err);
    }
  }, []);

  const presentGuests = useMemo(() => {
    return allGuests
      .filter((g) => g.present)
      .sort((a, b) => {
        const ta = a.checkinTime ? new Date(a.checkinTime).getTime() : 0;
        const tb = b.checkinTime ? new Date(b.checkinTime).getTime() : 0;
        return tb - ta;
      });
  }, [allGuests]);

  const filteredLogGuests = useMemo(() => {
    const q = logSearch.toLowerCase().trim();
    if (!q) return presentGuests;
    return presentGuests.filter((g) => g.name.toLowerCase().includes(q));
  }, [presentGuests, logSearch]);

  const filteredManualGuests = useMemo(() => {
    const q = manualSearch.toLowerCase().trim();
    return allGuests
      .filter((g) => (manualFilter === "pending" ? !g.present : true))
      .filter((g) => (!q ? true : g.name.toLowerCase().includes(q)));
  }, [allGuests, manualFilter, manualSearch]);

  // Check session auth on mount
  useEffect(() => {
    if (!invitationId) return;
    try {
      const sessionAuth = sessionStorage.getItem(`receptionist_authorized_${invitationId}`);
      const sessionResolvedId = sessionStorage.getItem(`receptionist_resolved_id_${invitationId}`);
      if (sessionAuth === "true" && sessionResolvedId) {
        setIsAuthorized(true);
        setResolvedId(sessionResolvedId);
      }
    } catch {
      // ignore
    }
  }, [invitationId]);

  // Load guests & details once authorized
  useEffect(() => {
    if (isAuthorized && (resolvedId || invitationId)) {
      const targetId = resolvedId || invitationId;
      loadGuests(targetId);
      loadInvitationDetails(targetId);
    }
  }, [isAuthorized, resolvedId, invitationId, loadGuests, loadInvitationDetails]);

  // Dynamically load html5-qrcode script
  useEffect(() => {
    if (!isAuthorized) return;
    if ((window as any).Html5Qrcode) {
      setIsHtml5QrcodeLoaded(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js";
    script.async = true;
    script.onload = () => setIsHtml5QrcodeLoaded(true);
    script.onerror = () => {
      setScanErrorMsg(
        "Gagal memuat pustaka kamera. Periksa koneksi internet atau gunakan tab Check-in Manual."
      );
      setScanStatus("error");
    };
    document.body.appendChild(script);

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, [isAuthorized]);

  const stopScanning = useCallback(async () => {
    clearTimers();
    const scanner = qrScannerRef.current;
    if (scanner && scanner.isScanning) {
      try {
        await scanner.stop();
      } catch (err) {
        console.error("Error stopping scanner:", err);
      }
    }
  }, [clearTimers]);

  const startScanningRef = useRef<(mode?: "user" | "environment") => Promise<void>>(async () => {});

  const handleScanSuccess = useCallback(
    async (decodedText: string) => {
      if (isHandlingScanRef.current) return;
      isHandlingScanRef.current = true;

      await stopScanning();
      setScanStatus("processing");

      try {
        let scannedInvitationId = "";
        let code = "";

        if (decodedText.startsWith("http://") || decodedText.startsWith("https://")) {
          const url = new URL(decodedText);
          scannedInvitationId = url.searchParams.get("id") || "";
          code = url.searchParams.get("code") || "";

          if (!scannedInvitationId) {
            const segments = url.pathname.split("/").filter(Boolean);
            if (segments.length > 0) {
              scannedInvitationId = segments[segments.length - 1];
            }
          }
          if (!code && url.hash) {
            let rawHash = url.hash;
            if (rawHash.startsWith("#")) rawHash = rawHash.substring(1);
            if (rawHash.startsWith("/")) rawHash = rawHash.substring(1);
            code = rawHash.split("?")[0];
          }
        } else {
          const parts = decodedText.split(",");
          if (parts.length >= 2) {
            scannedInvitationId = parts[0].trim();
            code = parts[1].trim();
          }
        }

        if (!scannedInvitationId || !code) {
          throw new Error("Format QR Code tidak valid.");
        }

        const typeHint = getTypeHint();
        const activeEventId = resolvedId || invitationId;

        // Strict isolation check: verify QR belongs to this event (even if target event has 0 guests)
        if (scannedInvitationId !== invitationId && scannedInvitationId !== resolvedId) {
          const checkInvRes = await fetch(
            `/api/invitations/search?type=slug&query=${encodeURIComponent(
              scannedInvitationId
            )}&_t=${Date.now()}`,
            { cache: "no-store" }
          );
          if (checkInvRes.ok) {
            const invData = await checkInvRes.json();
            if (!invData?.found || invData.id !== activeEventId) {
              throw new Error("QR Code ini bukan milik acara ini.");
            }
          } else {
            throw new Error("QR Code tidak berlaku untuk acara ini.");
          }
        }

        // Resolve guest name (fast lookup from local state, fallback to base64 decode)
        let guestName = allGuests.find((g) => g.code === code)?.name || "";
        if (!guestName) {
          guestName = decodeGuestCode(code);
        }

        // Perform check-in PATCH API
        const patchRes = await fetch("/api/guests", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            invitationId: scannedInvitationId,
            code,
            present: true,
            type: typeHint,
          }),
          cache: "no-store",
        });

        if (patchRes.ok) {
          const data = await patchRes.json();
          const finalName = data?.guest?.name || guestName;
          if (soundEnabledRef.current) {
            playTone(audioCtxRef, "success");
          }
          setScannedGuest({ name: finalName });
          setScanStatus("success");
          loadGuests(activeEventId);

          resumeTimerRef.current = setTimeout(() => {
            startScanningRef.current();
          }, 3000);
        } else if (patchRes.status === 409) {
          const errData = await patchRes.json();
          if (soundEnabledRef.current) {
            playTone(audioCtxRef, "warn");
          }
          setDuplicateGuest({
            name: errData.guestName || guestName,
            checkinTime: errData.checkinTime,
          });
          setScanStatus("duplicate");

          resumeTimerRef.current = setTimeout(() => {
            setDuplicateGuest(null);
            startScanningRef.current();
          }, 4000);
        } else {
          const errData = await patchRes.json().catch(() => ({}));
          throw new Error(errData.error || "Gagal melakukan konfirmasi check-in.");
        }
      } catch (err: any) {
        console.error("Scan processing error:", err);
        if (soundEnabledRef.current) {
          playTone(audioCtxRef, "warn");
        }
        setScanErrorMsg(err?.message || "Gagal memproses QR Code.");
        setScanStatus("error");
      } finally {
        isHandlingScanRef.current = false;
      }
    },
    [stopScanning, getTypeHint, invitationId, resolvedId, allGuests, loadGuests]
  );

  const startScanning = useCallback(
    async (mode?: "user" | "environment") => {
      clearTimers();
      const activeModeFacing = mode === "user" || mode === "environment" ? mode : facingMode;

      setScannedGuest(null);
      setDuplicateGuest(null);
      setScanErrorMsg("");
      setScanStatus("starting");

      startTimerRef.current = setTimeout(async () => {
        try {
          const Html5Qrcode = (window as any).Html5Qrcode;
          const containerEl = document.getElementById(scannerContainerId);
          if (!Html5Qrcode || !containerEl) return;

          if (!qrScannerRef.current) {
            qrScannerRef.current = new Html5Qrcode(scannerContainerId);
          }

          if (qrScannerRef.current.isScanning) {
            await qrScannerRef.current.stop();
          }

          const config = {
            fps: 10,
            qrbox: (width: number, height: number) => {
              const size = Math.max(160, Math.min(width, height) * 0.72);
              return { width: size, height: size };
            },
          };

          await qrScannerRef.current.start(
            { facingMode: activeModeFacing },
            config,
            handleScanSuccess,
            () => {
              // ignore per-frame decode misses
            }
          );

          setScanStatus("scanning");
        } catch (err: any) {
          console.error("Camera start error:", err);
          const msg =
            err?.name === "NotAllowedError"
              ? "Izin kamera ditolak. Aktifkan izin kamera di browser HP Anda atau gunakan tab Check-in Manual."
              : err?.name === "NotFoundError"
              ? "Kamera tidak ditemukan pada perangkat ini. Anda dapat menggunakan tab Check-in Manual."
              : "Tidak dapat mengakses kamera. Pastikan izin kamera aktif dan tidak sedang dipakai aplikasi lain.";
          setScanErrorMsg(msg);
          setScanStatus("error");
        }
      }, 250);
    },
    [clearTimers, facingMode, handleScanSuccess]
  );

  useEffect(() => {
    startScanningRef.current = startScanning;
  }, [startScanning]);

  // Start/stop camera cleanly based on auth, script readiness, expiry, and activeMode
  useEffect(() => {
    if (!isAuthorized || !isHtml5QrcodeLoaded || isExpired) return;

    if (activeMode === "qr") {
      startScanning();
    } else {
      stopScanning();
      setScanStatus("idle");
    }

    return () => {
      stopScanning();
    };
  }, [isAuthorized, isHtml5QrcodeLoaded, isExpired, activeMode, startScanning, stopScanning]);

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invitationId || !pin.trim()) return;

    try {
      await createOrResumeAudioCtx(audioCtxRef);
    } catch {
      // ignore
    }

    setPinErrorMsg(null);
    setIsSubmittingPin(true);

    try {
      const res = await fetch("/api/checkin/verify-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invitationId, pin: pin.trim() }),
        cache: "no-store",
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setIsAuthorized(true);
        setResolvedId(data.invitationId);
        setPinErrorMsg(null);
        try {
          sessionStorage.setItem(`receptionist_authorized_${invitationId}`, "true");
          sessionStorage.setItem(`receptionist_resolved_id_${invitationId}`, data.invitationId);
        } catch {
          // ignore
        }
      } else {
        setPinErrorMsg(data.error || "PIN Otorisasi Salah!");
        setPin("");
      }
    } catch (err) {
      console.error("PIN verification error:", err);
      setPinErrorMsg("Gagal terhubung ke server. Coba beberapa saat lagi.");
    } finally {
      setIsSubmittingPin(false);
    }
  };

  const handleLogout = async () => {
    await stopScanning();
    qrScannerRef.current = null;
    setIsAuthorized(false);
    setResolvedId("");
    setPin("");
    setPinErrorMsg(null);
    try {
      sessionStorage.removeItem(`receptionist_authorized_${invitationId}`);
      sessionStorage.removeItem(`receptionist_resolved_id_${invitationId}`);
    } catch {
      // ignore
    }
  };

  const handleToggleCamera = async () => {
    const nextMode = facingMode === "environment" ? "user" : "environment";
    setFacingMode(nextMode);
    await stopScanning();
    startScanning(nextMode);
  };

  const handleManualCheckIn = async (guest: GuestItem) => {
    const targetId = resolvedId || invitationId;
    if (!targetId) return;

    try {
      await createOrResumeAudioCtx(audioCtxRef);
    } catch {
      // ignore
    }

    setCheckingInCode(guest.code);
    try {
      const res = await fetch("/api/guests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invitationId: targetId,
          code: guest.code,
          present: true,
          type: getTypeHint(),
        }),
        cache: "no-store",
      });

      if (res.ok) {
        if (soundEnabledRef.current) playTone(audioCtxRef, "success");
        showToast(`${guest.name} berhasil check-in.`, "success");
        await loadGuests(targetId);
      } else if (res.status === 409) {
        showToast(`${guest.name} sudah check-in sebelumnya.`, "error");
        await loadGuests(targetId);
      } else {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || "Gagal check-in tamu.", "error");
      }
    } catch {
      showToast("Terjadi kesalahan koneksi saat check-in.", "error");
    } finally {
      setCheckingInCode(null);
    }
  };

  const handleWalkInCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = walkInName.trim();
    const targetId = resolvedId || invitationId;
    if (!cleaned || !targetId) return;

    try {
      await createOrResumeAudioCtx(audioCtxRef);
    } catch {
      // ignore
    }

    setIsAddingWalkIn(true);
    try {
      const code = encodeGuestCode(cleaned);
      const res = await fetch("/api/guests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invitationId: targetId,
          code,
          present: true,
          type: getTypeHint(),
        }),
        cache: "no-store",
      });

      if (res.ok) {
        if (soundEnabledRef.current) playTone(audioCtxRef, "success");
        setWalkInName("");
        showToast(`Tamu langsung "${cleaned}" berhasil didaftarkan & check-in.`, "success");
        await loadGuests(targetId);
      } else if (res.status === 409) {
        showToast(`"${cleaned}" sudah tercatat hadir sebelumnya.`, "error");
        await loadGuests(targetId);
      } else {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || "Gagal mencatat tamu langsung.", "error");
      }
    } catch {
      showToast("Terjadi kesalahan koneksi.", "error");
    } finally {
      setIsAddingWalkIn(false);
    }
  };

  const eventLabel = invitationDetails
    ? `${
        invitationDetails.source === "Khitan"
          ? "Khitanan"
          : invitationDetails.source === "Birthday"
          ? "Ulang Tahun"
          : invitationDetails.source === "Aqiqah"
          ? "Aqiqah"
          : invitationDetails.source === "Wedding"
          ? "Pernikahan"
          : "Acara"
      } ${invitationDetails.namaAnak || ""}`.trim()
    : "Memuat detail acara...";

  // Missing invitationId in URL
  if (!invitationId) {
    return (
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/90 p-7 text-center shadow-xs space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
          <AlertCircle className="w-7 h-7" />
        </div>
        <div>
          <h1 className="text-lg font-black text-slate-900">Tautan Scanner Tidak Valid</h1>
          <p className="text-slate-500 text-xs mt-1.5 leading-relaxed">
            Gunakan tautan Scanner Penerima Tamu resmi dari Panel Kelola Undangan Anda.
          </p>
        </div>
        <Link
          href="/cek-undangan"
          className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors"
        >
          Cari Undangan Saya
        </Link>
      </div>
    );
  }

  // PIN Authentication Screen
  if (!isAuthorized) {
    return (
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 text-center shadow-xs">
        <form onSubmit={handlePinSubmit} className="space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-slate-900 text-white flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-extrabold uppercase tracking-wider">
              Scanner Penerima Tamu PRO
            </span>
            <h1 className="text-xl font-black text-slate-900 mt-2">Otorisasi PIN</h1>
            <p className="text-slate-500 text-xs mt-1 leading-relaxed">
              Masukkan PIN Resepsionis dari panel kelola undangan untuk mengaktifkan scanner.
            </p>
          </div>

          <div className="space-y-2">
            <input
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="one-time-code"
              placeholder="Masukkan PIN (4 digit)"
              maxLength={6}
              value={pin}
              disabled={isSubmittingPin}
              onChange={(e) => {
                setPin(e.target.value);
                if (pinErrorMsg) setPinErrorMsg(null);
              }}
              className={`w-full px-4 py-3.5 rounded-xl border text-center font-black text-xl tracking-[0.35em] focus:outline-none focus:ring-2 bg-slate-50 focus:bg-white transition-all ${
                pinErrorMsg
                  ? "border-red-400 focus:ring-red-200 text-red-700"
                  : "border-slate-200 focus:ring-slate-900/15 focus:border-slate-900 text-slate-900"
              }`}
            />
            {pinErrorMsg && (
              <p className="text-xs text-red-600 font-semibold bg-red-50 border border-red-100 rounded-xl px-3 py-2 flex items-center justify-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{pinErrorMsg}</span>
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmittingPin || !pin.trim()}
            className="w-full py-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white font-bold text-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
          >
            {isSubmittingPin ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Memverifikasi PIN...
              </>
            ) : (
              "Aktifkan Scanner"
            )}
          </button>
        </form>
      </div>
    );
  }

  // Expired Invitation Screen
  if (isExpired) {
    return (
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/90 p-7 text-center shadow-xs space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-red-50 border border-red-200 text-red-600 flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <div>
          <h1 className="text-lg font-black text-slate-900">Masa Aktif Undangan Berakhir</h1>
          <p className="text-slate-600 text-xs mt-2 leading-relaxed">
            Undangan ini telah kedaluwarsa pada{" "}
            <strong>
              {invitationDetails?.expiryDate
                ? new Date(invitationDetails.expiryDate).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })
                : "-"}
            </strong>
            . Fitur scanner dinonaktifkan secara otomatis. Hubungi admin untuk perpanjangan.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs sm:text-sm cursor-pointer transition-colors"
        >
          Keluar dari Scanner
        </button>
      </div>
    );
  }

  // Active Scanner Dashboard (Responsive: Stacked on HP, 2-Column on Laptop)
  return (
    <div className="w-full max-w-5xl space-y-4">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-4 right-4 left-4 sm:left-auto z-50 flex justify-center sm:justify-end pointer-events-none">
          <div
            className={`pointer-events-auto flex items-center gap-2 px-4 py-3 rounded-2xl shadow-xl text-xs font-bold border max-w-md ${
              toast.type === "error"
                ? "bg-red-600 text-white border-red-700"
                : "bg-slate-900 text-white border-slate-800"
            }`}
          >
            {toast.type === "error" ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="ml-1 p-0.5 hover:bg-white/15 rounded cursor-pointer"
              aria-label="Tutup notifikasi"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Event Top Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:px-5 sm:py-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-extrabold uppercase">
              Aktif
            </span>
            <span className="text-[11px] font-bold text-slate-500">
              Hadir: <strong className="text-slate-900">{presentGuests.length}</strong> /{" "}
              {allGuests.length} Tamu
            </span>
          </div>
          <h1 className="text-sm sm:text-base font-black text-slate-900 truncate mt-1">
            {eventLabel}
          </h1>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {activeMode === "qr" && (
            <button
              type="button"
              onClick={handleToggleCamera}
              disabled={scanStatus === "processing"}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              title="Ganti Kamera Depan / Belakang"
            >
              <SwitchCamera className="w-4 h-4" />
              <span className="hidden sm:inline">
                {facingMode === "environment" ? "Kamera Belakang" : "Kamera Depan"}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={async () => {
              try {
                await createOrResumeAudioCtx(audioCtxRef);
              } catch {
                // ignore
              }
              setSoundEnabled((prev) => !prev);
            }}
            className={`p-2 rounded-xl border transition-colors cursor-pointer ${
              soundEnabled
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-white border-slate-200 text-slate-400"
            }`}
            title={soundEnabled ? "Suara Beep Aktif" : "Suara Beep Mati"}
            aria-label="Toggle suara beep"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => loadGuests(resolvedId || invitationId)}
            className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
            title="Segarkan daftar tamu"
            aria-label="Segarkan daftar tamu"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingGuests ? "animate-spin" : ""}`} />
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="px-3 py-2 rounded-xl bg-red-50 hover:bg-red-600 text-red-600 hover:text-white border border-red-100 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Kunci & Keluar Scanner"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Kunci</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Scanner / Manual Check-in Panel */}
        <div className="lg:col-span-7 bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 p-4 sm:p-5 shadow-xs space-y-4">
          {/* Mode Switcher: Pindai QR vs Check-in Manual */}
          <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveMode("qr")}
              className={`py-2.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                activeMode === "qr"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <QrCode className="w-4 h-4" /> Pindai QR Code
            </button>
            <button
              type="button"
              onClick={() => setActiveMode("manual")}
              className={`py-2.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                activeMode === "manual"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <UserCheck className="w-4 h-4" /> Check-in Manual
            </button>
          </div>

          {activeMode === "qr" ? (
            <div className="space-y-3">
              {/* Camera Viewport */}
              <div className="relative w-full max-w-md mx-auto aspect-square rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 flex items-center justify-center">
                <div
                  id={scannerContainerId}
                  className="w-full h-full [&_video]:object-cover [&_video]:w-full [&_video]:h-full"
                />

                {/* Starting Camera State */}
                {scanStatus === "starting" && (
                  <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center gap-2.5 text-white z-10 p-6">
                    <Loader2 className="w-8 h-8 animate-spin text-white" />
                    <span className="text-xs font-bold">Mengaktifkan kamera...</span>
                  </div>
                )}

                {/* Clean Viewfinder Reticle when Scanning */}
                {scanStatus === "scanning" && (
                  <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
                    <div className="w-[70%] aspect-square rounded-2xl relative border border-white/30">
                      <div className="absolute -top-0.5 -left-0.5 w-6 h-6 border-t-4 border-l-4 border-white rounded-tl-xl" />
                      <div className="absolute -top-0.5 -right-0.5 w-6 h-6 border-t-4 border-r-4 border-white rounded-tr-xl" />
                      <div className="absolute -bottom-0.5 -left-0.5 w-6 h-6 border-b-4 border-l-4 border-white rounded-bl-xl" />
                      <div className="absolute -bottom-0.5 -right-0.5 w-6 h-6 border-b-4 border-r-4 border-white rounded-br-xl" />
                    </div>
                    <div className="absolute bottom-3.5 bg-slate-950/75 px-3.5 py-1.5 rounded-full text-[11px] font-bold text-white inline-flex items-center gap-1.5 border border-white/15">
                      <Camera className="w-3.5 h-3.5" /> Arahkan QR Code tamu ke dalam kotak
                    </div>
                  </div>
                )}

                {/* Processing Overlay */}
                {scanStatus === "processing" && (
                  <div className="absolute inset-0 bg-slate-950/85 flex flex-col items-center justify-center gap-3 z-20 p-6 text-white">
                    <Loader2 className="w-9 h-9 animate-spin text-white" />
                    <span className="text-xs font-bold">Memverifikasi data tamu...</span>
                  </div>
                )}

                {/* Success Overlay */}
                {scanStatus === "success" && scannedGuest && (
                  <div className="absolute inset-0 bg-emerald-600 flex flex-col items-center justify-center p-6 text-white z-20 text-center">
                    <div className="w-14 h-14 rounded-full bg-white text-emerald-600 flex items-center justify-center mb-3 shadow-md">
                      <CheckCircle2 className="w-8 h-8" />
                    </div>
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-100">
                      Check-in Berhasil
                    </p>
                    <h2 className="text-lg sm:text-xl font-black mt-1 break-words max-w-full">
                      {scannedGuest.name}
                    </h2>
                    <button
                      type="button"
                      onClick={() => startScanning()}
                      className="mt-5 px-5 py-2.5 rounded-xl bg-white text-emerald-700 hover:bg-emerald-50 font-bold text-xs inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      <QrCode className="w-4 h-4" /> Scan Tamu Berikutnya
                    </button>
                    <span className="text-[10px] text-emerald-100 mt-2.5">
                      Otomatis lanjut dalam 3 detik...
                    </span>
                  </div>
                )}

                {/* Duplicate Overlay */}
                {scanStatus === "duplicate" && duplicateGuest && (
                  <div className="absolute inset-0 bg-amber-500 flex flex-col items-center justify-center p-6 text-white z-20 text-center">
                    <div className="w-14 h-14 rounded-full bg-white text-amber-600 flex items-center justify-center mb-3 shadow-md">
                      <AlertCircle className="w-8 h-8" />
                    </div>
                    <p className="text-xs font-bold uppercase tracking-wider text-amber-50">
                      Sudah Check-in Sebelumnya
                    </p>
                    <h2 className="text-lg sm:text-xl font-black mt-1 break-words max-w-full">
                      {duplicateGuest.name}
                    </h2>
                    {duplicateGuest.checkinTime && (
                      <p className="text-xs text-amber-50 mt-1 font-semibold">
                        Tercatat masuk pukul{" "}
                        {new Date(duplicateGuest.checkinTime).toLocaleTimeString("id-ID", {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => startScanning()}
                      className="mt-5 px-5 py-2.5 rounded-xl bg-white text-amber-700 hover:bg-amber-50 font-bold text-xs inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      <QrCode className="w-4 h-4" /> Scan Tamu Berikutnya
                    </button>
                  </div>
                )}

                {/* Error Overlay (Fixed solid red-600 background!) */}
                {scanStatus === "error" && (
                  <div className="absolute inset-0 bg-red-600 flex flex-col items-center justify-center p-6 text-white z-20 text-center">
                    <div className="w-14 h-14 rounded-full bg-white text-red-600 flex items-center justify-center mb-3 shadow-md">
                      <AlertCircle className="w-8 h-8" />
                    </div>
                    <h2 className="text-base font-black uppercase">Pemindaian Gagal</h2>
                    <p className="text-xs text-red-50 mt-1.5 leading-relaxed max-w-xs">
                      {scanErrorMsg}
                    </p>
                    <div className="flex flex-wrap justify-center gap-2 mt-5">
                      <button
                        type="button"
                        onClick={() => startScanning()}
                        className="px-4 py-2 rounded-xl bg-white text-red-700 hover:bg-red-50 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> Ulangi Pindai
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveMode("manual")}
                        className="px-4 py-2 rounded-xl bg-red-700 hover:bg-red-800 border border-white/25 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5" /> Check-in Manual
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <p className="text-[11px] text-slate-500 text-center">
                Tamu lupa membawa QR Code? Beralih ke tab{" "}
                <button
                  type="button"
                  onClick={() => setActiveMode("manual")}
                  className="font-bold text-slate-900 underline cursor-pointer"
                >
                  Check-in Manual
                </button>{" "}
                untuk mencari nama tamu secara cepat.
              </p>
            </div>
          ) : (
            /* Manual Check-in Mode (for guests without QR / walk-in) */
            <div className="space-y-4">
              {/* Walk-in Quick Register */}
              <form
                onSubmit={handleWalkInCheckIn}
                className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2"
              >
                <label className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <UserPlus className="w-3.5 h-3.5 text-slate-500" />
                  Catat Tamu Langsung (Belum Terdaftar)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Ketik nama tamu walk-in..."
                    value={walkInName}
                    onChange={(e) => setWalkInName(e.target.value)}
                    className="flex-1 min-w-0 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                  <button
                    type="submit"
                    disabled={isAddingWalkIn || !walkInName.trim()}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-45 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    {isAddingWalkIn ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    Check-in
                  </button>
                </div>
              </form>

              {/* Search Registered Guests */}
              <div className="space-y-2.5">
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Cari nama tamu terdaftar..."
                      value={manualSearch}
                      onChange={(e) => setManualSearch(e.target.value)}
                      className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                    />
                    {manualSearch && (
                      <button
                        type="button"
                        onClick={() => setManualSearch("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="inline-flex rounded-xl bg-slate-100 p-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setManualFilter("pending")}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                        manualFilter === "pending"
                          ? "bg-white text-slate-900 shadow-2xs"
                          : "text-slate-500"
                      }`}
                    >
                      Belum Hadir ({allGuests.length - presentGuests.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setManualFilter("all")}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                        manualFilter === "all"
                          ? "bg-white text-slate-900 shadow-2xs"
                          : "text-slate-500"
                      }`}
                    >
                      Semua ({allGuests.length})
                    </button>
                  </div>
                </div>

                {filteredManualGuests.length === 0 ? (
                  <div className="py-10 text-center bg-slate-50 rounded-2xl border border-slate-200/70 text-xs text-slate-500 font-medium">
                    {allGuests.length === 0
                      ? "Belum ada daftar tamu terdaftar. Gunakan kotak Tamu Langsung di atas."
                      : "Tidak ada tamu yang cocok dengan pencarian."}
                  </div>
                ) : (
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 border border-slate-200/80 rounded-2xl">
                    {filteredManualGuests.map((guest, idx) => (
                      <div
                        key={guest.code || idx}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-white hover:bg-slate-50/70"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">{guest.name}</p>
                          <p className="text-[10px] text-slate-400">
                            {guest.present
                              ? `Hadir pukul ${
                                  guest.checkinTime
                                    ? new Date(guest.checkinTime).toLocaleTimeString("id-ID", {
                                        hour: "2-digit",
                                        minute: "2-digit",
                                      })
                                    : "-"
                                }`
                              : "Belum check-in"}
                          </p>
                        </div>

                        {guest.present ? (
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold shrink-0">
                            Hadir
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleManualCheckIn(guest)}
                            disabled={checkingInCode === guest.code}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0 disabled:opacity-50 cursor-pointer"
                          >
                            {checkingInCode === guest.code ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            Check-in
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right: Live Attendance Log */}
        <div className="lg:col-span-5 bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 p-4 sm:p-5 shadow-xs space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-slate-500" />
              <h2 className="text-xs sm:text-sm font-black text-slate-900">
                Log Kehadiran ({presentGuests.length})
              </h2>
            </div>
            <span className="text-[10px] font-bold text-slate-400 uppercase">Terbaru di atas</span>
          </div>

          {presentGuests.length > 5 && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari di log kehadiran..."
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                className="w-full pl-8 pr-7 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
              {logSearch && (
                <button
                  type="button"
                  onClick={() => setLogSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {filteredLogGuests.length === 0 ? (
            <div className="py-10 text-center text-slate-400 text-xs font-semibold bg-slate-50 rounded-2xl border border-slate-100">
              {presentGuests.length === 0
                ? "Belum ada tamu yang check-in."
                : "Nama tamu tidak ditemukan di log."}
            </div>
          ) : (
            <div className="max-h-72 lg:max-h-[420px] overflow-y-auto divide-y divide-slate-100 border border-slate-200/70 rounded-2xl">
              {filteredLogGuests.map((guest, idx) => (
                <div
                  key={guest.code || idx}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-white hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{guest.name}</p>
                  </div>
                  <span className="text-[10px] font-extrabold font-mono text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-md shrink-0">
                    {guest.checkinTime
                      ? new Date(guest.checkinTime).toLocaleTimeString("id-ID", {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })
                      : "Hadir"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ScannerPage() {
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
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col">
      {/* Compact Header */}
      <header className="w-full bg-white border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          {isWhiteLabel ? (
            <div className="flex items-center gap-2">
              {logoUrl && (
                <img
                  src={logoUrl}
                  alt={brandName}
                  className="w-7 h-7 rounded-lg object-contain border border-slate-200 p-0.5 bg-white"
                />
              )}
              <span className="text-sm font-black text-slate-900">{brandName} Scanner</span>
            </div>
          ) : (
            <Link href="/" className="flex items-center gap-2">
              <Image
                src="/logo.png"
                alt="Bintarti"
                width={28}
                height={28}
                className="w-7 h-7 rounded-lg object-contain border border-slate-200 p-0.5 bg-white"
              />
              <span className="text-sm font-black text-slate-900">Bintarti Scanner</span>
            </Link>
          )}

          {!isWhiteLabel && (
            <div className="flex items-center gap-4 text-xs font-bold text-slate-600">
              <Link
                href="/cek-undangan"
                className="hover:text-slate-900 transition-colors"
              >
                Panel Undangan
              </Link>
              <Link
                href="/"
                className="hover:text-slate-900 transition-colors inline-flex items-center gap-1"
              >
                <Home className="w-3.5 h-3.5" /> Beranda
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6">
        <Suspense
          fallback={
            <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/90 p-10 text-center shadow-xs flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-7 h-7 animate-spin text-slate-900" />
              <p className="text-xs text-slate-500 font-semibold">Memuat scanner...</p>
            </div>
          }
        >
          <ScannerContent onBrandingResolved={setBranding} />
        </Suspense>
      </main>
    </div>
  );
}
