"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Search,
  Menu,
  X,
  Phone,
  CheckCircle2,
  Clock,
  RefreshCw,
  Inbox,
  Heart,
  Baby,
  Cake,
  Users,
  Calendar,
  AlertCircle,
  History,
  Info,
  Store,
} from "lucide-react";
import type { TenantBranding } from "@/utils/branding";
import { isPrimaryHostname } from "@/utils/storefront";

interface InvitationResult {
  found: boolean;
  id?: string;
  source: string;
  namaAnak: string;
  tema: string;
  status: string;
  linkUndangan: string;
  linkTamu: string;
  tanggalAcara: string;
  waktuAcara: string;
  tempatAcara: string;
  isPro?: boolean;
  expiryDate?: string | null;
}

function formatFriendlyDate(dateStr?: string): string {
  if (!dateStr) return "";
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return dateStr;
  const [, y, m, d] = match;
  const dt = new Date(parseInt(y, 10), parseInt(m, 10) - 1, parseInt(d, 10));
  if (isNaN(dt.getTime())) return dateStr;
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agu",
    "Sep",
    "Okt",
    "Nov",
    "Des",
  ];
  return `${parseInt(d, 10)} ${months[dt.getMonth()]} ${y}`;
}

function getInvitationId(result: InvitationResult): string {
  if (result.id) return result.id;
  const link = result.linkTamu || result.linkUndangan || "";
  try {
    const url = new URL(link);
    let pathname = url.pathname.replace(/^\/|\/$/g, "");
    if (pathname.startsWith("cek-undangan/")) {
      pathname = pathname.replace(/^cek-undangan\//, "");
    }
    if (pathname) return pathname;
  } catch {
    // ignore URL parse error
  }
  return `${(result.source || "undangan").toLowerCase()}_${(result.namaAnak || "tamu")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "-")}`;
}

export default function CekUndanganPage() {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchType, setSearchType] = useState<"whatsapp" | "shopee">("whatsapp");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [results, setResults] = useState<InvitationResult[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [recentInvitation, setRecentInvitation] = useState<InvitationResult | null>(null);
  const [branding, setBranding] = useState<TenantBranding | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (isPrimaryHostname(window.location.hostname)) return;
    let cancelled = false;
    fetch("/api/branding")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.isWhiteLabel) setBranding(data as TenantBranding);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const isWhiteLabel = Boolean(branding?.isWhiteLabel);
  const brandName = branding?.brandName || "Bintarti";
  const brandLogoUrl = isWhiteLabel ? branding?.logoUrl || "" : "/logo.png";
  const brandFooterText =
    branding?.footerText || `© ${new Date().getFullYear()} Bintarti. Seluruh hak cipta dilindungi.`;
  const rawSupportWa = isWhiteLabel ? branding?.whatsapp || "" : "6285158573677";
  const normalizedSupportWa = (() => {
    const digits = rawSupportWa.replace(/\D/g, "");
    if (!digits) return "";
    return digits.startsWith("0") ? "62" + digits.slice(1) : digits;
  })();
  const supportWaHref = normalizedSupportWa
    ? `https://wa.me/${normalizedSupportWa}?text=${encodeURIComponent(
        `Halo Admin ${brandName}, saya ingin cek status undangan saya`
      )}`
    : "";
  const notFoundWaHref = normalizedSupportWa
    ? `https://wa.me/${normalizedSupportWa}?text=${encodeURIComponent(
        `Halo Admin ${brandName}, saya ingin cek undangan saya tapi data belum ditemukan.`
      )}`
    : "";

  useEffect(() => {
    try {
      const raw = localStorage.getItem("bintarti_active_invitation_latest");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && (parsed.id || parsed.namaAnak)) {
          setRecentInvitation(parsed);
        }
      }
    } catch {
      // ignore storage error
    }
  }, []);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleaned = searchQuery.trim();
    if (!cleaned) return;

    setIsSearching(true);
    setHasSearched(true);
    setSearchError(null);
    setResults([]);

    try {
      const params = new URLSearchParams({
        type: searchType,
        query: cleaned,
        _t: Date.now().toString(),
      });

      const res = await fetch(`/api/invitations/search?${params.toString()}`, {
        cache: "no-store",
      });

      if (!res.ok) {
        throw new Error("Gagal menghubungi server. Silakan coba lagi.");
      }

      const data = await res.json();
      let allResults: InvitationResult[] = [];
      if (Array.isArray(data)) {
        allResults = data;
      } else if (data && data.found) {
        allResults = [data];
      }

      setResults(allResults);
    } catch (err) {
      console.error("Search error:", err);
      setSearchError(
        err instanceof Error ? err.message : "Terjadi kesalahan saat mencari undangan."
      );
      setResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleManage = (result: InvitationResult) => {
    const id = getInvitationId(result);
    const savedData = {
      ...result,
      id,
      originalSearchQuery: searchQuery.trim() || undefined,
      originalSearchType: searchType,
    };
    try {
      localStorage.setItem(`bintarti_active_invitation_${id}`, JSON.stringify(savedData));
      localStorage.setItem("bintarti_active_invitation_latest", JSON.stringify(savedData));
    } catch {
      // ignore storage error
    }
    router.push(`/cek-undangan/${encodeURIComponent(id)}`);
  };

  const renderCategoryIcon = (source: string) => {
    const s = (source || "").toLowerCase();
    if (s.includes("wedding")) {
      return (
        <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
          <Heart className="w-4 h-4" />
        </div>
      );
    }
    if (s.includes("khitan")) {
      return (
        <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 text-blue-700 flex items-center justify-center shrink-0">
          <Baby className="w-4 h-4" />
        </div>
      );
    }
    if (s.includes("aqiqah")) {
      return (
        <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
          <Users className="w-4 h-4" />
        </div>
      );
    }
    return (
      <div className="w-10 h-10 rounded-xl bg-pink-50 border border-pink-100 text-pink-700 flex items-center justify-center shrink-0">
        <Cake className="w-4 h-4" />
      </div>
    );
  };

  const getStatusMeta = (status: string) => {
    const s = (status || "").toLowerCase();
    if (s === "selesai") {
      return {
        className: "bg-emerald-50 text-emerald-700 border-emerald-200",
        icon: <CheckCircle2 className="w-3.5 h-3.5" />,
        label: "Selesai",
      };
    }
    if (s === "revisi") {
      return {
        className: "bg-amber-50 text-amber-700 border-amber-200",
        icon: <RefreshCw className="w-3.5 h-3.5" />,
        label: "Revisi",
      };
    }
    return {
      className: "bg-blue-50 text-blue-700 border-blue-200",
      icon: <Clock className="w-3.5 h-3.5" />,
      label: "Diproses",
    };
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col">
      {/* Sticky Header */}
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-sm border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl overflow-hidden border border-slate-200 flex items-center justify-center bg-white p-0.5">
              {brandLogoUrl ? (
                <img
                  src={brandLogoUrl}
                  alt={brandName}
                  className="w-full h-full object-contain"
                />
              ) : (
                <Store className="w-4 h-4 text-slate-500" />
              )}
            </div>
            <div className="leading-tight">
              <span className="text-base font-extrabold text-slate-950 font-accent block">
                {brandName}
              </span>
              <span className="text-[10px] font-semibold text-slate-500 block">
                Undangan Digital
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-bold text-slate-600">
            <Link
              href="/"
              className="hover:text-slate-950 transition-colors inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Beranda
            </Link>
            <Link
              href={isWhiteLabel ? "/#katalog" : "/katalog"}
              className="hover:text-slate-950 transition-colors"
            >
              Katalog Tema
            </Link>
            <Link
              href={isWhiteLabel ? "/pesan" : "/formulir"}
              className="hover:text-slate-950 transition-colors"
            >
              Formulir Pesanan
            </Link>
          </nav>

          {supportWaHref && (
            <div className="hidden md:flex items-center">
              <a
                href={supportWaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs inline-flex items-center gap-1.5 transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-emerald-600" /> Bantuan Admin
              </a>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
            aria-label="Buka menu navigasi"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-slate-200 px-4 py-4 space-y-1.5 shadow-lg">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 py-2.5 px-3 rounded-xl text-sm font-bold text-slate-800 hover:bg-slate-50"
            >
              <ArrowLeft className="w-4 h-4" /> Kembali ke Beranda
            </Link>
            <Link
              href={isWhiteLabel ? "/#katalog" : "/katalog"}
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-3 rounded-xl text-sm font-bold text-slate-800 hover:bg-slate-50"
            >
              Katalog Tema
            </Link>
            <Link
              href={isWhiteLabel ? "/pesan" : "/formulir"}
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-3 rounded-xl text-sm font-bold text-slate-800 hover:bg-slate-50"
            >
              Formulir Pesanan
            </Link>
            {supportWaHref && (
              <a
                href={supportWaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs flex items-center justify-center gap-2"
              >
                <Phone className="w-3.5 h-3.5" /> Tanya Admin via WhatsApp
              </a>
            )}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        {/* Heading */}
        <div className="text-center">
          <span className="inline-block px-3 py-1 rounded-full bg-slate-200/70 text-slate-700 text-[11px] font-extrabold uppercase tracking-wider">
            Panel Klien
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2.5 tracking-tight">
            Cek &amp; Kelola Undangan
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm max-w-md mx-auto mt-1.5 leading-relaxed">
            Masukkan nomor WhatsApp atau nomor pesanan Shopee untuk melacak status undangan dan
            membuka panel kelola daftar tamu.
          </p>
        </div>

        {/* Recent Invitation Shortcut (if saved in browser) */}
        {recentInvitation && !hasSearched && (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:p-4 flex items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                <History className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Terakhir Dibuka
                </span>
                <p className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                  {recentInvitation.namaAnak || recentInvitation.id}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleManage(recentInvitation)}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
            >
              Buka Panel <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Search Card */}
        <form
          onSubmit={handleSearch}
          className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-7 space-y-4"
        >
          {/* Segmented Toggle */}
          <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setSearchType("whatsapp");
                setSearchQuery("");
                setSearchError(null);
              }}
              className={`py-2.5 rounded-lg font-bold text-xs sm:text-sm transition-all cursor-pointer ${
                searchType === "whatsapp"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              No. WhatsApp
            </button>
            <button
              type="button"
              onClick={() => {
                setSearchType("shopee");
                setSearchQuery("");
                setSearchError(null);
              }}
              className={`py-2.5 rounded-lg font-bold text-xs sm:text-sm transition-all cursor-pointer ${
                searchType === "shopee"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              No. Pesanan Shopee
            </button>
          </div>

          {/* Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type={searchType === "whatsapp" ? "tel" : "text"}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                searchType === "whatsapp"
                  ? "Contoh: 081234567890"
                  : "Contoh: 260612ABC123 atau akun Shopee"
              }
              className="w-full pl-10 pr-9 py-3 rounded-xl border border-slate-200 text-sm bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Hapus pencarian"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={isSearching || !searchQuery.trim()}
            className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm transition-colors flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSearching ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Mencari Data Undangan...
              </>
            ) : (
              <>
                <Search className="w-4 h-4" /> Cari Undangan
              </>
            )}
          </button>
        </form>

        {/* Loading Skeleton */}
        {isSearching && (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 animate-pulse space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-200" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 bg-slate-200 rounded w-1/2" />
                <div className="h-2.5 bg-slate-100 rounded w-1/3" />
              </div>
              <div className="h-6 w-16 rounded-full bg-slate-200" />
            </div>
            <div className="h-10 bg-slate-100 rounded-xl w-full" />
          </div>
        )}

        {/* Network Error */}
        {!isSearching && searchError && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 flex items-start gap-2.5 text-xs font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{searchError}</span>
          </div>
        )}

        {/* Empty Result */}
        {!isSearching && !searchError && hasSearched && results.length === 0 && (
          <div className="bg-white rounded-3xl border border-slate-200/80 p-8 text-center shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <Inbox className="w-6 h-6" />
            </div>
            <h2 className="text-base font-black text-slate-900">Undangan Tidak Ditemukan</h2>
            <p className="text-slate-500 text-xs sm:text-sm mt-1.5 max-w-sm mx-auto leading-relaxed">
              Pastikan {searchType === "whatsapp" ? "nomor WhatsApp" : "nomor pesanan Shopee"} sama
              persis dengan yang Anda tulis di formulir pemesanan.
            </p>
            {notFoundWaHref && (
              <a
                href={notFoundWaHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs inline-flex items-center gap-1.5 transition-colors"
              >
                <Phone className="w-3.5 h-3.5" /> Hubungi Admin {brandName}
              </a>
            )}
          </div>
        )}

        {/* Results List */}
        {!isSearching && results.length > 0 && (
          <div className="space-y-4">
            <p className="text-xs font-bold text-slate-500">
              Ditemukan {results.length} undangan:
            </p>

            {results.map((result, idx) => {
              const statusMeta = getStatusMeta(result.status);
              const isExpired = result.expiryDate
                ? new Date(result.expiryDate) < new Date()
                : false;

              return (
                <div
                  key={result.id || idx}
                  className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden"
                >
                  <div className="p-4 sm:p-5 border-b border-slate-100 flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {renderCategoryIcon(result.source)}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h2 className="font-black text-slate-900 text-sm sm:text-base truncate">
                            {result.namaAnak || "Undangan Anda"}
                          </h2>
                          {result.isPro && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-[9px] font-extrabold uppercase">
                              PRO
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 mt-0.5">
                          <span className="font-semibold text-slate-700">
                            {result.source || "Undangan"} • {result.tema || "Tema Pilihan"}
                          </span>
                          {result.tanggalAcara && (
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              {formatFriendlyDate(result.tanggalAcara)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${statusMeta.className}`}
                      >
                        {statusMeta.icon} {statusMeta.label}
                      </span>
                      {isExpired && (
                        <span className="text-[10px] font-bold text-red-600">Masa aktif habis</span>
                      )}
                    </div>
                  </div>

                  <div className="p-4 sm:p-5 bg-slate-50/50 flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleManage(result)}
                      className="flex-1 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      Kelola Undangan &amp; Tamu <ArrowRight className="w-4 h-4" />
                    </button>

                    {result.linkUndangan && (
                      <a
                        href={result.linkUndangan}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2.5 px-4 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        Buka Undangan <ArrowUpRight className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Helpful Guide */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-2.5">
          <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-slate-500" /> Panduan Singkat
          </h3>
          <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
              <span>
                Gunakan nomor WhatsApp atau nomor pesanan Shopee yang sama saat pengisian formulir.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
              <span>
                Setelah masuk Panel Kelola, Anda bisa menambah nama tamu, mengirim link undangan
                personal via WA, memantau RSVP, hingga membuka Scanner QR (paket PRO).
              </span>
            </li>
          </ul>
        </div>
      </main>

      {/* Footer */}
      {!branding?.hideFooter && (
        <footer className="bg-white border-t border-slate-200/80 py-6 mt-10">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              {brandLogoUrl && (
                <img
                  src={brandLogoUrl}
                  alt={brandName}
                  className="w-6 h-6 rounded-md object-contain"
                />
              )}
              <span className="font-bold text-slate-800">
                {isWhiteLabel ? brandName : "Bintarti Undangan Digital"}
              </span>
            </div>
            <p>{brandFooterText}</p>
          </div>
        </footer>
      )}
    </div>
  );
}
