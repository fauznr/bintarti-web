"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

interface NavLink {
  href: string;
  label: string;
  isHash?: boolean;
}

interface MobileNavMenuProps {
  links: NavLink[];
  ctaHref: string;
  ctaLabel: string;
  floating?: boolean;
}

export default function MobileNavMenu({
  links,
  ctaHref,
  ctaLabel,
  floating = false,
}: MobileNavMenuProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <div className="flex items-center md:hidden">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className={`p-2 border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer ${
            floating ? "rounded-full bg-white/90" : "rounded-xl"
          }`}
          aria-label={isOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
          aria-expanded={isOpen}
        >
          {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {isOpen && (
        <div
          className={
            floating
              ? "mobile-menu-enter md:hidden absolute top-[calc(100%+10px)] left-0 right-0 rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200/90 shadow-[0_18px_40px_-12px_rgba(15,23,42,0.18)] py-3.5 px-4 flex flex-col gap-1 z-50"
              : "mobile-menu-enter md:hidden absolute top-16 left-0 w-full bg-white border-b border-slate-200 shadow-lg py-4 px-5 flex flex-col gap-1 z-50"
          }
        >
          {links.map((link) =>
            link.isHash ? (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setIsOpen(false)}
                className="text-slate-700 hover:text-slate-950 font-semibold text-sm py-2.5 px-2 rounded-lg hover:bg-slate-50 transition-colors"
              >
                {link.label}
              </a>
            ) : (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setIsOpen(false)}
                className="text-slate-700 hover:text-slate-950 font-semibold text-sm py-2.5 px-2 rounded-lg hover:bg-slate-50 transition-colors"
              >
                {link.label}
              </Link>
            )
          )}
          <div className="pt-3 mt-2 border-t border-slate-100">
            <a
              href={ctaHref}
              target="_blank"
              rel="noopener noreferrer"
              className={`w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm text-center block transition-colors ${
                floating ? "rounded-full" : "rounded-xl"
              }`}
            >
              {ctaLabel}
            </a>
          </div>
        </div>
      )}
    </>
  );
}
