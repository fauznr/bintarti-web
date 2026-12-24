"use client";

import { useState } from "react";
import { AlertCircle, Loader2, Eye, EyeOff, Store, MessageCircle } from "lucide-react";
import { supabase } from "../../utils/supabase";
import type { StorefrontConfig } from "../../utils/storefront";
import { getWhatsAppLink } from "../admin/types";

export interface ResellerProfile {
  id: string;
  email: string;
  ownerName: string;
  whatsapp: string;
  status: "active" | "suspended";
  priceRegular: number;
  pricePro: number;
  brandName: string;
  logoUrl: string;
  footerText: string;
  hideBrandFooter: boolean;
  landingPlan: "standard" | "landing_subdomain" | "landing_domain";
  landingActive: boolean;
  landingExpiresAt: string | null;
  landingSlug: string;
  customDomain: string;
  customDomainVerified: boolean;
  landingTheme: "minimalist" | "luxury" | "friendly";
  landingHeadline: string;
  landingSubheadline: string;
  landingInstagram: string;
  sellPriceRegular: number;
  sellPricePro: number;
  storefrontConfig?: StorefrontConfig;
  createdAt: string;
  updatedAt: string;
}

interface ResellerAuthProps {
  onAuthSuccess: (profile: ResellerProfile) => void;
}

export default function ResellerAuth({ onAuthSuccess }: ResellerAuthProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");

    if (!email.trim() || !password.trim()) {
      setAuthError("Email dan kata sandi wajib diisi.");
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.session?.access_token) {
        setAuthError("Email atau kata sandi salah.");
        setIsLoading(false);
        return;
      }

      // Verify reseller profile & active status strictly via server API
      const res = await fetch("/api/reseller/me", {
        headers: { Authorization: `Bearer ${data.session.access_token}` },
        cache: "no-store",
      });
      const resData = await res.json().catch(() => ({}));

      if (!res.ok || !resData.reseller) {
        await supabase.auth.signOut();
        setAuthError(
          resData?.error || "Akun ini tidak terdaftar sebagai Reseller aktif."
        );
        setIsLoading(false);
        return;
      }

      onAuthSuccess(resData.reseller as ResellerProfile);
    } catch (err) {
      console.error("Reseller login error:", err);
      setAuthError("Terjadi kesalahan koneksi. Silakan coba lagi.");
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 sm:p-6 font-sans">
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 shadow-xl p-6 sm:p-9 flex flex-col items-center">
        <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-sm mb-4">
          <Store className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-black text-slate-900 font-accent text-center">
          Portal Mitra Reseller
        </h1>
        <p className="text-slate-500 text-xs mt-1 text-center max-w-xs leading-relaxed">
          Masuk menggunakan akun yang diberikan oleh Admin untuk membuat dan mengelola undangan
          klien Anda.
        </p>

        <form onSubmit={handleLogin} className="w-full mt-7 space-y-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
              Email Reseller
            </label>
            <input
              type="email"
              placeholder="email@tokoanda.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm bg-white"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
              Kata Sandi
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Masukkan kata sandi"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-4 pr-11 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm bg-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Lihat kata sandi"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-100 text-red-600 text-xs font-semibold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white font-bold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            {isLoading ? "Memeriksa Akun..." : "Masuk ke Portal Reseller"}
          </button>
        </form>

        <div className="w-full mt-6 pt-5 border-t border-slate-100 text-center space-y-2">
          <p className="text-[11px] text-slate-500">
            Belum memiliki akun reseller atau lupa kata sandi?
          </p>
          <a
            href={getWhatsAppLink(
              "6285156585659",
              "Halo Admin, saya ingin mendaftar / meminta bantuan akun Reseller."
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800"
          >
            <MessageCircle className="w-3.5 h-3.5" /> Hubungi Admin via WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}
