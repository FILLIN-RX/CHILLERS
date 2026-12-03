"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import MediaLogo from "@/components/MediaLogo";
import type { MovieOrShow } from "@/types/media";
import { Snowflake, Star, BookmarkSimple } from "@phosphor-icons/react";
import { useLanguage } from "@/i18n/LanguageContext";
import { useHydrated } from "@/hooks/useHydrated";
import Button from "@/components/Button";
import { getMediaTrailerUrl, getMediaLogo } from "@/services/media";
import { useAuthStore } from "@/stores/useAuthStore";
import { userService } from "@/services/user";
import ChristmasGarland from "@/components/christmas/ChristmasGarland";




interface HeroCarouselProps {
  slides: MovieOrShow[];
  onWatchNow: (movie: MovieOrShow) => void;
  onOpenDetails: (movie: MovieOrShow) => void;
  slideTimings?: number[];
}

function getYouTubeKey(url?: string): string | null {
  if (!url) return null;
  const match = url.match(/(?:embed\/|v=|vi\/|youtu\.be\/|\/v\/|watch\?v=)([\w-]{11})/);
  if (match) return match[1];
  if (url.length === 11 && !url.includes("/")) return url;
  return null;
}

export default function HeroCarousel({
  slides,
  onWatchNow,
  onOpenDetails,
  slideTimings,
}: HeroCarouselProps) {
  const hydrated = useHydrated();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [trailerMap, setTrailerMap] = useState<Record<string, string>>({});
  const trailerMapRef = useRef<Record<string, string>>({});
  const [isVideoReady, setIsVideoReady] = useState(false);
  const [videoExpired, setVideoExpired] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [logoMap, setLogoMap] = useState<Record<string, string>>({});
  const logoMapRef = useRef<Record<string, string>>({});
  const logoPendingRef = useRef<Set<string>>(new Set());
  const videoRef = useRef<HTMLVideoElement>(null);
  const { translate: _ } = useLanguage();
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const updateUser = useAuthStore((s) => s.updateUser);
  const [favoriteLoading, setFavoriteLoading] = useState(false);

  const isFavoriteSlide = useCallback(
    (slide: MovieOrShow): boolean => {
      const wantsSeries = slide.type === "series" || slide.type === "anime";
      return Boolean(
        user?.favorites?.some((f: { tmdbId?: string | number; mediaType?: string }) => {
          if (String(f.tmdbId) !== String(slide.id)) return false;
          return wantsSeries ? f.mediaType === "series" || f.mediaType === "anime" : f.mediaType === "movie";
        }),
      );
    },
    [user],
  );

  const toggleFavoriteForSlide = useCallback(
    async (slide: MovieOrShow) => {
      if (!token || !user) return;
      setFavoriteLoading(true);
      try {
        const mediaType: "movie" | "series" | "anime" =
          slide.type === "series" ? "series" : slide.type === "anime" ? "anime" : "movie";
        const res = await userService.toggleFavorite(token, {
          mediaType,
          tmdbId: String(slide.id),
          title: slide.title,
          posterPath: slide.posterUrl,
        });
        if (res.success) updateUser({ favorites: res.favorites });
      } catch (error) {
        console.error(error);
      } finally {
        setFavoriteLoading(false);
      }
    },
    [token, user, updateUser],
  );

  useEffect(() => {
    setIsMobile(window.innerWidth < 768);
    const handler = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);

  // Logo propre à chaque slide : une seule clé par media, sinon la slide suivante
  // hérite du logo de la précédente.
  useEffect(() => {
    const currentSlide = slides?.[currentIndex];
    if (!currentSlide || currentSlide.logoUrl) return;
    // Sur mobile le hero reste épuré (titre texte) : inutile de charger les
    // logos TMDb et de lancer une analyse canvas pendant le LCP.
    if (typeof window !== "undefined" && window.innerWidth < 768) return;

    const key = String(currentSlide.id);
    if (logoMapRef.current[key] || logoPendingRef.current.has(key)) return;

    logoPendingRef.current.add(key);
    getMediaLogo(key, currentSlide.type === "series" || currentSlide.type === "anime")
      .then((logo) => {
        if (!logo) return;
        logoMapRef.current[key] = logo;
        setLogoMap((prev) => ({ ...prev, [key]: logo }));
      })
      .catch(() => {})
      .finally(() => logoPendingRef.current.delete(key));
  }, [currentIndex, slides]);

  // Lazy loading fluide du trailer UNIQUEMENT pour la slide active avec debounce
  useEffect(() => {
    setIsVideoReady(false);
    setVideoExpired(false);

    if (!slides || slides.length === 0 || isPaused || isMobile) return;
    const currentSlide = slides[currentIndex];
    if (!currentSlide) return;

    // Si on a déjà l'URL du trailer dans la slide ou en cache interne
    const existingUrl = currentSlide.videoUrl || trailerMapRef.current[currentSlide.id];
    if (existingUrl) {
      const timer = setTimeout(() => setIsVideoReady(true), 300);
      return () => clearTimeout(timer);
    }

    // Charger le trailer à la demande après 800ms de présence sur la slide (évite de spammer si défilement rapide)
    const loadTimer = setTimeout(async () => {
      try {
        const isTV = currentSlide.type === "series" || currentSlide.type === "anime";
        const url = await getMediaTrailerUrl(currentSlide.id, isTV);
        if (url) {
          trailerMapRef.current[currentSlide.id] = url;
          setTrailerMap((prev) => ({ ...prev, [currentSlide.id]: url }));
          setIsVideoReady(true);
        }
      } catch {}
    }, 800);

    return () => clearTimeout(loadTimer);
  }, [currentIndex, slides, isPaused, isMobile]);

  // Durée d'affichage de la vidéo (pause automatique après 25s pour économiser CPU)
  useEffect(() => {
    if (!isVideoReady || isPaused) return;
    const timer = setTimeout(() => setVideoExpired(true), 25_000);
    return () => clearTimeout(timer);
  }, [currentIndex, isVideoReady, isPaused]);

  // Timeout d'erreur si aucune slide après 8 secondes
  useEffect(() => {
    if (slides && slides.length > 0) return;
    const timer = setTimeout(() => setTimedOut(true), 8000);
    return () => clearTimeout(timer);
  }, [slides]);

  const handleNext = useCallback(() => {
    if (!slides || slides.length === 0) return;
    setCurrentIndex((prev) => (prev === slides.length - 1 ? 0 : prev + 1));
  }, [slides]);

  const handlePrev = useCallback(() => {
    if (!slides || slides.length === 0) return;
    setCurrentIndex((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
  }, [slides]);

  // Défilement automatique du carrousel
  useEffect(() => {
    if (isPaused || !slides || slides.length === 0) return;
    const duration = (slideTimings && slideTimings[currentIndex]) || 12000;
    const timer = setInterval(() => {
      handleNext();
    }, duration);
    return () => clearInterval(timer);
  }, [currentIndex, slideTimings, isPaused, slides, handleNext]);

  const togglePause = () => {
    setIsPaused((prev) => !prev);
  };

  // Contrôle Pause/Play de la vidéo native
  useEffect(() => {
    const node = videoRef.current;
    if (!node) return;
    if (isPaused) node.pause();
    else node.play().catch(() => {});
  }, [isPaused, currentIndex]);

  // Contrôle Pause/Play de l'iframe YouTube
  useEffect(() => {
    const iframe = document.querySelector(
      "iframe[data-hero-video]",
    ) as HTMLIFrameElement | null;
    if (iframe?.contentWindow && document.contains(iframe)) {
      try {
        iframe.contentWindow.postMessage(
          JSON.stringify({
            event: "command",
            func: isPaused ? "pauseVideo" : "playVideo",
            args: "",
          }),
          "*",
        );
      } catch {}
    }
  }, [isPaused, currentIndex]);

  if (!slides || slides.length === 0) {
    if (!timedOut) {
      return (
        <section
          aria-busy="true"
          aria-label={_("hero.loading")}
          className="relative w-full h-[70vh] sm:h-[80vh] lg:h-[88vh] overflow-hidden bg-black select-none"
        >
          <div className="absolute inset-0 skeleton-loading" aria-hidden="true" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/40 to-transparent pointer-events-none z-[2]" />
          <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-transparent via-black/20 to-transparent pointer-events-none z-[2]" />
          <div className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-black/80 via-black/20 to-transparent pointer-events-none z-[2]" />

          {/* Play Button Skeleton (Desktop) */}
          <div className="absolute top-1/2 right-[5%] sm:right-[10%] md:right-[15%] -translate-y-1/2 z-20 hidden sm:block">
            <div className="flex h-14 w-14 sm:h-20 sm:w-20 md:h-24 md:w-24 items-center justify-center rounded-full bg-brand-primary/20 border border-brand-primary/40 backdrop-blur-sm animate-pulse">
              <div className="h-10 w-10 sm:h-14 sm:w-14 md:h-16 md:w-16 rounded-full bg-brand-primary/50" />
            </div>
          </div>

          {/* Slide Content Frame Skeleton */}
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-end px-4 pb-16 sm:items-stretch sm:px-8 sm:pb-20 md:px-12 lg:px-[4%] lg:pb-24">
            <div className="max-w-3xl space-y-3 md:space-y-5 w-full">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start sm:gap-3">
                <div className="h-5 w-20 rounded bg-brand-primary/30 animate-pulse" />
                <div className="h-4 w-12 rounded bg-zinc-700/60 animate-pulse" />
                <div className="h-4 w-14 rounded bg-zinc-700/60 animate-pulse" />
                <div className="h-4 w-12 rounded bg-amber-400/30 animate-pulse" />
              </div>
              <div className="space-y-2 mx-auto sm:mx-0">
                <div className="h-8 sm:h-12 md:h-14 w-3/4 max-w-xl rounded-xl bg-zinc-700/60 animate-pulse mx-auto sm:mx-0" />
              </div>
              <div className="hidden sm:block space-y-2 max-w-2xl">
                <div className="h-4 w-full rounded bg-zinc-800/80 animate-pulse" />
                <div className="h-4 w-4/5 rounded bg-zinc-800/60 animate-pulse" />
              </div>
              <div className="hidden sm:flex gap-1.5 pt-0.5">
                <div className="h-6 w-16 rounded-full bg-black/40 border border-white/10" />
                <div className="h-6 w-20 rounded-full bg-black/40 border border-white/10" />
                <div className="h-6 w-14 rounded-full bg-black/40 border border-white/10" />
              </div>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 sm:gap-4 pt-1 sm:pt-2">
                <div className="h-11 sm:h-12 w-36 sm:w-40 rounded-xl bg-brand-primary/70 animate-pulse" />
                <div className="hidden sm:block h-12 w-12 rounded-full bg-black/50 border border-white/15 animate-pulse" />
              </div>
            </div>
          </div>
        </section>
      );
    }
    return (
      <section className="relative w-full h-[70vh] sm:h-[80vh] lg:h-[88vh] bg-zinc-950 flex items-center justify-center px-6">
        <div className="z-10 flex flex-col items-center gap-4 text-center max-w-md">
          <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center">
            <span className="text-3xl text-zinc-500">!</span>
          </div>
          <h1 className="text-white text-xl font-bold">{_("hero.connectionError")}</h1>
          <p className="text-zinc-400 text-sm">{_("hero.connectionErrorDesc")}</p>
          <Button
            onClick={() => window.location.reload()}
            variant="primary"
            size="md"
            className="mt-2"
            ariaLabel={_("hero.retry")}
          >
            {_("hero.retry")}
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section className="relative w-full h-[70vh] sm:h-[80vh] lg:h-[88vh] overflow-hidden bg-black select-none pt-[var(--header-offset,70px)] -mt-[var(--header-offset,70px)]">
      <ChristmasGarland />
      <div
        className="flex flex-row w-full h-full transition-transform duration-700 ease-out"
        style={{ transform: `translateX(-${currentIndex * 100}%)` }}
      >
        {slides.map((slide, index) => {
          const isActive = index === currentIndex;
          // Ne rendre l'image que pour les slides proches (courante ±1) :
          // évite de charger/décoder 10 backdrops full-bleed dès le premier rendu.
          const isNear = Math.abs(index - currentIndex) <= 1;
          // Desktop : backdrop large (format cinéma). Mobile : affiche portrait,
          // plus lisible sur écran étroit — on y garde le rendu épuré.
          const desktopArt = slide.backdropOriginalUrl || slide.backdropUrl || slide.posterUrl;
          const mobileArt = slide.posterUrl || slide.backdropUrl || slide.backdropOriginalUrl;
          // Avant hydratation on sert le poster (mobile-first) pour que le LCP
          // soit résolu dès le premier paint — pas de double requête backdrop.
          // Sur desktop hydraté on bascule sur le backdrop large.
          const slideBackdropUrl = (hydrated && !isMobile) ? desktopArt : mobileArt;
          const activeTrailer = slide.videoUrl || trailerMap[slide.id];
          const slideLogo = slide.logoUrl || logoMap[String(slide.id)];
          const ytKey = getYouTubeKey(activeTrailer);

          return (
            <div key={slide.id} className="w-full h-full flex-shrink-0 relative">
              <div className="absolute inset-0 w-full h-full bg-black">
                {/* Backdrop Image (uniquement slides proches) */}
                {isNear && slideBackdropUrl && (
                  <Image
                    src={slideBackdropUrl}
                    alt=""
                    fill
                    className="object-cover object-[center_30%] sm:object-center transition-opacity duration-700"
                    style={{ filter: "brightness(0.8) saturate(1.1)" }}
                    // Mobile: 100vw portrait (w342/w500 bucket)
                    // Desktop: 100vw paysage (w1280/original bucket)
                    sizes="(max-width: 767px) 100vw, 100vw"
                    quality={75}
                    priority={index === 0}
                    loading={index === 0 ? "eager" : "lazy"}
                    {...(index === 0 ? { fetchPriority: "high" } : {})}
                  />
                )}

                {/* Video / Trailer Overlay (Smooth Fade-in) */}
                {isActive && activeTrailer && isVideoReady && !isPaused && !videoExpired && !isMobile && (
                  <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none z-[1] transition-opacity duration-1000 opacity-100 animate-in fade-in duration-700">
                    {ytKey ? (
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[100vw] min-w-[177.78vh] h-[56.25vw] min-h-full scale-125 sm:scale-115">
                        <iframe
                          data-hero-video
                          src={`https://www.youtube.com/embed/${ytKey}?autoplay=1&mute=1&controls=0&loop=1&playlist=${ytKey}&playsinline=1&rel=0&showinfo=0&iv_load_policy=3&modestbranding=1&enablejsapi=1`}
                          className="w-full h-full border-none pointer-events-none"
                          allow="autoplay; encrypted-media; fullscreen; gyroscope; picture-in-picture"
                          title={slide.title}
                        />
                      </div>
                    ) : (
                      <video
                        ref={videoRef}
                        src={activeTrailer}
                        autoPlay
                        muted
                        playsInline
                        preload="auto"
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    )}
                  </div>
                )}

                {/* Gradient Overlays for Readability */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/40 to-transparent pointer-events-none z-[2]" />
                <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-transparent via-black/20 to-transparent pointer-events-none z-[2]" />
                <div className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-black/80 via-black/20 to-transparent pointer-events-none z-[2]" />
              </div>

              {/* Play Hero Button (Center Right) */}
              <div className="absolute top-1/2 right-[5%] sm:right-[10%] md:right-[15%] -translate-y-1/2 z-20 hidden sm:block">
                <button
                  onClick={() => onWatchNow(slide)}
                  aria-label={`${_("hero.watchNow")} ${slide.title}`}
                  className="flex h-14 w-14 sm:h-20 sm:w-20 md:h-24 md:w-24 items-center justify-center rounded-full bg-brand-primary/20 hover:bg-brand-primary/30 border border-brand-primary/50 text-white cursor-pointer transition-all duration-500 hover:scale-110 shadow-3xl hover:shadow-brand-primary/40 group backdrop-blur-sm"
                >
                  <div className="flex h-10 w-10 sm:h-14 sm:w-14 md:h-16 md:w-16 items-center justify-center rounded-full bg-brand-primary christmas-hero-play group-hover:brightness-110 group-hover:scale-105 shadow-md group-hover:shadow-brand-primary/50 transition-all duration-300">
                    <Snowflake className="h-5 w-5 sm:h-7 sm:w-7 md:h-8 md:w-8 text-white translate-x-0.5" />
                  </div>
                </button>
              </div>

              {/* Slide Content (Bottom Left / centered on mobile) */}
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-end px-4 pb-16 sm:items-stretch sm:px-8 sm:pb-20 md:px-12 lg:px-[4%] lg:pb-24">
                <div className="max-w-3xl space-y-3 text-center sm:text-left md:space-y-5">
                  <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-zinc-300 sm:justify-start sm:gap-3 md:text-sm">
                    <span className="rounded bg-brand-primary/20 text-brand-primary font-extrabold border-0 uppercase tracking-wider text-[10px] px-2.5 py-0.5">
                      {_("hero.featured")}
                    </span>
                    {slide.year > 0 && <span>{slide.year}</span>}
                    {slide.duration && (
                      <>
                        <span className="text-zinc-600">•</span>
                        <span>{slide.duration}</span>
                      </>
                    )}
                    {slide.rating > 0 && (
                      <>
                        <span className="text-zinc-600">•</span>
                        <div className="flex items-center gap-1 text-amber-400 font-bold">
                          <Star className="h-3.5 w-3.5 fill-amber-400" />
                          <span>{slide.rating}</span>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Logo officiel (principale), fallback titre — titre plus petit sur mobile */}
                  {(slideLogo) ? (
                    <MediaLogo src={slideLogo} alt={`Logo ${slide.title}`} />
                  ) : (
                    <h1 className="text-xl font-black tracking-tight text-white sm:text-4xl md:text-5xl lg:text-6xl font-sans drop-shadow-lg leading-tight line-clamp-2">
                      {slide.title}
                    </h1>
                  )}

                  <p className="hidden sm:block text-xs sm:text-sm md:text-base text-zinc-300 max-w-2xl font-normal leading-relaxed line-clamp-2 sm:line-clamp-3">
                    {slide.description}
                  </p>

                  {slide.genres && slide.genres.length > 0 && (
                    <div className="hidden sm:flex flex-wrap gap-1.5 pt-0.5">
                      {slide.genres.slice(0, 4).map((genre) => (
                        <span
                          key={genre}
                          className="rounded-full bg-black/40 border-0 px-2.5 py-0.5 text-[11px] text-zinc-300 font-medium backdrop-blur-sm"
                        >
                          {genre}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1 sm:justify-start sm:gap-4 sm:pt-2">
                    <Button
                      onClick={() => onWatchNow(slide)}
                      variant="primary"
                      size="lg"
                      leftIcon={<Snowflake className="h-4 w-4 sm:h-5 sm:w-5 fill-current" />}
                      ariaLabel={`${_("hero.watchNow")} ${slide.title}`}
                      className="christmas-hero-play max-sm:!border-white max-sm:!bg-white max-sm:!text-black max-sm:shadow-none max-sm:!text-sm max-sm:!px-4 max-sm:!py-2 max-sm:!min-h-[44px]"
                    >
                      {_("hero.watchNow")}
                    </Button>

                    {/* Favori : desktop + utilisateur connecté uniquement.
                        Sur mobile le hero reste épuré. */}
                    {user && (
                      <span className="hidden sm:inline-flex">
                        <Button
                          onClick={() => toggleFavoriteForSlide(slide)}
                          disabled={favoriteLoading}
                          variant={isFavoriteSlide(slide) ? "primary" : "outline"}
                          size="icon"
                          ariaLabel={isFavoriteSlide(slide) ? "Retirer des favoris" : "Ajouter aux favoris"}
                          icon={<BookmarkSimple className="h-5 w-5" />}
                          borderRadius="9999px"
                          className="h-12 w-12"
                        />
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>



      {/* Pagination Dots (Bottom Center) */}
      <div className="absolute left-1/2 -translate-x-1/2 bottom-3 sm:bottom-6 z-20 flex items-center gap-1">
        {slides.map((_s, index) => (
          <button
            key={index}
            onClick={() => {
              setCurrentIndex(index);
              setIsPaused(false);
            }}
            aria-label={`${_("common.page")} ${index + 1}`}
            className="flex min-h-[44px] min-w-[28px] items-center justify-center cursor-pointer p-1"
          >
            <span
              className={`h-2 rounded-full transition-all duration-500 block ${
                index === currentIndex
                  ? "w-7 bg-brand-primary shadow-lg shadow-brand-primary/50"
                  : "w-2 bg-white/40 hover:bg-white/70"
              }`}
            />
          </button>
        ))}
      </div>

    </section>
  );
}
