"use client";

import React, { useState, useEffect, useCallback, startTransition } from "react";
import { useRouter } from "next/navigation";
import HeroCarousel from "@/components/HeroCarousel";
import MovieCard from "@/components/MovieCard";
import MovieCardSkeleton from "@/components/MovieCardSkeleton";
import ScrollRow from "@/components/ScrollRow";
import type { MovieOrShow } from "@/types/media";

interface ChristmasClientWrapperProps {
  popularChristmasPromise: Promise<MovieOrShow[]>;
  christmasComediesPromise: Promise<MovieOrShow[]>;
  christmasClassicsPromise: Promise<MovieOrShow[]>;
  christmasSeriesPromise: Promise<MovieOrShow[]>;
}

function RowSkeleton({ title }: { title: string }) {
  return (
    <div className="space-y-3" aria-busy="true">
      <div className="flex items-center justify-between pr-1">
        <h2 className="text-base sm:text-lg font-bold text-white tracking-tight flex items-center gap-2">
          <span className="h-3 w-1 bg-gradient-to-b from-red-500 via-amber-400 to-emerald-400 rounded-full" />
          {title}
        </h2>
      </div>
      <div className="flex gap-2 sm:gap-3 overflow-hidden pt-2 pb-5 px-1">
        {Array.from({ length: 7 }).map((_, i) => (
          <MovieCardSkeleton key={i} variant="poster" />
        ))}
      </div>
    </div>
  );
}

