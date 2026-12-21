import { NextRequest, NextResponse } from "next/server";

const DRIVE_ID_REGEX = /^[a-zA-Z0-9_-]{15,80}$/;

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const id = (url.searchParams.get("id") || "").trim();

  if (!id || !DRIVE_ID_REGEX.test(id)) {
    return new NextResponse("Invalid audio id", { status: 400 });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const driveUrl = `https://drive.usercontent.google.com/download?id=${encodeURIComponent(id)}&export=download`;
    const upstreamHeaders: Record<string, string> = {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    };

    const rangeHeader = req.headers.get("range");
    if (rangeHeader && /^bytes=\d*-\d*(,\s*\d*-\d*)*$/.test(rangeHeader)) {
      upstreamHeaders["Range"] = rangeHeader;
    }

    const response = await fetch(driveUrl, {
      headers: upstreamHeaders,
      signal: controller.signal,
    });

    if (!response.ok && response.status !== 206) {
      return new NextResponse("Failed to fetch audio", { status: 502 });
    }

    const upstreamType = (response.headers.get("content-type") || "").toLowerCase();
    if (upstreamType.includes("text/html")) {
      return new NextResponse("Upstream resource is not a direct audio file", { status: 502 });
    }

    const safeHeaders = new Headers();
    safeHeaders.set(
      "content-type",
      upstreamType.startsWith("audio/") || upstreamType === "application/octet-stream"
        ? upstreamType
        : "audio/mpeg"
    );

    const contentLength = response.headers.get("content-length");
    if (contentLength) safeHeaders.set("content-length", contentLength);

    const contentRange = response.headers.get("content-range");
    if (contentRange) safeHeaders.set("content-range", contentRange);

    const acceptRanges = response.headers.get("accept-ranges");
    safeHeaders.set("accept-ranges", acceptRanges || "bytes");

    safeHeaders.set("cache-control", "public, max-age=86400, s-maxage=86400");
    safeHeaders.set("x-content-type-options", "nosniff");

    return new NextResponse(response.body, {
      status: response.status,
      headers: safeHeaders,
    });
  } catch (error: any) {
    if (error?.name === "AbortError") {
      return new NextResponse("Audio upstream timeout", { status: 504 });
    }
    console.error("Audio proxy error:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  } finally {
    clearTimeout(timeout);
  }
}
