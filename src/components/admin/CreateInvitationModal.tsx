"use client";

import { useState, useMemo } from "react";
import { X, Plus, Loader2 } from "lucide-react";
import {
  type AdminInvitation,
  type MusicCatalogItem,
  formatRupiah,
  getAuthHeaders,
  parseBankAccounts,
} from "./types";
import TimeRangePicker from "../formulir/TimeRangePicker";

interface CreateInvitationModalProps {
  musicCatalog: MusicCatalogItem[];
  onClose: () => void;
  onCreated: (created: AdminInvitation) => void;
  onNotify: (message: string, type?: "success" | "error") => void;
  apiBasePath?: string;
  isResellerMode?: boolean;
  priceInfo?: { regular: number; pro: number };
}

const INITIAL_FIELDS: Partial<AdminInvitation> = {
  type: "Khitan",
  fullName: "",
  nickname: "",
  parentsName: "",
  childOrder: "",
  birthdayAge: "",
  whatsapp: "",
  shopeeOrder: "",
  theme: "",
  music: "",
  eventDate: "",
  eventTime: "",
  eventLocation: "",
  schedule: "",
  invitedGuests: "",
  mapsLink: "",
  videoLink: "",
  bankAccount: "",
  giftAddress: "",
  isPro: false,
  status: "Diproses",
};

