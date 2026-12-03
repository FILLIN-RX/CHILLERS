"use client";

import React, { useState, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Envelope, Lock, User, Spinner, Sparkle, CaretLeft } from "@phosphor-icons/react";
import { useAuthStore } from "@/stores/useAuthStore";
import { authService } from "@/services/auth";
import { useLanguage } from "@/i18n/LanguageContext";
import { getStableDeviceFingerprint } from "@/lib/deviceFingerprint";
import { AuthPosterWall } from "@/components/AuthPosterWall";
import SantaHat from "@/components/christmas/SantaHat";

const GOOGLE_AUTH_ENABLED = process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED !== "false";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get("redirect") || "/";
  const { lang } = useLanguage();
  const setAuth = useAuthStore((state) => state.setAuth);

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const { deviceId, deviceName } = getStableDeviceFingerprint();

      const res = await authService.register(
        email.trim(),
        password,
        username.trim() || undefined,
        deviceId,
        deviceName
      );
      if (res.success && res.token && res.user) {
        setAuth(res.token, res.user);
        router.push(redirectUrl);
      } else {
        setError(res.message || (lang === "fr" ? "Erreur lors de la création du compte." : "Registration error."));
      }
    } catch (err: any) {
      setError(err.message || (lang === "fr" ? "Erreur d'inscription." : "Sign up error."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-[100dvh] w-full bg-[#060608] text-white flex flex-col justify-center px-4 sm:px-6 lg:px-8 py-12 overflow-hidden select-none">
      {/* ── Background: Animated TMDB Poster Wall (Same as 404 page) ── */}
      <AuthPosterWall />

      {/* Top back navigation on mobile */}
      <div className="absolute top-4 left-4 sm:top-6 sm:left-6 z-20">
        <Link
          href="/"
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-[5px] bg-zinc-900/80 hover:bg-zinc-800/90 border border-white/10 backdrop-blur-md text-xs font-semibold text-zinc-300 hover:text-white transition-all shadow-lg cursor-pointer"
        >
          <CaretLeft className="w-4 h-4" />
          <span>{lang === "fr" ? "Accueil" : "Home"}</span>
        </Link>
      </div>

      <div className="relative z-10 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="text-center space-y-3">
          <Link href="/" className="inline-flex flex-col items-center gap-2 group transition-transform hover:scale-105">
            <span className="relative inline-flex">
              <Image
                src="/android-chrome-512x512.png"
                alt="CHILLERS"
                width={56}
                height={56}
                className="w-12 h-12 sm:w-14 sm:h-14 object-contain drop-shadow-[0_0_20px_rgba(215,4,102,0.4)]"
                priority
              />
              <SantaHat className="pointer-events-none absolute -left-3 -top-3 z-10 h-8 w-8 -rotate-[24deg] drop-shadow-md" />
            </span>
            <span className="text-2xl sm:text-3xl font-black tracking-wider uppercase text-brand-primary drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
              CHILLERS
            </span>
          </Link>
          <h1 className="text-xl sm:text-2xl font-bold text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
            {lang === "fr" ? "Créer un compte" : "Create an account"}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-300 drop-shadow-[0_1px_6px_rgba(0,0,0,0.8)]">
            {lang === "fr"
              ? "Rejoignez Chillers pour une expérience de streaming optimale."
              : "Join Chillers for the ultimate streaming experience."}
          </p>
        </div>

        {error && (
          <div className="mt-6 p-3.5 bg-red-500/20 border border-red-500/30 backdrop-blur-md rounded-2xl text-red-400 text-xs sm:text-sm font-medium shadow-lg">
            {error}
          </div>
        )}

        <div className="mt-6 bg-zinc-900/85 backdrop-blur-xl border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl shadow-black/80">
          {GOOGLE_AUTH_ENABLED && (
            <>
              <button
                type="button"
                disabled={loading}
                onClick={async () => {
                  setLoading(true);
                  setError(null);
                  try {
                    await signIn("google", { callbackUrl: redirectUrl });
                  } catch (err: any) {
                    setError(err?.message || (lang === "fr" ? "Erreur de connexion avec Google" : "Google sign-in error"));
                    setLoading(false);
                  }
                }}
                className="w-full flex items-center justify-center gap-3 py-3 px-4 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 rounded-[5px] text-white font-medium text-sm transition-all active:scale-[0.98] cursor-pointer"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#EA4335" d="M12 5c1.56 0 2.98.54 4.09 1.58l3.07-3.07C17.29 1.7 14.83 1 12 1 7.42 1 3.53 3.61 1.63 7.39l3.73 2.89C6.27 7.23 8.89 5 12 5z" />
                  <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.72 2.88c2.18-2.01 3.7-4.97 3.7-8.7z" />
                  <path fill="#FBBC05" d="M5.36 14.72c-.24-.72-.36-1.48-.36-2.72s.12-2 .36-2.72L1.63 6.39C.59 8.47 0 10.66 0 12s.59 3.53 1.63 5.61l3.73-2.89z" />
                  <path fill="#34A853" d="M12 23c3.24 0 5.95-1.08 7.93-2.91l-3.72-2.88c-1.07.72-2.45 1.16-4.21 1.16-3.11 0-5.73-2.23-6.64-5.28L1.63 15.98C3.53 19.76 7.42 23 12 23z" />
                </svg>
                <span>{lang === "fr" ? "Continuer avec Google" : "Continue with Google"}</span>
              </button>

              <div className="relative my-6 flex items-center justify-center">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-white/10" />
                </div>
                <span className="relative bg-zinc-900 px-4 text-xs uppercase tracking-wider text-zinc-500">
                  {lang === "fr" ? "ou avec email" : "or with email"}
                </span>
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                {lang === "fr" ? "Pseudo / Nom d'utilisateur" : "Username"}
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type="text"
                  required
                  placeholder="Ex: Alex22"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-black/60 border border-white/10 rounded-xl text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-brand-primary transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                {lang === "fr" ? "Adresse email" : "Email address"}
              </label>
              <div className="relative">
                <Envelope className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="nom@exemple.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-black/60 border border-white/10 rounded-xl text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-brand-primary transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                {lang === "fr" ? "Mot de passe" : "Password"}
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-black/60 border border-white/10 rounded-xl text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-brand-primary transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-[5px] bg-brand-primary hover:bg-[#b5034f] text-white text-sm font-bold shadow-lg transition-all active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2 mt-2"
            >
              {loading && <Spinner className="w-4 h-4 animate-spin" />}
              <span>{lang === "fr" ? "S'inscrire gratuitement" : "Create Account"}</span>
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-white/10 text-center">
            <p className="text-xs text-zinc-400">
              {lang === "fr" ? "Vous avez déjà un compte ?" : "Already have an account?"}{" "}
              <Link
                href={`/login?redirect=${encodeURIComponent(redirectUrl)}`}
                className="font-bold text-brand-primary hover:underline ml-1"
              >
                {lang === "fr" ? "Se connecter" : "Sign In"}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#1F1F1F]" />}>
      <RegisterForm />
    </Suspense>
  );
}
