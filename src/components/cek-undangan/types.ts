import type { TenantBranding } from "../../utils/branding";

export interface InvitationResult {
  found: boolean;
  id?: string;
  source: string; // "Wedding" | "Khitan" | "Aqiqah" | "Birthday"
  namaAnak: string;
  tema: string;
  status: string;
  linkUndangan: string;
  linkTamu: string;
  tanggalAcara: string;
  waktuAcara: string;
  tempatAcara: string;
  receptionistPin?: string;
  isPro?: boolean;
  expiryDate?: string | null;
  branding?: TenantBranding;
  originalSearchQuery?: string;
  originalSearchType?: string;
}

export interface GuestItem {
  id?: string | number;
  invitationId?: string;
  name: string;
  code: string;
  sent: boolean;
  present: boolean;
  checkinTime?: string | null;
}

export interface GuestCommentItem {
  id: string;
  invitation_id?: string;
  name: string;
  comment: string;
  rsvp_status?: string | null;
  created_at: string;
}

export type PortalTab = "kelola" | "ucapan" | "scanner" | "statistik" | "log";

export const WHATSAPP_TEMPLATES: Record<string, string> = {
  formal:
    "Assalamu'alaikum Wr. Wb.\n\nKepada Yth. Bapak/Ibu/Saudara/i *{{namaTamu}}*\n\nDengan segala kerendahan hati, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di acara kami.\n\nSilakan buka undangan digital berikut:\n{{link}}\n\nMerupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir.\n\nTerima kasih.\nKeluarga {{namaAnak}}",
  casual:
    "Halo {{namaTamu}}!\n\nKami ingin mengundang Anda untuk hadir di acara kami.\n\nSilakan buka undangan digital berikut untuk informasi lengkap:\n{{link}}\n\nKehadiran dan doa restu Anda sangat berarti bagi kami.\n\nTerima kasih.\nKeluarga {{namaAnak}}",
  islamic:
    "Assalamu'alaikum Wr. Wb.\n\nBismillahirrohmanirrohim. Dengan memohon rahmat Allah SWT, kami mengundang Bapak/Ibu/Saudara/i *{{namaTamu}}* untuk menghadiri syukuran kami.\n\nDetail undangan dapat diakses melalui link berikut:\n{{link}}\n\nMerupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.\n\nWassalamu'alaikum Wr. Wb.\nKeluarga {{namaAnak}}",
  christian:
    "Syalom Bapak/Ibu/Saudara/i *{{namaTamu}}*,\n\nDengan penuh ucapan syukur atas kasih karunia Tuhan, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri ibadah syukuran acara kami.\n\nSilakan buka undangan digital berikut:\n{{link}}\n\nMerupakan suatu kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.\n\nTuhan Yesus memberkati.\nKeluarga {{namaAnak}}",
  universal:
    "Salam Sejahtera Bapak/Ibu/Saudara/i *{{namaTamu}}*,\n\nDengan rasa hormat dan bahagia, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara kami.\n\nSilakan buka undangan digital berikut untuk detail acara:\n{{link}}\n\nKehadiran serta doa restu Bapak/Ibu/Saudara/i merupakan suatu kehormatan dan kebahagiaan bagi kami.\n\nTerima kasih.\nKeluarga {{namaAnak}}",
};

export const WHATSAPP_TEMPLATES_WEDDING: Record<string, string> = {
  formal:
    "Assalamu'alaikum Wr. Wb.\n\nKepada Yth. Bapak/Ibu/Saudara/i *{{namaTamu}}*\n\nDengan segala kerendahan hati, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di acara pernikahan kami.\n\nSilakan buka undangan digital berikut:\n{{link}}\n\nMerupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir.\n\nTerima kasih.\nKeluarga {{namaPengantin}}",
  casual:
    "Halo {{namaTamu}}!\n\nKami ingin mengundang Anda untuk hadir di hari bahagia pernikahan kami.\n\nSilakan buka undangan digital berikut untuk informasi lengkap:\n{{link}}\n\nKehadiran dan doa restu Anda sangat berarti bagi kami.\n\nTerima kasih.\nKeluarga {{namaPengantin}}",
  islamic:
    "Assalamu'alaikum Wr. Wb.\n\nBismillahirrohmanirrohim. Dengan memohon rahmat Allah SWT, kami mengundang Bapak/Ibu/Saudara/i *{{namaTamu}}* untuk menghadiri acara pernikahan kami.\n\nDetail undangan dapat diakses melalui link berikut:\n{{link}}\n\nMerupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.\n\nWassalamu'alaikum Wr. Wb.\nKeluarga {{namaPengantin}}",
  christian:
    "Syalom Bapak/Ibu/Saudara/i *{{namaTamu}}*,\n\nDengan penuh ucapan syukur atas kasih karunia Tuhan, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri ibadah pemberkatan dan resepsi pernikahan kami.\n\nSilakan buka undangan digital berikut:\n{{link}}\n\nMerupakan suatu kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.\n\nTuhan Yesus memberkati.\nKeluarga {{namaPengantin}}",
  universal:
    "Salam Sejahtera Bapak/Ibu/Saudara/i *{{namaTamu}}*,\n\nDengan rasa hormat dan bahagia, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara pernikahan kami.\n\nSilakan buka undangan digital berikut untuk detail acara:\n{{link}}\n\nKehadiran serta doa restu Bapak/Ibu/Saudara/i merupakan suatu kehormatan dan kebahagiaan bagi kami.\n\nTerima kasih.\nKeluarga {{namaPengantin}}",
};

