import { Suspense } from "react";
import {
  getPublicInvitationById,
  getPublicTemplateDefaultsById,
  getPublicTemplateLayoutById,
} from "@/utils/publicInvitation";
import ThemePreviewClient from "./ThemePreviewClient";
import BrandedLoader from "@/components/BrandedLoader";

// Plain server-side Sets (NEVER import non-component values from "use client" modules)
const SERVER_DEMO_WEDDING_IDS = new Set([
  "wedding-1",
  "wedding-2",
  "wedding-3",
  "wedding-4",
  "wedding-5",
  "wedding-6",
  "wedding-7",
  "wedding-8",
  "wedding-9",
  "wedding-10",
  "wedding-11",
  "wedding-12",
]);

const SERVER_DEMO_KHITAN_IDS = new Set([
  "khitan-1",
  "khitan-2",
  "khitan-3",
  "khitan-4",
  "khitan-5",
  "khitan-6",
  "khitan-7",
  "khitan-8",
  "aqiqah-1",
]);

const SERVER_DEMO_BIRTHDAY_IDS = new Set([
  "birthday-1",
  "birthday-2",
  "birthday-3",
  "birthday-4",
  "birthday-5",
  "birthday-6",
  "birthday-7",
  "birthday-8",
]);

interface PageProps {
  params: Promise<{ id: string }>;
}

function resolveClassicTemplateId(theme?: string | null, type?: string | null): string {
  const rawTheme = theme || "birthday-1";
  const normalizedTheme = rawTheme.toLowerCase().replace(/\s+/g, "-");
  if (normalizedTheme.startsWith("khitan-") || normalizedTheme.startsWith("birthday-")) {
    return normalizedTheme;
  }
  if (normalizedTheme.includes("aqiqah") || type === "Aqiqah") return "aqiqah-1";
  if (normalizedTheme.includes("khitan") || type === "Khitan") return "khitan-1";
  return "birthday-1";
}

export default async function ThemePreviewRouterPage({ params }: PageProps) {
  const { id } = await params;
  const themeId = (id || "").trim();

  const isDemoWedding = SERVER_DEMO_WEDDING_IDS.has(themeId);
  const isDemoKhitan = SERVER_DEMO_KHITAN_IDS.has(themeId);
  const isDemoBirthday = SERVER_DEMO_BIRTHDAY_IDS.has(themeId);
  const isCustomSlug =
    themeId.startsWith("wedding_") ||
    themeId.startsWith("khitan_") ||
    themeId.startsWith("birthday_") ||
    themeId.startsWith("aqiqah_") ||
    themeId.startsWith("custom_");

  let initialInvitation = null;
  let initialBaseTemplateConfig: string | null = null;
  let initialDemoMusic: string | null = null;
  let initialNotFound = false;

  if (!isDemoWedding && !isDemoKhitan && !isDemoBirthday && isCustomSlug) {
    // Shared via React.cache with layout.tsx generateMetadata — zero extra DB query
    initialInvitation = await getPublicInvitationById(themeId);
    if (!initialInvitation) {
      initialNotFound = true;
    } else {
      const isWedding =
        themeId.startsWith("wedding_") ||
        initialInvitation.type === "Wedding" ||
        String(initialInvitation.theme || "").toLowerCase().includes("wedding");

      if (!isWedding) {
        const tplId = resolveClassicTemplateId(initialInvitation.theme, initialInvitation.type);
        const tplLayout = await getPublicTemplateLayoutById(tplId);
        if (tplLayout) {
          initialBaseTemplateConfig =
            typeof tplLayout === "string" ? tplLayout : JSON.stringify(tplLayout);
        }
      }
    }
  } else if (isDemoWedding || isDemoKhitan || isDemoBirthday) {
    const tplDefaults = await getPublicTemplateDefaultsById(themeId);
    if (tplDefaults.music) {
      initialDemoMusic = tplDefaults.music;
    }
    if ((isDemoKhitan || isDemoBirthday) && tplDefaults.layoutConfig) {
      initialBaseTemplateConfig =
        typeof tplDefaults.layoutConfig === "string"
          ? tplDefaults.layoutConfig
          : JSON.stringify(tplDefaults.layoutConfig);
    }
  }

  const themeKeyLower = String(initialInvitation?.theme || themeId || "")
    .toLowerCase()
    .replace(/\s+/g, "-");
  const isDarkTheme =
    themeKeyLower === "wedding-1" ||
    themeKeyLower === "wedding-10" ||
    themeKeyLower === "wedding-12";
  const resolvedBrand = initialInvitation?.branding;

  return (
    <Suspense
      fallback={
        <BrandedLoader
          logoUrl={resolvedBrand ? resolvedBrand.logoUrl : undefined}
          brandName={resolvedBrand ? resolvedBrand.brandName : undefined}
          isWhiteLabel={resolvedBrand ? resolvedBrand.isWhiteLabel : undefined}
          variant={isDarkTheme ? "dark" : "light"}
          delayed
        />
      }
    >
      <ThemePreviewClient
        initialInvitation={initialInvitation}
        initialBaseTemplateConfig={initialBaseTemplateConfig}
        initialDemoMusic={initialDemoMusic}
        initialNotFound={initialNotFound}
      />
    </Suspense>
  );
}
