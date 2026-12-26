"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import type { Template } from "../../data/katalog";

interface ThemeShowcaseProps {
  weddingThemes: Template[];
  khitanThemes: Template[];
  birthdayThemes: Template[];
}

type ShowcaseCategory = "Wedding" | "Khitan" | "Birthday";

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
    { id: "Wedding", label: "Pernikahan", count: 11 },
    { id: "Khitan", label: "Khitanan", count: 8 },
    { id: "Birthday", label: "Ulang Tahun", count: 8 },
  ];

  return (
    <div className="space-y-8">
      {/* Category Switcher + View All */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div
          className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200/80 self-start"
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
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
                <span className="ml-1.5 text-[11px] text-slate-400 font-medium">{tab.count}</span>
              </button>
            );
          })}
        </div>

        <Link
          href="/katalog"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 hover:text-primary transition-colors self-start sm:self-auto"
        >
          Lihat Semua 27+ Tema <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Curated 4-Card Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {activeList.map((tpl) => {
          const demoHref = tpl.demoUrl || `/demo?theme=${tpl.id}`;
          const waHref = `https://wa.me/6285158573677?text=${encodeURIComponent(
            `Halo Admin Bintarti, saya tertarik memesan undangan tema ${tpl.name}`
          )}`;

          return (
            <article
              key={tpl.id}
              className="group bg-white border border-slate-200/90 rounded-2xl overflow-hidden flex flex-col hover:border-slate-300 transition-colors"
            >
              <Link
                href={demoHref}
                className="relative aspect-[4/5] bg-slate-100 overflow-hidden block"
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
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-md bg-white/95 text-slate-800 text-[10px] font-bold uppercase tracking-wider border border-slate-200/70">
                  {tpl.category}
                </span>
                {tpl.isNew && (
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-slate-900 text-white text-[10px] font-extrabold uppercase tracking-wider shadow-xs">
                    Baru
                  </span>
                )}
              </Link>

              <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-sans text-base font-bold text-slate-900">{tpl.name}</h3>
                    {tpl.isNew && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase tracking-wider">
                        Baru
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed mt-1 line-clamp-2">
                    {tpl.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs font-semibold">
                  <Link
                    href={demoHref}
                    className="inline-flex items-center gap-1 text-slate-900 hover:text-primary transition-colors"
                  >
                    Demo Live <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-slate-500 hover:text-slate-900 transition-colors"
                  >
                    Pesan Tema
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