export const TEMPLATE_OPTIONS = [
  { id: "formal", label: "Formal" },
  { id: "casual", label: "Santai" },
  { id: "islamic", label: "Islami" },
  { id: "christian", label: "Nasrani" },
  { id: "universal", label: "Universal" },
] as const;

// Unicode-safe Base64 encoder
export function safeBtoa(str: string): string {
  try {
    return btoa(
      encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (_, p1) =>
        String.fromCharCode(parseInt(p1, 16))
      )
    );
  } catch {
    try {
      return btoa(unescape(encodeURIComponent(str)));
    } catch {
      return btoa(str);
    }
  }
}

export function getGuestLink(baseLink: string, guestName: string): string {
  if (!baseLink) return "";
  if (!guestName.trim()) return baseLink;
  const formattedName = guestName.trim();

  let cleanLink = baseLink.trim();
  if (cleanLink.includes("?to=")) {
    cleanLink = cleanLink.split("?to=")[0];
  } else if (cleanLink.includes("&to=")) {
    cleanLink = cleanLink.split("&to=")[0];
  }
  if (cleanLink.includes("#")) {
    cleanLink = cleanLink.split("#")[0];
  }

  const hash = safeBtoa(formattedName);
  if (cleanLink.endsWith("/")) {
    return cleanLink + "#" + hash;
  }
  return cleanLink + "/#" + hash;
}

export function getBulkNames(inputText: string): string[] {
  if (!inputText) return [];
  let raw: string[];

  // If newline exists, split only by newline so titles like "Budi, S.H." stay intact
  if (inputText.includes("\n") || inputText.includes("\r")) {
    raw = inputText.split(/\r?\n/);
  } else if (inputText.includes(",")) {
    raw = inputText.split(",");
  } else {
    raw = [inputText];
  }

  // Trim, filter empty, and deduplicate (case-insensitive) to prevent Postgres upsert conflict
  const seen = new Set<string>();
  const result: string[] = [];
  for (const entry of raw) {
    const cleaned = entry.trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(cleaned);
    }
  }
  return result;
}

