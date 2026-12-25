"use client";

import React, { useEffect, useState } from "react";

const BRAND_CACHE_KEY = "bintarti_active_brand_v1";

interface CachedBrand {
  brandName: string;
  logoUrl: string;
  isWhiteLabel: boolean;
  host: string;
  slug?: string;
}

const RESERVED_SUBS = new Set([
  "www",
  "admin",
  "api",
  "app",
  "reseller",
  "formulir",
  "katalog",
  "demo",
  "checkin",
]);

function detectHostContext(): {
  host: string;
  isResellerDomain: boolean;
  isResellerPath: boolean;
  tokoSlug: string;
} {
  if (typeof window === "undefined") {
    return { host: "", isResellerDomain: false, isResellerPath: false, tokoSlug: "" };
  }
  const host = window.location.hostname.toLowerCase();
  const pathname = window.location.pathname.toLowerCase();

  const isPrimary =
    host === "bintarti.store" ||
    host === "www.bintarti.store" ||
    host === "localhost" ||
    host === "127.0.0.1" ||
    host.endsWith(".vercel.app");

  let isResellerDomain = false;
  if (!isPrimary) {
    if (host.endsWith(".bintarti.store")) {
      const sub = host.slice(0, -".bintarti.store".length);
      isResellerDomain = Boolean(sub && !sub.includes(".") && !RESERVED_SUBS.has(sub));
    } else {
      isResellerDomain = true;
    }
  }

  const tokoMatch = pathname.match(/^\/toko\/([^/]+)/);
  const tokoSlug = tokoMatch ? decodeURIComponent(tokoMatch[1]).toLowerCase() : "";
  const isResellerPath = Boolean(tokoSlug) || pathname.startsWith("/reseller");

  return { host, isResellerDomain, isResellerPath, tokoSlug };
}

/**
 * Saves active reseller (or Bintarti) branding into sessionStorage so subsequent
 * route transitions & loading states immediately display the right logo with zero flicker.
 */
export function rememberActiveBrand(brand: {
  brandName?: string | null;
  logoUrl?: string | null;
  isWhiteLabel?: boolean;
  slug?: string | null;
}) {
  if (typeof window === "undefined") return;
  try {
    const payload: CachedBrand = {
      brandName: String(brand.brandName || "").trim(),
      logoUrl: String(brand.logoUrl || "").trim(),
      isWhiteLabel: Boolean(brand.isWhiteLabel),
      host: window.location.hostname.toLowerCase(),
      slug: String(brand.slug || "").trim().toLowerCase(),
    };
    window.sessionStorage.setItem(BRAND_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // ignore private browsing quota errors
  }
}

export function clearActiveBrand() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(BRAND_CACHE_KEY);
  } catch {
    // ignore
  }
}

export interface BrandedLoaderProps {
  /** Explicit brand logo URL (takes priority over auto-detection) */
  logoUrl?: string | null;
  /** Explicit brand name (used for alt text & monogram fallback when logo is empty) */
  brandName?: string | null;
  /** Explicitly marks white-label context so Bintarti logo never leaks */
  isWhiteLabel?: boolean;
  /** Short muted status label beneath the hairline progress bar */
  label?: string;
  /** Light (white/slate) or Dark (obsidian) surface */
  variant?: "light" | "dark";
  /** Full viewport screen vs inline card container */
  fullScreen?: boolean;
  /** Delay fade-in by 120ms to prevent flicker on instant cached transitions */
  delayed?: boolean;
  /** Automatically pick reseller cached brand on reseller domains/paths or Bintarti on main site */
  autoDetectBrand?: boolean;
  className?: string;
}

