"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  FileText,
  Loader2,
  Printer,
  Send,
  Settings2,
  X,
} from "lucide-react";
import { formatRupiah, getWhatsAppLink } from "../admin/types";

export interface InvoiceOrderItem {
  id: string;
  fullName: string;
  type: string;
  theme: string;
  isPro: boolean;
  unitPrice: number;
  billingStatus: "paid" | "unpaid";
  billingPaidAt?: string | null;
  createdAt: string;
}

export interface InvoiceResellerInfo {
  resellerId: string;
  brandName: string;
  ownerName: string;
  email: string;
  whatsapp: string;
  totalOrders: number;
  regularCount: number;
  proCount: number;
  totalAmount: number;
  paidAmount: number;
  unpaidAmount: number;
  paidCount: number;
  unpaidCount: number;
  invitations: InvoiceOrderItem[];
}

export interface AdminBillingPaymentInfo {
  issuerName: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  paymentNote: string;
}

const ADMIN_PAYMENT_STORAGE_KEY = "bintarti_admin_billing_payment_v1";

const DEFAULT_ADMIN_PAYMENT: AdminBillingPaymentInfo = {
  issuerName: "Bintarti Digital",
  bankName: "Bank BCA / Mandiri / QRIS",
  accountNumber: "",
  accountHolder: "Admin Bintarti",
  paymentNote:
    "Mohon sertakan nama brand reseller pada berita transfer dan kirimkan bukti transfer via WhatsApp.",
};

export function loadAdminPaymentInfo(): AdminBillingPaymentInfo {
  if (typeof window === "undefined") return DEFAULT_ADMIN_PAYMENT;
  try {
    const raw = localStorage.getItem(ADMIN_PAYMENT_STORAGE_KEY);
    if (!raw) return DEFAULT_ADMIN_PAYMENT;
    const parsed = JSON.parse(raw);
    return {
      issuerName: String(parsed?.issuerName || DEFAULT_ADMIN_PAYMENT.issuerName),
      bankName: String(parsed?.bankName || DEFAULT_ADMIN_PAYMENT.bankName),
      accountNumber: String(parsed?.accountNumber || ""),
      accountHolder: String(parsed?.accountHolder || DEFAULT_ADMIN_PAYMENT.accountHolder),
      paymentNote: String(parsed?.paymentNote || DEFAULT_ADMIN_PAYMENT.paymentNote),
    };
  } catch {
    return DEFAULT_ADMIN_PAYMENT;
  }
}

export function saveAdminPaymentInfo(info: AdminBillingPaymentInfo) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ADMIN_PAYMENT_STORAGE_KEY, JSON.stringify(info));
  } catch {}
}

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split("-");
  const months = [
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ];
  const idx = parseInt(m || "1", 10) - 1;
  return `${months[idx] || m} ${y}`;
}

function computeDefaultDueDate(ym: string): string {
  const [yStr, mStr] = ym.split("-");
  const y = parseInt(yStr || "2026", 10);
  const m = parseInt(mStr || "1", 10);
  const nextY = m === 12 ? y + 1 : y;
  const nextM = m === 12 ? 1 : m + 1;
  return `${nextY}-${String(nextM).padStart(2, "0")}-05`;
}

function formatFullDateId(ymd: string): string {
  if (!ymd) return "-";
  const d = new Date(`${ymd}T00:00:00`);
  if (isNaN(d.getTime())) return ymd;
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function buildInvoiceNumber(ym: string, brandName: string, resellerId: string): string {
  const ymClean = ym.replace(/[^0-9]/g, "");
  const code =
    brandName
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 6) || resellerId.slice(0, 6).toUpperCase();
  return `INV-BNT-${ymClean}-${code}`;
}

