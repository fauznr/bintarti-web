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

const CATEGORY_BADGE_TINTS: Record<string, string> = {
  Wedding: "bg-[#EBEBFC] text-[#171717]",
  Khitan: "bg-[#EDF4EA] text-[#171717]",
  Birthday: "bg-[#F7EFF7] text-[#171717]",
  Custom: "bg-white/95 text-[#171717] border border-neutral-200/80",
};

export default function KatalogClient({ templates }: KatalogClientProps) {
  const [activeTab, setActiveTab] = useState<CategoryTab>("Semua");
  const [searchQuery, setSearchQuery] = useState("");

  // Support deep linking e.g. /katalog?kategori=Wedding or /katalog?q=sinematik
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const qParam = (params.get("q") || params.get("cari") || "").trim();
      if (qParam) setSearchQuery(qParam);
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
      {/* SynthAI-style Segmented Pill Category Switcher + Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-neutral-100">
        {/* Category Tabs */}
        <div
          className="inline-flex max-w-full overflow-x-auto no-scrollbar p-1 sm:p-1.5 rounded-full bg-[#F5F5F5] border border-neutral-200/70 self-start"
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
                className={`px-3 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-all cursor-pointer inline-flex items-center gap-1.5 shrink-0 ${
                  isActive
                    ? "bg-black text-white shadow-xs"
                    : "text-[#737373] hover:text-[#171717]"
                }`}
              >
                <span>{tab.label}</span>
                {tab.id === "Aqiqah" ? (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-medium uppercase ${
                      isActive ? "bg-white/20 text-white" : "bg-white text-[#737373]"
                    }`}
                  >
                    Soon
                  </span>
                ) : (
                  <span
                    className={`text-[11px] px-1.5 py-0.2 rounded-full tabular-nums ${
                      isActive ? "bg-white/20 text-white" : "bg-white text-[#737373]"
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
          <Search className="w-4 h-4 text-[#737373] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Cari nama tema atau gaya..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full py-2.5 pl-10 pr-9 rounded-full border border-neutral-200/80 bg-[#FAFAFA] focus:bg-white text-xs sm:text-sm text-[#171717] placeholder:text-[#A1A1A1] focus:outline-none focus:border-[#171717] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#737373] hover:text-[#171717] cursor-pointer"
              aria-label="Hapus pencarian"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Grid or Aqiqah Coming Soon */}
      {activeTab === "Aqiqah" ? (
        <div className="w-full flex flex-col items-center justify-center py-16 px-6 rounded-2xl bg-[#FAFAFA] border border-neutral-200/80 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#EBEBFC] text-[#171717] flex items-center justify-center mb-4">
            <Clock className="w-5 h-5" />
          </div>
          <h2 className="text-xl sm:text-2xl font-medium tracking-[-0.02em] text-[#171717]">
            Katalog Tema Aqiqah Segera Hadir
          </h2>
          <p className="text-[#737373] text-xs sm:text-sm max-w-md mt-2 leading-relaxed">
            Koleksi pratinjau tema Aqiqah sedang dalam tahap finalisasi. Anda tetap bisa langsung
            memesan undangan Aqiqah melalui formulir atau konsultasi dengan admin kami.
          </p>
          <div className="flex flex-wrap justify-center gap-2.5 mt-6">
            <Link
              href="/formulir?tab=Aqiqah"
              className="px-5 py-3 rounded-lg bg-black hover:bg-[#404040] text-white font-medium text-xs uppercase tracking-[0.06em] inline-flex items-center gap-1.5 transition-colors"
            >
              Isi Formulir Aqiqah <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <a
              href="https://wa.me/6285158573677?text=Halo%20Admin%20Bintarti,%20saya%20ingin%20tanya%20tema%20undangan%20Aqiqah"
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-3 rounded-lg bg-white border border-[#171717] hover:bg-[#F5F5F5] text-[#171717] font-medium text-xs uppercase tracking-[0.06em] inline-flex items-center gap-1.5 transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-emerald-600" /> Tanya Admin
            </a>
          </div>
        </div>
      ) : filteredTemplates.length === 0 ? (
        <div className="py-16 text-center bg-[#FAFAFA] rounded-2xl border border-neutral-200/80 px-6">
          <div className="w-12 h-12 rounded-2xl bg-white border border-neutral-200/80 text-[#737373] flex items-center justify-center mx-auto mb-3">
            <Search className="w-5 h-5" />
          </div>
          <h2 className="text-base font-medium text-[#171717]">Tema tidak ditemukan</h2>
          <p className="text-xs sm:text-sm text-[#737373] mt-1">
            Coba kata kunci lain atau tampilkan semua kategori tema.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setActiveTab("Semua");
            }}
            className="mt-4 px-5 py-2.5 rounded-lg bg-black hover:bg-[#404040] text-white text-xs font-medium uppercase tracking-[0.06em] cursor-pointer transition-colors"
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
            const categoryBadgeClass =
              CATEGORY_BADGE_TINTS[isCustom ? "Custom" : tpl.category] ||
              "bg-white/95 text-[#171717]";

            return (
              <article
                key={tpl.id}
                className="group bg-[#FAFAFA] hover:bg-white border border-neutral-200/80 hover:border-neutral-300 rounded-2xl p-2 sm:p-2.5 flex flex-col transition-all duration-300"
              >
                {/* Visual Preview — Exact Match with Landing Page ThemeShowcase */}
                {isCustom ? (
                  <a
                    href={waCustomHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative aspect-[4/5] bg-[#F5F5F5] rounded-xl overflow-hidden block"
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
                        <Palette className="w-7 h-7 text-[#171717]" />
                        <span className={`text-sm font-medium ${tpl.textColor}`}>{tpl.name}</span>
                      </div>
                    )}
                    <span
                      className={`absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[11px] font-medium ${categoryBadgeClass}`}
                    >
                      Custom
                    </span>
                  </a>
                ) : (
                  <Link
                    href={demoHref}
                    className="relative aspect-[4/5] bg-[#F5F5F5] rounded-xl overflow-hidden block"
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
                        <h3 className={`text-base font-medium ${tpl.textColor} ${tpl.fontFamily}`}>
                          {tpl.name}
                        </h3>
                      </div>
                    )}
                    <span
                      className={`absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[11px] font-medium ${categoryBadgeClass}`}
                    >
                      {tpl.category}
                    </span>
                    {tpl.isNew && (
                      <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-black text-white text-[10px] font-medium uppercase tracking-wider">
                        Baru
                      </span>
                    )}
                  </Link>
                )}

                {/* Card Body */}
                <div className="px-1.5 sm:px-2 pt-3 pb-1 flex-1 flex flex-col justify-between gap-3.5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm sm:text-base font-medium text-[#171717] tracking-tight leading-snug">
                        {tpl.name}
                      </h2>
                      {tpl.isNew && (
                        <span className="px-2 py-0.5 rounded-full bg-[#EDF4EA] text-[#171717] text-[10px] font-medium shrink-0">
                          Baru
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] sm:text-xs text-[#737373] leading-relaxed mt-1 line-clamp-2">
                      {tpl.description}
                    </p>
                  </div>

                  {/* Direct 1-Tap Actions (always visible on HP & Laptop) */}
                  {isCustom ? (
                    <a
                      href={waCustomHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2 px-3 rounded-lg bg-black hover:bg-[#404040] text-white text-[11px] sm:text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      Konsultasi WA <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5 pt-3 border-t border-neutral-200/70">
                      <Link
                        href={demoHref}
                        className="py-2 px-2 rounded-lg bg-white border border-neutral-200 hover:border-[#171717] text-[#171717] text-[11px] sm:text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors"
                      >
                        Demo <ArrowUpRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      </Link>
                      <Link
                        href={orderHref}
                        className="py-2 px-2 rounded-lg bg-black hover:bg-[#404040] text-white text-[11px] sm:text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors"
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
    </div>
  );
}
