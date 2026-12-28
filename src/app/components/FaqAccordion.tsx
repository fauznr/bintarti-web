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
    <div className="divide-y divide-neutral-100 border-y border-neutral-100 bg-white">
      {faqs.map((faq) => {
        const isOpen = openId === faq.id;
        return (
          <article key={faq.id}>
            <h3 className="m-0">
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : faq.id)}
                aria-expanded={isOpen}
                className="w-full py-5 sm:py-6 px-1 flex items-center justify-between gap-4 text-left focus:outline-none cursor-pointer group"
              >
                <span className="text-base sm:text-lg font-medium text-[#171717] tracking-tight group-hover:opacity-75 transition-opacity">
                  {faq.question}
                </span>
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-200 shrink-0 ${
                    isOpen
                      ? "rotate-180 bg-[#111827] text-white"
                      : "bg-transparent text-neutral-500 group-hover:bg-neutral-100"
                  }`}
                >
                  <ChevronDown className="w-4 h-4" />
                </span>
              </button>
            </h3>

            <div className={`accordion-content ${isOpen ? "open" : ""}`}>
              <div className="accordion-inner">
                <p className="aeo-speakable pb-6 px-1 text-sm sm:text-base text-[#737373] leading-relaxed max-w-2xl">
                  {faq.answer}
                </p>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
