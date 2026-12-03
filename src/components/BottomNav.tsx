"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { House, FilmSlate, Television, Radio, User } from "@phosphor-icons/react";
import { useLanguage } from "@/i18n/LanguageContext";
import { getActiveNavTab } from "@/lib/navActive";
import { useAuthStore } from "@/stores/useAuthStore";
import UserAvatar from "@/components/UserAvatar";
import { useHydrated } from "@/hooks/useHydrated";
import SantaHat from "@/components/christmas/SantaHat";

interface BottomNavProps {
  onSearchClick: () => void;
}

function BottomNavComponent({ onSearchClick }: BottomNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { translate: _, lang } = useLanguage();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLiveModalOpen, setIsLiveModalOpen] = useState(false);
  const hydrated = useHydrated();

  const { user } = useAuthStore();

  const items = [
    { id: "home", label: lang === "fr" ? "Accueil" : "Home", icon: House, href: "/" },
    { id: "movies", label: lang === "fr" ? "Films" : "Movie", icon: FilmSlate, href: "/media/movies" },
    { id: "series", label: lang === "fr" ? "Séries" : "TV Show", icon: Television, href: "/media/series" },
    {
      id: "live",
      label: "Live",
      icon: Radio,
      href: "/live",
    },
    {
      id: "profile",
      label: user ? (lang === "fr" ? "Profil" : "Profile") : (lang === "fr" ? "Connexion" : "Login"),
      icon: User,
      href: user ? "/profile" : "/login",
    },
  ] as const;

  useEffect(() => {
    const update = () => setIsFullscreen(!!document.fullscreenElement);
    update();
    document.addEventListener("fullscreenchange", update);
    return () => document.removeEventListener("fullscreenchange", update);
  }, []);

  useEffect(() => {
    const onOpen = () => setIsLiveModalOpen(true);
    const onClose = () => setIsLiveModalOpen(false);
    const onModalChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ locked: boolean }>;
      setIsLiveModalOpen(Boolean(customEvent?.detail?.locked));
    };
    window.addEventListener("live-modal-open", onOpen);
    window.addEventListener("live-modal-close", onClose);
    window.addEventListener("modal-scroll-lock-change", onModalChange);
    return () => {
      window.removeEventListener("live-modal-open", onOpen);
      window.removeEventListener("live-modal-close", onClose);
      window.removeEventListener("modal-scroll-lock-change", onModalChange);
    };
  }, []);

  const activeTab = getActiveNavTab(pathname);

  if (!hydrated) return null;
  if (isFullscreen || isLiveModalOpen || pathname?.startsWith("/watch")) return null;

  return (
    <>
      <nav aria-label={lang === "fr" ? "Navigation principale" : "Main navigation"} className="glass-nav christmas-footer-garland fixed bottom-0 left-0 w-full z-50 md:hidden border-t border-zinc-800/60 bg-[#1F1F1F]/95 backdrop-blur-xl">
        <div className="flex items-center justify-around py-2 px-1 pb-[max(8px,env(safe-area-inset-bottom))]">
          {items.map((item) => {
            const Icon = item.icon;
            const isProfile = item.id === "profile";
            const isActive = isProfile
              ? pathname.startsWith("/profile")
              : activeTab === item.id;

            if (isProfile && !user) {
              return (
                <button
                  key={item.id}
                  onClick={() => router.push("/login")}
                  aria-label={item.label}
                  className={`relative flex min-h-11 min-w-[56px] flex-col items-center justify-center gap-1 px-2 py-1 rounded-[5px] transition-all duration-200 focus:outline-none active:scale-90 ${
                    isActive ? "text-white" : "text-zinc-400"
                  }`}
                >
                  <Icon className="h-5 w-5 stroke-[2.2]" />
                  <span className="text-[10px] font-bold leading-none truncate max-w-[60px]">
                    {item.label}
                  </span>
                </button>
              );
            }

            return (
              <Link
                key={item.id}
                href={item.href}
                aria-label={item.label}
                aria-current={isActive ? "page" : undefined}
                className={`relative flex min-h-11 min-w-[56px] flex-col items-center justify-center gap-1 px-2 py-1 rounded-xl transition-all duration-200 focus:outline-none active:scale-90 ${
                  isActive ? "text-white" : "text-zinc-400"
                }`}
              >
                <div className="relative flex items-center justify-center">
                  {isProfile && user ? (
                    <UserAvatar user={user} size="xs" showBadge={false} />
                  ) : (
                    <>
                      <Icon className="h-5 w-5 stroke-[2.2]" />
                      {item.id === "home" && (
                        <SantaHat className="pointer-events-none absolute -left-1.5 -top-2 z-10 h-3.5 w-3.5 -rotate-[24deg] drop-shadow" />
                      )}
                    </>
                  )}
                </div>
                <span
                  className={`text-[11px] font-bold leading-none truncate max-w-[60px] ${
                    isActive ? "text-white" : "text-zinc-400"
                  }`}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

    </>
  );
}

const BottomNav = React.memo(BottomNavComponent);
export default BottomNav;
