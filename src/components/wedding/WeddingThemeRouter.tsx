"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { parseWeddingAudioUrl } from "./weddingHelpers";
import type { TenantBranding } from "@/utils/branding";
import BrandedLoader from "@/components/BrandedLoader";

const LightLoading = () => <BrandedLoader variant="light" delayed />;
const DarkLoading = () => <BrandedLoader variant="dark" delayed />;

const Wedding1View = dynamic(() => import("./Wedding1View"), { loading: DarkLoading });
const Wedding2View = dynamic(() => import("./Wedding2View"), { loading: LightLoading });
const Wedding3View = dynamic(() => import("./Wedding3View"), { loading: LightLoading });
const Wedding4View = dynamic(() => import("./Wedding4View"), { loading: LightLoading });
const Wedding5View = dynamic(() => import("./Wedding5View"), { loading: LightLoading });
const Wedding6View = dynamic(() => import("./Wedding6View"), { loading: LightLoading });
const Wedding7View = dynamic(() => import("./Wedding7View"), { loading: LightLoading });
const Wedding8View = dynamic(() => import("./Wedding8View"), { loading: LightLoading });
const Wedding9View = dynamic(() => import("./Wedding9View"), { loading: LightLoading });
const Wedding10View = dynamic(() => import("./Wedding10View"), { loading: DarkLoading });
const Wedding11View = dynamic(() => import("./Wedding11View"), { loading: LightLoading });
const Wedding12View = dynamic(() => import("./Wedding12View"), { loading: DarkLoading });

export type WeddingThemeKey =
  | "wedding-1"
  | "wedding-2"
  | "wedding-3"
  | "wedding-4"
  | "wedding-5"
  | "wedding-6"
  | "wedding-7"
  | "wedding-8"
  | "wedding-9"
  | "wedding-10"
  | "wedding-11"
  | "wedding-12";

interface WeddingThemeRouterProps {
  activeTheme: WeddingThemeKey;
  invitationData?: any;
  initialDemoMusic?: string | null;
  guestName: string;
  themeId: string;
}

