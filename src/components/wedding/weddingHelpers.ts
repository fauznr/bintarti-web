/**
 * Shared safe utilities for Wedding 1–8 theme views.
 */

export function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (!raw) return fallback;
  if (typeof raw === "object") return raw as T;
  if (typeof raw !== "string") return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Only rewrites genuine Google Drive links to /api/proxy-audio?id=...
 * Leaves external direct MP3 / Supabase / local audio URLs untouched.
 */
export function parseWeddingAudioUrl(rawUrl?: string | null): string {
  if (!rawUrl) return "";
  const url = rawUrl.trim();
  if (!url) return "";

  // Reject plain-text song requests (e.g. "Maher Zain - ...") that are not valid URLs or local paths
  const isUrlOrPath =
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("/");
  if (!isUrlOrPath) {
    return "";
  }

  const isGoogleDrive =
    url.includes("drive.google.com") ||
    url.includes("docs.google.com") ||
    url.includes("drive.usercontent.google.com");

  if (!isGoogleDrive) {
    return url;
  }

  const dMatch = url.match(/\/d\/([a-zA-Z0-9_-]{15,})/);
  if (dMatch?.[1]) return `/api/proxy-audio?id=${dMatch[1]}`;

  const idParamMatch = url.match(/[?&]id=([a-zA-Z0-9_-]{15,})/);
  if (idParamMatch?.[1]) return `/api/proxy-audio?id=${idParamMatch[1]}`;

  const fallbackMatch = url.match(/[-\w]{25,}/);
  if (fallbackMatch?.[0]) return `/api/proxy-audio?id=${fallbackMatch[0]}`;

  return url;
}

/**
 * Extracts a clean 11-char YouTube video ID from watch, youtu.be, embed, or shorts URLs.
 */
export function parseYoutubeEmbedId(rawUrl?: string | null): string {
  if (!rawUrl) return "";
  const url = rawUrl.trim();
  if (!url) return "";

  const patterns = [
    /[?&]v=([a-zA-Z0-9_-]{11})/,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
  ];

  for (const re of patterns) {
    const m = url.match(re);
    if (m?.[1]) return m[1];
  }
  return "";
}

/**
 * Filters out empty placeholder bank accounts submitted from /formulir.
 */
export function filterValidBankAccounts<T = any>(accounts?: T[] | null): T[] {
  if (!Array.isArray(accounts)) return [];
  return accounts.filter(
    (acc: any) =>
      acc &&
      (String(acc.bankName || acc.bank || "").trim() !== "" ||
        String(acc.accountNumber || acc.account || "").trim() !== "" ||
        String(acc.recipientName || acc.accountHolder || acc.accountName || acc.name || "").trim() !== "")
  );
}

/**
 * Accurately checks if an RSVP status indicates attendance (does NOT misclassify "Tidak Hadir").
 */
export function isAttendingRsvp(status?: string | null): boolean {
  const s = (status || "").toLowerCase().trim();
  if (!s) return false;
  if (s.includes("tidak") || s.includes("berhalangan") || s.includes("ragu")) return false;
  return s.includes("hadir");
}

/**
 * Formats RSVP status with guest pax count when attending.
 */
export function formatRsvpStatusWithPax(status: string, pax?: string | number): string {
  const trimmed = (status || "Hadir").trim();
  if (!isAttendingRsvp(trimmed)) return trimmed;
  const num = typeof pax === "number" ? pax : parseInt(String(pax || ""), 10);
  if (!isNaN(num) && num > 0 && !trimmed.includes("(")) {
    return `${trimmed} (${num} Tamu)`;
  }
  return trimmed;
}

/**
 * Parses a YYYY-MM-DD (or ISO) date string safely into a local Date without UTC date-shift.
 */
export function parseLocalDate(dateStr?: string | null): Date | null {
  if (!dateStr) return null;
  const trimmed = String(dateStr).trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const y = parseInt(isoMatch[1], 10);
    const m = parseInt(isoMatch[2], 10);
    const d = parseInt(isoMatch[3], 10);
    const dt = new Date(y, m - 1, d);
    return isNaN(dt.getTime()) ? null : dt;
  }
  const parsed = new Date(trimmed);
  return isNaN(parsed.getTime()) ? null : parsed;
}