function escapeHtml(raw: string): string {
  return String(raw || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

interface ResellerInvoiceModalProps {
  mode: "admin" | "reseller";
  month: string;
  invoice: InvoiceResellerInfo;
  onClose: () => void;
  onNotify?: (message: string, type?: "success" | "error") => void;
  onMarkAllPaid?: () => Promise<void> | void;
  isMarkingPaid?: boolean;
  adminWhatsapp?: string;
}

export default function ResellerInvoiceModal({
  mode,
  month,
  invoice,
  onClose,
  onNotify,
  onMarkAllPaid,
  isMarkingPaid = false,
  adminWhatsapp = "6285156585659",
}: ResellerInvoiceModalProps) {
  const [paymentInfo, setPaymentInfo] = useState<AdminBillingPaymentInfo>(DEFAULT_ADMIN_PAYMENT);
  const [showPaymentEditor, setShowPaymentEditor] = useState(false);
  const [dueDate, setDueDate] = useState<string>(() => computeDefaultDueDate(month));
  const [copiedText, setCopiedText] = useState(false);

  useEffect(() => {
    setPaymentInfo(loadAdminPaymentInfo());
  }, []);

  useEffect(() => {
    setDueDate(computeDefaultDueDate(month));
  }, [month]);

  const monthLabel = useMemo(() => formatMonthLabel(month), [month]);
  const invoiceNumber = useMemo(
    () => buildInvoiceNumber(month, invoice.brandName, invoice.resellerId),
    [month, invoice.brandName, invoice.resellerId]
  );
  const issueDateStr = useMemo(
    () =>
      new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
    []
  );

  const statusInfo = useMemo(() => {
    if (invoice.unpaidCount === 0 && invoice.totalOrders > 0) {
      return {
        label: "LUNAS",
        badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
        printColor: "#047857",
        printBg: "#ECFDF5",
      };
    }
    if (invoice.paidCount > 0 && invoice.unpaidCount > 0) {
      return {
        label: "SEBAGIAN LUNAS",
        badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
        printColor: "#0369A1",
        printBg: "#F0F9FF",
      };
    }
    return {
      label: "BELUM LUNAS",
      badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
      printColor: "#B45309",
      printBg: "#FFFBEB",
    };
  }, [invoice.unpaidCount, invoice.paidCount, invoice.totalOrders]);

  const handleSavePaymentSettings = () => {
    saveAdminPaymentInfo(paymentInfo);
    setShowPaymentEditor(false);
    onNotify?.("Info rekening pembayaran invoice tersimpan.", "success");
  };

  const buildInvoiceText = () => {
    const lines = invoice.invitations.map(
      (inv, idx) =>
        `${idx + 1}. ${inv.fullName} (${inv.theme || inv.type}${inv.isPro ? " - PRO" : ""}) — ${formatRupiah(inv.unitPrice)}${inv.billingStatus === "paid" ? " [LUNAS]" : ""}`
    );

    const paymentBlock =
      mode === "admin" && paymentInfo.accountNumber.trim()
        ? `\n\n*Transfer Pembayaran ke:*\n🏦 ${paymentInfo.bankName}\n💳 No. Rek: *${paymentInfo.accountNumber.trim()}*\n👤 a.n. ${paymentInfo.accountHolder}`
        : "";

    if (mode === "reseller") {
      return `Halo Admin ${paymentInfo.issuerName}! 👋\n\nSaya dari akun Reseller *${invoice.brandName}* (${invoice.ownerName}) ingin melakukan konfirmasi pembayaran Invoice:\n\n🧾 No. Invoice: *${invoiceNumber}*\n📅 Periode: *${monthLabel}*\n📦 Total Undangan: ${invoice.totalOrders} (${invoice.regularCount} Reguler, ${invoice.proCount} PRO)\n💰 Sisa Tagihan: *${formatRupiah(invoice.unpaidAmount)}*\n\nMohon info nomor rekening pembayaran (atau berikut saya lampirkan bukti transfer). Terima kasih! 🙏`;
    }

    return `Halo *${invoice.ownerName || invoice.brandName}*! 👋\n\nBerikut *INVOICE TAGIHAN BULANAN* untuk brand *${invoice.brandName}*:\n\n🧾 No. Invoice: *${invoiceNumber}*\n📅 Periode: *${monthLabel}*\n⏰ Jatuh Tempo: *${formatFullDateId(dueDate)}*\n📌 Status: *${statusInfo.label}*\n\n*Ringkasan:*\n• Total Undangan: *${invoice.totalOrders}* (${invoice.regularCount} Reguler, ${invoice.proCount} PRO)\n• Total Tagihan: *${formatRupiah(invoice.totalAmount)}*\n• Sudah Dibayar: ${formatRupiah(invoice.paidAmount)}\n• *Sisa Tagihan: ${formatRupiah(invoice.unpaidAmount)}*\n\n*Rincian Order:*\n${lines.join("\n")}${paymentBlock}\n\n${paymentInfo.paymentNote ? `_${paymentInfo.paymentNote}_\n\n` : ""}Terima kasih atas kerja samanya! 🙏`;
  };

  const handleCopyInvoice = async () => {
    try {
      await navigator.clipboard.writeText(buildInvoiceText());
      setCopiedText(true);
      onNotify?.("Teks invoice berhasil disalin.", "success");
      setTimeout(() => setCopiedText(false), 2000);
    } catch {
      onNotify?.("Gagal menyalin teks invoice.", "error");
    }
  };

  const handleSendWhatsApp = () => {
    const targetWa = mode === "admin" ? invoice.whatsapp : adminWhatsapp;
    if (!targetWa) {
      onNotify?.("Nomor WhatsApp tujuan belum tersedia.", "error");
      return;
    }
    window.open(getWhatsAppLink(targetWa, buildInvoiceText()), "_blank", "noopener,noreferrer");
  };

  const handlePrintPdf = () => {
    const popup = window.open("", "_blank", "width=900,height=1050");
    if (!popup) {
      onNotify?.("Popup diblokir browser. Izinkan popup untuk mencetak / simpan PDF.", "error");
      return;
    }

    const rowsHtml = invoice.invitations
      .map(
        (inv, idx) => `
        <tr>
          <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;color:#64748b;text-align:center;">${idx + 1}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;color:#475569;white-space:nowrap;">${escapeHtml(
            new Date(inv.createdAt).toLocaleDateString("id-ID", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })
          )}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;font-weight:700;color:#0f172a;">${escapeHtml(
            inv.fullName
          )}<div style="font-size:10px;font-weight:500;color:#64748b;font-family:monospace;">${escapeHtml(inv.id)}</div></td>
          <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;color:#334155;">${escapeHtml(
            inv.theme || inv.type
          )}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;text-align:center;">
            <span style="display:inline-block;padding:2px 8px;border-radius:999px;font-size:10px;font-weight:700;background:${
              inv.isPro ? "#eef2ff" : "#f1f5f9"
            };color:${inv.isPro ? "#4338ca" : "#475569"};">${inv.isPro ? "PRO" : "Reguler"}</span>
          </td>
          <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;text-align:center;">
            <span style="display:inline-block;padding:2px 8px;border-radius:999px;font-size:10px;font-weight:700;background:${
              inv.billingStatus === "paid" ? "#ecfdf5" : "#fffbeb"
            };color:${inv.billingStatus === "paid" ? "#047857" : "#b45309"};">${
              inv.billingStatus === "paid" ? "Lunas" : "Belum Bayar"
            }</span>
          </td>
          <td style="padding:10px 8px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:700;color:#0f172a;white-space:nowrap;">${escapeHtml(
            formatRupiah(inv.unitPrice)
          )}</td>
        </tr>
      `
      )
      .join("");

    const bankHtml =
      paymentInfo.accountNumber.trim()
        ? `
        <div style="margin-top:24px;padding:16px 18px;border-radius:12px;background:#f8fafc;border:1px solid #e2e8f0;">
          <div style="font-size:10px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:#64748b;margin-bottom:6px;">Informasi Pembayaran</div>
          <div style="font-size:13px;font-weight:800;color:#0f172a;">${escapeHtml(paymentInfo.bankName)} — ${escapeHtml(paymentInfo.accountNumber)}</div>
          <div style="font-size:12px;color:#475569;margin-top:2px;">a.n. ${escapeHtml(paymentInfo.accountHolder)}</div>
          ${
            paymentInfo.paymentNote
              ? `<div style="font-size:11px;color:#64748b;margin-top:8px;line-height:1.5;">${escapeHtml(paymentInfo.paymentNote)}</div>`
              : ""
          }
        </div>
      `
        : "";

    const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(invoiceNumber)} — ${escapeHtml(invoice.brandName)}</title>
  <style>
    @page { size: A4; margin: 16mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 28px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #0f172a;
      background: #ffffff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .sheet { max-width: 780px; margin: 0 auto; }
    .no-print { text-align: right; margin-bottom: 16px; }
    .print-btn {
      padding: 10px 18px;
      background: #0f172a;
      color: #fff;
      border: none;
      border-radius: 10px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    @media print {
      body { padding: 0; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="no-print">
      <button class="print-btn" onclick="window.print()">Cetak / Simpan sebagai PDF</button>
    </div>

    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;border-bottom:2px solid #0f172a;padding-bottom:18px;">
      <div>
        <div style="font-size:11px;font-weight:800;letter-spacing:0.18em;text-transform:uppercase;color:#64748b;">INVOICE TAGIHAN RESELLER</div>
        <h1 style="margin:4px 0 0;font-size:24px;font-weight:900;color:#0f172a;">${escapeHtml(paymentInfo.issuerName)}</h1>
        <div style="font-size:12px;color:#64748b;margin-top:4px;">Periode Rekap: <strong style="color:#0f172a;">${escapeHtml(monthLabel)}</strong></div>
      </div>
      <div style="text-align:right;">
        <div style="font-family:monospace;font-size:14px;font-weight:800;color:#0f172a;">${escapeHtml(invoiceNumber)}</div>
        <div style="margin-top:8px;display:inline-block;padding:4px 12px;border-radius:999px;font-size:11px;font-weight:800;letter-spacing:0.08em;background:${statusInfo.printBg};color:${statusInfo.printColor};border:1px solid ${statusInfo.printColor}40;">
          ${statusInfo.label}
        </div>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:20px;font-size:12px;">
      <div style="padding:14px 16px;border-radius:12px;background:#f8fafc;border:1px solid #e2e8f0;">
        <div style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.12em;color:#64748b;margin-bottom:6px;">Ditagihkan Kepada</div>
        <div style="font-size:15px;font-weight:800;color:#0f172a;">${escapeHtml(invoice.brandName)}</div>
        <div style="color:#475569;margin-top:2px;">${escapeHtml(invoice.ownerName)}</div>
        ${invoice.email ? `<div style="color:#64748b;margin-top:2px;">${escapeHtml(invoice.email)}</div>` : ""}
        ${invoice.whatsapp ? `<div style="color:#64748b;margin-top:2px;">WA: ${escapeHtml(invoice.whatsapp)}</div>` : ""}
      </div>
      <div style="padding:14px 16px;border-radius:12px;background:#f8fafc;border:1px solid #e2e8f0;">
        <div style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.12em;color:#64748b;margin-bottom:6px;">Detail Tagihan</div>
        <div style="display:flex;justify-content:space-between;margin-top:4px;"><span style="color:#64748b;">Tanggal Terbit</span><strong>${escapeHtml(issueDateStr)}</strong></div>
        <div style="display:flex;justify-content:space-between;margin-top:4px;"><span style="color:#64748b;">Jatuh Tempo</span><strong>${escapeHtml(formatFullDateId(dueDate))}</strong></div>
        <div style="display:flex;justify-content:space-between;margin-top:4px;"><span style="color:#64748b;">Jumlah Order</span><strong>${invoice.totalOrders} (${invoice.regularCount} Reg, ${invoice.proCount} PRO)</strong></div>
      </div>
    </div>

    <table style="width:100%;border-collapse:collapse;margin-top:22px;font-size:12px;">
      <thead>
        <tr style="background:#0f172a;color:#ffffff;text-align:left;font-size:10px;text-transform:uppercase;letter-spacing:0.08em;">
          <th style="padding:10px 8px;text-align:center;">No</th>
          <th style="padding:10px 8px;">Tanggal</th>
          <th style="padding:10px 8px;">Nama Klien</th>
          <th style="padding:10px 8px;">Tema</th>
          <th style="padding:10px 8px;text-align:center;">Paket</th>
          <th style="padding:10px 8px;text-align:center;">Status</th>
          <th style="padding:10px 8px;text-align:right;">Tarif Modal</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <div style="margin-top:20px;display:flex;justify-content:flex-end;">
      <div style="width:300px;font-size:12px;border-radius:12px;border:1px solid #e2e8f0;padding:14px 16px;background:#ffffff;">
        <div style="display:flex;justify-content:space-between;padding:4px 0;color:#475569;">
          <span>Total Tagihan</span>
          <strong style="color:#0f172a;">${escapeHtml(formatRupiah(invoice.totalAmount))}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;padding:4px 0;color:#047857;">
          <span>Sudah Dibayar</span>
          <strong>- ${escapeHtml(formatRupiah(invoice.paidAmount))}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;padding-top:10px;margin-top:8px;border-top:2px solid #0f172a;font-size:15px;font-weight:900;color:#0f172a;">
          <span>Sisa Tagihan</span>
          <span>${escapeHtml(formatRupiah(invoice.unpaidAmount))}</span>
        </div>
      </div>
    </div>

    ${bankHtml}

    <div style="margin-top:28px;text-align:center;font-size:10px;color:#94a3b8;border-top:1px solid #e2e8f0;padding-top:12px;">
      Dokumen ini diterbitkan secara otomatis oleh sistem billing ${escapeHtml(paymentInfo.issuerName)} • ${escapeHtml(invoiceNumber)}
    </div>
  </div>
  <script>
    window.addEventListener("load", function() {
      setTimeout(function() { window.print(); }, 250);
    });
  </script>
</body>
</html>`;

    popup.document.open();
    popup.document.write(html);
    popup.document.close();
  };

  return (
    <div
      className="fixed inset-0 z-[75] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full sm:max-w-3xl rounded-t-2xl sm:rounded-2xl border border-gray-200 shadow-2xl flex flex-col max-h-[92dvh] overflow-hidden"
      >
        {/* Top Modal Header */}
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-3 shrink-0 bg-[#171717] text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/12 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4 text-[#EBEBFC]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-semibold text-sm truncate">Invoice Bulanan Reseller</h3>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-white/15 text-neutral-200">
                  {invoiceNumber}
                </span>
              </div>
              <p className="text-[11px] text-neutral-300 truncate">
                {invoice.brandName} • Periode {monthLabel}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {mode === "admin" && (
              <button
                type="button"
                onClick={() => setShowPaymentEditor((v) => !v)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                  showPaymentEditor
                    ? "bg-[#EBEBFC] text-[#171717]"
                    : "bg-white/10 hover:bg-white/20 text-white"
                }`}
                title="Atur info rekening tujuan transfer"
              >
                <Settings2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Rekening</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Invoice Preview Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Admin Payment Settings Drawer (Optional) */}
          {mode === "admin" && showPaymentEditor && (
            <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-sky-950 flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-sky-600" /> Pengaturan Rekening & Jatuh Tempo
                  Invoice
                </h4>
                <button
                  type="button"
                  onClick={handleSavePaymentSettings}
                  className="px-3 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-[11px] font-bold cursor-pointer"
                >
                  Simpan Rekening
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label className="text-[10px] font-bold text-slate-600 block mb-1">
                    Nama Penerbit Invoice
                  </label>
                  <input
                    type="text"
                    value={paymentInfo.issuerName}
                    onChange={(e) =>
                      setPaymentInfo((p) => ({ ...p, issuerName: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-600 block mb-1">
                    Tanggal Jatuh Tempo
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-600 block mb-1">
                    Nama Bank / E-Wallet
                  </label>
                  <input
                    type="text"
                    value={paymentInfo.bankName}
                    onChange={(e) => setPaymentInfo((p) => ({ ...p, bankName: e.target.value }))}
                    placeholder="Contoh: Bank BCA"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-600 block mb-1">
                    Nomor Rekening
                  </label>
                  <input
                    type="text"
                    value={paymentInfo.accountNumber}
                    onChange={(e) =>
                      setPaymentInfo((p) => ({ ...p, accountNumber: e.target.value }))
                    }
                    placeholder="Contoh: 1234567890"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-600 block mb-1">
                    Atas Nama Rekening
                  </label>
                  <input
                    type="text"
                    value={paymentInfo.accountHolder}
                    onChange={(e) =>
                      setPaymentInfo((p) => ({ ...p, accountHolder: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-600 block mb-1">
                    Catatan Pembayaran
                  </label>
                  <input
                    type="text"
                    value={paymentInfo.paymentNote}
                    onChange={(e) =>
                      setPaymentInfo((p) => ({ ...p, paymentNote: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Invoice Header Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-[#F5F5F5] border border-gray-200/80 space-y-1">
              <span className="text-[10px] font-medium text-[#737373] uppercase tracking-wider block">
                Ditagihkan Kepada
              </span>
              <p className="text-sm font-semibold text-[#171717]">{invoice.brandName}</p>
              <p className="text-xs text-[#525252]">{invoice.ownerName}</p>
              <p className="text-[11px] font-mono text-[#737373]">
                {invoice.email}
                {invoice.whatsapp ? ` • ${invoice.whatsapp}` : ""}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#F5F5F5] border border-gray-200/80 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-medium text-[#737373] uppercase tracking-wider">
                  Status Invoice
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium border ${statusInfo.badgeClass}`}
                >
                  {statusInfo.label}
                </span>
              </div>
              <div className="flex justify-between text-[#525252]">
                <span>Tanggal Terbit</span>
                <strong className="text-[#171717] font-medium">{issueDateStr}</strong>
              </div>
              <div className="flex justify-between text-[#525252]">
                <span>Jatuh Tempo</span>
                <strong className="text-[#171717] font-medium">{formatFullDateId(dueDate)}</strong>
              </div>
              <div className="flex justify-between text-[#525252]">
                <span>Ringkasan Paket</span>
                <strong className="text-[#171717] font-medium">
                  {invoice.regularCount} Reguler • {invoice.proCount} PRO
                </strong>
              </div>
            </div>
          </div>

          {/* Itemized Table */}
          <div className="rounded-xl border border-gray-200/80 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#171717] text-white text-[10px] uppercase tracking-wider">
                  <tr>
                    <th className="px-3 py-2.5 text-center">#</th>
                    <th className="px-3 py-2.5">Tanggal</th>
                    <th className="px-3 py-2.5">Klien</th>
                    <th className="px-3 py-2.5">Tema</th>
                    <th className="px-3 py-2.5 text-center">Paket</th>
                    <th className="px-3 py-2.5 text-center">Status</th>
                    <th className="px-3 py-2.5 text-right">Tarif</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {invoice.invitations.map((inv, idx) => (
                    <tr key={inv.id} className="hover:bg-[#F5F5F5]/70">
                      <td className="px-3 py-2.5 text-center text-gray-400">{idx + 1}</td>
                      <td className="px-3 py-2.5 text-[#737373] whitespace-nowrap">
                        {new Date(inv.createdAt).toLocaleDateString("id-ID", {
                          day: "2-digit",
                          month: "short",
                        })}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-[#171717]">{inv.fullName}</td>
                      <td className="px-3 py-2.5 text-[#525252]">{inv.theme || inv.type}</td>
                      <td className="px-3 py-2.5 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                            inv.isPro
                              ? "bg-[#EBEBFC] text-[#171717]"
                              : "bg-[#F5F5F5] text-[#737373]"
                          }`}
                        >
                          {inv.isPro ? "PRO" : "Reg"}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                            inv.billingStatus === "paid"
                              ? "bg-[#EDF4EA] text-emerald-700"
                              : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {inv.billingStatus === "paid" ? "Lunas" : "Belum"}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold text-[#171717] whitespace-nowrap tabular-nums">
                        {formatRupiah(inv.unitPrice)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totals & Payment Box */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs space-y-1">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">
                Info Rekening Pembayaran
              </span>
              {paymentInfo.accountNumber.trim() ? (
                <>
                  <p className="font-black text-slate-900">
                    {paymentInfo.bankName} — {paymentInfo.accountNumber}
                  </p>
                  <p className="text-slate-600">a.n. {paymentInfo.accountHolder}</p>
                  {paymentInfo.paymentNote && (
                    <p className="text-[11px] text-slate-500 pt-1 leading-relaxed">
                      {paymentInfo.paymentNote}
                    </p>
                  )}
                </>
              ) : (
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  {mode === "admin"
                    ? 'Belum ada nomor rekening tersimpan. Klik tombol "Rekening" di kanan atas untuk menambahkan nomor rekening agar tampil otomatis di PDF & WA.'
                    : "Hubungi Admin Bintarti via tombol WhatsApp di bawah untuk konfirmasi transfer pembayaran."}
                </p>
              )}
            </div>

            <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Total Tagihan ({invoice.totalOrders} order)</span>
                <strong className="text-slate-900">{formatRupiah(invoice.totalAmount)}</strong>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>Sudah Dibayar ({invoice.paidCount} order)</span>
                <strong>- {formatRupiah(invoice.paidAmount)}</strong>
              </div>
              <div className="pt-2 mt-2 border-t border-slate-200 flex justify-between items-baseline">
                <span className="font-black text-slate-900 text-sm">Sisa Tagihan</span>
                <span
                  className={`font-black text-lg ${
                    invoice.unpaidAmount > 0 ? "text-amber-600" : "text-emerald-700"
                  }`}
                >
                  {formatRupiah(invoice.unpaidAmount)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Footer Actions */}
        <div className="px-5 py-3.5 border-t border-gray-100 bg-[#F5F5F5] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrintPdf}
              className="px-3.5 py-2.5 rounded-xl bg-[#171717] hover:bg-[#404040] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Printer className="w-3.5 h-3.5" /> Cetak / Simpan PDF
            </button>
            <button
              type="button"
              onClick={handleCopyInvoice}
              className="px-3 py-2.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedText ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              Salin Teks
            </button>
            {(mode === "reseller" || Boolean(invoice.whatsapp)) && (
              <button
                type="button"
                onClick={handleSendWhatsApp}
                className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {mode === "admin" ? "Kirim Invoice WA" : "Konfirmasi Bayar ke Admin"}
              </button>
            )}
          </div>

          {mode === "admin" && onMarkAllPaid && invoice.unpaidCount > 0 && (
            <button
              type="button"
              disabled={isMarkingPaid}
              onClick={() => onMarkAllPaid()}
              className="px-3.5 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isMarkingPaid ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              Tandai Lunas Semua
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