export default function ChristmasClientWrapper({
  popularChristmasPromise,
  christmasComediesPromise,
  christmasClassicsPromise,
  christmasSeriesPromise,
}: ChristmasClientWrapperProps) {
  const router = useRouter();

  const [popularChristmas, setPopularChristmas] = useState<MovieOrShow[]>([]);
  const [christmasComedies, setChristmasComedies] = useState<MovieOrShow[]>([]);
  const [christmasClassics, setChristmasClassics] = useState<MovieOrShow[]>([]);
  const [christmasSeries, setChristmasSeries] = useState<MovieOrShow[]>([]);
  const [heroSlides, setHeroSlides] = useState<MovieOrShow[]>([]);

  const [popularReady, setPopularReady] = useState(false);
  const [comediesReady, setComediesReady] = useState(false);
  const [classicsReady, setClassicsReady] = useState(false);
  const [seriesReady, setSeriesReady] = useState(false);

  // Resolve all promises
  useEffect(() => {
    let cancelled = false;

    void Promise.resolve(popularChristmasPromise)
      .then((data) => {
        if (cancelled) return;
        setPopularChristmas(data || []);
        setPopularReady(true);
      })
      .catch(() => {
        if (!cancelled) setPopularReady(true);
      });

    void Promise.resolve(christmasComediesPromise)
      .then((data) => {
        if (cancelled) return;
        setChristmasComedies(data || []);
        setComediesReady(true);
      })
      .catch(() => {
        if (!cancelled) setComediesReady(true);
      });

    void Promise.resolve(christmasClassicsPromise)
      .then((data) => {
        if (cancelled) return;
        setChristmasClassics(data || []);
        setClassicsReady(true);
      })
      .catch(() => {
        if (!cancelled) setClassicsReady(true);
      });

    void Promise.resolve(christmasSeriesPromise)
      .then((data) => {
        if (cancelled) return;
        setChristmasSeries(data || []);
        setSeriesReady(true);
      })
      .catch(() => {
        if (!cancelled) setSeriesReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, [popularChristmasPromise, christmasComediesPromise, christmasClassicsPromise, christmasSeriesPromise]);

  // Build hero slides from all sources once data is loaded
  useEffect(() => {
    if (popularReady && comediesReady && classicsReady && seriesReady) {
      const slides: MovieOrShow[] = [];
      
      // Mix items from all 4 sources for variety
      const popularSlice = popularChristmas.slice(0, 4);
      const comediesSlice = christmasComedies.slice(0, 2);
      const classicsSlice = christmasClassics.slice(0, 2);
      const seriesSlice = christmasSeries.slice(0, 2);

      for (let i = 0; i < 10; i++) {
        if (popularSlice[i]) slides.push(popularSlice[i]);
        if (comediesSlice[i]) slides.push(comediesSlice[i]);
        if (classicsSlice[i]) slides.push(classicsSlice[i]);
        if (seriesSlice[i]) slides.push(seriesSlice[i]);
      }

      setHeroSlides(slides.slice(0, 10));
    }
  }, [popularChristmas, christmasComedies, christmasClassics, christmasSeries, popularReady, comediesReady, classicsReady, seriesReady]);

  const handleOpenDetails = useCallback(
    (item: MovieOrShow) => {
      router.push(item.type === "series" || item.type === "anime" ? `/tv/${item.id}` : `/media/${item.id}`);
    },
    [router]
  );

  const handleWatchNow = useCallback(
    (item: MovieOrShow, season?: number, episode?: number, lang?: "fr" | "vostfr") => {
      const typeParam = item.type === "series" || item.type === "anime" ? "tv" : "movie";
      const preferredLang =
        lang ||
        (typeof window !== "undefined" ? (localStorage.getItem("chillers_preferred_lang") as "fr" | "vostfr") : null) ||
        "fr";
      let url = `/watch/${item.id}?type=${typeParam}&lang=${preferredLang}`;
      if (season) url += `&season=${season}`;
      if (episode) url += `&episode=${episode}`;
      startTransition(() => {
        router.push(url);
      });
    },
    [router]
  );

  return (
    <div className="flex-1 flex flex-col bg-brand-dark">
      <main className="flex-grow">
        {/* Festive Header with gradient - Full width, no padding issues */}
        <div
          className="relative w-full py-8 sm:py-12 mb-10"
          style={{
            background: "linear-gradient(135deg, #c41e3a 0%, #165b33 100%)",
          }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-3 tracking-tight">
              🎄 Films de Noël
            </h1>
            <p className="text-base sm:text-lg text-white/90 max-w-2xl mx-auto">
              Découvrez notre sélection festive de films et séries pour toute la famille
            </p>
          </div>
        </div>

        <div className="space-y-10 pb-24">
          {/* Hero Carousel - Properly aligned */}
          {heroSlides.length > 0 && (
            <div className="w-full">
              <HeroCarousel
                slides={heroSlides}
                onWatchNow={handleWatchNow}
                onOpenDetails={handleOpenDetails}
                slideTimings={[20000, 20000, 20000, 20000, 20000, 20000, 20000, 20000, 20000, 20000]}
              />
            </div>
          )}

          {/* Content Sections */}
          <div className="max-w-full mx-auto px-2 lg:px-3 space-y-8">
            {/* Popular Christmas Movies */}
            {!popularReady ? (
              <RowSkeleton title="Films de Noël populaires" />
            ) : popularChristmas.length > 0 ? (
              <ScrollRow title="Films de Noël populaires" festive={true} accentColor="primary">
                {popularChristmas.slice(0, 20).map((item) => (
                  <MovieCard
                    key={item.id}
                    item={item}
                    variant="poster"
                    appleFrame
                    onPlay={handleWatchNow}
                    onOpenDetails={handleOpenDetails}
                  />
                ))}
              </ScrollRow>
            ) : null}

            {/* Christmas Comedies */}
            {!comediesReady ? (
              <RowSkeleton title="Comédies de Noël" />
            ) : christmasComedies.length > 0 ? (
              <ScrollRow title="Comédies de Noël" festive={true} accentColor="primary">
                {christmasComedies.slice(0, 20).map((item) => (
                  <MovieCard
                    key={item.id}
                    item={item}
                    variant="poster"
                    appleFrame
                    onPlay={handleWatchNow}
                    onOpenDetails={handleOpenDetails}
                  />
                ))}
              </ScrollRow>
            ) : null}

            {/* Christmas Classics */}
            {!classicsReady ? (
              <RowSkeleton title="Classiques de Noël" />
            ) : christmasClassics.length > 0 ? (
              <ScrollRow title="Classiques de Noël" festive={true} accentColor="primary">
                {christmasClassics.slice(0, 20).map((item) => (
                  <MovieCard
                    key={item.id}
                    item={item}
                    variant="poster"
                    appleFrame
                    onPlay={handleWatchNow}
                    onOpenDetails={handleOpenDetails}
                  />
                ))}
              </ScrollRow>
            ) : null}

            {/* Christmas Series */}
            {!seriesReady ? (
              <RowSkeleton title="Séries de Noël" />
            ) : christmasSeries.length > 0 ? (
              <ScrollRow title="Séries de Noël" festive={true} accentColor="secondary">
                {christmasSeries.slice(0, 20).map((item) => (
                  <MovieCard
                    key={item.id}
                    item={item}
                    variant="poster"
                    appleFrame
                    onPlay={handleWatchNow}
                    onOpenDetails={handleOpenDetails}
                  />
                ))}
              </ScrollRow>
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}
