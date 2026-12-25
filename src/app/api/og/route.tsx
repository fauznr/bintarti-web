import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import sharp from "sharp";
import { getSupabaseAdmin } from "../../../utils/supabaseAdmin";
import { getBrandingForResellerId } from "../../../utils/branding";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OG_WIDTH = 1200;
const OG_HEIGHT = 630;

function isTrustedPhotoUrl(raw: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === "https:" &&
      (parsed.hostname.endsWith(".supabase.co") ||
        parsed.hostname === "bintarti.store" ||
        parsed.hostname.endsWith(".bintarti.store"))
    ) {
      return parsed.toString();
    }
  } catch {
    // ignore invalid URL
  }
  return "";
}

function extractFirstGalleryUrl(rawGallery: unknown): string {
  if (Array.isArray(rawGallery)) {
    const first = rawGallery.find((u) => typeof u === "string" && u.trim() !== "");
    return typeof first === "string" ? first.trim() : "";
  }
  if (typeof rawGallery === "string" && rawGallery.trim()) {
    try {
      const parsed = JSON.parse(rawGallery);
      if (Array.isArray(parsed)) {
        const first = parsed.find((u) => typeof u === "string" && u.trim() !== "");
        return typeof first === "string" ? first.trim() : "";
      }
    } catch {
      const first = rawGallery
        .split(",")
        .map((s) => s.trim())
        .find(Boolean);
      return first || "";
    }
  }
  return "";
}

function formatIndonesianDateShort(raw?: string | null): string {
  if (!raw) return "";
  const trimmed = String(raw).trim();
  if (!trimmed) return "";
  const d = new Date(trimmed);
  if (isNaN(d.getTime())) return trimmed.slice(0, 32);
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function extractInitials(name: string, isWedding: boolean): string {
  const clean = (name || "").trim();
  if (!clean) return "B";
  if (isWedding && clean.includes("&")) {
    const [left, right] = clean.split("&").map((s) => s.trim());
    const a = (left?.[0] || "W").toUpperCase();
    const b = (right?.[0] || "W").toUpperCase();
    return `${a} & ${b}`;
  }
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0].toUpperCase()}${words[1][0].toUpperCase()}`;
  }
  return clean[0].toUpperCase();
}

/**
 * Generates a centered luxury typographic OG JPEG (1200x630) via Next.js bundled fonts (ImageResponse)
 * converted to lightweight JPEG via sharp. All text stays strictly inside the center 540x540 safe square
 * so BOTH WhatsApp Mobile (1200x630 banner) and WhatsApp Web (630x630 center square crop) look crisp & unclipped.
 */
async function buildCenteredMonogramJpeg(opts: {
  subTitle: string;
  displayName: string;
  dateLabel: string;
  brandLabel: string;
  isWedding: boolean;
  isBirthday: boolean;
}): Promise<Buffer> {
  const palette = opts.isWedding
    ? {
        bg1: "#F8F5F0",
        bg2: "#EDE6DC",
        card: "#FFFFFF",
        border: "#D4C8B8",
        accent: "#8C7456",
        text: "#171717",
        muted: "#57534E",
      }
    : opts.isBirthday
    ? {
        bg1: "#FFF7FA",
        bg2: "#FCE7F3",
        card: "#FFFFFF",
        border: "#F9A8D4",
        accent: "#DB2777",
        text: "#1F2937",
        muted: "#6B7280",
      }
    : {
        bg1: "#F3FAF6",
        bg2: "#DCFCE7",
        card: "#FFFFFF",
        border: "#86EFAC",
        accent: "#15803D",
        text: "#14532D",
        muted: "#4B5563",
      };

  const initials = extractInitials(opts.displayName, opts.isWedding);
  const nameLen = opts.displayName.length;
  const nameFontSize = nameLen > 28 ? 30 : nameLen > 18 ? 36 : 42;

  const pngRes = new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: `linear-gradient(135deg, ${palette.bg1} 0%, ${palette.bg2} 100%)`,
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: -120,
            left: -80,
            width: 420,
            height: 420,
            borderRadius: "50%",
            backgroundColor: palette.accent,
            opacity: 0.08,
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: -140,
            right: -80,
            width: 460,
            height: 460,
            borderRadius: "50%",
            backgroundColor: palette.accent,
            opacity: 0.08,
          }}
        />

        {/* Center 540x540 Safe Square Card (never sliced by WhatsApp Web 1:1 thumbnail crop) */}
        <div
          style={{
            width: 540,
            height: 540,
            borderRadius: 36,
            backgroundColor: palette.card,
            border: `2px solid ${palette.border}`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "40px 44px",
            textAlign: "center",
          }}
        >
          <div
            style={{
              fontSize: 17,
              fontWeight: 700,
              letterSpacing: "4px",
              textTransform: "uppercase",
              color: palette.accent,
              marginBottom: 24,
            }}
          >
            {opts.subTitle}
          </div>

          <div
            style={{
              width: 132,
              height: 132,
              borderRadius: "50%",
              backgroundColor: palette.bg1,
              border: `2px solid ${palette.border}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 44,
              fontWeight: 700,
              color: palette.text,
              marginBottom: 28,
            }}
          >
            {initials}
          </div>

          <div
            style={{
              fontSize: nameFontSize,
              fontWeight: 700,
              color: palette.text,
              lineHeight: 1.2,
              textAlign: "center",
              maxWidth: 450,
            }}
          >
            {opts.displayName}
          </div>

          <div
            style={{
              width: 110,
              height: 2,
              backgroundColor: palette.border,
              marginTop: 24,
              marginBottom: 18,
            }}
          />

          {opts.dateLabel && (
            <div
              style={{
                fontSize: 21,
                fontWeight: 600,
                color: palette.muted,
              }}
            >
              {opts.dateLabel}
            </div>
          )}

          {opts.brandLabel && (
            <div
              style={{
                fontSize: 15,
                fontWeight: 700,
                letterSpacing: "2px",
                textTransform: "uppercase",
                color: palette.accent,
                marginTop: 22,
              }}
            >
              {opts.brandLabel}
            </div>
          )}
        </div>
      </div>
    ),
    { width: OG_WIDTH, height: OG_HEIGHT }
  );

  const pngBuf = Buffer.from(await pngRes.arrayBuffer());
  return sharp(pngBuf)
    .jpeg({ quality: 84, progressive: true, mozjpeg: true })
    .toBuffer();
}

