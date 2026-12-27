"use client";

import { useState } from "react";
import { AlertCircle, Loader2, Eye, EyeOff, Store, MessageCircle, Home } from "lucide-react";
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
    <div className="min-h-screen bg-[#F5F5F5] flex flex-col items-center justify-center p-4 sm:p-6 relative">
      <button
        type="button"
        onClick={() => (window.location.href = "/")}
        className="absolute top-5 left-5 sm:top-7 sm:left-7 flex items-center gap-2 px-4 h-10 bg-white rounded-xl text-[#737373] hover:text-[#171717] border border-neutral-200 transition-colors text-xs font-medium cursor-pointer"
      >
        <Home className="w-4 h-4 stroke-[1.75]" /> Beranda
      </button>

      <div className="w-full max-w-[440px] bg-white border border-neutral-200/80 rounded-2xl p-7 sm:p-10 shadow-sm">
        <div className="flex items-center gap-2.5 mb-7">
          <div className="w-10 h-10 rounded-xl bg-[#EBEBFC] text-[#171717] flex items-center justify-center">
            <Store className="w-5 h-5 stroke-[1.75]" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-lg font-semibold text-[#171717] tracking-tight">Bintarti</span>
            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-[#EBEBFC] text-[#171717]">
              Reseller
            </span>
          </div>
        </div>

        <h1 className="text-3xl font-semibold text-[#171717] tracking-tight">
          Portal Mitra Reseller
        </h1>
        <p className="text-[#737373] text-sm mt-1.5 leading-relaxed">
          Masuk menggunakan akun yang diberikan Admin untuk membuat dan mengelola undangan klien
          Anda.
        </p>

        <form onSubmit={handleLogin} className="w-full mt-7 space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1.5">
              Email Reseller
            </label>
            <input
              type="email"
              placeholder="email@tokoanda.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="neoxa-focus w-full h-12 px-4 rounded-xl border border-gray-200 text-sm bg-white text-[#171717] placeholder:text-gray-400 transition-all"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1.5">Kata Sandi</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Masukkan kata sandi"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="neoxa-focus w-full h-12 pl-4 pr-11 rounded-xl border border-gray-200 text-sm bg-white text-[#171717] placeholder:text-gray-400 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-[#171717] cursor-pointer"
                aria-label={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-100 text-red-600 text-xs font-medium flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-12 rounded-xl bg-black hover:bg-[#404040] disabled:opacity-60 text-white font-medium text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer mt-2"
          >
            {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            {isLoading ? "Memeriksa Akun..." : "Masuk ke Portal Reseller"}
          </button>
        </form>

        <div className="w-full mt-6 pt-5 border-t border-gray-100 text-center space-y-2">
          <p className="text-xs text-[#737373]">
            Belum memiliki akun reseller atau lupa kata sandi?
          </p>
          <a
            href={getWhatsAppLink(
              "6285156585659",
              "Halo Admin, saya ingin mendaftar / meminta bantuan akun Reseller."
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#171717] hover:underline"
          >
            <MessageCircle className="w-3.5 h-3.5 text-emerald-600" /> Hubungi Admin via WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}
