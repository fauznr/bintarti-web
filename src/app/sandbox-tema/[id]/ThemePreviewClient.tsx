"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useParams, useSearchParams } from "next/navigation";
import { safeDecodeWeddingGuest } from "@/components/wedding/weddingHelpers";
import WeddingThemeRouter, { type WeddingThemeKey } from "@/components/wedding/WeddingThemeRouter";
import KhitanThemeRouter from "@/components/khitan/KhitanThemeRouter";
import { normalizeKhitanTheme, type KhitanThemeKey } from "@/components/khitan/khitanThemes";
import BirthdayThemeRouter from "@/components/birthday/BirthdayThemeRouter";
import { normalizeBirthdayTheme, type BirthdayThemeKey } from "@/components/birthday/birthdayThemes";
import type { PublicInvitationPayload } from "@/utils/publicInvitation";

const ClassicThemePreview = dynamic(
  () => import("@/components/sandbox/ClassicThemePreview"),
  {
    loading: () => (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center font-sans">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-500 mt-4">Memuat undangan...</p>
      </div>
    ),
  }
);

export const DEMO_WEDDING_IDS = new Set<WeddingThemeKey>([
  "wedding-1",
  "wedding-2",
  "wedding-3",
  "wedding-4",
  "wedding-5",
  "wedding-6",
  "wedding-7",
  "wedding-8",
]);

export const DEMO_KHITAN_IDS = new Set<KhitanThemeKey>([
  "khitan-1",
  "khitan-2",
  "khitan-3",
  "khitan-4",
  "khitan-5",
  "khitan-6",
  "khitan-7",
  "khitan-8",
]);

export const DEMO_BIRTHDAY_IDS = new Set<BirthdayThemeKey>([
  "birthday-1",
  "birthday-2",
  "birthday-3",
  "birthday-4",
  "birthday-5",
  "birthday-6",
  "birthday-7",
  "birthday-8",
]);

export const DEMO_CLASSIC_IDS = new Set([
  "aqiqah-1",
]);

function normalizeWeddingTheme(rawTheme?: string | null): WeddingThemeKey {
  const normalized = (rawTheme || "wedding-1").toLowerCase().replace(/\s+/g, "-");
  if (DEMO_WEDDING_IDS.has(normalized as WeddingThemeKey)) {
    return normalized as WeddingThemeKey;
  }
  return "wedding-1";
}

function resolveGuestFromWindow(searchParams: URLSearchParams, fallback: string): string {
  const toParam =
    searchParams.get("to") || searchParams.get("name") || searchParams.get("guest");
  if (toParam && toParam.trim()) {
    const decoded = safeDecodeWeddingGuest(toParam);
    if (decoded && decoded !== "Tamu Undangan") return decoded;
  }

  if (typeof window !== "undefined") {
    const hash = window.location.hash;
    if (hash && hash.length > 1) {
      const decoded = safeDecodeWeddingGuest(hash.substring(1));
      if (decoded && decoded !== "Tamu Undangan") return decoded;
    }
  }
  return fallback;
}

interface ThemePreviewClientProps {
  initialInvitation?: PublicInvitationPayload | null;
  initialBaseTemplateConfig?: string | null;
  initialNotFound?: boolean;
}

