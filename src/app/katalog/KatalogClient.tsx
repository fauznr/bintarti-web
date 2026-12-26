"use client";

import { useState, useMemo, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Search,
  X,
  Clock,
  MessageCircle,
  Palette,
} from "lucide-react";
import type { Template } from "../../data/katalog";

interface KatalogClientProps {
  templates: Template[];
}

type CategoryTab = "Semua" | "Wedding" | "Khitan" | "Birthday" | "Aqiqah" | "Custom";

const CATEGORY_TABS: { id: CategoryTab; label: string }[] = [
  { id: "Semua", label: "Semua" },
  { id: "Wedding", label: "Pernikahan" },
  { id: "Khitan", label: "Khitanan" },
  { id: "Birthday", label: "Ulang Tahun" },
  { id: "Aqiqah", label: "Aqiqah" },
  { id: "Custom", label: "Custom" },
];

export default function KatalogClient({ templates }: KatalogClientProps) {
  const [activeTab, setActiveTab] = useState<CategoryTab>("Semua");
  const [searchQuery, setSearchQuery] = useState("");

  // Support deep linking e.g. /katalog?kategori=Wedding
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const raw = (params.get("kategori") || params.get("category") || "").toLowerCase().trim();
      if (!raw) return;
      if (raw.includes("wedding") || raw.includes("pernikahan")) setActiveTab("Wedding");
      else if (raw.includes("khitan")) setActiveTab("Khitan");
      else if (raw.includes("birthday") || raw.includes("ulang")) setActiveTab("Birthday");
      else if (raw.includes("aqiqah")) setActiveTab("Aqiqah");
      else if (raw.includes("custom")) setActiveTab("Custom");
    } catch {
      // ignore
    }
  }, []);

  // Ready-to-showcase catalog excludes Aqiqah placeholders from "Semua" so cards stay consistent
  const readyTemplates = useMemo(
    () => templates.filter((t) => t.category !== "Aqiqah"),
    [templates]
  );

  const counts = useMemo(() => {
    return {
      Semua: readyTemplates.length,
      Wedding: templates.filter((t) => t.category === "Wedding").length,
      Khitan: templates.filter((t) => t.category === "Khitan").length,
      Birthday: templates.filter((t) => t.category === "Birthday").length,
      Aqiqah: 0,
      Custom: templates.filter((t) => t.category === "Custom" || t.name.includes("Custom")).length,
    };
  }, [templates, readyTemplates]);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const base =
      activeTab === "Semua"
        ? readyTemplates
        : activeTab === "Custom"
        ? templates.filter((t) => t.category === "Custom" || t.name.includes("Custom"))
        : templates.filter((t) => t.category === activeTab);

    if (!q) return base;
    return base.filter(
      (tpl) =>
        tpl.name.toLowerCase().includes(q) ||
        tpl.category.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q)
    );
  }, [activeTab, searchQuery, readyTemplates, templates]);

  return (
    <div className="space-y-8">
      {/* Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200/80">
        {/* Category Tabs */}
        <div
          className="flex overflow-x-auto gap-1.5 pb-1 lg:pb-0 no-scrollbar"
          role="tablist"
          aria-label="Filter kategori tema undangan"
        >
          {CATEGORY_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const count = counts[tab.id];
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer inline-flex items-center gap-1.5 shrink-0 border ${
                  isActive
                    ? "bg-slate-900 border-slate-900 text-white"
                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <span>{tab.label}</span>
                {tab.id === "Aqiqah" ? (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase ${
                      isActive ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    Soon
                  </span>
                ) : (
                  <span
                    className={`text-[11px] font-medium ${
                      isActive ? "text-slate-300" : "text-slate-400"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Cari nama tema atau gaya..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full py-2.5 pl-10 pr-9 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              aria-label="Hapus pencarian"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Grid or Aqiqah Coming Soon */}
      {activeTab === "Aqiqah" ? (
        <div className="w-full flex flex-col items-center justify-center py-16 px-6 border border-dashed border-slate-300 rounded-3xl bg-slate-50/70 text-center">
          <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 text-slate-700 flex items-center justify-center mb-4">
            <Clock className="w-6 h-6" />
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Katalog Tema Aqiqah Segera Hadir
          </h2>
          <p className="text-slate-600 text-xs sm:text-sm max-w-md mt-2 leading-relaxed">
            Koleksi pratinjau tema Aqiqah sedang dalam tahap finalisasi. Anda tetap bisa langsung
            memesan undangan Aqiqah melalui formulir atau konsultasi dengan admin kami.
          </p>
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            <Link
              href="/formulir?tab=Aqiqah"
              className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-colors"
            >
              Isi Formulir Aqiqah <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="https://wa.me/6285158573677?text=Halo%20Admin%20Bintarti,%20saya%20ingin%20tanya%20tema%20undangan%20Aqiqah"
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-emerald-600" /> Tanya Admin
            </a>
          </div>
        </div>
      ) : filteredTemplates.length === 0 ? (
        <div className="py-16 text-center bg-slate-50 rounded-3xl border border-slate-200/80 px-6">
          <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <Search className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-slate-900">Tema tidak ditemukan</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Coba kata kunci lain atau tampilkan semua kategori tema.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setActiveTab("Semua");
            }}
            className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
          >
            Tampilkan Semua Tema
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {filteredTemplates.map((tpl, idx) => {
            const isCustom = tpl.name.includes("Custom") || tpl.category === "Custom";
            const demoHref = tpl.demoUrl || `/demo?theme=${tpl.id}`;
            const orderHref =
              tpl.name === "Wedding 12"
                ? "/formulir/wedding-12"
                : tpl.name === "Wedding 11"
                ? "/formulir/wedding-11"
                : tpl.name === "Wedding 10"
                ? "/formulir/wedding-10"
                : tpl.name === "Wedding 9"
                ? "/formulir/wedding-9"
                : `/formulir?theme=${encodeURIComponent(tpl.name)}`;
            const waCustomHref = `https://wa.me/6285158573677?text=${encodeURIComponent(
              `Halo Admin Bintarti, saya ingin konsultasi desain ${tpl.name}`
            )}`;
            const isLcpPriority = idx < 4;

            return (
              <article
                key={tpl.id}
                className="group bg-white border border-slate-200/90 rounded-2xl overflow-hidden flex flex-col hover:border-slate-300 transition-colors"
              >
                {/* Visual Preview */}
                {isCustom ? (
                  <a
                    href={waCustomHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative aspect-[4/5] bg-slate-100 overflow-hidden block"
                  >
                    {tpl.previewImage ? (
                      <Image
                        src={tpl.previewImage}
                        alt={`Preview tema ${tpl.name}`}
                        fill
                        priority={isLcpPriority}
                        loading={isLcpPriority ? "eager" : "lazy"}
                        quality={75}
                        sizes="(max-width: 768px) 46vw, (max-width: 1024px) 30vw, 23vw"
                        className="object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
                      />
                    ) : (
                      <div
                        className={`w-full h-full ${tpl.bgColor} p-4 sm:p-5 flex flex-col items-center justify-center text-center gap-2`}
                      >
                        <Palette className="w-7 h-7 text-slate-700" />
                        <span className={`text-sm font-bold ${tpl.textColor}`}>{tpl.name}</span>
                      </div>
                    )}
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-white/95 text-slate-800 text-[10px] font-bold uppercase tracking-wider border border-slate-200/70">
                      Custom
                    </span>
                  </a>
                ) : (
                  <Link
                    href={demoHref}
                    className="relative aspect-[4/5] bg-slate-100 overflow-hidden block"
                  >
                    {tpl.previewImage ? (
                      <Image
                        src={tpl.previewImage}
                        alt={`Preview tema undangan ${tpl.name}`}
                        fill
                        priority={isLcpPriority}
                        loading={isLcpPriority ? "eager" : "lazy"}
                        quality={75}
                        sizes="(max-width: 768px) 46vw, (max-width: 1024px) 30vw, 23vw"
                        className="object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
                      />
                    ) : (
                      <div
                        className={`w-full h-full ${tpl.bgColor} p-4 flex flex-col justify-center items-center text-center`}
                      >
                        <h3 className={`text-base font-bold ${tpl.textColor} ${tpl.fontFamily}`}>
                          {tpl.name}
                        </h3>
                      </div>
                    )}
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-white/95 text-slate-800 text-[10px] font-bold uppercase tracking-wider border border-slate-200/70">
                      {tpl.category}
                    </span>
                    {tpl.isNew && (
                      <span className="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full bg-slate-900 text-white text-[10px] font-extrabold uppercase tracking-wider shadow-xs">
                        Baru
                      </span>
                    )}
                  </Link>
                )}

                {/* Card Body */}
                <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h2 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                        {tpl.name}
                      </h2>
                      {tpl.isNew && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase tracking-wider">
                          Baru
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] sm:text-xs text-slate-600 leading-relaxed mt-1 line-clamp-2">
                      {tpl.description}
                    </p>
                  </div>

                  {/* Direct 1-Tap Actions (always visible on HP & Laptop) */}
                  {isCustom ? (
                    <a
                      href={waCustomHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      Konsultasi WA <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5 pt-2.5 border-t border-slate-100">
                      <Link
                        href={demoHref}
                        className="py-2 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors"
                      >
                        Demo <ArrowUpRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      </Link>
                      <Link
                        href={orderHref}
                        className="py-2 px-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors"
                      >
                        Pesan <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      </Link>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Custom Order CTA Strip */}
      <div className="rounded-3xl bg-slate-950 text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-xl">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Butuh Konsep Khusus?
          </span>
          <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
            Bisa Request Desain Custom Sesuai Tema Acara Anda
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Ingin menyesuaikan palet warna, ornamen adat, atau susunan sesi undangan? Diskusikan
            langsung dengan tim kami.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <a
            href="https://wa.me/6285158573677?text=Halo%20Admin%20Bintarti,%20saya%20ingin%20konsultasi%20desain%20undangan%20custom"
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-950 font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-colors"
          >
            <MessageCircle className="w-4 h-4 text-emerald-600" /> Chat WhatsApp
          </a>
          <Link
            href="/formulir"
            className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-colors"
          >
            Isi Formulir <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