export default function BrandedLoader({
  logoUrl,
  brandName,
  isWhiteLabel,
  label,
  variant = "light",
  fullScreen = true,
  delayed = false,
  autoDetectBrand = true,
  className = "",
}: BrandedLoaderProps) {
  const [resolved, setResolved] = useState<{
    logo: string;
    name: string;
    whiteLabel: boolean;
    ready: boolean;
  }>(() => {
    // When explicit props are provided, render immediately with zero hydration shift
    if (logoUrl !== undefined || brandName !== undefined || isWhiteLabel !== undefined) {
      return {
        logo: String(logoUrl || "").trim() || (isWhiteLabel ? "" : "/logo.png"),
        name: String(brandName || "").trim() || (isWhiteLabel ? "" : "Bintarti"),
        whiteLabel: Boolean(isWhiteLabel),
        ready: true,
      };
    }
    return {
      logo: "",
      name: "",
      whiteLabel: false,
      ready: false,
    };
  });

  const [imgFailed, setImgFailed] = useState(false);

  // Keep synced when explicit props change
  useEffect(() => {
    if (logoUrl !== undefined || brandName !== undefined || isWhiteLabel !== undefined) {
      setImgFailed(false);
      setResolved({
        logo: String(logoUrl || "").trim() || (isWhiteLabel ? "" : "/logo.png"),
        name: String(brandName || "").trim() || (isWhiteLabel ? "" : "Bintarti"),
        whiteLabel: Boolean(isWhiteLabel),
        ready: true,
      });
    }
  }, [logoUrl, brandName, isWhiteLabel]);

  // Auto-detect brand from host/path + sessionStorage cache when no explicit props are supplied
  useEffect(() => {
    if (!autoDetectBrand) return;
    if (logoUrl !== undefined || brandName !== undefined || isWhiteLabel !== undefined) return;

    const ctx = detectHostContext();
    let cached: CachedBrand | null = null;
    try {
      const raw = window.sessionStorage.getItem(BRAND_CACHE_KEY);
      if (raw) cached = JSON.parse(raw);
    } catch {
      cached = null;
    }

    if (ctx.isResellerDomain || ctx.isResellerPath) {
      const cacheMatches =
        cached &&
        cached.isWhiteLabel &&
        (ctx.tokoSlug
          ? !cached.slug || cached.slug === ctx.tokoSlug
          : cached.host === ctx.host);

      if (cacheMatches && cached) {
        setResolved({
          logo: cached.logoUrl || "",
          name: cached.brandName || "",
          whiteLabel: true,
          ready: true,
        });
      } else {
        // White-label context without cached logo yet: render clean neutral mark (never leak Bintarti logo)
        setResolved({
          logo: "",
          name: "",
          whiteLabel: true,
          ready: true,
        });
      }
      return;
    }

    // Main domain (Admin, Katalog, Formulir, Bintarti invitations)
    setResolved({
      logo: "/logo.png",
      name: "Bintarti",
      whiteLabel: false,
      ready: true,
    });
  }, [autoDetectBrand, logoUrl, brandName, isWhiteLabel]);

  const isDark = variant === "dark";
  const initialChar = resolved.name ? resolved.name.trim().charAt(0).toUpperCase() : "";

  const containerClasses = fullScreen
    ? `min-h-[100dvh] w-full flex flex-col items-center justify-center p-6 ${
        isDark ? "bg-[#09090B] text-white" : "bg-white text-slate-900"
      }`
    : `w-full py-16 px-6 flex flex-col items-center justify-center ${
        isDark ? "text-white" : "text-slate-900"
      }`;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`${containerClasses} ${delayed ? "brand-loader-delayed" : ""} ${className}`}
    >
      <div className="flex flex-col items-center justify-center gap-4">
        {/* Minimalist Logo Tile */}
        <div
          className={`brand-loader-breathe w-14 h-14 rounded-2xl border flex items-center justify-center overflow-hidden p-2 shadow-xs transition-opacity duration-200 ${
            isDark
              ? "bg-white/[0.06] border-white/15"
              : "bg-white border-slate-200/90"
          } ${resolved.ready ? "opacity-100" : "opacity-0"}`}
        >
          {resolved.logo && !imgFailed ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={resolved.logo}
              alt={resolved.name || "Logo"}
              onError={() => setImgFailed(true)}
              className="w-full h-full object-contain rounded-lg"
            />
          ) : initialChar ? (
            <span
              className={`text-xl font-black tracking-tight select-none ${
                isDark ? "text-white" : "text-slate-900"
              }`}
            >
              {initialChar}
            </span>
          ) : (
            <span
              className={`w-5 h-5 rounded-full border-[1.5px] ${
                isDark ? "border-white/40" : "border-slate-300"
              }`}
            />
          )}
        </div>

        {/* Ultra-thin Hairline Progress Bar */}
        <div
          className={`w-24 h-[2px] rounded-full overflow-hidden ${
            isDark ? "bg-white/15" : "bg-slate-200/90"
          }`}
        >
          <div
            className={`brand-loader-bar h-full w-1/2 rounded-full ${
              isDark ? "bg-white/85" : "bg-slate-900"
            }`}
          />
        </div>

        {/* Optional Muted Caption */}
        {label ? (
          <p
            className={`text-[11px] font-medium tracking-[0.14em] uppercase ${
              isDark ? "text-white/55" : "text-slate-400"
            }`}
          >
            {label}
          </p>
        ) : (
          <span className="sr-only">Memuat...</span>
        )}
      </div>
    </div>
  );
}
