import { supabase } from "../../utils/supabase";

export type AdminTab =
  | "dashboard"
  | "resellers"
  | "analytics"
  | "media"
  | "music"
  | "guestbook"
  | "settings";

export interface MusicCatalogItem {
  id?: string;
  label: string;
  url: string;
}

export interface BankAccountItem {
  bankName: string;
  accountNumber: string;
  recipientName: string;
}

export interface AdminInvitation {
  id: string;
  type: string; // "Khitan" | "Birthday" | "Aqiqah" | "Wedding"
  whatsapp: string;
  shopeeOrder: string;
  theme: string;
  music: string;
  birthdayAge: string;
  fullName: string;
  nickname: string;
  parentsName: string;
  childOrder: string;
  eventDate: string;
  eventTime: string;
  eventLocation: string;
  schedule: string;
  invitedGuests: string;
  bankAccount: string;
  giftAddress: string;
  mapsLink?: string;
  videoLink?: string;
  status: string;
  linkUndangan: string;
  linkTamu: string;
  notes: string;
  weddingData?: Record<string, any> | null;
  receptionistPin: string;
  isPro: boolean;
  expiryDate: string | null;
  childPhotoUrl?: string;
  galleryImages?: string[];
  activitiesPhotoUrl?: string;
  layoutConfig?: any;
  resellerId?: string | null;
  resellerBrandName?: string | null;
  createdByRole?: string;
  resellerUnitPrice?: number;
  resellerBillingStatus?: "unpaid" | "paid";
  createdAt: string;
}

export interface AdminReseller {
  id: string;
  authUserId: string;
  email: string;
  ownerName: string;
  whatsapp: string;
  status: "active" | "suspended";
  priceRegular: number;
  pricePro: number;
  brandName: string;
  logoUrl: string;
  footerText: string;
  hideBrandFooter: boolean;
  adminNotes: string;
  landingPlan: "standard" | "landing_subdomain" | "landing_domain";
  landingActive: boolean;
  landingExpiresAt: string | null;
  landingSlug: string;
  customDomain: string;
  customDomainVerified: boolean;
  landingTheme: "minimalist" | "luxury" | "friendly";
  landingHeadline: string;
  landingSubheadline: string;
  landingInstagram: string;
  sellPriceRegular: number;
  sellPricePro: number;
  createdAt: string;
  updatedAt: string;
  stats?: {
    totalOrders: number;
    monthOrders: number;
    monthAmount: number;
    unpaidOrders: number;
    unpaidAmount: number;
  };
}

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(safe);
}

export const DEFAULT_MUSIC_CATALOG: MusicCatalogItem[] = [
  { label: "-- Pilih Lagu dari Katalog --", url: "" },
  { label: "Gunakan Link Sendiri (Custom)", url: "custom" },
];

export function formatFriendlyDate(dateStr: string): string {
  if (!dateStr) return "";
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateStr;
  const [, year, month, day] = match;
  const date = new Date(parseInt(year, 10), parseInt(month, 10) - 1, parseInt(day, 10));
  if (isNaN(date.getTime())) return dateStr;
  const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const months = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
  ];
  return `${days[date.getDay()]}, ${parseInt(day, 10)} ${months[date.getMonth()]} ${year}`;
}

export function formatFriendlyTime(timeStr: string): string {
  if (!timeStr) return "";
  const match = timeStr.match(/^(\d{2}):(\d{2})$/);
  if (match) return `${timeStr} WIB`;
  const matchWithSec = timeStr.match(/^(\d{2}):(\d{2}):(\d{2})$/);
  if (matchWithSec) return `${matchWithSec[1]}:${matchWithSec[2]} WIB`;
  return timeStr;
}

export function getWhatsAppLink(number: string, text?: string): string {
  let phone = (number || "").replace(/\D/g, "");
  if (phone.startsWith("0")) {
    phone = "62" + phone.slice(1);
  }
  return `https://api.whatsapp.com/send?phone=${phone}${
    text ? `&text=${encodeURIComponent(text)}` : ""
  }`;
}

