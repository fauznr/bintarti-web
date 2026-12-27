"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { Template } from "../../data/katalog";

interface ThemeShowcaseProps {
  weddingThemes: Template[];
  khitanThemes: Template[];
  birthdayThemes: Template[];
}

type ShowcaseCategory = "Wedding" | "Khitan" | "Birthday";

const CATEGORY_TINTS: Record<ShowcaseCategory, string> = {
  Wedding: "bg-[#EBEBFC] text-[#171717]",
  Khitan: "bg-[#EDF4EA] text-[#171717]",
  Birthday: "bg-[#F7EFF7] text-[#171717]",
};

export default function ThemeShowcase({
  weddingThemes,
  khitanThemes,
  birthdayThemes,
}: ThemeShowcaseProps) {
  const [activeCategory, setActiveCategory] = useState<ShowcaseCategory>("Wedding");

  const activeList =
    activeCategory === "Wedding"
      ? weddingThemes
      : activeCategory === "Khitan"
      ? khitanThemes
      : birthdayThemes;

  const tabs: { id: ShowcaseCategory; label: string; count: number }[] = [
    { id: "Wedding", label: "Pernikahan", count: 12 },
    { id: "Khitan", label: "Khitanan", count: 8 },
    { id: "Birthday", label: "Ulang Tahun", count: 8 },
  ];

  return (
    <div className="space-y-8">
      {/* SynthAI-style Segmented Category Switcher + Action Link */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div
          className="inline-flex max-w-full overflow-x-auto no-scrollbar p-1 sm:p-1.5 rounded-full bg-[#F5F5F5] border border-neutral-200/70 self-start"
          role="tablist"
          aria-label="Kategori tema undangan"
        >
          {tabs.map((tab) => {
            const active = activeCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(tab.id)}
                className={`px-3 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-all cursor-pointer inline-flex items-center gap-1.5 shrink-0 ${
                  active
                    ? "bg-black text-white shadow-xs"
                    : "text-[#737373] hover:text-[#171717]"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[11px] px-1.5 py-0.2 rounded-full tabular-nums ${
                    active ? "bg-white/20 text-white" : "bg-white text-[#737373]"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <Link
          href="/katalog"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#171717] bg-white hover:bg-[#F5F5F5] text-xs font-medium uppercase tracking-[0.06em] text-[#171717] transition-colors self-start sm:self-auto"
        >
          Semua 28+ Tema
          <ArrowUpRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Curated 4-Card SynthAI Bento Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {activeList.map((tpl) => {
          const demoHref = tpl.demoUrl || `/demo?theme=${tpl.id}`;
          const waHref = `https://wa.me/6285158573677?text=${encodeURIComponent(
            `Halo Admin Bintarti, saya tertarik memesan undangan tema ${tpl.name}`
          )}`;

          return (
            <article
              key={tpl.id}
              className="group bg-[#FAFAFA] hover:bg-white border border-neutral-200/80 hover:border-neutral-300 rounded-2xl p-2.5 flex flex-col transition-all duration-300"
            >
              <Link
                href={demoHref}
                className="relative aspect-[4/5] bg-[#F5F5F5] rounded-xl overflow-hidden block"
              >
                {tpl.previewImage && (
                  <Image
                    src={tpl.previewImage}
                    alt={`Preview tema undangan ${tpl.name}`}
                    fill
                    loading="lazy"
                    quality={75}
                    sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 23vw"
                    className="object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
                  />
                )}
                <span
                  className={`absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full text-[11px] font-medium ${CATEGORY_TINTS[activeCategory]}`}
                >
                  {tpl.category}
                </span>
                {tpl.isNew && (
                  <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-black text-white text-[10px] font-medium uppercase tracking-wider">
                    Baru
                  </span>
                )}
              </Link>

              <div className="px-2 pt-3.5 pb-1.5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-medium text-[#171717] tracking-tight">
                      {tpl.name}
                    </h3>
                    {tpl.isNew && (
                      <span className="px-2 py-0.5 rounded-full bg-[#EDF4EA] text-[#171717] text-[10px] font-medium">
                        Baru
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#737373] leading-relaxed mt-1 line-clamp-2">
                    {tpl.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-neutral-200/70 flex items-center justify-between gap-2 text-xs font-medium">
                  <Link
                    href={demoHref}
                    className="inline-flex items-center gap-1 text-[#171717] hover:opacity-75 transition-opacity"
                  >
                    Demo Live <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-md bg-white border border-neutral-200 hover:border-[#171717] text-[#171717] transition-colors"
                  >
                    Pesan
                  </a>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
