"use client";

import React, { useEffect, useRef, useState } from "react";
import { Clock } from "lucide-react";

type TimeZoneCode = "WIB" | "WITA" | "WIT";

interface ParsedTimeRange {
  start: string;
  end: string;
  untilDone: boolean;
  tz: TimeZoneCode;
}

function normalizeHHMM(rawH: string, rawM: string): string {
  const h = Math.min(23, Math.max(0, parseInt(rawH, 10) || 0));
  const m = Math.min(59, Math.max(0, parseInt(rawM, 10) || 0));
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function parseTimeRangeValue(raw?: string | null): ParsedTimeRange {
  const text = String(raw || "").trim();
  if (!text) {
    return { start: "", end: "", untilDone: false, tz: "WIB" };
  }

  let tz: TimeZoneCode = "WIB";
  if (/\bWITA\b/i.test(text)) tz = "WITA";
  else if (/\bWIT\b/i.test(text)) tz = "WIT";
  else if (/\bWIB\b/i.test(text)) tz = "WIB";

  const untilDone = /\bselesai\b/i.test(text);
  const matches = [...text.matchAll(/(\d{1,2})[:.](\d{2})/g)];

  const start = matches[0] ? normalizeHHMM(matches[0][1], matches[0][2]) : "";
  const end = !untilDone && matches[1] ? normalizeHHMM(matches[1][1], matches[1][2]) : "";

  return { start, end, untilDone, tz };
}

export function formatTimeRangeValue(state: ParsedTimeRange): string {
  if (!state.start) return "";
  if (state.untilDone) {
    return `${state.start} ${state.tz} - Selesai`;
  }
  if (state.end) {
    return `${state.start} - ${state.end} ${state.tz}`;
  }
  return `${state.start} ${state.tz}`;
}

interface TimeRangePickerProps {
  id?: string;
  name?: string;
  value: string;
  onChange: (formattedValue: string) => void;
  hasError?: boolean;
  compact?: boolean;
}

export default function TimeRangePicker({
  id,
  name,
  value,
  onChange,
  hasError = false,
  compact = false,
}: TimeRangePickerProps) {
  const [state, setState] = useState<ParsedTimeRange>(() => parseTimeRangeValue(value));
  const lastEmittedRef = useRef<string>(value || "");

  // Sync from external value changes (e.g. draft restore, form reset, switching invitation in modal)
  useEffect(() => {
    const incoming = value || "";
    if (incoming !== lastEmittedRef.current) {
      lastEmittedRef.current = incoming;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState(parseTimeRangeValue(incoming));
    }
  }, [value]);

  const commit = (next: ParsedTimeRange) => {
    setState(next);
    const formatted = formatTimeRangeValue(next);
    lastEmittedRef.current = formatted;
    onChange(formatted);
  };

  const baseInputClass = `w-full rounded-xl border text-sm transition-all focus:outline-none ${
    compact ? "px-3 py-2 text-xs" : "px-3.5 py-2.5 text-sm"
  } ${
    hasError
      ? "border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 text-slate-900"
      : "border-slate-200 bg-white focus:border-[#171717] focus:ring-2 focus:ring-[#EBEBFC] text-slate-900"
  }`;

  const previewText = formatTimeRangeValue(state);

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label
            htmlFor={id}
            className="block text-[10.5px] font-semibold text-slate-500 mb-1"
          >
            Mulai Jam
          </label>
          <input
            id={id}
            name={name}
            type="time"
            value={state.start}
            onChange={(e) => commit({ ...state, start: e.target.value })}
            className={baseInputClass}
          />
        </div>

        <div>
          <label
            htmlFor={id ? `${id}-end` : undefined}
            className="block text-[10.5px] font-semibold text-slate-500 mb-1"
          >
            Sampai Jam
          </label>
          <input
            id={id ? `${id}-end` : undefined}
            type="time"
            value={state.untilDone ? "" : state.end}
            disabled={state.untilDone}
            onChange={(e) => commit({ ...state, end: e.target.value, untilDone: false })}
            className={`${baseInputClass} disabled:opacity-45 disabled:cursor-not-allowed`}
          />
        </div>
      </div>

      {/* Bottom Controls: "Sampai Selesai" Toggle + Timezone + Live Formatted Preview */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              commit({
                ...state,
                untilDone: !state.untilDone,
                end: !state.untilDone ? "" : state.end,
              })
            }
            aria-pressed={state.untilDone}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
              state.untilDone
                ? "bg-[#171717] text-white border-[#171717]"
                : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
            }`}
          >
            {state.untilDone ? "✓ Sampai Selesai" : "Sampai Selesai"}
          </button>

          <div
            className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5"
            role="group"
            aria-label="Zona waktu"
          >
            {(["WIB", "WITA", "WIT"] as const).map((zone) => {
              const active = state.tz === zone;
              return (
                <button
                  key={zone}
                  type="button"
                  onClick={() => commit({ ...state, tz: zone })}
                  className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#171717] text-white"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {zone}
                </button>
              );
            })}
          </div>
        </div>

        {previewText && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
            <Clock className="w-3 h-3 shrink-0" />
            <span>{previewText}</span>
          </span>
        )}
      </div>
    </div>
  );
}
