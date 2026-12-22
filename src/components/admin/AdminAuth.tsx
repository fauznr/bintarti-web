"use client";

import { useState } from "react";
import Image from "next/image";
import { AlertCircle, CheckCircle2, Loader2, Home, Eye, EyeOff } from "lucide-react";
import { supabase } from "../../utils/supabase";

interface AdminAuthProps {
  onAuthSuccess: () => void;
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

    onAuthSuccess();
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
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 sm:p-6 font-sans relative">
      <button
        type="button"
        onClick={() => (window.location.href = "/")}
        className="absolute top-4 left-4 sm:top-6 sm:left-6 flex items-center gap-2 px-3.5 py-2 bg-white rounded-xl text-slate-600 hover:text-slate-900 shadow-xs border border-slate-200 transition-colors text-xs font-bold cursor-pointer"
      >
        <Home className="w-4 h-4" /> Beranda
      </button>

      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 shadow-xl p-6 sm:p-9 flex flex-col items-center">
        <div className="w-12 h-12 rounded-xl overflow-hidden shadow-sm border border-slate-100 flex items-center justify-center bg-white p-1 mb-4">
          <Image
            src="/logo.png"
            alt="Bintarti Logo"
            width={48}
            height={48}
            className="w-full h-full object-contain"
          />
        </div>
        <h2 className="text-xl font-black text-slate-900 font-accent text-center">
          {isResetMode ? "Lupa Kata Sandi" : "Bintarti Admin"}
        </h2>
        <p className="text-slate-500 text-xs mt-1 text-center max-w-xs leading-relaxed">
          {isResetMode
            ? "Masukkan email admin untuk menerima tautan reset kata sandi."
            : "Masuk menggunakan akun admin untuk mengelola undangan dan pesanan."}
        </p>

        <form
          onSubmit={isResetMode ? handleResetPassword : handleLogin}
          className="w-full mt-7 space-y-4"
        >
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
              Email Admin
            </label>
            <input
              type="email"
              placeholder="admin@bintarti.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm bg-white"
              autoFocus
            />
          </div>

          {!isResetMode && (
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
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {authError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-100 text-red-600 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          {authSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{authSuccess}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-xl bg-primary hover:bg-blue-600 disabled:bg-blue-400 text-white font-bold text-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Memproses...
              </>
            ) : isResetMode ? (
              "Kirim Tautan Reset"
            ) : (
              "Masuk Dasbor Admin"
            )}
          </button>

          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={() => {
                setIsResetMode(!isResetMode);
                setAuthError("");
                setAuthSuccess("");
              }}
              className="text-xs text-slate-500 hover:text-primary transition-colors font-semibold cursor-pointer"
            >
              {isResetMode ? "Kembali ke Halaman Login" : "Lupa kata sandi?"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
