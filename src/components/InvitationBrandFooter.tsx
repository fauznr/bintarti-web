"use client";

import React from "react";
import type { TenantBranding } from "../utils/branding";

interface InvitationBrandFooterProps {
  branding?: TenantBranding | null;
  variant?: "wedding" | "classic";
}

export default function InvitationBrandFooter({
  branding,
  variant = "wedding",
}: InvitationBrandFooterProps) {
  if (branding?.hideFooter) {
    return null;
  }

  const isWhiteLabel = Boolean(branding?.isWhiteLabel);
  const brandName = branding?.brandName || "Bintarti";
  const logoUrl = isWhiteLabel ? branding?.logoUrl || "" : "/logo.png";
  const footerText = branding?.footerText || "© 2026 Bintarti. All rights reserved.";

  if (variant === "classic") {
    return (
      <footer className="absolute bottom-24 left-0 right-0 flex flex-col items-center justify-center z-10 pointer-events-none opacity-85">
        {logoUrl && (
          <img
            src={logoUrl}
            alt={brandName}
            className="h-6 w-auto max-w-[120px] object-contain mb-1.5 drop-shadow-md opacity-90"
          />
        )}
        <p className="text-[10px] font-sans text-white/90 mt-1 drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)] tracking-wider text-center px-4">
          {footerText}
        </p>
      </footer>
    );
  }

  return (
    <footer className="pb-8 pt-4 flex flex-col items-center justify-center relative z-10 bg-transparent opacity-80">
      {logoUrl && (
        <img
          src={logoUrl}
          alt={brandName}
          className="h-6 w-auto max-w-[120px] object-contain mb-1.5 opacity-80"
        />
      )}
      <p className="text-[10px] tracking-widest text-center opacity-70 font-sans px-4">
        {footerText}
      </p>
    </footer>
  );
}
