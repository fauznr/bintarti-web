import { NextResponse, type NextRequest } from "next/server";
import { RESERVED_LANDING_SLUGS } from "./utils/storefront";

const PRIMARY_HOSTS = new Set([
  "bintarti.store",
  "www.bintarti.store",
  "localhost",
  "127.0.0.1",
]);

const BLOCKED_TENANT_PREFIXES = ["/admin", "/reseller", "/formulir"];

// Lightweight in-memory TTL cache for custom domain -> slug lookups (60s)
const domainSlugCache = new Map<string, { slug: string | null; expiresAt: number }>();
const CACHE_TTL_MS = 60_000;

async function resolveCustomDomainSlug(rawHost: string): Promise<string | null> {
  const domain = rawHost.toLowerCase().replace(/^www\./, "");
  const now = Date.now();
  const cached = domainSlugCache.get(domain);
  if (cached && cached.expiresAt > now) {
    return cached.slug;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return null;
  }

  try {
    const endpoint =
      `${supabaseUrl.replace(/\/+$/, "")}/rest/v1/resellers` +
      `?custom_domain=ilike.${encodeURIComponent(domain)}` +
      `&landing_plan=eq.landing_domain` +
      `&landing_active=eq.true` +
      `&status=eq.active` +
      `&select=landing_slug,landing_expires_at` +
      `&limit=1`;

    const res = await fetch(endpoint, {
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return null;
    }

    const rows = (await res.json()) as Array<{
      landing_slug?: string | null;
      landing_expires_at?: string | null;
    }>;
    const row = rows?.[0];
    let slug: string | null = null;

    if (row?.landing_slug) {
      const exp = row.landing_expires_at ? new Date(row.landing_expires_at).getTime() : null;
      const isExpired = exp !== null && !isNaN(exp) && exp < now;
      if (!isExpired) {
        slug = row.landing_slug.trim().toLowerCase();
      }
    }

    domainSlugCache.set(domain, { slug, expiresAt: now + CACHE_TTL_MS });
    return slug;
  } catch {
    return null;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Always bypass internal Next.js routes, API routes, and static assets
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/toko/") ||
    /\.[a-z0-9]+$/i.test(pathname)
  ) {
    return NextResponse.next();
  }

  const hostHeader = (request.headers.get("host") || "").toLowerCase().split(":")[0];
  if (
    !hostHeader ||
    PRIMARY_HOSTS.has(hostHeader) ||
    hostHeader.endsWith(".vercel.app")
  ) {
    return NextResponse.next();
  }

  // Case 1: Wildcard Subdomain (<slug>.bintarti.store)
  if (hostHeader.endsWith(".bintarti.store")) {
    const sub = hostHeader.slice(0, -".bintarti.store".length);
    if (!sub || sub.includes(".") || RESERVED_LANDING_SLUGS.has(sub)) {
      return NextResponse.next();
    }

    if (BLOCKED_TENANT_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
      const url = request.nextUrl.clone();
      url.pathname = "/";
      return NextResponse.redirect(url);
    }

    if (pathname === "/" || pathname === "/katalog") {
      const url = request.nextUrl.clone();
      url.pathname = `/toko/${sub}`;
      return NextResponse.rewrite(url);
    }

    if (pathname === "/pesan") {
      const url = request.nextUrl.clone();
      url.pathname = `/toko/${sub}/pesan`;
      return NextResponse.rewrite(url);
    }

    return NextResponse.next();
  }

  // Case 2: Reseller Custom Domain (e.g. brandanda.com or www.brandanda.com)
  if (BLOCKED_TENANT_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  if (pathname === "/" || pathname === "/katalog" || pathname === "/pesan") {
    const slug = await resolveCustomDomainSlug(hostHeader);
    const url = request.nextUrl.clone();
    // Never fall back to Bintarti main landing page on a reseller's custom domain
    if (!slug) {
      url.pathname = "/toko/__unavailable__";
    } else {
      url.pathname = pathname === "/pesan" ? `/toko/${slug}/pesan` : `/toko/${slug}`;
    }
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