/**
 * Renders a WhatsApp-friendly 1200x630 JPEG (< 150 KB) from any uploaded WebP/JPEG/PNG photo:
 * - Landscape photo: full-bleed 1200x630 smart-focused cover crop.
 * - Portrait photo: softly blurred full-bleed backdrop + sharp centered portrait in the 630x630 center safe zone
 *   so heads/faces are never cropped on WhatsApp Mobile OR WhatsApp Web square thumbnails.
 */
async function buildPhotoOgJpeg(photoBuffer: Buffer): Promise<Buffer> {
  const meta = await sharp(photoBuffer).rotate().metadata();
  const w = meta.width || 1200;
  const h = meta.height || 630;

  if (w >= h) {
    return sharp(photoBuffer)
      .rotate()
      .resize(OG_WIDTH, OG_HEIGHT, {
        fit: "cover",
        position: "attention",
      })
      .jpeg({ quality: 82, progressive: true, mozjpeg: true })
      .toBuffer();
  }

  const backdrop = await sharp(photoBuffer)
    .rotate()
    .resize(OG_WIDTH, OG_HEIGHT, { fit: "cover", position: "center" })
    .blur(26)
    .modulate({ brightness: 0.72, saturation: 0.9 })
    .toBuffer();

  const foreground = await sharp(photoBuffer)
    .rotate()
    .resize({
      width: 630,
      height: OG_HEIGHT,
      fit: "inside",
      withoutEnlargement: false,
    })
    .toBuffer();

  return sharp(backdrop)
    .composite([{ input: foreground, gravity: "center" }])
    .jpeg({ quality: 82, progressive: true, mozjpeg: true })
    .toBuffer();
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = (searchParams.get("id") || "").trim();

    if (!id || !/^[a-zA-Z0-9_-]{1,120}$/.test(id)) {
      return new Response("Missing or invalid id parameter", { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data: invitation, error } = await supabase
      .from("invitations")
      .select(
        "type, full_name, nickname, event_date, child_photo_url, gallery_images, notes, theme, reseller_id"
      )
      .eq("id", id)
      .maybeSingle();

    if (error || !invitation) {
      const fallbackBuf = await buildCenteredMonogramJpeg({
        subTitle: "Undangan Digital",
        displayName: "Bintarti",
        dateLabel: "Undangan Spesial",
        brandLabel: "bintarti.store",
        isWedding: true,
        isBirthday: false,
      });
      return new Response(new Uint8Array(fallbackBuf), {
        status: 200,
        headers: {
          "Content-Type": "image/jpeg",
          "Cache-Control": "public, max-age=600, s-maxage=3600",
        },
      });
    }

    const branding = await getBrandingForResellerId((invitation as any).reseller_id);
    const isWedding = Boolean(invitation.type?.toLowerCase().includes("wedding"));
    const isBirthday = Boolean(invitation.type?.toLowerCase().includes("birthday"));

    let weddingNotes: Record<string, any> = {};
    if (isWedding && invitation.notes) {
      try {
        weddingNotes =
          typeof invitation.notes === "string"
            ? JSON.parse(invitation.notes)
            : invitation.notes;
      } catch {
        weddingNotes = {};
      }
    }

    const firstGallery = extractFirstGalleryUrl(invitation.gallery_images);
    const candidatePhotos = isWedding
      ? [
          weddingNotes.heroPhotoUrl,
          weddingNotes.photoHeroUrl,
          invitation.child_photo_url,
          weddingNotes.storyPhotoUrl,
          weddingNotes.closingPhotoUrl,
          weddingNotes.groomPhotoUrl,
          firstGallery,
        ]
      : [invitation.child_photo_url, firstGallery];

    const photoUrl =
      candidatePhotos
        .map((u) => (typeof u === "string" ? isTrustedPhotoUrl(u) : ""))
        .find(Boolean) || "";

    // 1. Uploaded photo (WebP/JPEG/PNG) -> crisp WhatsApp JPEG preview directly via sharp!
    if (photoUrl) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 7000);
        const imgRes = await fetch(photoUrl, {
          signal: controller.signal,
          cache: "force-cache",
        });
        clearTimeout(timeout);

        if (imgRes.ok) {
          const arrBuf = await imgRes.arrayBuffer();
          if (arrBuf.byteLength > 0 && arrBuf.byteLength < 12 * 1024 * 1024) {
            const jpegBuf = await buildPhotoOgJpeg(Buffer.from(arrBuf));
            return new Response(new Uint8Array(jpegBuf), {
              status: 200,
              headers: {
                "Content-Type": "image/jpeg",
                "Cache-Control":
                  "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
              },
            });
          }
        }
      } catch (fetchErr) {
        console.warn("OG photo fetch/convert failed, falling back to monogram:", fetchErr);
      }
    }

    // 2. Centered monogram JPEG fallback when no photo is uploaded
    const displayName =
      String(invitation.nickname || "").trim() ||
      String(invitation.full_name || "").trim() ||
      "Undangan Spesial";
    const subTitle = isWedding
      ? "The Wedding of"
      : isBirthday
      ? "Birthday Celebration"
      : `Tasyakuran ${invitation.type || ""}`.trim();
    const dateLabel = formatIndonesianDateShort(
      weddingNotes.akadDate || invitation.event_date
    );

    const monogramBuf = await buildCenteredMonogramJpeg({
      subTitle,
      displayName,
      dateLabel,
      brandLabel: branding.hideFooter ? "" : branding.brandName,
      isWedding,
      isBirthday,
    });

    return new Response(new Uint8Array(monogramBuf), {
      status: 200,
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control":
          "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      },
    });
  } catch (e: any) {
    console.error(`Failed to generate OG image: ${e?.message || e}`);
    return new Response("Failed to generate image", { status: 500 });
  }
}
