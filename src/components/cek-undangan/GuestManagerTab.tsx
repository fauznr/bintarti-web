"use client";

import { useState, useMemo } from "react";
import {
  Plus,
  Search,
  RefreshCw,
  Copy,
  Check,
  Send,
  Trash2,
  Loader2,
  X,
  ChevronDown,
  ChevronUp,
  MessageCircle,
  CheckCircle2,
  Circle,
  Users,
} from "lucide-react";
import {
  type InvitationResult,
  type GuestItem,
  TEMPLATE_OPTIONS,
  getGuestLink,
  getBulkNames,
} from "./types";

interface GuestManagerTabProps {
  result: InvitationResult;
  guests: GuestItem[];
  isLoadingGuests: boolean;
  isExpired: boolean;
  messageTemplate: string;
  customTemplateText: string;
  onTemplateChange: (templateKey: string) => void;
  onCustomTemplateChange: (text: string) => void;
  onAddSingleGuest: (name: string) => Promise<boolean>;
  onAddBulkGuests: (names: string[]) => Promise<boolean>;
  onDeleteGuest: (code: string, name: string) => Promise<void>;
  onToggleSent: (code: string, currentSent: boolean) => Promise<void>;
  onTogglePresence: (code: string, currentPresent: boolean) => Promise<void>;
  onToggleAllSent: () => Promise<void>;
  onRefreshGuests: () => void;
  onCopyLink: (text: string, key: string) => void;
  copiedField: string | null;
  onShareWhatsApp: (link: string, guestName: string) => void;
}

type GuestFilter = "all" | "unsent" | "sent" | "present";

