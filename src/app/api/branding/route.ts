import { NextResponse } from "next/server";
import {
  DEFAULT_BINTARTI_BRANDING,
  getBrandingForInvitationId,
  getBrandingForResellerId,
} from "../../../utils/branding";

export const dynamic = "force-dynamic";

// GET /api/branding?resellerId=... OR ?invitationId=...
// Public safe endpoint returning ONLY white-label display fields (never private/billing data)
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const resellerId = searchParams.get("resellerId")?.trim();
    const invitationId = searchParams.get("invitationId")?.trim();

    let branding = DEFAULT_BINTARTI_BRANDING;
    if (resellerId) {
      branding = await getBrandingForResellerId(resellerId);
    } else if (invitationId) {
      branding = await getBrandingForInvitationId(invitationId);
    }

    return NextResponse.json(branding, {
      headers: {
        "Cache-Control": "public, max-age=120, s-maxage=300, stale-while-revalidate=3600",
      },
    });
  } catch {
    return NextResponse.json(DEFAULT_BINTARTI_BRANDING);
  }
}
