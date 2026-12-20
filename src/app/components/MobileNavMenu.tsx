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
}

export default function MobileNavMenu({ links, ctaHref, ctaLabel }: MobileNavMenuProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <div className="flex items-center md:hidden">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer"
          aria-label={isOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
          aria-expanded={isOpen}
        >
          {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {isOpen && (
        <div className="mobile-menu-enter md:hidden absolute top-16 left-0 w-full bg-white border-b border-slate-200 shadow-lg py-4 px-5 flex flex-col gap-1 z-50">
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
              className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm text-center block transition-colors"
            >
              {ctaLabel}
            </a>
          </div>
        </div>
      )}
    </>
  );
}
