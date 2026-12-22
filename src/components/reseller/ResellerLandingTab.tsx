"use client";

import { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  Lock,
  MessageCircle,
  Palette,
  Save,
  Sparkles,
  AlertTriangle,
} from "lucide-react";
import type { ResellerProfile } from "./ResellerAuth";
import { formatRupiah, getAuthHeaders, getWhatsAppLink } from "../admin/types";
import {
  LANDING_PLANS,
  LANDING_THEMES,
  type LandingTheme,
  getLandingPlanBadge,
  isLandingExpired,
  isStorefrontLive,
} from "../../utils/storefront";

interface ResellerLandingTabProps {
  reseller: ResellerProfile;
  onUpdated: (updated: ResellerProfile) => void;
  onNotify: (message: string, type?: "success" | "error") => void;
}

export default function ResellerLandingTab({
  reseller,
  onUpdated,
  onNotify,
}: ResellerLandingTabProps) {
  const [form, setForm] = useState({
    landingSlug: reseller.landingSlug || "",
    landingTheme: (reseller.landingTheme || "minimalist") as LandingTheme,
    landingHeadline: reseller.landingHeadline || "",
    landingSubheadline: reseller.landingSubheadline || "",
    landingInstagram: reseller.landingInstagram || "",
    sellPriceRegular: String(reseller.sellPriceRegular ?? 50000),
    sellPricePro: String(reseller.sellPricePro ?? 99000),
  });
  const [isSaving, setIsSaving] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    setForm({
      landingSlug: reseller.landingSlug || "",
      landingTheme: (reseller.landingTheme || "minimalist") as LandingTheme,
      landingHeadline: reseller.landingHeadline || "",
      landingSubheadline: reseller.landingSubheadline || "",
      landingInstagram: reseller.landingInstagram || "",
      sellPriceRegular: String(reseller.sellPriceRegular ?? 50000),
      sellPricePro: String(reseller.sellPricePro ?? 99000),
    });
  }, [reseller]);

  const expired = isLandingExpired(reseller.landingExpiresAt);
  const isLive = isStorefrontLive({
    status: reseller.status,
    landingPlan: reseller.landingPlan,
    landingActive: reseller.landingActive,
    landingExpiresAt: reseller.landingExpiresAt,
    landingSlug: reseller.landingSlug,
  });
  const hasAddonPlan = reseller.landingPlan !== "standard";
  const planBadge = getLandingPlanBadge(reseller.landingPlan);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onNotify("Link toko berhasil disalin.", "success");
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      onNotify("Gagal menyalin tautan.", "error");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.landingSlug.trim()) {
      onNotify("Slug toko wajib diisi.", "error");
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch("/api/reseller/me", {
        method: "PATCH",
        headers: await getAuthHeaders(true),
        body: JSON.stringify({
          landingSlug: form.landingSlug.trim().toLowerCase(),
          landingTheme: form.landingTheme,
          landingHeadline: form.landingHeadline.trim(),
          landingSubheadline: form.landingSubheadline.trim(),
          landingInstagram: form.landingInstagram.trim(),
          sellPriceRegular: Number(form.sellPriceRegular || 0),
          sellPricePro: Number(form.sellPricePro || 0),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.reseller) {
        onNotify(data?.error || "Gagal menyimpan pengaturan landing page.", "error");
        return;
      }
      onUpdated(data.reseller as ResellerProfile);
      onNotify("Pengaturan Landing Page berhasil disimpan.", "success");
    } catch {
      onNotify("Terjadi kesalahan koneksi saat menyimpan.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const marginRegular = Number(form.sellPriceRegular || 0) - reseller.priceRegular;
  const marginPro = Number(form.sellPricePro || 0) - reseller.pricePro;

  const formatExpiryDate = (iso?: string | null) => {
    if (!iso) return "Tidak dibatasi";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "-";
    return d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  // =========================================================================
  // LOCKED / UPGRADE VIEW (Standard plan, inactive, or expired)
  // =========================================================================
  if (!hasAddonPlan || !reseller.landingActive || expired) {
    const addonPlans = LANDING_PLANS.filter((p) => p.id !== "standard");
    return (
      <div className="space-y-5">
        <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-7 shadow-xs">
          <div className="flex items-start gap-3.5">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                expired
                  ? "bg-amber-50 text-amber-700 border border-amber-200"
                  : "bg-slate-900 text-white"
              }`}
            >
              {expired ? <AlertTriangle className="w-5 h-5" /> : <Globe className="w-5 h-5" />}
            </div>
            <div>
              <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${planBadge.className}`}>
                {expired
                  ? "Masa Aktif Berakhir"
                  : hasAddonPlan
                  ? "Menunggu Aktivasi Admin"
                  : "Paket Saat Ini: Reseller Standar"}
              </span>
              <h2 className="text-base sm:text-lg font-black text-slate-900 mt-1.5">
                {expired
                  ? "Masa Aktif Landing Page Anda Telah Berakhir"
                  : hasAddonPlan
                  ? "Add-On Landing Page Belum Diaktifkan"
                  : "Tingkatkan Penjualan dengan Website Katalog Brand Anda Sendiri"}
              </h2>
              <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
                {expired
                  ? `Masa aktif landing page berakhir pada ${formatExpiryDate(
                      reseller.landingExpiresAt
                    )}. Hubungi Admin untuk perpanjangan agar website katalog Anda kembali aktif.`
                  : "Dengan Add-On Landing Page White-Label, calon pembeli Anda dapat melihat seluruh katalog tema, mencoba demo, mengecek daftar harga Anda sendiri, lalu memesan langsung ke WhatsApp Anda tanpa nama Bintarti."}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {addonPlans.map((plan) => {
            const isDomain = plan.id === "landing_domain";
            const waText = `Halo Admin, saya dari akun Reseller *${reseller.brandName}* (${reseller.email}). Saya ingin mengaktifkan *${plan.label}*. Boleh info cara pembayarannya?`;
            return (
              <div
                key={plan.id}
                className={`rounded-3xl border p-6 flex flex-col justify-between gap-5 ${
                  isDomain
                    ? "bg-slate-950 text-white border-slate-900 shadow-md"
                    : "bg-white text-slate-900 border-slate-200/80 shadow-xs"
                }`}
              >
                <div>
                  <span
                    className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                      isDomain
                        ? "bg-amber-300 text-slate-950"
                        : "bg-sky-50 text-sky-700 border border-sky-200"
                    }`}
                  >
                    {plan.shortLabel}
                  </span>
                  <h3 className="text-base font-black mt-3">{plan.label}</h3>
                  <p className={`text-xs mt-1 ${isDomain ? "text-slate-300" : "text-slate-500"}`}>
                    {plan.tagline}
                  </p>
                  <p className={`text-lg font-black mt-4 ${isDomain ? "text-amber-300" : "text-slate-900"}`}>
                    {plan.recommendedPrice}
                  </p>

                  <ul className="mt-4 space-y-2.5 text-xs">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            isDomain ? "text-amber-300" : "text-emerald-600"
                          }`}
                        />
                        <span className={isDomain ? "text-slate-200" : "text-slate-700"}>
                          {feat}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href={getWhatsAppLink("6285156585659", waText)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`w-full py-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors ${
                    isDomain
                      ? "bg-white hover:bg-slate-100 text-slate-950"
                      : "bg-slate-900 hover:bg-slate-800 text-white"
                  }`}
                >
                  <MessageCircle className="w-4 h-4" />
                  {expired ? "Perpanjang Paket Ini via WA" : "Aktifkan Paket Ini via WA"}
                </a>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // ACTIVE STOREFRONT EDITOR
  // =========================================================================
  const pathUrl = `https://bintarti.store/toko/${reseller.landingSlug}`;
  const subdomainUrl = `https://${reseller.landingSlug}.bintarti.store`;
  const customDomainUrl = reseller.customDomain ? `https://${reseller.customDomain}` : "";
  const primaryStoreUrl =
    reseller.landingPlan === "landing_domain" && reseller.customDomain && reseller.customDomainVerified
      ? customDomainUrl
      : subdomainUrl;
  const orderFormUrl = `${primaryStoreUrl}/pesan`;

  return (
    <div className="space-y-5">
      {/* Live Links & Status Banner */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${planBadge.className}`}>
                {planBadge.label}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> {isLive ? "Aktif & Online" : "Siap Disimpan"}
              </span>
            </div>
            <h2 className="text-base font-black text-slate-900 mt-1.5">
              Tautan Website Katalog {reseller.brandName}
            </h2>
            <p className="text-[11px] text-slate-500">
              Masa aktif: <strong>{formatExpiryDate(reseller.landingExpiresAt)}</strong>
            </p>
          </div>

          {reseller.landingSlug && (
            <a
              href={primaryStoreUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Buka Landing Page
            </a>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Primary Subdomain URL */}
          <div className="p-3.5 rounded-2xl bg-sky-50/70 border border-sky-200/80 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[10px] font-extrabold text-sky-700 uppercase tracking-wider block">
                Link Subdomain Utama (Semua Link Klien)
              </span>
              <p className="text-xs font-mono font-bold text-slate-900 truncate mt-0.5">
                {subdomainUrl}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy("sub", subdomainUrl)}
              className="p-2 rounded-xl bg-white border border-sky-200 text-sky-700 hover:bg-sky-100 shrink-0 cursor-pointer"
              title="Salin subdomain"
            >
              {copiedKey === "sub" ? (
                <Check className="w-4 h-4 text-emerald-600" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Fallback Path URL */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">
                Link Alternatif (Cadangan)
              </span>
              <p className="text-xs font-mono font-bold text-slate-700 truncate mt-0.5">
                {pathUrl}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy("path", pathUrl)}
              className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 shrink-0 cursor-pointer"
              title="Salin link cadangan"
            >
              {copiedKey === "path" ? (
                <Check className="w-4 h-4 text-emerald-600" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Client Self-Order Form URL */}
          <div className="md:col-span-2 p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="min-w-0">
              <span className="text-[10px] font-extrabold text-emerald-700 uppercase tracking-wider block">
                Link Formulir Pemesanan Klien (Klien Isi Sendiri)
              </span>
              <p className="text-xs font-mono font-bold text-slate-900 truncate mt-0.5">
                {orderFormUrl}
              </p>
              <p className="text-[11px] text-emerald-800/80 mt-0.5">
                Pesanan dari formulir ini masuk sebagai <strong>Menunggu Konfirmasi</strong> (Rp 0
                tagihan) sampai Anda klik Aktifkan di tab Undangan Klien.
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleCopy("orderForm", orderFormUrl)}
                className="p-2 rounded-xl bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                title="Salin link formulir klien"
              >
                {copiedKey === "orderForm" ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
              <a
                href={orderFormUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Buka Form
              </a>
            </div>
          </div>

          {/* Custom Domain (if Paket 3) */}
          {reseller.landingPlan === "landing_domain" && (
            <div className="md:col-span-2 p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-extrabold text-indigo-700 uppercase tracking-wider">
                    Custom Domain Pribadi
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${
                      reseller.customDomainVerified
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {reseller.customDomainVerified ? "Terverifikasi" : "Proses DNS / Admin"}
                  </span>
                </div>
                <p className="text-xs font-mono font-bold text-slate-900 truncate mt-0.5">
                  {customDomainUrl || "Belum diatur oleh Admin — kirim nama domain Anda via WA"}
                </p>
              </div>
              {customDomainUrl && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopy("domain", customDomainUrl)}
                    className="p-2 rounded-xl bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                    title="Salin custom domain"
                  >
                    {copiedKey === "domain" ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                  <a
                    href={customDomainUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Buka
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main Editor Form */}
      <form onSubmit={handleSave} className="space-y-5">
        {/* 3 Theme Selector Cards */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
          <div>
            <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
              <Palette className="w-4 h-4 text-primary" /> Pilih 1 dari 3 Tema Landing Page
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Anda dapat mengganti tampilan website katalog kapan saja sesuai karakter target pasar
              Anda.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {LANDING_THEMES.map((theme) => {
              const selected = form.landingTheme === theme.id;
              return (
                <div
                  key={theme.id}
                  onClick={() => setForm((p) => ({ ...p, landingTheme: theme.id }))}
                  className={`rounded-2xl border p-4 cursor-pointer transition-all flex flex-col justify-between gap-3 ${
                    selected
                      ? "border-slate-900 ring-2 ring-slate-900/15 bg-slate-50/70"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <div>
                    {/* Visual Mini Swatch */}
                    <div
                      className="h-16 rounded-xl border border-black/10 p-3 flex flex-col justify-between mb-3"
                      style={{ backgroundColor: theme.swatchBg }}
                    >
                      <div className="flex items-center justify-between">
                        <div
                          className="h-2 w-16 rounded-full"
                          style={{ backgroundColor: theme.swatchText }}
                        />
                        <div
                          className="h-4 w-10 rounded-full"
                          style={{ backgroundColor: theme.swatchAccent }}
                        />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div
                          className="h-2.5 w-24 rounded"
                          style={{ backgroundColor: theme.swatchAccent, opacity: 0.85 }}
                        />
                        <div
                          className="h-2.5 w-10 rounded"
                          style={{ backgroundColor: theme.swatchText, opacity: 0.25 }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-black text-slate-900 text-xs sm:text-sm">{theme.name}</h4>
                      {selected && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-900 text-white text-[9px] font-extrabold uppercase">
                          Dipilih
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-semibold text-slate-500">{theme.subtitle}</p>
                    <p className="text-[11px] text-slate-600 mt-1.5 leading-relaxed">
                      {theme.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <span className="text-[10px] font-semibold text-slate-400">
                      {theme.bestFor}
                    </span>
                    {reseller.landingSlug && (
                      <a
                        href={`${primaryStoreUrl}?previewTheme=${theme.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-[11px] font-bold text-primary hover:underline inline-flex items-center gap-1 shrink-0"
                      >
                        Pratinjau <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Storefront Content & Retail Pricing */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Content Settings */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" /> Konten & Identitas Toko
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Nama brand, logo, dan nomor WhatsApp otomatis mengikuti tab Brand & Akun.
              </p>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 block mb-1">
                Nama Subdomain Toko *
              </label>
              <div className="flex items-center rounded-xl border border-slate-200 overflow-hidden bg-white focus-within:ring-2 focus-within:ring-primary/20">
                <span className="px-3 py-2.5 bg-slate-50 border-r border-slate-200 text-[11px] font-mono text-slate-500 shrink-0">
                  https://
                </span>
                <input
                  type="text"
                  required
                  value={form.landingSlug}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      landingSlug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
                    }))
                  }
                  placeholder="nama-brand-anda"
                  className="flex-1 min-w-0 px-3 py-2.5 text-xs font-mono text-slate-900 focus:outline-none"
                />
                <span className="px-3 py-2.5 bg-slate-50 border-l border-slate-200 text-[11px] font-mono text-slate-500 shrink-0">
                  .bintarti.store
                </span>
              </div>
              <p className="text-[10px] text-slate-400 mt-1">
                Hanya huruf kecil, angka, dan tanda hubung (-). Minimal 3 karakter.
              </p>
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 block mb-1">
                Judul Utama (Headline Hero)
              </label>
              <input
                type="text"
                maxLength={140}
                value={form.landingHeadline}
                onChange={(e) => setForm((p) => ({ ...p, landingHeadline: e.target.value }))}
                placeholder="Kosongkan untuk memakai judul bawaan tema"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 block mb-1">
                Deskripsi Singkat (Subheadline)
              </label>
              <textarea
                rows={3}
                maxLength={280}
                value={form.landingSubheadline}
                onChange={(e) => setForm((p) => ({ ...p, landingSubheadline: e.target.value }))}
                placeholder="Jelaskan keunggulan jasa undangan digital Anda..."
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs resize-none"
              />
            </div>

            <div>
              <label className="text-[11px] font-bold text-slate-600 block mb-1">
                Instagram Bisnis (Opsional)
              </label>
              <input
                type="text"
                value={form.landingInstagram}
                onChange={(e) => setForm((p) => ({ ...p, landingInstagram: e.target.value }))}
                placeholder="@namatokoanda atau https://instagram.com/namatokoanda"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>

          {/* Retail Pricing Card */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div>
                <h3 className="text-sm sm:text-base font-black text-slate-900">
                  Harga Jual ke Pelanggan Anda
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Harga ini yang akan tampil di Landing Page Anda. Tarif modal reseller tidak pernah
                  terlihat oleh pelanggan.
                </p>
              </div>

              <div className="space-y-3.5">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-extrabold text-slate-800">
                      Harga Jual Paket Reguler (Rp)
                    </label>
                    <span className="text-[11px] text-slate-500">
                      Modal Anda: <strong>{formatRupiah(reseller.priceRegular)}</strong>
                    </span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={form.sellPriceRegular}
                    onChange={(e) => setForm((p) => ({ ...p, sellPriceRegular: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-900"
                  />
                  <p
                    className={`text-[11px] font-bold ${
                      marginRegular >= 0 ? "text-emerald-700" : "text-red-600"
                    }`}
                  >
                    Estimasi keuntungan per order: {formatRupiah(marginRegular)}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-extrabold text-slate-800">
                      Harga Jual Paket PRO (Rp)
                    </label>
                    <span className="text-[11px] text-slate-500">
                      Modal Anda: <strong>{formatRupiah(reseller.pricePro)}</strong>
                    </span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={form.sellPricePro}
                    onChange={(e) => setForm((p) => ({ ...p, sellPricePro: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-900"
                  />
                  <p
                    className={`text-[11px] font-bold ${
                      marginPro >= 0 ? "text-emerald-700" : "text-red-600"
                    }`}
                  >
                    Estimasi keuntungan per order: {formatRupiah(marginPro)}
                  </p>
                </div>
              </div>

              {reseller.landingPlan === "landing_subdomain" && (
                <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-indigo-600" /> Ingin pakai domain sendiri?
                    </p>
                    <p className="text-[11px] text-indigo-800/80 mt-0.5">
                      Upgrade ke Paket 3 (LP + Custom Domain) agar tampil di namabrand.com.
                    </p>
                  </div>
                  <a
                    href={getWhatsAppLink(
                      "6285156585659",
                      `Halo Admin, saya dari Reseller *${reseller.brandName}* ingin upgrade dari Paket LP Subdomain ke Paket 3 (Custom Domain).`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold shrink-0"
                  >
                    Upgrade
                  </a>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isSaving ? "Menyimpan Perubahan..." : "Simpan Pengaturan Landing Page"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
