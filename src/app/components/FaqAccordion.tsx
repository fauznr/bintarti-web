"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

interface FaqItem {
  id: number;
  question: string;
  answer: string;
}

export default function FaqAccordion({ faqs }: { faqs: FaqItem[] }) {
  const [openId, setOpenId] = useState<number | null>(faqs[0]?.id ?? null);

  return (
    <div className="divide-y divide-slate-200 border-y border-slate-200 bg-white">
      {faqs.map((faq) => {
        const isOpen = openId === faq.id;
        return (
          <div key={faq.id}>
            <button
              type="button"
              onClick={() => setOpenId(isOpen ? null : faq.id)}
              aria-expanded={isOpen}
              className="w-full py-5 px-1 sm:px-2 flex items-center justify-between gap-4 text-left focus:outline-none cursor-pointer group"
            >
              <span className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-primary transition-colors">
                {faq.question}
              </span>
              <span
                className={`p-1.5 rounded-lg text-slate-500 transition-transform duration-200 shrink-0 ${
                  isOpen ? "rotate-180 bg-slate-100 text-slate-900" : "group-hover:bg-slate-50"
                }`}
              >
                <ChevronDown className="w-4 h-4" />
              </span>
            </button>

            <div className={`accordion-content ${isOpen ? "open" : ""}`}>
              <div className="accordion-inner">
                <p className="pb-5 px-1 sm:px-2 text-sm text-slate-600 leading-relaxed max-w-3xl">
                  {faq.answer}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
