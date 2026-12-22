import { NextResponse } from "next/server";
import {
  DEFAULT_BINTARTI_BRANDING,
  getBrandingForHost,
  getBrandingForInvitationId,
  getBrandingForLandingSlug,
  getBrandingForResellerId,
} from "../../../utils/branding";

export const dynamic = "force-dynamic";

// GET /api/branding?resellerId=... OR ?invitationId=... OR ?slug=... OR automatic Host lookup
// Public safe endpoint returning ONLY white-label display fields (never private/billing data)
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const resellerId = searchParams.get("resellerId")?.trim();
    const invitationId = searchParams.get("invitationId")?.trim();
    const slug = searchParams.get("slug")?.trim();
    const hostParam = searchParams.get("host")?.trim();
    const reqHost = hostParam || request.headers.get("host") || "";

    let branding = DEFAULT_BINTARTI_BRANDING;
    if (resellerId) {
      branding = await getBrandingForResellerId(resellerId);
    } else if (invitationId) {
      branding = await getBrandingForInvitationId(invitationId);
    } else if (slug) {
      branding = await getBrandingForLandingSlug(slug);
    } else if (reqHost) {
      branding = await getBrandingForHost(reqHost);
    }

    return NextResponse.json(branding, {
      headers: {
        "Cache-Control": "public, max-age=120, s-maxage=300, stale-while-revalidate=3600",
        Vary: "Host",
      },
    });
  } catch {
    return NextResponse.json(DEFAULT_BINTARTI_BRANDING);
  }
}
