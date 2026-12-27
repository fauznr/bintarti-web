"use client";

import { useEffect, useRef, useState, useMemo, useCallback, Suspense } from "react";
import Image from "next/image";
import BrandedLoader from "@/components/BrandedLoader";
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
  Store,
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
      <section className="synthai-hero-surface rounded-xl flex-1 w-full flex items-center justify-center px-4 pt-24 pb-10 sm:pt-28 sm:pb-14">
        <div className="w-full max-w-md bg-white/95 backdrop-blur-md rounded-2xl border border-white p-7 sm:p-9 text-center shadow-[0_14px_38px_-16px_rgba(23,23,23,0.12)] space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-[#F7EFF7] text-[#171717] flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-medium tracking-[-0.02em] text-[#171717]">
              Tautan Scanner Tidak Valid
            </h1>
            <p className="text-[#737373] text-xs mt-1.5 leading-relaxed">
              Gunakan tautan Scanner Penerima Tamu resmi dari Panel Kelola Undangan Anda.
            </p>
          </div>
          <Link
            href="/cek-undangan"
            className="w-full py-3 rounded-lg bg-black hover:bg-[#404040] text-white font-medium text-xs uppercase tracking-[0.06em] inline-flex items-center justify-center gap-2 transition-colors"
          >
            Cari Undangan Saya
          </Link>
        </div>
      </section>
    );
  }

  // PIN Authentication Screen
  if (!isAuthorized) {
    return (
      <section className="synthai-hero-surface rounded-xl flex-1 w-full flex items-center justify-center px-4 pt-24 pb-10 sm:pt-28 sm:pb-14">
        <div className="w-full max-w-md bg-white/95 backdrop-blur-md rounded-2xl border border-white p-7 sm:p-9 text-center shadow-[0_14px_38px_-16px_rgba(23,23,23,0.12)]">
          <form onSubmit={handlePinSubmit} className="space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-[#EBEBFC] text-[#171717] flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-[#EDF4EA] text-[#171717] text-[11px] font-medium uppercase tracking-[0.08em]">
                Scanner Penerima Tamu PRO
              </span>
              <h1 className="text-2xl font-medium tracking-[-0.02em] text-[#171717] mt-2.5">
                Otorisasi PIN
              </h1>
              <p className="text-[#737373] text-xs mt-1.5 leading-relaxed">
                Masukkan PIN Resepsionis dari panel kelola undangan untuk mengaktifkan scanner.
              </p>
            </div>

            <div className="space-y-2 text-left">
              <label className="text-xs font-medium text-[#171717] block text-center">
                PIN Resepsionis (4 Digit)
              </label>
              <input
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="one-time-code"
                placeholder="Masukkan 4 digit PIN"
                maxLength={6}
                value={pin}
                disabled={isSubmittingPin}
                onChange={(e) => {
                  setPin(e.target.value);
                  if (pinErrorMsg) setPinErrorMsg(null);
                }}
                className={`w-full h-13 px-4 rounded-xl border text-center focus:outline-none focus:ring-4 bg-[#FAFAFA] focus:bg-white transition-all placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-neutral-400 ${
                  pin
                    ? "font-semibold text-xl tracking-[0.35em]"
                    : "font-normal text-sm tracking-normal"
                } ${
                  pinErrorMsg
                    ? "border-red-400 focus:ring-red-100 text-red-700"
                    : "border-neutral-200 focus:ring-[#EBEBFC] focus:border-[#171717] text-[#171717]"
                }`}
              />
              {pinErrorMsg && (
                <p className="text-xs text-red-600 font-medium bg-red-50 border border-red-100 rounded-xl px-3 py-2 flex items-center justify-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{pinErrorMsg}</span>
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmittingPin || !pin.trim()}
              className="w-full py-3.5 rounded-lg bg-black hover:bg-[#404040] disabled:opacity-45 text-white font-medium text-xs sm:text-sm uppercase tracking-[0.06em] transition-colors cursor-pointer flex items-center justify-center gap-2"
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
      </section>
    );
  }

  // Expired Invitation Screen
  if (isExpired) {
    return (
      <section className="synthai-hero-surface rounded-xl flex-1 w-full flex items-center justify-center px-4 pt-24 pb-10 sm:pt-28 sm:pb-14">
        <div className="w-full max-w-md bg-white/95 backdrop-blur-md rounded-2xl border border-white p-7 sm:p-9 text-center shadow-[0_14px_38px_-16px_rgba(23,23,23,0.12)] space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-medium tracking-[-0.02em] text-[#171717]">
              Masa Aktif Undangan Berakhir
            </h1>
            <p className="text-[#737373] text-xs mt-2 leading-relaxed">
              Undangan ini telah kedaluwarsa pada{" "}
              <strong className="text-[#171717]">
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
            className="w-full py-3 rounded-lg border border-[#171717] bg-white hover:bg-[#F5F5F5] text-[#171717] font-medium text-xs uppercase tracking-[0.06em] cursor-pointer transition-colors"
          >
            Keluar dari Scanner
          </button>
        </div>
      </section>
    );
  }

  // Active Scanner Dashboard (SynthAI Bento Layout matching Landing Page)
  return (
    <div className="w-full space-y-3 flex-1 flex flex-col">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-20 right-4 left-4 sm:left-auto z-50 flex justify-center sm:justify-end pointer-events-none">
          <div
            className={`pointer-events-auto flex items-center gap-2 px-4 py-3 rounded-2xl shadow-xl text-xs font-medium border max-w-md ${
              toast.type === "error"
                ? "bg-red-600 text-white border-red-700"
                : "bg-black text-white border-neutral-800"
            }`}
          >
            {toast.type === "error" ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-[#D9F99D] shrink-0" />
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

      {/* Pastel Iridescent Event Hero Bar */}
      <section className="synthai-hero-surface rounded-xl pt-22 pb-5 sm:pt-24 sm:pb-6 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto bg-white/85 backdrop-blur-md rounded-2xl border border-white p-4 sm:px-6 sm:py-4 shadow-[0_10px_28px_-14px_rgba(23,23,23,0.08)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-[#EDF4EA] text-emerald-800 text-[10px] font-medium uppercase tracking-wider">
                Scanner Aktif
              </span>
              <span className="text-xs font-medium text-[#737373]">
                Hadir:{" "}
                <strong className="text-[#171717] tabular-nums">{presentGuests.length}</strong> /{" "}
                <span className="tabular-nums">{allGuests.length}</span> Tamu
              </span>
            </div>
            <h1 className="text-base sm:text-xl font-medium tracking-[-0.02em] text-[#171717] truncate mt-1">
              {eventLabel}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
            {activeMode === "qr" && (
              <button
                type="button"
                onClick={handleToggleCamera}
                disabled={scanStatus === "processing"}
                className="px-3 py-2 rounded-lg bg-[#F5F5F5] hover:bg-neutral-200/80 text-[#171717] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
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
              className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                soundEnabled
                  ? "bg-[#EDF4EA] border-emerald-200 text-emerald-700"
                  : "bg-white border-neutral-200 text-neutral-400"
              }`}
              title={soundEnabled ? "Suara Beep Aktif" : "Suara Beep Mati"}
              aria-label="Toggle suara beep"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => loadGuests(resolvedId || invitationId)}
              className="p-2 rounded-lg bg-white border border-neutral-200 hover:bg-[#F5F5F5] text-[#525252] cursor-pointer transition-colors"
              title="Segarkan daftar tamu"
              aria-label="Segarkan daftar tamu"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingGuests ? "animate-spin" : ""}`} />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-2 rounded-lg bg-red-50 hover:bg-red-600 text-red-600 hover:text-white border border-red-100 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Kunci & Keluar Scanner"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Kunci</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main 2-Column Responsive Bento Card */}
      <section className="bg-white rounded-xl px-4 sm:px-6 py-5 sm:py-7 flex-1">
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Scanner / Manual Check-in Panel */}
          <div className="lg:col-span-7 bg-[#FAFAFA] rounded-2xl border border-neutral-200/80 p-4 sm:p-5 space-y-4">
            {/* SynthAI Pill Mode Switcher: Pindai QR vs Check-in Manual */}
            <div className="grid grid-cols-2 gap-1 bg-white p-1 rounded-full border border-neutral-200/80">
              <button
                type="button"
                onClick={() => setActiveMode("qr")}
                className={`py-2.5 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  activeMode === "qr"
                    ? "bg-black text-white shadow-xs"
                    : "text-[#737373] hover:text-[#171717]"
                }`}
              >
                <QrCode className="w-4 h-4" /> Pindai QR Code
              </button>
              <button
                type="button"
                onClick={() => setActiveMode("manual")}
                className={`py-2.5 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  activeMode === "manual"
                    ? "bg-black text-white shadow-xs"
                    : "text-[#737373] hover:text-[#171717]"
                }`}
              >
                <UserCheck className="w-4 h-4" /> Check-in Manual
              </button>
            </div>

            {activeMode === "qr" ? (
              <div className="space-y-3">
                {/* Camera Viewport */}
                <div className="relative w-full max-w-md mx-auto aspect-square rounded-2xl overflow-hidden bg-black border border-neutral-200 flex items-center justify-center">
                  <div
                    id={scannerContainerId}
                    className="w-full h-full [&_video]:object-cover [&_video]:w-full [&_video]:h-full"
                  />

                  {/* Starting Camera State */}
                  {scanStatus === "starting" && (
                    <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center gap-2.5 text-white z-10 p-6">
                      <Loader2 className="w-8 h-8 animate-spin text-white" />
                      <span className="text-xs font-medium">Mengaktifkan kamera...</span>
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
                      <div className="absolute bottom-3.5 bg-black/75 px-3.5 py-1.5 rounded-full text-[11px] font-medium text-white inline-flex items-center gap-1.5 border border-white/15">
                        <Camera className="w-3.5 h-3.5" /> Arahkan QR Code tamu ke dalam kotak
                      </div>
                    </div>
                  )}

                  {/* Processing Overlay */}
                  {scanStatus === "processing" && (
                    <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center gap-3 z-20 p-6 text-white">
                      <Loader2 className="w-9 h-9 animate-spin text-white" />
                      <span className="text-xs font-medium">Memverifikasi data tamu...</span>
                    </div>
                  )}

                  {/* Success Overlay */}
                  {scanStatus === "success" && scannedGuest && (
                    <div className="absolute inset-0 bg-emerald-600 flex flex-col items-center justify-center p-6 text-white z-20 text-center">
                      <div className="w-14 h-14 rounded-full bg-white text-emerald-600 flex items-center justify-center mb-3 shadow-md">
                        <CheckCircle2 className="w-8 h-8" />
                      </div>
                      <p className="text-xs font-medium uppercase tracking-wider text-emerald-100">
                        Check-in Berhasil
                      </p>
                      <h2 className="text-lg sm:text-xl font-semibold mt-1 break-words max-w-full">
                        {scannedGuest.name}
                      </h2>
                      <button
                        type="button"
                        onClick={() => startScanning()}
                        className="mt-5 px-5 py-2.5 rounded-lg bg-white text-emerald-700 hover:bg-emerald-50 font-medium text-xs inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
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
                      <p className="text-xs font-medium uppercase tracking-wider text-amber-50">
                        Sudah Check-in Sebelumnya
                      </p>
                      <h2 className="text-lg sm:text-xl font-semibold mt-1 break-words max-w-full">
                        {duplicateGuest.name}
                      </h2>
                      {duplicateGuest.checkinTime && (
                        <p className="text-xs text-amber-50 mt-1 font-medium">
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
                        className="mt-5 px-5 py-2.5 rounded-lg bg-white text-amber-700 hover:bg-amber-50 font-medium text-xs inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                      >
                        <QrCode className="w-4 h-4" /> Scan Tamu Berikutnya
                      </button>
                    </div>
                  )}

                  {/* Error Overlay */}
                  {scanStatus === "error" && (
                    <div className="absolute inset-0 bg-red-600 flex flex-col items-center justify-center p-6 text-white z-20 text-center">
                      <div className="w-14 h-14 rounded-full bg-white text-red-600 flex items-center justify-center mb-3 shadow-md">
                        <AlertCircle className="w-8 h-8" />
                      </div>
                      <h2 className="text-base font-semibold uppercase">Pemindaian Gagal</h2>
                      <p className="text-xs text-red-50 mt-1.5 leading-relaxed max-w-xs">
                        {scanErrorMsg}
                      </p>
                      <div className="flex flex-wrap justify-center gap-2 mt-5">
                        <button
                          type="button"
                          onClick={() => startScanning()}
                          className="px-4 py-2 rounded-lg bg-white text-red-700 hover:bg-red-50 font-medium text-xs inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" /> Ulangi Pindai
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveMode("manual")}
                          className="px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 border border-white/25 text-white font-medium text-xs inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <UserCheck className="w-3.5 h-3.5" /> Check-in Manual
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <p className="text-[11px] text-[#737373] text-center">
                  Tamu lupa membawa QR Code? Beralih ke tab{" "}
                  <button
                    type="button"
                    onClick={() => setActiveMode("manual")}
                    className="font-medium text-[#171717] underline cursor-pointer"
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
                  className="p-3.5 rounded-xl bg-white border border-neutral-200/80 space-y-2"
                >
                  <label className="text-[11px] font-medium text-[#171717] uppercase tracking-[0.08em] flex items-center gap-1.5">
                    <UserPlus className="w-3.5 h-3.5 text-[#737373]" />
                    Catat Tamu Langsung (Belum Terdaftar)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Ketik nama tamu walk-in..."
                      value={walkInName}
                      onChange={(e) => setWalkInName(e.target.value)}
                      className="flex-1 min-w-0 px-3.5 py-2.5 rounded-lg border border-neutral-200 bg-[#FAFAFA] focus:bg-white focus:border-[#171717] text-xs text-[#171717] focus:outline-none transition-colors"
                    />
                    <button
                      type="submit"
                      disabled={isAddingWalkIn || !walkInName.trim()}
                      className="px-4 py-2.5 rounded-lg bg-black hover:bg-[#404040] disabled:opacity-45 text-white text-xs font-medium inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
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
                      <Search className="w-4 h-4 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Cari nama tamu terdaftar..."
                        value={manualSearch}
                        onChange={(e) => setManualSearch(e.target.value)}
                        className="w-full pl-9 pr-8 py-2 rounded-full border border-neutral-200 text-xs bg-white text-[#171717] focus:outline-none focus:border-[#171717] transition-colors"
                      />
                      {manualSearch && (
                        <button
                          type="button"
                          onClick={() => setManualSearch("")}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#737373] hover:text-[#171717] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="inline-flex rounded-full bg-white border border-neutral-200/80 p-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setManualFilter("pending")}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                          manualFilter === "pending"
                            ? "bg-black text-white"
                            : "text-[#737373] hover:text-[#171717]"
                        }`}
                      >
                        Belum Hadir ({allGuests.length - presentGuests.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setManualFilter("all")}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                          manualFilter === "all"
                            ? "bg-black text-white"
                            : "text-[#737373] hover:text-[#171717]"
                        }`}
                      >
                        Semua ({allGuests.length})
                      </button>
                    </div>
                  </div>

                  {filteredManualGuests.length === 0 ? (
                    <div className="py-10 text-center bg-white rounded-xl border border-neutral-200/70 text-xs text-[#737373] font-medium">
                      {allGuests.length === 0
                        ? "Belum ada daftar tamu terdaftar. Gunakan kotak Tamu Langsung di atas."
                        : "Tidak ada tamu yang cocok dengan pencarian."}
                    </div>
                  ) : (
                    <div className="max-h-80 overflow-y-auto divide-y divide-neutral-100 border border-neutral-200/80 rounded-xl bg-white">
                      {filteredManualGuests.map((guest, idx) => (
                        <div
                          key={guest.code || idx}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-white hover:bg-[#FAFAFA] transition-colors"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-[#171717] truncate">
                              {guest.name}
                            </p>
                            <p className="text-[10px] text-[#737373]">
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
                            <span className="px-2.5 py-1 rounded-full bg-[#EDF4EA] text-emerald-800 text-[11px] font-medium shrink-0">
                              Hadir
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleManualCheckIn(guest)}
                              disabled={checkingInCode === guest.code}
                              className="px-3 py-1.5 rounded-lg bg-black hover:bg-[#404040] text-white text-[11px] font-medium inline-flex items-center gap-1 shrink-0 disabled:opacity-50 cursor-pointer transition-colors"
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
          <div className="lg:col-span-5 bg-[#FAFAFA] rounded-2xl border border-neutral-200/80 p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-[#EBEBFC] text-[#171717] flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </span>
                <h2 className="text-sm font-medium text-[#171717]">
                  Log Kehadiran ({presentGuests.length})
                </h2>
              </div>
              <span className="text-[10px] font-medium text-[#737373] uppercase tracking-wider">
                Terbaru
              </span>
            </div>

            {presentGuests.length > 5 && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari di log kehadiran..."
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  className="w-full pl-8 pr-7 py-2 rounded-full border border-neutral-200 text-xs bg-white text-[#171717] focus:outline-none focus:border-[#171717]"
                />
                {logSearch && (
                  <button
                    type="button"
                    onClick={() => setLogSearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#737373] hover:text-[#171717] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {filteredLogGuests.length === 0 ? (
              <div className="py-10 text-center text-[#737373] text-xs font-medium bg-white rounded-xl border border-neutral-200/70">
                {presentGuests.length === 0
                  ? "Belum ada tamu yang check-in."
                  : "Nama tamu tidak ditemukan di log."}
              </div>
            ) : (
              <div className="max-h-72 lg:max-h-[420px] overflow-y-auto divide-y divide-neutral-100 border border-neutral-200/80 rounded-xl bg-white">
                {filteredLogGuests.map((guest, idx) => (
                  <div
                    key={guest.code || idx}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-white hover:bg-[#FAFAFA] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#171717] truncate">{guest.name}</p>
                    </div>
                    <span className="text-[10px] font-medium font-mono text-emerald-800 bg-[#EDF4EA] px-2.5 py-0.5 rounded-full shrink-0">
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
      </section>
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
  const footerText =
    branding?.footerText ||
    `© ${new Date().getFullYear()} ${isWhiteLabel ? brandName : "Bintarti"}. All rights reserved.`;

  return (
    <div className="min-h-screen bg-[#F5F5F5] text-[#171717] flex flex-col">
      {/* Floating Glass Pill Navbar — Matching Bintarti Landing Page */}
      <header className="fixed top-3 sm:top-4 inset-x-0 z-40 px-3 sm:px-6 pointer-events-none">
        <div className="relative pointer-events-auto max-w-5xl mx-auto h-14 sm:h-[60px] px-3 sm:px-4 rounded-2xl sm:rounded-full bg-white/85 backdrop-blur-xl border border-slate-200/85 shadow-[0_12px_32px_-12px_rgba(15,23,42,0.14)] flex items-center justify-between gap-4">
          {isWhiteLabel ? (
            <div className="flex items-center gap-2.5 pl-0.5">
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
                  Scanner Buku Tamu PRO
                </span>
              </div>
            </div>
          ) : (
            <Link href="/" className="flex items-center gap-2.5 pl-0.5">
              <div className="w-9 h-9 rounded-full overflow-hidden border border-slate-200/90 flex items-center justify-center bg-white p-0.5 shadow-2xs">
                <Image
                  src="/logo.png"
                  alt="Bintarti"
                  width={36}
                  height={36}
                  className="w-full h-full object-contain"
                  priority
                />
              </div>
              <div className="flex flex-col">
                <span className="text-[15px] font-semibold tracking-tight text-slate-950 leading-none">
                  Bintarti
                </span>
                <span className="text-[10px] text-slate-500 font-medium mt-0.5">
                  Scanner Buku Tamu PRO
                </span>
              </div>
            </Link>
          )}

          {!isWhiteLabel ? (
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <Link
                href="/cek-undangan"
                className="px-3 py-1.5 rounded-full hover:bg-slate-100/90 hover:text-slate-950 transition-colors"
              >
                Panel Undangan
              </Link>
              <Link
                href="/"
                className="px-3 py-1.5 rounded-full hover:bg-slate-100/90 hover:text-slate-950 transition-colors inline-flex items-center gap-1"
              >
                <Home className="w-3.5 h-3.5" /> Beranda
              </Link>
            </div>
          ) : (
            <span className="px-3 py-1 rounded-full bg-[#EBEBFC] text-[#171717] text-[11px] font-medium">
              Scanner PRO
            </span>
          )}
        </div>
      </header>

      {/* SynthAI Outer Bento Frame */}
      <div className="p-2.5 sm:p-3 space-y-3 flex-1 flex flex-col">
        <main className="flex-1 flex flex-col">
          <Suspense
            fallback={
              <section className="synthai-hero-surface rounded-xl flex-1 flex items-center justify-center px-4 pt-24 pb-10">
                <div className="w-full max-w-md bg-white/95 rounded-2xl border border-white p-6 text-center shadow-[0_14px_38px_-16px_rgba(23,23,23,0.12)]">
                  <BrandedLoader fullScreen={false} delayed className="py-6" />
                </div>
              </section>
            }
          >
            <ScannerContent onBrandingResolved={setBranding} />
          </Suspense>
        </main>

        {/* Compact SynthAI Dark Footer Frame (hidden if white-label hides footer) */}
        {!branding?.hideFooter && (
          <footer className="bg-black rounded-[22px] px-5 sm:px-8 py-5 text-neutral-400">
            <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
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
