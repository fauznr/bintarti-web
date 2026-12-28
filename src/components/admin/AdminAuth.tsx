"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2, Home, Eye, EyeOff } from "lucide-react";
import { supabase } from "../../utils/supabase";
import { AdminThemeToggle } from "./AdminThemeContext";

interface AdminAuthProps {
  onAuthSuccess: (userEmail?: string) => void;
}

export default function AdminAuth({ onAuthSuccess }: AdminAuthProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isResetMode, setIsResetMode] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authSuccess, setAuthSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");

    if (!email.trim() || !password.trim()) {
      setAuthError("Email dan kata sandi wajib diisi.");
      return;
    }

    setIsLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error || !data.user) {
      setAuthError("Email atau kata sandi salah.");
      setIsLoading(false);
      return;
    }

    if (String(data.user.app_metadata?.role || "").toLowerCase() === "reseller") {
      await supabase.auth.signOut();
      setAuthError("Akun ini terdaftar sebagai Reseller. Silakan login melalui portal /reseller.");
      setIsLoading(false);
      return;
    }

    setIsLoading(false);
    onAuthSuccess(data.user.email || email.trim());
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthSuccess("");

    if (!email.trim()) {
      setAuthError("Silakan masukkan email Anda terlebih dahulu.");
      return;
    }

    setIsLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin + "/admin",
    });

    setIsLoading(false);

    if (error) {
      setAuthError(error.message);
    } else {
      setAuthSuccess("Tautan reset kata sandi telah dikirim ke email Anda.");
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5F5] flex flex-col items-center justify-center p-4 sm:p-6 relative">
      <Link
        href="/"
        className="absolute top-5 left-5 sm:top-7 sm:left-7 flex items-center gap-2 px-4 h-10 bg-white rounded-xl text-[#737373] hover:text-[#171717] border border-neutral-200 transition-colors text-xs font-medium"
      >
        <Home className="w-4 h-4 stroke-[1.75]" /> Beranda
      </Link>

      <div className="absolute top-5 right-5 sm:top-7 sm:right-7">
        <AdminThemeToggle variant="floating" />
      </div>

      <div className="w-full max-w-[440px] bg-white border border-neutral-200/80 rounded-2xl p-7 sm:p-10 shadow-sm">
        <div className="flex items-center gap-2.5 mb-7">
          <div className="w-10 h-10 rounded-xl bg-[#EBEBFC] flex items-center justify-center p-1.5">
            <Image
              src="/logo.png"
              alt="Bintarti Logo"
              width={36}
              height={36}
              className="w-full h-full object-contain"
            />
          </div>
          <span className="text-lg font-semibold text-[#171717] tracking-tight">Bintarti</span>
        </div>

        <h1 className="text-3xl font-semibold text-[#171717] tracking-tight">
          {isResetMode ? "Reset Kata Sandi" : "Masuk Admin"}
        </h1>
        <p className="text-gray-500 text-sm mt-1.5 leading-relaxed">
          {isResetMode
            ? "Masukkan email admin untuk menerima tautan reset kata sandi."
            : "Kelola undangan digital, pesanan klien, reseller, dan aset media."}
        </p>

        <form
          onSubmit={isResetMode ? handleResetPassword : handleLogin}
          className="w-full mt-7 space-y-4"
        >
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1.5">Email Admin</label>
            <input
              type="email"
              placeholder="admin@bintarti.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="neoxa-focus w-full h-12 px-4 rounded-xl border border-gray-200 text-sm bg-white text-gray-800 placeholder:text-gray-400 transition-all"
              autoFocus
            />
          </div>

          {!isResetMode && (
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1.5">Kata Sandi</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Masukkan kata sandi"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="neoxa-focus w-full h-12 pl-4 pr-11 rounded-xl border border-gray-200 text-sm bg-white text-gray-800 placeholder:text-gray-400 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-700 cursor-pointer"
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {authError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-100 text-red-600 text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          {authSuccess && (
            <div className="p-3 rounded-xl bg-green-50 border border-green-100 text-green-700 text-xs font-medium flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{authSuccess}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-12 rounded-xl bg-black hover:bg-[#404040] disabled:opacity-60 text-white font-medium text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer mt-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {isResetMode ? "Mengirim..." : "Memeriksa..."}
              </>
            ) : isResetMode ? (
              "Kirim Tautan Reset"
            ) : (
              "Masuk ke Dashboard"
            )}
          </button>

          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={() => {
                setIsResetMode((prev) => !prev);
                setAuthError("");
                setAuthSuccess("");
              }}
              className="text-xs font-medium text-[#171717] hover:underline cursor-pointer"
            >
              {isResetMode ? "Kembali ke Halaman Login" : "Lupa kata sandi?"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
