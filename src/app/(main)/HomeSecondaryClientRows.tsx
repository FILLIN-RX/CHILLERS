"use client";

import React, { useMemo, useState, useEffect, useRef, useCallback } from "react";
import { Snowflake, Sparkle } from "@phosphor-icons/react";
import ChillersCardWrapper from "@/components/web-components/chillers-card-wrapper";
import ScrollRow from "@/components/ScrollRow";
import HilltopAd from "@/components/HilltopAd";
import { useHomeActions } from "./HomeActionContext";
import type { MovieOrShow } from "@/types/media";

function LazyRow({ children, title }: { children: React.ReactNode; title: string }) {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isVisible) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setIsVisible(true);
        }
      },
      { rootMargin: "120px" }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [isVisible]);

  return (
    <div ref={ref} className="min-h-[300px] [content-visibility:auto] [contain-intrinsic-size:auto_300px]">
      {isVisible ? (
        children
      ) : (
        <div className="space-y-3 py-3">
          <div className="h-4 w-36 rounded bg-white/10 animate-pulse" />
          <div className="flex gap-4 overflow-hidden">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-[250px] w-[165px] shrink-0 rounded-2xl bg-zinc-900/60" />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export interface HomeSecondaryClientRowsProps {
  africanMovies: MovieOrShow[];
  africanSeries: MovieOrShow[];
  topRatedMovies: MovieOrShow[];
  topRatedTV: MovieOrShow[];
  actionMovies: MovieOrShow[];
  comedyMovies: MovieOrShow[];
  actionSeries: MovieOrShow[];
  animationSeries: MovieOrShow[];
  boxOffice: MovieOrShow[];
  newAnime: MovieOrShow[];
  martialArts: MovieOrShow[];
  tvForYou: MovieOrShow[];
  saDrama: MovieOrShow[];
  madeInChina: MovieOrShow[];
  barbieMovies: MovieOrShow[];
  realityShows: MovieOrShow[];
  allTimeFavorites?: MovieOrShow[];
  christmasMovies?: MovieOrShow[];
}

export default function HomeSecondaryClientRows({
  africanMovies,
  africanSeries,
  topRatedMovies,
  topRatedTV,
  actionMovies,
  comedyMovies,
  actionSeries,
  animationSeries,
  boxOffice,
  newAnime,
  martialArts,
  tvForYou,
  saDrama,
  madeInChina,
  barbieMovies,
  realityShows,
  allTimeFavorites = [],
  christmasMovies = [],
}: HomeSecondaryClientRowsProps) {
  const { onWatchNow, onOpenDetails } = useHomeActions();

  // Helper: Calculate audio badge from item
  const getAudioBadge = useCallback((item: MovieOrShow): 'VF' | 'VOSTFR' | undefined => {
    if (item.langueAudio && item.langueAudio !== "UNKNOWN") {
      const isFr = item.langueAudio === "VF" || item.langueAudio === "VFF" || item.langueAudio === "VFQ";
      return isFr ? "VF" : item.langueAudio as 'VOSTFR';
    }
    const title = (item.title || "").toUpperCase();
    if (/\b(VOSTFR|VOST)\b/.test(title)) return "VOSTFR";
    if (/\b(VF|VFF|VFQ|FRENCH|TRUEFRENCH)\b/.test(title)) return "VF";
    return undefined;
  }, []);

  // Helper: Calculate type badge from item
  const getTypeBadge = useCallback((item: MovieOrShow): 'FILM' | 'SÉRIE' | 'ANIME' | undefined => {
    if (item.type === "series") return "SÉRIE";
    if (item.type === "anime") return "ANIME";
    if (item.type === "movie") return "FILM";
    return undefined;
  }, []);

  const secondaryRows = useMemo(() => {
    const rows: Array<{
      title: string;
      items: MovieOrShow[];
      accent: "primary" | "secondary";
      variant?: "poster";
    }> = [];
    const seen = new Set<string>();
    const seenRowSignatures = new Set<string>();

    const push = (
      title: string,
      items: MovieOrShow[] = [],
      accent: "primary" | "secondary",
      variant?: "poster"
    ) => {
      if (!Array.isArray(items) || items.length === 0) return;

      const internalMap = new Map<string, MovieOrShow>();
      for (const it of items) {
        if (it && it.id && it.posterUrl && !internalMap.has(String(it.id))) {
          internalMap.set(String(it.id), it);
        }
      }
      const uniqueItems = Array.from(internalMap.values());
      if (uniqueItems.length < 3) return;

      const isCustomCategory = [
        "Spécial Noël",
        "Box office",
        "New Anime",
        "Martial art",
        "TV for you",
        "SA Drama",
        "Made in China",
        "Séries d'Animation",
        "Séries Action & Aventure",
        "Comédies à voir",
        "Films d'Action",
        "Barbie World",
        "Reality Show",
        "All time favorite",
      ].includes(title);

      const filtered = isCustomCategory ? uniqueItems : uniqueItems.filter((it) => !seen.has(String(it.id)));
      const fresh = filtered.slice(0, 8);
      if (fresh.length < 3) return;

      const signature = fresh.map((it) => it.id).slice(0, 5).sort().join(":");
      if (seenRowSignatures.has(signature)) return;
      seenRowSignatures.add(signature);

      fresh.forEach((it) => seen.add(String(it.id)));
      rows.push({ title, items: fresh, accent, variant });
    };

    push("Spécial Noël", christmasMovies, "primary", "poster");
    push("TV for you", tvForYou, "primary", "poster");

    const favoritesList = allTimeFavorites && allTimeFavorites.length > 0
      ? allTimeFavorites
      : [...topRatedTV, ...topRatedMovies];
    push("All time favorite", favoritesList, "secondary", "poster");

    push("Box office", boxOffice, "primary", "poster");
    push("New Anime", newAnime, "secondary", "poster");
    push("Martial art", martialArts, "primary", "poster");
    push("Reality Show", realityShows, "primary", "poster");
    push("Barbie World", barbieMovies, "secondary", "poster");

    push("Films d'Action", actionMovies, "primary", "poster");
    push("Comédies à voir", comedyMovies, "secondary", "poster");
    push("Séries Action & Aventure", actionSeries, "secondary", "poster");
    push("Films Africains", africanMovies, "secondary", "poster");
    push("Séries Africaines", africanSeries, "secondary", "poster");
    push("SA Drama", saDrama, "secondary", "poster");
    push("Made in China", madeInChina, "primary", "poster");
    push("Séries d'Animation", animationSeries, "primary", "poster");

    return rows;
  }, [
    africanMovies,
    africanSeries,
    topRatedMovies,
    topRatedTV,
    actionMovies,
    comedyMovies,
    actionSeries,
    animationSeries,
    boxOffice,
    newAnime,
    martialArts,
    tvForYou,
    saDrama,
    madeInChina,
    barbieMovies,
    realityShows,
    allTimeFavorites,
    christmasMovies,
  ]);

  const handleChristmasSurprise = useCallback(
    (items: MovieOrShow[]) => {
      if (items.length === 0) return;
      const topRated = items.filter((m) => (m.rating ?? 0) >= 6);
      const pool = topRated.length > 0 ? topRated : items;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (pick) onOpenDetails(pick);
    },
    [onOpenDetails],
  );

  return (
    <div className="space-y-8">
      {secondaryRows.map((row, index) => {
        const isFestive = row.title === "Spécial Noël";
        return (
          <React.Fragment key={row.title}>
            <LazyRow title={row.title}>
              <ScrollRow
                title={row.title}
                accentColor={row.accent}
                festive={isFestive}
                titleIcon={
                  isFestive ? (
                    <Snowflake className="h-4 w-4 text-sky-300 shrink-0" weight="duotone" />
                  ) : undefined
                }
                headerAction={
                  isFestive ? (
                    <button
                      type="button"
                      onClick={() => handleChristmasSurprise(row.items)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-gradient-to-r from-red-500/20 via-amber-500/20 to-emerald-500/20 px-3 py-1 text-[11px] font-semibold text-amber-100 hover:border-amber-300/65 hover:from-red-500/30 hover:to-emerald-500/30 active:scale-95 transition-all cursor-pointer"
                    >
                      <Sparkle className="h-3.5 w-3.5 text-amber-300" weight="fill" />
                      <span className="hidden sm:inline">Idée film de Noël ce soir</span>
                      <span className="sm:hidden">Film surprise</span>
                    </button>
                  ) : undefined
                }
              >
                {row.items.map((item) => {
                  const badge = isFestive ? undefined : getAudioBadge(item);
                  const type = getTypeBadge(item);
                  const detailsUrl = item.type === "series" || item.type === "anime" ? `/tv/${item.id}` : `/media/${item.id}`;
                  const customBadge = isFestive ? "Noël" : badge;
                  
                  return (
                    <ChillersCardWrapper
                      key={item.id}
                      movieId={item.id}
                      title={item.title}
                      posterUrl={item.posterUrl}
                      backdropUrl={item.backdropUrl}
                      rating={item.rating}
                      year={item.year}
                      type={type}
                      badge={customBadge}
                      variant="poster"
                      detailsUrl={detailsUrl}
                      festive={isFestive}
                      onPlay={(detail) => onWatchNow(item)}
                      onDetails={(detail) => onOpenDetails(item)}
                    />
                  );
                })}
              </ScrollRow>
            </LazyRow>
            {(index + 1) % 5 === 0 && index < 15 && (
              <HilltopAd
                zone={index === 4 ? "primary" : index === 9 ? "secondary" : "tertiary"}
                className="mx-auto flex w-full max-w-5xl items-center justify-center overflow-hidden rounded-xl bg-white/[0.02]"
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}