export function formatFriendlyDate(dateStr: string): string {
  if (!dateStr) return "—";
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateStr;
  const [, year, month, day] = match;
  const date = new Date(parseInt(year, 10), parseInt(month, 10) - 1, parseInt(day, 10));
  if (isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatFriendlyTime(timeStr: string): string {
  if (!timeStr) return "—";
  const match = timeStr.match(/^(\d{2}):(\d{2})$/);
  if (match) return `${timeStr} WIB`;
  const matchWithSec = timeStr.match(/^(\d{2}):(\d{2}):(\d{2})$/);
  if (matchWithSec) return `${matchWithSec[1]}:${matchWithSec[2]} WIB`;
  return timeStr;
}

export function escapeHtml(str: string): string {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function printGuestReportPdf(
  result: InvitationResult,
  guests: GuestItem[]
): { ok: boolean; error?: string } {
  const total = guests.length;
  const present = guests.filter((g) => g.present).length;
  const absent = total - present;
  const sent = guests.filter((g) => g.sent).length;

  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    return {
      ok: false,
      error: "Gagal membuka jendela cetak. Pastikan pop-up tidak diblokir oleh browser.",
    };
  }

  const printBrandName = (result.branding?.brandName || "Bintarti").trim();
  const printFooter =
    result.branding?.footerText ||
    `${printBrandName} Undangan Digital &copy; ${new Date().getFullYear()}`;
  const printDate = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const printTime = new Date().toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const eventLabel = result.source?.toLowerCase().includes("wedding")
    ? "Pernikahan"
    : result.source?.toLowerCase().includes("khitan")
    ? "Khitanan"
    : result.source?.toLowerCase().includes("aqiqah")
    ? "Aqiqah"
    : "Ulang Tahun";

  const guestRows = guests
    .map((g, i) => {
      const finalLink = getGuestLink(result.linkTamu || result.linkUndangan, g.name);
      const presenceStatus = g.present
        ? `<span style="color:#059669;font-weight:700;">Hadir</span>`
        : `<span style="color:#64748b;">Belum Hadir</span>`;
      const checkinHour =
        g.present && g.checkinTime
          ? new Date(g.checkinTime).toLocaleTimeString("id-ID", {
              hour: "2-digit",
              minute: "2-digit",
            })
          : "-";
      const sentStatus = g.sent
        ? `<span style="color:#2563eb;">Terkirim</span>`
        : `<span style="color:#64748b;">Belum Kirim</span>`;

      return `
        <tr>
          <td style="text-align:center;">${i + 1}</td>
          <td><strong>${escapeHtml(g.name)}</strong></td>
          <td style="text-align:center;">${presenceStatus}</td>
          <td style="text-align:center;">${escapeHtml(checkinHour)}</td>
          <td style="text-align:center;">${sentStatus}</td>
          <td style="font-family:monospace;font-size:10px;word-break:break-all;">${escapeHtml(finalLink)}</td>
        </tr>
      `;
    })
    .join("");

  const htmlContent = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Laporan Rekap Tamu - ${escapeHtml(result.namaAnak)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; padding: 30px; margin: 0; line-height: 1.5; }
    .header { border-bottom: 2px solid #e2e8f0; padding-bottom: 14px; margin-bottom: 24px; text-align: center; }
    .logo-text { font-size: 22px; font-weight: 800; letter-spacing: 1px; color: #0f172a; margin: 0 0 4px 0; }
    .subtitle { font-size: 13px; color: #64748b; margin: 0; font-weight: 600; }
    .title-section { margin-bottom: 22px; }
    .title-section h1 { font-size: 18px; margin: 0 0 6px 0; color: #0f172a; }
    .meta-info { font-size: 12px; color: #475569; }
    .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
    .stats-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; text-align: center; }
    .stats-card .label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; font-weight: 700; display: block; margin-bottom: 4px; }
    .stats-card .value { font-size: 20px; font-weight: 800; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 12px; }
    th { background: #f1f5f9; color: #334155; font-weight: 700; text-transform: uppercase; font-size: 10px; letter-spacing: 0.5px; padding: 10px; border: 1px solid #cbd5e1; }
    td { padding: 9px 10px; border: 1px solid #e2e8f0; }
    tr:nth-child(even) { background: #f8fafc; }
    .footer { margin-top: 36px; font-size: 10px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 12px; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <div class="header">
    <div class="logo-text">${escapeHtml(printBrandName.toUpperCase())}</div>
    <div class="subtitle">Laporan Rekap Tamu & Kehadiran</div>
  </div>
  <div class="title-section">
    <h1>${escapeHtml(result.namaAnak)} (${escapeHtml(eventLabel)})</h1>
    <div class="meta-info">
      <strong>Dicetak pada:</strong> ${escapeHtml(printDate)} pukul ${escapeHtml(printTime)} WIB
    </div>
  </div>
  <div class="stats-grid">
    <div class="stats-card"><span class="label">Total Tamu</span><span class="value">${total}</span></div>
    <div class="stats-card"><span class="label">Hadir</span><span class="value">${present}</span></div>
    <div class="stats-card"><span class="label">Belum Hadir</span><span class="value">${absent}</span></div>
    <div class="stats-card"><span class="label">WA Terkirim</span><span class="value">${sent}</span></div>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width:5%;text-align:center;">No</th>
        <th style="width:24%;text-align:left;">Nama Tamu</th>
        <th style="width:14%;text-align:center;">Kehadiran</th>
        <th style="width:12%;text-align:center;">Jam Hadir</th>
        <th style="width:13%;text-align:center;">Status Kirim</th>
        <th style="width:32%;text-align:left;">Link Undangan</th>
      </tr>
    </thead>
    <tbody>${guestRows}</tbody>
  </table>
  <div class="footer">${escapeHtml(printFooter.replace(/&copy;/g, "©"))}</div>
  <script>
    window.onload = function() {
      window.print();
      setTimeout(function() { window.close(); }, 500);
    };
  </script>
</body>
</html>`;

  printWindow.document.write(htmlContent);
  printWindow.document.close();
  return { ok: true };
}