export default function CreateInvitationModal({
  musicCatalog,
  onClose,
  onCreated,
  onNotify,
  apiBasePath = "/api/admin/invitations",
  isResellerMode = false,
  priceInfo,
}: CreateInvitationModalProps) {
  const [fields, setFields] = useState<Partial<AdminInvitation>>(INITIAL_FIELDS);
  const [isCreating, setIsCreating] = useState(false);

  const isWedding = fields.type === "Wedding";

  const isCustomMusic = useMemo(() => {
    const val = fields.music || "";
    if (!val) return false;
    if (val === "custom") return true;
    return !musicCatalog.some((m) => m.url === val);
  }, [fields.music, musicCatalog]);

  const accounts = parseBankAccounts(fields.bankAccount);
  const handleAccountChange = (idx: number, key: string, val: string) => {
    const newAccs = [...accounts];
    newAccs[idx] = { ...newAccs[idx], [key]: val };
    setFields((prev) => ({ ...prev, bankAccount: JSON.stringify(newAccs) }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fields.type || !fields.fullName?.trim() || !fields.whatsapp?.trim()) {
      onNotify("Tipe Acara, Nama Lengkap, dan No. WhatsApp wajib diisi.", "error");
      return;
    }

    setIsCreating(true);
    try {
      const payload = {
        ...fields,
        music: fields.music === "custom" ? "" : fields.music || "",
      };

      const res = await fetch(apiBasePath, {
        method: "POST",
        headers: await getAuthHeaders(true),
        body: JSON.stringify(payload),
      });

      const resData = await res.json();
      if (res.ok && resData.success && resData.invitation) {
        const inv = resData.invitation;
        let parsedWeddingData: any = {};
        let cleanNotes = inv.notes || "";
        if (inv.type?.toLowerCase().includes("wedding") && inv.notes) {
          try {
            const parsed = JSON.parse(inv.notes);
            if (parsed && typeof parsed === "object") {
              const { adminNoteText, ...rest } = parsed;
              parsedWeddingData = rest;
              cleanNotes = adminNoteText || "";
            }
          } catch {
            // plain text notes
          }
        }
        const newItem: AdminInvitation = {
          id: inv.id,
          type: inv.type,
          whatsapp: inv.whatsapp,
          shopeeOrder: inv.shopee_order || "",
          theme: inv.theme || "",
          music: inv.music || "",
          birthdayAge: inv.birthday_age || "",
          fullName: inv.full_name,
          nickname: inv.nickname || "",
          parentsName: inv.parents_name || "",
          childOrder: inv.child_order || "",
          eventDate: inv.event_date || "",
          eventTime: inv.event_time || "",
          eventLocation: inv.event_location || "",
          schedule: inv.schedule || "",
          invitedGuests: inv.invited_guests || "",
          bankAccount: inv.bank_account || "",
          giftAddress: inv.gift_address || "",
          mapsLink: inv.maps_link || "",
          videoLink: inv.video_link || "",
          status: inv.status || "Diproses",
          linkUndangan: inv.link_undangan || "",
          linkTamu: inv.link_tamu || "",
          notes: cleanNotes,
          receptionistPin: inv.receptionist_pin || "",
          isPro: !!inv.is_pro,
          expiryDate: inv.expiry_date || null,
          childPhotoUrl: inv.child_photo_url || "",
          galleryImages: inv.gallery_images || [],
          activitiesPhotoUrl: inv.activities_photo_url || "",
          layoutConfig: inv.layout_config || null,
          weddingData: parsedWeddingData,
          resellerId: inv.reseller_id || null,
          resellerUnitPrice: Number(inv.reseller_unit_price || 0),
          resellerBillingStatus: inv.reseller_billing_status === "paid" ? "paid" : "unpaid",
          createdAt: inv.created_at,
        };
        onCreated(newItem);
        onNotify(
          isResellerMode
            ? "Undangan klien berhasil dibuat dan langsung aktif!"
            : "Undangan baru berhasil dibuat.",
          "success"
        );
        onClose();
      } else {
        onNotify(`Gagal membuat undangan: ${resData.error || "Unknown error"}`, "error");
      }
    } catch (err: any) {
      console.error("Create invitation error:", err);
      onNotify(`Terjadi kesalahan koneksi: ${err.message}`, "error");
    } finally {
      setIsCreating(false);
    }
  };

  const inputClass =
    "w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-[#171717] focus:ring-4 focus:ring-[#EBEBFC] bg-white text-gray-800 text-xs font-medium transition-all";
  const labelClass = "text-xs font-medium text-gray-600 block mb-1";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-gray-900/45 backdrop-blur-xs sm:p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full sm:max-w-2xl rounded-t-2xl sm:rounded-2xl shadow-2xl border border-gray-100 flex flex-col max-h-[92dvh] sm:max-h-[88vh] overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between bg-[#F5F5F5] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#EBEBFC] text-[#171717]">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-800 text-base">Buat Undangan Baru</h3>
              <p className="text-xs text-gray-500 font-normal">
                Input data undangan klien secara manual
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-gray-200/70 text-gray-500 hover:text-gray-800 transition-colors cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {isResellerMode && priceInfo && (
            <div className="bg-[#171717] text-white rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-semibold">Status Otomatis Aktif (Langsung Jadi)</p>
                <p className="text-[11px] text-white/80">
                  Dicatat otomatis ke Rekap Bulanan sesuai paket yang dipilih.
                </p>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-white/15 font-medium text-white tabular-nums">
                {fields.isPro
                  ? `PRO • ${formatRupiah(priceInfo.pro)}`
                  : `Reguler • ${formatRupiah(priceInfo.regular)}`}
              </div>
            </div>
          )}

          {/* Section 1 */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              Tipe Acara & Kontak
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className={labelClass}>Tipe Acara *</label>
                <select
                  value={fields.type || "Khitan"}
                  onChange={(e) => setFields((prev) => ({ ...prev, type: e.target.value }))}
                  className={inputClass}
                >
                  <option value="Wedding">Wedding</option>
                  <option value="Khitan">Khitan</option>
                  <option value="Aqiqah">Aqiqah</option>
                  <option value="Birthday">Birthday</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>No. WhatsApp Pemesan *</label>
                <input
                  type="text"
                  required
                  placeholder="08123456789"
                  value={fields.whatsapp || ""}
                  onChange={(e) => setFields((prev) => ({ ...prev, whatsapp: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>
                  {isWedding ? "Nama Pasangan *" : "Nama Lengkap Anak *"}
                </label>
                <input
                  type="text"
                  required
                  placeholder={isWedding ? "Contoh: Budi & Ani" : "Nama lengkap anak..."}
                  value={fields.fullName || ""}
                  onChange={(e) => setFields((prev) => ({ ...prev, fullName: e.target.value }))}
                  className={inputClass}
                />
              </div>
              {!isWedding && (
                <>
                  <div>
                    <label className={labelClass}>Nama Panggilan</label>
                    <input
                      type="text"
                      placeholder="Nama panggilan..."
                      value={fields.nickname || ""}
                      onChange={(e) => setFields((prev) => ({ ...prev, nickname: e.target.value }))}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Nama Orang Tua</label>
                    <input
                      type="text"
                      placeholder="Bpk. Budi & Ibu Ani"
                      value={fields.parentsName || ""}
                      onChange={(e) =>
                        setFields((prev) => ({ ...prev, parentsName: e.target.value }))
                      }
                      className={inputClass}
                    />
                  </div>
                  {fields.type === "Birthday" ? (
                    <div>
                      <label className={labelClass}>Ulang Tahun Ke</label>
                      <input
                        type="text"
                        placeholder="5"
                        value={fields.birthdayAge || ""}
                        onChange={(e) =>
                          setFields((prev) => ({ ...prev, birthdayAge: e.target.value }))
                        }
                        className={inputClass}
                      />
                    </div>
                  ) : (
                    <div>
                      <label className={labelClass}>Anak Ke (Urutan)</label>
                      <input
                        type="text"
                        placeholder="Kedua (2)"
                        value={fields.childOrder || ""}
                        onChange={(e) =>
                          setFields((prev) => ({ ...prev, childOrder: e.target.value }))
                        }
                        className={inputClass}
                      />
                    </div>
                  )}
                </>
              )}
              <div>
                <label className={labelClass}>No. Pesanan Shopee</label>
                <input
                  type="text"
                  placeholder="ID Pesanan Shopee..."
                  value={fields.shopeeOrder || ""}
                  onChange={(e) => setFields((prev) => ({ ...prev, shopeeOrder: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Paket Undangan</label>
                <select
                  value={fields.isPro ? "pro" : "regular"}
                  onChange={(e) =>
                    setFields((prev) => ({ ...prev, isPro: e.target.value === "pro" }))
                  }
                  className={inputClass}
                >
                  <option value="regular">Regular</option>
                  <option value="pro">PRO (QR & Scanner)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 2 */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
              Jadwal & Lokasi
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className={labelClass}>Tanggal Acara</label>
                <input
                  type="date"
                  value={fields.eventDate || ""}
                  onChange={(e) => setFields((prev) => ({ ...prev, eventDate: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Waktu / Jam Acara</label>
                <TimeRangePicker
                  compact
                  value={fields.eventTime || ""}
                  onChange={(val) => setFields((prev) => ({ ...prev, eventTime: val }))}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Lokasi Acara</label>
                <textarea
                  placeholder="Alamat lengkap lokasi acara..."
                  value={fields.eventLocation || ""}
                  onChange={(e) =>
                    setFields((prev) => ({ ...prev, eventLocation: e.target.value }))
                  }
                  rows={2}
                  className={`${inputClass} resize-none`}
                />
              </div>
            </div>
          </div>

          {/* Section 3 */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-wider">
              Desain, Musik & Kado Digital
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className={labelClass}>Tema Undangan</label>
                <input
                  type="text"
                  placeholder={isWedding ? "Wedding 1, Wedding 2..." : "Khitan 1, Birthday 4..."}
                  value={fields.theme || ""}
                  onChange={(e) => setFields((prev) => ({ ...prev, theme: e.target.value }))}
                  className={inputClass}
                />
              </div>
              <div className="space-y-2">
                <label className={labelClass}>Lagu Background</label>
                <select
                  value={isCustomMusic ? "custom" : fields.music || ""}
                  onChange={(e) => setFields((prev) => ({ ...prev, music: e.target.value }))}
                  className={`${inputClass} cursor-pointer`}
                >
                  {musicCatalog.map((item, idx) => {
                    let title = item.label;
                    if (item.label.includes("||")) {
                      const parts = item.label.split("||");
                      title = `[${parts[0]}] ${parts[1]}`;
                    }
                    return (
                      <option key={idx} value={item.url}>
                        {title}
                      </option>
                    );
                  })}
                </select>
                {isCustomMusic && (
                  <input
                    type="text"
                    placeholder="Link GDrive / MP3..."
                    value={fields.music === "custom" ? "" : fields.music || ""}
                    onChange={(e) => setFields((prev) => ({ ...prev, music: e.target.value }))}
                    className={inputClass}
                  />
                )}
              </div>

              {!isWedding && (
                <>
                  <div>
                    <label className={labelClass}>Link Google Maps</label>
                    <input
                      type="text"
                      placeholder="https://maps.app.goo.gl/..."
                      value={fields.mapsLink || ""}
                      onChange={(e) =>
                        setFields((prev) => ({ ...prev, mapsLink: e.target.value }))
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Link Video YouTube</label>
                    <input
                      type="text"
                      placeholder="https://youtube.com/watch?v=..."
                      value={fields.videoLink || ""}
                      onChange={(e) =>
                        setFields((prev) => ({ ...prev, videoLink: e.target.value }))
                      }
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Activities & Highlights</label>
                    <textarea
                      placeholder="Deskripsi kegiatan acara..."
                      value={fields.schedule || ""}
                      onChange={(e) =>
                        setFields((prev) => ({ ...prev, schedule: e.target.value }))
                      }
                      rows={2}
                      className={`${inputClass} resize-y`}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelClass}>Turut Mengundang</label>
                    <textarea
                      placeholder="Daftar yang turut mengundang..."
                      value={fields.invitedGuests || ""}
                      onChange={(e) =>
                        setFields((prev) => ({ ...prev, invitedGuests: e.target.value }))
                      }
                      rows={2}
                      className={`${inputClass} resize-y`}
                    />
                  </div>
                </>
              )}

              <div className="sm:col-span-2 space-y-2.5">
                <label className={labelClass}>Rekening Amplop Digital (Maks. 2)</label>
                {accounts.map((acc, index) => (
                  <div
                    key={index}
                    className="bg-slate-50 p-3 rounded-2xl border border-slate-200/70 grid grid-cols-1 sm:grid-cols-3 gap-2"
                  >
                    <input
                      type="text"
                      value={acc.bankName}
                      onChange={(e) => handleAccountChange(index, "bankName", e.target.value)}
                      placeholder={`Bank ${index + 1} (BCA, OVO...)`}
                      className={inputClass}
                    />
                    <input
                      type="text"
                      value={acc.accountNumber}
                      onChange={(e) => handleAccountChange(index, "accountNumber", e.target.value)}
                      placeholder="No. Rekening / HP"
                      className={inputClass}
                    />
                    <input
                      type="text"
                      value={acc.recipientName}
                      onChange={(e) => handleAccountChange(index, "recipientName", e.target.value)}
                      placeholder="Nama Pemilik"
                      className={inputClass}
                    />
                  </div>
                ))}
              </div>

              {!isWedding && (
                <div className="sm:col-span-2">
                  <label className={labelClass}>Alamat Pengiriman Kado</label>
                  <textarea
                    placeholder="Alamat lengkap pengiriman kado..."
                    value={fields.giftAddress || ""}
                    onChange={(e) =>
                      setFields((prev) => ({ ...prev, giftAddress: e.target.value }))
                    }
                    rows={2}
                    className={`${inputClass} resize-none`}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-gray-100 bg-[#F5F5F5] flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-medium text-xs transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isCreating}
            className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-[#171717] hover:bg-[#404040] disabled:opacity-50 text-white font-medium text-xs transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {isCreating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Membuat...
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                Buat Undangan
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