export default function GuestManagerTab({
  result,
  guests,
  isLoadingGuests,
  isExpired,
  messageTemplate,
  customTemplateText,
  onTemplateChange,
  onCustomTemplateChange,
  onAddSingleGuest,
  onAddBulkGuests,
  onDeleteGuest,
  onToggleSent,
  onTogglePresence,
  onToggleAllSent,
  onRefreshGuests,
  onCopyLink,
  copiedField,
  onShareWhatsApp,
}: GuestManagerTabProps) {
  const [shareMode, setShareMode] = useState<"single" | "bulk">("single");
  const [singleInput, setSingleInput] = useState("");
  const [bulkInput, setBulkInput] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [busyCode, setBusyCode] = useState<string | null>(null);
  const [guestSearchQuery, setGuestSearchQuery] = useState("");
  const [guestFilter, setGuestFilter] = useState<GuestFilter>("all");
  const [showTemplateMobile, setShowTemplateMobile] = useState(false);

  const isWedding = !!result.source?.toLowerCase().includes("wedding");

  const bulkPreviewCount = useMemo(() => getBulkNames(bulkInput).length, [bulkInput]);

  const counts = useMemo(() => {
    const sent = guests.filter((g) => g.sent).length;
    const present = guests.filter((g) => g.present).length;
    return {
      all: guests.length,
      unsent: guests.length - sent,
      sent,
      present,
    };
  }, [guests]);

  const filteredGuests = useMemo(() => {
    const q = guestSearchQuery.toLowerCase().trim();
    return guests.filter((g) => {
      if (guestFilter === "unsent" && g.sent) return false;
      if (guestFilter === "sent" && !g.sent) return false;
      if (guestFilter === "present" && !g.present) return false;
      if (!q) return true;
      return g.name.toLowerCase().includes(q) || g.code.toLowerCase().includes(q);
    });
  }, [guests, guestSearchQuery, guestFilter]);

  const handleSingleSubmit = async () => {
    if (isExpired || isAdding || !singleInput.trim()) return;
    setIsAdding(true);
    const ok = await onAddSingleGuest(singleInput.trim());
    if (ok) setSingleInput("");
    setIsAdding(false);
  };

  const handleBulkSubmit = async () => {
    if (isExpired || isAdding) return;
    const names = getBulkNames(bulkInput);
    if (names.length === 0) return;
    setIsAdding(true);
    const ok = await onAddBulkGuests(names);
    if (ok) setBulkInput("");
    setIsAdding(false);
  };

  const insertPlaceholder = (token: string) => {
    onCustomTemplateChange(customTemplateText + (customTemplateText.endsWith(" ") || !customTemplateText ? "" : " ") + token);
  };

  const activeTemplateLabel =
    TEMPLATE_OPTIONS.find((t) => t.id === messageTemplate)?.label || "Custom";

  const templateEditorBody = (
    <div className="space-y-3 pt-3">
      <div className="flex flex-wrap gap-1.5">
        {TEMPLATE_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onTemplateChange(opt.id)}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              messageTemplate === opt.id
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <textarea
        rows={6}
        value={customTemplateText}
        onChange={(e) => onCustomTemplateChange(e.target.value)}
        placeholder="Tulis format pesan undangan WhatsApp..."
        className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 bg-slate-50/60 focus:bg-white text-slate-700 leading-relaxed resize-y"
      />

      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
        <span>Sisipkan variabel:</span>
        <button
          type="button"
          onClick={() => insertPlaceholder("{{namaTamu}}")}
          className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono text-[10px] font-semibold cursor-pointer"
        >
          {"{{namaTamu}}"}
        </button>
        <button
          type="button"
          onClick={() => insertPlaceholder("{{link}}")}
          className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono text-[10px] font-semibold cursor-pointer"
        >
          {"{{link}}"}
        </button>
        <button
          type="button"
          onClick={() => insertPlaceholder(isWedding ? "{{namaPengantin}}" : "{{namaAnak}}")}
          className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono text-[10px] font-semibold cursor-pointer"
        >
          {isWedding ? "{{namaPengantin}}" : "{{namaAnak}}"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* LEFT COLUMN: Add Guest + WhatsApp Template */}
      <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-24">
        {/* Add Guest Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">Tambah Daftar Tamu</h3>
            <div className="inline-flex bg-slate-100 p-0.5 rounded-lg">
              <button
                type="button"
                onClick={() => setShareMode("single")}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  shareMode === "single"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Satu
              </button>
              <button
                type="button"
                onClick={() => setShareMode("bulk")}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  shareMode === "bulk"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Masal
              </button>
            </div>
          </div>

          {shareMode === "single" ? (
            <div className="flex gap-2">
              <input
                type="text"
                disabled={isExpired || isAdding}
                placeholder={
                  isExpired ? "Undangan sudah kedaluwarsa" : "Contoh: Budi Setiawan & Partner"
                }
                value={singleInput}
                onChange={(e) => setSingleInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleSingleSubmit();
                  }
                }}
                className="flex-1 min-w-0 px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 bg-white disabled:bg-slate-100 disabled:text-slate-400"
              />
              <button
                type="button"
                onClick={handleSingleSubmit}
                disabled={isExpired || isAdding || !singleInput.trim()}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-semibold text-xs inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
              >
                {isAdding ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Plus className="w-3.5 h-3.5" />
                )}
                Tambah
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <textarea
                rows={4}
                disabled={isExpired || isAdding}
                value={bulkInput}
                onChange={(e) => setBulkInput(e.target.value)}
                placeholder={
                  isExpired
                    ? "Undangan sudah kedaluwarsa"
                    : "Tulis satu nama per baris:\nBudi & Istri\nKeluarga Pak Joko\nSiti Aminah"
                }
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 bg-white resize-y disabled:bg-slate-100 disabled:text-slate-400 leading-relaxed"
              />
              <button
                type="button"
                onClick={handleBulkSubmit}
                disabled={isExpired || isAdding || bulkPreviewCount === 0}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                {isAdding ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Menambahkan...
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    Tambahkan {bulkPreviewCount > 0 ? `${bulkPreviewCount} Tamu` : "Tamu Masal"}
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* WhatsApp Message Template Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5">
          {/* Mobile Collapsible Header */}
          <button
            type="button"
            onClick={() => setShowTemplateMobile((prev) => !prev)}
            className="w-full flex items-center justify-between gap-2 text-left lg:pointer-events-none cursor-pointer lg:cursor-default"
          >
            <div className="flex items-center gap-2 min-w-0">
              <MessageCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 leading-tight">
                  Format Pesan WhatsApp
                </h3>
                <p className="text-[11px] text-slate-500">
                  Preset aktif: <span className="font-semibold text-slate-700">{activeTemplateLabel}</span>
                </p>
              </div>
            </div>
            <span className="lg:hidden p-1.5 rounded-lg bg-slate-100 text-slate-600 shrink-0">
              {showTemplateMobile ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </span>
          </button>

          {/* Always visible on Desktop (lg+), toggled on Mobile */}
          <div className={showTemplateMobile ? "block" : "hidden lg:block"}>
            {templateEditorBody}
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: Guest List */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        {/* List Header & Filters */}
        <div className="p-4 sm:p-5 border-b border-slate-100 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <input
                type="checkbox"
                disabled={isExpired || guests.length === 0}
                checked={guests.length > 0 && guests.every((g) => g.sent)}
                onChange={onToggleAllSent}
                className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer disabled:opacity-40"
                title="Tandai semua terkirim / belum terkirim"
              />
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Daftar Tamu ({guests.length})
                </h3>
                <p className="text-[11px] text-slate-500">
                  {counts.sent} terkirim · {counts.present} hadir
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onRefreshGuests}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              title="Segarkan daftar tamu"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingGuests ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Segarkan</span>
            </button>
          </div>

          {guests.length > 0 && (
            <div className="space-y-2.5">
              {/* Search */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Cari nama tamu..."
                  value={guestSearchQuery}
                  onChange={(e) => setGuestSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 bg-slate-50/60 focus:bg-white"
                />
                {guestSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setGuestSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label="Hapus pencarian"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Filter Chips */}
              <div className="flex overflow-x-auto gap-1.5 no-scrollbar">
                {(
                  [
                    { id: "all", label: `Semua (${counts.all})` },
                    { id: "unsent", label: `Belum Kirim (${counts.unsent})` },
                    { id: "sent", label: `Terkirim (${counts.sent})` },
                    { id: "present", label: `Hadir (${counts.present})` },
                  ] as { id: GuestFilter; label: string }[]
                ).map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setGuestFilter(chip.id)}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      guestFilter === chip.id
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* List Body */}
        {isLoadingGuests && guests.length === 0 ? (
          <div className="py-16 flex flex-col items-center justify-center text-slate-400 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-slate-600" />
            <span className="text-xs font-medium">Memuat daftar tamu...</span>
          </div>
        ) : guests.length === 0 ? (
          <div className="py-16 px-6 text-center flex flex-col items-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
              <Users className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-800">Belum ada tamu terdaftar</p>
            <p className="text-xs text-slate-500 mt-1 max-w-xs">
              Tambahkan nama tamu satu per satu atau secara masal untuk mulai membagikan link undangan personal.
            </p>
          </div>
        ) : filteredGuests.length === 0 ? (
          <div className="py-14 px-6 text-center text-slate-500 text-xs">
            Tidak ada tamu yang cocok dengan filter atau kata kunci pencarian.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 lg:max-h-[620px] lg:overflow-y-auto">
            {filteredGuests.map((guest) => {
              const finalLink = getGuestLink(result.linkTamu || result.linkUndangan, guest.name);
              const copyKey = `guest-${guest.code}`;
              const isBusy = busyCode === guest.code;

              return (
                <div
                  key={guest.code}
                  className={`p-3.5 sm:px-5 sm:py-3.5 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    guest.sent ? "bg-slate-50/60" : "bg-white hover:bg-slate-50/40"
                  }`}
                >
                  {/* Top / Left: Checkbox + Name + Presence */}
                  <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                    <input
                      type="checkbox"
                      checked={guest.sent}
                      disabled={isExpired || isBusy}
                      onChange={async () => {
                        setBusyCode(guest.code);
                        await onToggleSent(guest.code, guest.sent);
                        setBusyCode(null);
                      }}
                      className="mt-0.5 sm:mt-0 w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer shrink-0 disabled:opacity-40"
                      title="Tandai sudah dikirim"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center flex-wrap gap-1.5">
                        <span
                          className={`text-sm font-bold truncate ${
                            guest.sent ? "line-through text-slate-400" : "text-slate-900"
                          }`}
                        >
                          {guest.name}
                        </span>

                        <button
                          type="button"
                          disabled={isExpired || isBusy}
                          onClick={async () => {
                            setBusyCode(guest.code);
                            await onTogglePresence(guest.code, guest.present);
                            setBusyCode(null);
                          }}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                            guest.present
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                              : "bg-white text-slate-500 border-slate-200 hover:bg-slate-100"
                          }`}
                          title="Klik untuk ubah status kehadiran"
                        >
                          {guest.present ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" />
                              Hadir
                              {guest.checkinTime
                                ? ` · ${new Date(guest.checkinTime).toLocaleTimeString("id-ID", {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}`
                                : ""}
                            </>
                          ) : (
                            <>
                              <Circle className="w-2.5 h-2.5" />
                              Belum Hadir
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Bottom / Right: Clean Touch-Friendly Actions */}
                  <div className="flex items-center gap-1.5 pl-7 sm:pl-0 shrink-0">
                    <button
                      type="button"
                      disabled={isExpired}
                      onClick={() => {
                        onShareWhatsApp(finalLink, guest.name);
                        if (!guest.sent) {
                          onToggleSent(guest.code, false);
                        }
                      }}
                      className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        guest.sent
                          ? "bg-slate-100 hover:bg-slate-200 text-slate-700"
                          : "bg-emerald-600 hover:bg-emerald-700 text-white"
                      }`}
                      title="Kirim undangan via WhatsApp"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {guest.sent ? "Kirim Ulang" : "Kirim WA"}
                    </button>

                    <button
                      type="button"
                      disabled={isExpired}
                      onClick={() => onCopyLink(finalLink, copyKey)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        copiedField === copyKey
                          ? "bg-slate-900 border-slate-900 text-white"
                          : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                      title="Salin link personal tamu"
                    >
                      {copiedField === copyKey ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span className="sm:hidden">Salin</span>
                    </button>

                    <button
                      type="button"
                      disabled={isExpired || isBusy}
                      onClick={async () => {
                        setBusyCode(guest.code);
                        await onDeleteGuest(guest.code, guest.name);
                        setBusyCode(null);
                      }}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      title="Hapus tamu"
                      aria-label={`Hapus ${guest.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