export function safeFormatIndonesianDate(dateStr?: string | null, fallback = ""): string {
  if (!dateStr) return fallback;
  const dt = parseLocalDate(dateStr);
  if (!dt) return String(dateStr);
  return dt.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/**
 * Generates and downloads a valid .ics calendar event with DTSTART/DTEND and revokes the Blob URL.
 */
export function downloadWeddingIcs(opts: {
  title: string;
  location: string;
  dateStr?: string | null;
  timeStr?: string | null;
  filename?: string;
}) {
  const dt = parseLocalDate(opts.dateStr) || new Date();
  let startHour = 9;
  let startMin = 0;
  if (opts.timeStr) {
    const tm = String(opts.timeStr).match(/(\d{1,2})[:.](\d{2})/);
    if (tm) {
      startHour = Math.min(23, Math.max(0, parseInt(tm[1], 10)));
      startMin = Math.min(59, Math.max(0, parseInt(tm[2], 10)));
    }
  }
  const pad = (n: number) => String(n).padStart(2, "0");
  const y = dt.getFullYear();
  const m = pad(dt.getMonth() + 1);
  const d = pad(dt.getDate());
  const dtStart = `${y}${m}${d}T${pad(startHour)}${pad(startMin)}00`;
  const endHour = Math.min(23, startHour + 2);
  const dtEnd = `${y}${m}${d}T${pad(endHour)}${pad(startMin)}00`;

  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/[,;]/g, "\\$&");

  const icsContent = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Bintarti//Wedding Invitation//ID",
    "BEGIN:VEVENT",
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${esc(opts.title)}`,
    `LOCATION:${esc(opts.location || "")}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const safeFile = (opts.filename || opts.title || "Undangan_Pernikahan")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .replace(/_+/g, "_");
  a.download = `${safeFile}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Safely decodes guest name from ?to= or #hash without corrupting normal 8/12/16-char names.
 */
export function safeDecodeWeddingGuest(raw?: string | null, fallback = "Tamu Undangan"): string {
  if (!raw) return fallback;
  let cleaned = raw.trim();
  if (cleaned.startsWith("#")) cleaned = cleaned.slice(1);
  if (cleaned.startsWith("/")) cleaned = cleaned.slice(1);
  if (!cleaned) return fallback;

  // If URL-encoded (contains %XX or +), decode URI first
  if (cleaned.includes("%") || cleaned.includes("+")) {
    try {
      const decoded = decodeURIComponent(cleaned.replace(/\+/g, " ")).trim();
      if (decoded) return decoded;
    } catch {
      // fall through
    }
  }

  // Only attempt Base64 decode when string has explicit base64 traits (=, /, +, or mixed case without spaces)
  // and decoded result is clean printable text (never discard original normal names like "Setiawan")
  if (!cleaned.includes(" ") && /^[A-Za-z0-9+/=]{4,}$/.test(cleaned) && cleaned.length % 4 === 0) {
    const looksLikePlainWord = /^[A-Z]?[a-z]+$/.test(cleaned);
    if (!looksLikePlainWord) {
      try {
        const binary = atob(cleaned);
        const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
        const decoded = new TextDecoder("utf-8", { fatal: true }).decode(bytes).trim();
        if (decoded && /^[\p{L}\p{N}\s.,&'()\-/]+$/u.test(decoded)) {
          return decoded;
        }
      } catch {
        // Keep original string instead of wiping it!
      }
    }
  }

  return cleaned;
}

/**
 * Safely encodes guest name to Base64 supporting Unicode/emoji.
 */
export function safeEncodeGuestCode(name: string): string {
  try {
    return btoa(unescape(encodeURIComponent(name || "Tamu Undangan")));
  } catch {
    return btoa("Tamu Undangan");
  }
}

/**
 * Normalizes an Instagram handle into a valid https://instagram.com/... URL.
 */
export function buildInstagramUrl(handle?: string | null): string {
  if (!handle) return "";
  const cleaned = handle.trim();
  if (!cleaned) return "";
  if (cleaned.startsWith("http://") || cleaned.startsWith("https://")) return cleaned;
  return `https://instagram.com/${cleaned.replace(/^@+/, "")}`;
}

/**
 * Returns symmetrical, portrait-friendly editorial grid tile classes for a 2-column gallery (`grid-cols-2`).
 * - 1 photo: full-width centered editorial portrait (`col-span-2 aspect-[4/5]`)
 * - Odd counts (3, 5, 7, 9): first photo is a centered full-width feature (`col-span-2 aspect-[4/3]`),
 *   followed by perfectly paired symmetrical 3:4 portrait tiles (`col-span-1 aspect-[3/4]`).
 * - Even counts (2, 4, 6, 8, 10): crisp symmetrical 2-column rows of 3:4 portrait tiles (`col-span-1 aspect-[3/4]`).
 */
export function getSymmetricalGalleryTile(
  idx: number,
  total: number
): { colSpan: string; aspectClass: string } {
  if (total <= 1) {
    return { colSpan: "col-span-2", aspectClass: "aspect-[4/5]" };
  }
  if (total % 2 === 1 && idx === 0) {
    return { colSpan: "col-span-2", aspectClass: "aspect-[4/3]" };
  }
  return { colSpan: "col-span-1", aspectClass: "aspect-[3/4]" };
}
