"use client";

import React, { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { parseWeddingAudioUrl } from "@/components/wedding/weddingHelpers";
import { isPrimaryHostname } from "@/utils/storefront";
import type { TenantBranding } from "@/utils/branding";
import { KHITAN_THEMES, type KhitanThemeKey } from "./khitanThemes";
import KhitanInvitationView from "./KhitanInvitationView";

interface KhitanThemeRouterProps {
  activeTheme: KhitanThemeKey;
  invitationData?: any;
  initialBaseTemplateConfig?: string | null;
  initialDemoMusic?: string | null;
  guestName: string;
  themeId: string;
}

export default function KhitanThemeRouter({
  activeTheme,
  invitationData,
  initialBaseTemplateConfig = null,
  initialDemoMusic = null,
  guestName,
  themeId,
}: KhitanThemeRouterProps) {
  const searchParams = useSearchParams();
  const hasTriggeredDownload = useRef(false);
  const [branding, setBranding] = useState<TenantBranding | null>(
    invitationData?.branding || null
  );

  // Resolve white-label reseller branding if not already inlined from SSR
  useEffect(() => {
    if (invitationData?.branding) {
      setBranding(invitationData.branding as TenantBranding);
      return;
    }

    const resellerId = invitationData?.reseller_id;
    const refSlug = searchParams.get("ref")?.trim() || "";
    const isTenantHost =
      typeof window !== "undefined" && !isPrimaryHostname(window.location.hostname);

    if (!resellerId && !refSlug && !isTenantHost) {
      setBranding(null);
      return;
    }

    const query = resellerId
      ? `?resellerId=${encodeURIComponent(resellerId)}`
      : refSlug
      ? `?slug=${encodeURIComponent(refSlug)}`
      : "";

    let cancelled = false;
    fetch(`/api/branding${query}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) setBranding(data as TenantBranding);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [invitationData?.branding, invitationData?.reseller_id, searchParams]);

  // Admin cover screenshot export (?downloadCover=true)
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
            backgroundColor: KHITAN_THEMES[activeTheme]?.canvasBg || "#ffffff",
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
          console.error("Khitan cover screenshot error:", err);
          window.opener?.postMessage("DOWNLOAD_COVER_ERROR_" + themeId, "*");
          if (window.parent !== window) {
            window.parent.postMessage("DOWNLOAD_COVER_ERROR_" + themeId, "*");
          }
        }
      }, 2800);
      return () => clearTimeout(timer);
    }
  }, [searchParams, themeId, activeTheme]);

  const themeSpec = KHITAN_THEMES[activeTheme] || KHITAN_THEMES["khitan-1"];
  const rawMusic = invitationData?.music || invitationData?.music_url || "";
  const demoFallback =
    initialDemoMusic && parseWeddingAudioUrl(initialDemoMusic)
      ? initialDemoMusic
      : themeSpec.defaultMusic;
  const playableMusic = parseWeddingAudioUrl(rawMusic) ? rawMusic : demoFallback;

  const isCustomInvitation = Boolean(
    invitationData &&
      invitationData.id &&
      !invitationData.id.startsWith("khitan-") &&
      !invitationData.id.startsWith("aqiqah-")
  );

  const mergedData = {
    ...(invitationData || {}),
    is_pro: isCustomInvitation ? Boolean(invitationData?.is_pro) : true,
    music: playableMusic,
    music_url: playableMusic,
    branding: branding || invitationData?.branding || null,
  };

  return (
    <KhitanInvitationView
      theme={themeSpec}
      invitationData={mergedData}
      initialBaseTemplateConfig={initialBaseTemplateConfig}
      guestName={guestName}
      themeId={themeId}
      isCustomInvitation={isCustomInvitation}
    />
  );
}