export async function getAuthHeaders(includeContentType = false): Promise<Record<string, string>> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const headers: Record<string, string> = {
    Authorization: `Bearer ${session?.access_token || ""}`,
  };
  if (includeContentType) {
    headers["Content-Type"] = "application/json";
  }
  return headers;
}

export function parseBankAccounts(raw?: string): BankAccountItem[] {
  const defaults: BankAccountItem[] = [
    { bankName: "", accountNumber: "", recipientName: "" },
    { bankName: "", accountNumber: "", recipientName: "" },
  ];
  if (!raw) return defaults;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return [
        {
          bankName: parsed[0]?.bankName || "",
          accountNumber: parsed[0]?.accountNumber || "",
          recipientName: parsed[0]?.recipientName || "",
        },
        {
          bankName: parsed[1]?.bankName || "",
          accountNumber: parsed[1]?.accountNumber || "",
          recipientName: parsed[1]?.recipientName || "",
        },
      ];
    }
  } catch {
    defaults[0].accountNumber = raw;
  }
  return defaults;
}

export function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        const MAX_WIDTH = 1000;
        const MAX_HEIGHT = 1000;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        width = Math.max(1, Math.round(width));
        height = Math.max(1, Math.round(height));
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas context is not available"));
        ctx.drawImage(img, 0, 0, width, height);

        let base64 = canvas.toDataURL("image/webp", 0.82);
        if (!base64.startsWith("data:image/webp")) {
          base64 = canvas.toDataURL("image/jpeg", 0.82);
        }
        resolve(base64);
      };
      img.onerror = () => reject(new Error("Failed to load image"));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export function isInvitationExpired(expiryDate: string | null | undefined): boolean {
  if (!expiryDate) return false;
  const parsed = new Date(expiryDate);
  if (isNaN(parsed.getTime())) return false;
  return parsed < new Date();
}

export interface UpcomingEventInfo {
  dateStr: string;
  daysUntil: number;
  label: string;
  eventKind?: string;
}

function parseLocalDateStart(dateStr?: string | null): Date | null {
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
  const fallback = new Date(trimmed);
  if (isNaN(fallback.getTime())) return null;
  return new Date(fallback.getFullYear(), fallback.getMonth(), fallback.getDate());
}

export function getEffectiveEventDate(item: AdminInvitation): string {
  return (
    item.eventDate ||
    item.weddingData?.akadDate ||
    item.weddingData?.resepsiDate ||
    ""
  );
}

/**
 * Returns upcoming event info if the invitation is active (not expired)
 * and has an event date between today (0 days) and `withinDays` ahead (default 7).
 */
export function getUpcomingActiveEvent(
  item: AdminInvitation,
  withinDays = 7
): UpcomingEventInfo | null {
  if (isInvitationExpired(item.expiryDate)) return null;

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const msPerDay = 24 * 60 * 60 * 1000;

  const candidates: { dateStr: string; eventKind?: string }[] = [];
  if (item.weddingData?.akadDate) {
    candidates.push({ dateStr: item.weddingData.akadDate, eventKind: "Akad" });
  }
  if (item.weddingData?.resepsiDate) {
    candidates.push({ dateStr: item.weddingData.resepsiDate, eventKind: "Resepsi" });
  }
  if (item.eventDate) {
    candidates.push({ dateStr: item.eventDate });
  }

  let best: UpcomingEventInfo | null = null;

  for (const c of candidates) {
    const dt = parseLocalDateStart(c.dateStr);
    if (!dt) continue;
    const diffDays = Math.round((dt.getTime() - todayStart) / msPerDay);
    if (diffDays >= 0 && diffDays <= withinDays) {
      if (!best || diffDays < best.daysUntil) {
        const label =
          diffDays === 0 ? "Hari Ini" : diffDays === 1 ? "Besok" : `H-${diffDays}`;
        best = {
          dateStr: c.dateStr,
          daysUntil: diffDays,
          label,
          eventKind: c.eventKind,
        };
      }
    }
  }

  return best;
}