export default function WeddingThemeRouter({
  activeTheme,
  invitationData,
  initialDemoMusic = null,
  guestName,
  themeId,
}: WeddingThemeRouterProps) {
  const searchParams = useSearchParams();
  const hasTriggeredDownload = useRef(false);
  const [branding, setBranding] = useState<TenantBranding | null>(null);

  useEffect(() => {
    // Use server-inlined branding from /api/invitations/public when available (saves 1 network round-trip)
    if (invitationData?.branding) {
      setBranding(invitationData.branding as TenantBranding);
      return;
    }

    const resellerId = invitationData?.reseller_id;
    const refSlug = searchParams.get("ref")?.trim();

    if (!resellerId && !refSlug) {
      setBranding(null);
      return;
    }

    const query = resellerId
      ? `resellerId=${encodeURIComponent(resellerId)}`
      : `slug=${encodeURIComponent(refSlug!)}`;

    let cancelled = false;
    fetch(`/api/branding?${query}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) setBranding(data as TenantBranding);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [invitationData?.branding, invitationData?.reseller_id, searchParams]);

  // Admin screenshot capture (?downloadCover=true) — lazily imports html-to-image only when requested
  useEffect(() => {
    const isDownloadCover = searchParams.get("downloadCover") === "true";
    const filename = searchParams.get("filename") || "cover";

    if (isDownloadCover && !hasTriggeredDownload.current) {
      hasTriggeredDownload.current = true;
      const timer = setTimeout(async () => {
        const el = document.getElementById("cover-section");
        if (!el) {
          window.opener?.postMessage("DOWNLOAD_COVER_ERROR_" + themeId, "*");
          if (window.parent !== window) {
            window.parent.postMessage("DOWNLOAD_COVER_ERROR_" + themeId, "*");
          }
          return;
        }
        try {
          const htmlToImage = await import("html-to-image");
          const dataUrl = await htmlToImage.toJpeg(el, {
            quality: 0.95,
            pixelRatio: 2,
            backgroundColor: "#ffffff",
          });
          const link = document.createElement("a");
          link.download = `${filename}.jpg`;
          link.href = dataUrl;
          link.click();

          window.opener?.postMessage("DOWNLOAD_COVER_DONE_" + themeId, "*");
          if (window.parent !== window) {
            window.parent.postMessage("DOWNLOAD_COVER_DONE_" + themeId, "*");
          }
        } catch (err) {
          console.error("Wedding cover screenshot error:", err);
          window.opener?.postMessage("DOWNLOAD_COVER_ERROR_" + themeId, "*");
          if (window.parent !== window) {
            window.parent.postMessage("DOWNLOAD_COVER_ERROR_" + themeId, "*");
          }
        }
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [searchParams, themeId]);

  const defaultWeddingMusic =
    activeTheme === "wedding-9" || activeTheme === "wedding-11"
      ? "https://drive.google.com/file/d/1EuOb9geiZmSm67HnGW-akSFCN3dBnl7I/view?usp=drive_link"
      : activeTheme === "wedding-5"
      ? "https://drive.google.com/file/d/17m_VVU8mZ63uw_CIYgrL0ZgwP2WNVa2a/view?usp=drive_link"
      : activeTheme === "wedding-4" || activeTheme === "wedding-8"
      ? "https://drive.google.com/file/d/1r7lOmps_NI1clBhXjKKyN4pliWRg9mLy/view?usp=drive_link"
      : "https://drive.google.com/file/d/1J1jrhW12n1f0dhqWpYaJD9rLu6fqOa8s/view?usp=drive_link";

  const isCustomInvitation = Boolean(invitationData?.id);
  const rawMusic = invitationData?.music || invitationData?.music_url || "";
  const demoFallback =
    initialDemoMusic && parseWeddingAudioUrl(initialDemoMusic)
      ? initialDemoMusic
      : defaultWeddingMusic;

  // Respect explicit silence on custom Wedding 9/10/11/12 invitations; otherwise apply admin demo override or theme default
  const playableMusic = isCustomInvitation
    ? parseWeddingAudioUrl(rawMusic)
      ? rawMusic
      : activeTheme === "wedding-9" ||
        activeTheme === "wedding-10" ||
        activeTheme === "wedding-11" ||
        activeTheme === "wedding-12"
      ? ""
      : defaultWeddingMusic
    : demoFallback;

  const mergedData = {
    ...(invitationData || {}),
    is_pro: invitationData ? !!invitationData.is_pro : true,
    music_url: playableMusic,
    music: playableMusic,
    branding: branding || invitationData?.branding || null,
  };

  switch (activeTheme) {
    case "wedding-12":
      return <Wedding12View invitationData={mergedData} guestName={guestName} themeId={themeId} />;
    case "wedding-11":
      return <Wedding11View invitationData={mergedData} guestName={guestName} themeId={themeId} />;
    case "wedding-10":
      return <Wedding10View invitationData={mergedData} guestName={guestName} themeId={themeId} />;
    case "wedding-9":
      return <Wedding9View invitationData={mergedData} guestName={guestName} themeId={themeId} />;
    case "wedding-8":
      return <Wedding8View invitationData={mergedData} guestName={guestName} themeId={themeId} />;
    case "wedding-7":
      return <Wedding7View invitationData={mergedData} guestName={guestName} themeId={themeId} />;
    case "wedding-6":
      return <Wedding6View invitationData={mergedData} guestName={guestName} themeId={themeId} />;
    case "wedding-5":
      return <Wedding5View invitationData={mergedData} guestName={guestName} themeId={themeId} />;
    case "wedding-4":
      return <Wedding4View invitationData={mergedData} guestName={guestName} themeId={themeId} />;
    case "wedding-3":
      return <Wedding3View invitationData={mergedData} guestName={guestName} themeId={themeId} />;
    case "wedding-2":
      return <Wedding2View invitationData={mergedData} guestName={guestName} themeId={themeId} />;
    default:
      return <Wedding1View invitationData={mergedData} guestName={guestName} themeId={themeId} />;
  }
}