export default function ThemePreviewClient({
  initialInvitation = null,
  initialBaseTemplateConfig = null,
  initialNotFound = false,
}: ThemePreviewClientProps) {
  const params = useParams();
  const searchParams = useSearchParams();
  const themeId = (params.id as string) || "";

  const isDemoWedding = DEMO_WEDDING_IDS.has(themeId as WeddingThemeKey);
  const isDemoKhitan = DEMO_KHITAN_IDS.has(themeId as KhitanThemeKey);
  const isDemoBirthday = DEMO_BIRTHDAY_IDS.has(themeId as BirthdayThemeKey);
  const isDemoClassic = DEMO_CLASSIC_IDS.has(themeId);
  const isCustomClassicPrefix = themeId.startsWith("aqiqah_");
  const isCustomBirthdayPrefix = themeId.startsWith("birthday_");
  const isCustomKhitanPrefix = themeId.startsWith("khitan_");
  const isCustomWeddingPrefix = themeId.startsWith("wedding_");
  const isCustomGenericPrefix = themeId.startsWith("custom_");

  const needsRouterFetch =
    isCustomWeddingPrefix ||
    isCustomKhitanPrefix ||
    isCustomBirthdayPrefix ||
    isCustomGenericPrefix;
  const hasServerData = Boolean(initialInvitation && initialInvitation.id === themeId);

  const [invitationData, setInvitationData] = useState<any>(hasServerData ? initialInvitation : null);
  const [loading, setLoading] = useState<boolean>(
    needsRouterFetch && !hasServerData && !initialNotFound
  );
  const [errorMsg, setErrorMsg] = useState<string>(
    initialNotFound && needsRouterFetch ? "Data undangan tidak ditemukan." : ""
  );
  const [guestName, setGuestName] = useState<string>(
    isDemoWedding || isDemoKhitan || isDemoBirthday ? "Budi Setiawan" : "Tamu Undangan"
  );

  // Resolve guest name from ?to= / ?name= / #hash
  useEffect(() => {
    const fallback =
      isDemoWedding || isDemoKhitan || isDemoBirthday ? "Budi Setiawan" : "Tamu Undangan";
    setGuestName(resolveGuestFromWindow(searchParams, fallback));
  }, [searchParams, isDemoWedding, isDemoKhitan, isDemoBirthday]);

  // Fallback client fetch ONLY if SSR did not prefetch this invitation
  useEffect(() => {
    if (!needsRouterFetch || !themeId || hasServerData || initialNotFound) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setErrorMsg("");

    (async () => {
      try {
        const res = await fetch(`/api/invitations/public?id=${encodeURIComponent(themeId)}`);
        const data = res.ok ? await res.json().catch(() => null) : null;

        if (cancelled) return;
        if (!res.ok || !data) {
          setErrorMsg("Gagal memuat data undangan kustom.");
        } else {
          setInvitationData(data);
        }
      } catch (e: any) {
        if (!cancelled) {
          setErrorMsg(e?.message || "Terjadi kesalahan koneksi.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [themeId, needsRouterFetch, hasServerData, initialNotFound]);

  // 1. Demo Wedding (instant, zero Classic bundle)
  if (isDemoWedding) {
    return (
      <WeddingThemeRouter
        activeTheme={themeId as WeddingThemeKey}
        guestName={guestName}
        themeId={themeId}
      />
    );
  }

  // 1b. Demo Khitan 1-8 (dedicated bespoke Khitan architecture, zero Classic bundle)
  if (isDemoKhitan) {
    return (
      <KhitanThemeRouter
        activeTheme={themeId as KhitanThemeKey}
        guestName={guestName}
        themeId={themeId}
      />
    );
  }

  // 1c. Demo Birthday 1-8 (dedicated modern Birthday architecture, zero Classic bundle)
  if (isDemoBirthday) {
    return (
      <BirthdayThemeRouter
        activeTheme={themeId as BirthdayThemeKey}
        guestName={guestName}
        themeId={themeId}
      />
    );
  }

  // 2. Demo Classic or Custom Classic (aqiqah_) — dynamically load ClassicThemePreview
  if (isDemoClassic || isCustomClassicPrefix) {
    return (
      <ClassicThemePreview
        initialInvitationData={hasServerData ? initialInvitation : null}
        initialBaseTemplateConfig={initialBaseTemplateConfig}
      />
    );
  }

  // 3. Unknown route slug
  if (!needsRouterFetch) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center font-sans">
        <h2 className="text-xl font-bold text-slate-800">Tema Tidak Ditemukan</h2>
        <p className="text-sm text-slate-500 mt-1 max-w-sm">
          Maaf, tautan undangan yang Anda tuju tidak tersedia atau penulisan namanya kurang tepat.
        </p>
        <Link
          href="/"
          className="mt-4 px-4 py-2 bg-slate-950 hover:bg-slate-800 transition-colors text-white rounded-xl text-xs font-bold shadow-sm"
        >
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  // 4. Custom Wedding or Generic Custom loading / error states
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center font-sans">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-500 mt-4">Memuat data undangan kustom Anda...</p>
      </div>
    );
  }

  if (errorMsg || !invitationData) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center font-sans">
        <h2 className="text-xl font-bold text-slate-800">Undangan Tidak Ditemukan</h2>
        <p className="text-sm text-slate-500 mt-1 max-w-sm">
          {errorMsg || "Data undangan tidak tersedia."}
        </p>
        <Link
          href="/"
          className="mt-4 px-4 py-2 bg-slate-950 hover:bg-slate-800 transition-colors text-white rounded-xl text-xs font-bold shadow-sm"
        >
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  // Block public access to unapproved reseller client self-orders until reseller activates them
  if (invitationData.status === "Menunggu Konfirmasi" && invitationData.reseller_id) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center font-sans">
        <div className="max-w-sm bg-white border border-slate-200 rounded-3xl p-8 shadow-xs space-y-2">
          <h2 className="text-lg font-black text-slate-900">Undangan Sedang Diproses</h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            Pesanan undangan ini sedang menunggu konfirmasi aktivasi dari admin pengelola. Silakan
            coba buka kembali beberapa saat lagi.
          </p>
        </div>
      </div>
    );
  }

  const isWeddingRecord =
    isCustomWeddingPrefix ||
    invitationData.type === "Wedding" ||
    String(invitationData.theme || "").toLowerCase().includes("wedding");

  if (isWeddingRecord) {
    return (
      <WeddingThemeRouter
        activeTheme={normalizeWeddingTheme(invitationData.theme)}
        invitationData={invitationData}
        guestName={guestName}
        themeId={themeId}
      />
    );
  }

  const isKhitanRecord =
    isCustomKhitanPrefix ||
    invitationData.type === "Khitan" ||
    String(invitationData.theme || "").toLowerCase().includes("khitan");

  if (isKhitanRecord) {
    return (
      <KhitanThemeRouter
        activeTheme={normalizeKhitanTheme(invitationData.theme)}
        invitationData={invitationData}
        guestName={guestName}
        themeId={themeId}
      />
    );
  }

  const isBirthdayRecord =
    isCustomBirthdayPrefix ||
    invitationData.type === "Birthday" ||
    String(invitationData.theme || "").toLowerCase().includes("birthday");

  if (isBirthdayRecord) {
    return (
      <BirthdayThemeRouter
        activeTheme={normalizeBirthdayTheme(invitationData.theme)}
        invitationData={invitationData}
        guestName={guestName}
        themeId={themeId}
      />
    );
  }

  // Fallback for custom_* Aqiqah invitations
  return (
    <ClassicThemePreview
      initialInvitationData={invitationData}
      initialBaseTemplateConfig={initialBaseTemplateConfig}
    />
  );
}
