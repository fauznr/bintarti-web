"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  createEmptyModernVisualConfig,
  extractModernVisualConfig,
  mergeModernVisualConfigs,
  type ModernOrnament,
  type ModernVisualConfig,
} from "./designerConfig";

export function useModernVisualDesignerState(
  baseTemplateConfigRaw?: string | null,
  invitationLayoutConfigRaw?: unknown
) {
  const searchParams = useSearchParams();
  const [isAdminDesigner, setIsAdminDesigner] = useState(false);
  const [previewWidth, setPreviewWidth] = useState<number>(430);

  const [visualConfig, setVisualConfig] = useState<ModernVisualConfig>(() => {
    const baseCfg = extractModernVisualConfig(baseTemplateConfigRaw);
    const invCfg = extractModernVisualConfig(invitationLayoutConfigRaw);
    if (!baseCfg && !invCfg) return createEmptyModernVisualConfig();
    return mergeModernVisualConfigs(baseCfg, invCfg);
  });

  // Sync if async template/invitation data arrives later
  useEffect(() => {
    const baseCfg = extractModernVisualConfig(baseTemplateConfigRaw);
    const invCfg = extractModernVisualConfig(invitationLayoutConfigRaw);
    if (baseCfg || invCfg) {
      setVisualConfig(mergeModernVisualConfigs(baseCfg, invCfg));
    }
  }, [baseTemplateConfigRaw, invitationLayoutConfigRaw]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const isAdminQuery = searchParams.get("admin") === "true";
    const isAdminSession =
      sessionStorage.getItem("bintarti_admin_authenticated") === "true";
    // Only show Visual Designer when explicitly opened with ?admin=true (or in admin session on sandbox)
    setIsAdminDesigner(isAdminQuery || (isAdminSession && window.location.pathname.startsWith("/sandbox-tema/")));
  }, [searchParams]);

  return {
    isAdminDesigner,
    visualConfig,
    setVisualConfig,
    previewWidth,
    setPreviewWidth,
  };
}

/** Non-blocking decorative ornament layer rendered behind section text (z-[5]) */
export function DesignerOrnamentsLayer({
  ornaments,
}: {
  ornaments?: ModernOrnament[];
}) {
  if (!ornaments || ornaments.length === 0) return null;
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-[5]">
      {ornaments.map((orn) => (
        <div
          key={orn.id}
          className="absolute"
          style={{
            left: `${orn.x}%`,
            top: `${orn.y}%`,
            opacity: orn.opacity,
            transform: `translate(-50%, -50%) scale(${orn.scale}) ${
              orn.flipX ? "scaleX(-1)" : ""
            }`,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={orn.url}
            alt=""
            className="w-24 h-24 object-contain select-none"
          />
        </div>
      ))}
    </div>
  );
}
