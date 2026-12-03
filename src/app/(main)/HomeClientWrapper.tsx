"use client";

import React, { useState, useEffect, useMemo, useCallback, useRef, startTransition } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { useQueryClient } from "@tanstack/react-query";
import HeroCarousel from "@/components/HeroCarousel";
import MovieCardSkeleton from "@/components/MovieCardSkeleton";
import ChillersContinueCardWrapper from "@/components/web-components/chillers-continue-card-wrapper";
import ScrollRow from "@/components/ScrollRow";
import SpotlightGrid from "@/components/SpotlightGrid";
import MostViewedMovie from "@/components/MostViewedMovie";
import Top10Row from "@/components/Top10Row";
import SportsMatchesRow from "@/components/SportsMatchesRow";
import ChillersCardWrapper from "@/components/web-components/chillers-card-wrapper";
import { preloadOnIdle } from "@/lib/web-components-loader";
import { useLanguage } from "@/i18n/LanguageContext";
import type { MovieOrShow } from "@/types/media";
import { useAuthStore } from "@/stores/useAuthStore";
import { HomeActionProvider } from "./HomeActionContext";

const UpgradeModal = dynamic(() => import("@/components/UpgradeModal"), { ssr: false });

function RowSkeleton({ title, accent = "primary" }: { title: string; accent?: "primary" | "secondary" }) {
  return (
    <div className="space-y-3" aria-busy="true">
      <div className="flex items-center justify-between pr-1">
        <h2 className="text-base sm:text-lg font-bold text-white tracking-tight flex items-center gap-2">
          <span className={`h-3 w-1 ${accent === "secondary" ? "bg-brand-secondary" : "bg-brand-primary"} rounded-full`} />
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

function MostViewedSkeleton() {
  return (
    <div className="w-full" aria-busy="true">
      <div className="relative w-full overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[#0a192f] via-[#0d223f] to-[#071324] flex flex-col sm:flex-row items-center sm:items-stretch">
        <div className="relative flex-none w-36 xs:w-44 sm:w-52 md:w-60 aspect-[2/3] overflow-hidden bg-zinc-900 shrink-0">
          <div className="absolute inset-0 skeleton-loading" aria-hidden="true" />
        </div>
        <div className="flex-1 p-5 sm:p-7 md:p-9 flex flex-col justify-center space-y-3.5 sm:space-y-4 w-full">
          <div className="h-6 w-28 rounded-full bg-blue-500/20 animate-pulse" />
          <div className="h-7 sm:h-9 w-3/4 max-w-md rounded-lg bg-zinc-700/60 animate-pulse" />
          <div className="h-4 w-44 rounded bg-zinc-700/40 animate-pulse" />
          <div className="space-y-2 max-w-xl">
            <div className="h-3.5 w-full rounded bg-zinc-700/30 animate-pulse" />
            <div className="h-3.5 w-4/5 rounded bg-zinc-700/30 animate-pulse" />
          </div>
          <div className="flex items-center gap-3 pt-2">
            <div className="h-10 w-32 rounded-xl bg-brand-primary/40 animate-pulse" />
            <div className="h-10 w-28 rounded-xl bg-white/10 animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}

function SpotlightGridSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4" aria-busy="true">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-white/5 bg-zinc-950/80 w-full flex flex-row items-stretch p-3 sm:p-4 gap-3 sm:gap-4"
        >
          <div className="relative flex-none w-24 xs:w-28 sm:w-32 md:w-36 aspect-[2/3] rounded-xl sm:rounded-2xl overflow-hidden bg-zinc-900 shrink-0">
            <div className="absolute inset-0 skeleton-loading" aria-hidden="true" />
          </div>
          <div className="flex-1 flex flex-col justify-between py-1 min-w-0 space-y-2">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="h-4 w-12 rounded bg-zinc-800 animate-pulse" />
                <div className="h-4 w-10 rounded bg-zinc-800 animate-pulse" />
              </div>
              <div className="h-5 sm:h-6 w-3/4 rounded bg-zinc-700/60 animate-pulse" />
              <div className="space-y-1 pt-1">
                <div className="h-3 w-full rounded bg-zinc-800/60 animate-pulse" />
                <div className="h-3 w-4/5 rounded bg-zinc-800/40 animate-pulse" />
              </div>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <div className="h-7 w-20 rounded-lg bg-brand-primary/40 animate-pulse" />
              <div className="h-7 w-16 rounded-lg bg-white/10 animate-pulse" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// Monte son contenu seulement quand il approche du viewport, tout en affichant
// immédiatement le skeleton de structure (l'UI est rendue avant la donnée).
function LazyMount({
  children,
  fallback = null,
  minHeight = 320,
}: {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  minHeight?: number;
}) {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (visible) return;
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) setVisible(true);
      },
      { rootMargin: "250px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div
      ref={ref}
      style={{ minHeight }}
      className="[content-visibility:auto] [contain-intrinsic-size:auto_400px]"
    >
      {visible ? children : fallback}
    </div>
  );
}

export interface HomeClientWrapperProps {
  heroSlides: MovieOrShow[];
  heroSlidesPromise: Promise<MovieOrShow[]>;
  trendingMoviesPromise: Promise<MovieOrShow[]>;
  trendingTVPromise: Promise<MovieOrShow[]>;
  upcomingMoviesPromise: Promise<MovieOrShow[]>;
  popularSeries: MovieOrShow[];
  popularSeriesPromise: Promise<MovieOrShow[]>;
  animeCollection: MovieOrShow[];
  animeCollectionPromise: Promise<MovieOrShow[]>;
  christmasMoviesPromise: Promise<MovieOrShow[]>;
  children?: React.ReactNode;
}

export default function HomeClientWrapper({
  heroSlides,
  heroSlidesPromise,
  trendingMoviesPromise,
  trendingTVPromise,
  upcomingMoviesPromise,
  popularSeries,
  popularSeriesPromise,
  animeCollection,
  animeCollectionPromise,
  christmasMoviesPromise,
  children,
}: HomeClientWrapperProps) {
  const router = useRouter();
  const { translate: _ } = useLanguage();
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [continueWatching, setContinueWatching] = useState<
    { item: MovieOrShow; progress: number; remaining: string; episodeName?: string; season?: number; episode?: number }[]
  >([]);

  const cachedTrendingMovies = queryClient.getQueryData<MovieOrShow[]>(["home", "trending-movies"]);
  const cachedTrendingTV = queryClient.getQueryData<MovieOrShow[]>(["home", "trending-tv"]);
  const cachedUpcoming = queryClient.getQueryData<MovieOrShow[]>(["home", "upcoming-movies"]);
  const cachedPopularTV = queryClient.getQueryData<MovieOrShow[]>(["home", "popular-tv"]);
  const cachedAnime = queryClient.getQueryData<MovieOrShow[]>(["home", "anime"]);
  const cachedHero = queryClient.getQueryData<MovieOrShow[]>(["home", "hero-slides"]);
  const cachedChristmas = queryClient.getQueryData<MovieOrShow[]>(["home", "christmas"]);

  const [trendingAll, setTrendingAll] = useState<MovieOrShow[]>(() =>
    cachedTrendingMovies || cachedTrendingTV
      ? [...(cachedTrendingMovies ?? []), ...(cachedTrendingTV ?? [])]
      : []
  );
  const [trendingReady, setTrendingReady] = useState(() =>
    Boolean(cachedTrendingMovies?.length || cachedTrendingTV?.length)
  );
  const [newReleases, setNewReleases] = useState<MovieOrShow[]>(() => cachedUpcoming ?? []);
  const [upcomingReady, setUpcomingReady] = useState(() => Boolean(cachedUpcoming?.length));
  const [displayHeroSlides, setDisplayHeroSlides] = useState<MovieOrShow[]>(() =>
    heroSlides.length > 0 ? heroSlides : (cachedHero ?? [])
  );
  const [resolvedPopularSeries, setResolvedPopularSeries] = useState<MovieOrShow[]>(() =>
    popularSeries.length > 0 ? popularSeries : (cachedPopularTV ?? [])
  );
  const [popularSeriesReady, setPopularSeriesReady] = useState(() =>
    Boolean(popularSeries.length > 0 || cachedPopularTV?.length)
  );
  const [resolvedAnimeCollection, setResolvedAnimeCollection] = useState<MovieOrShow[]>(() =>
    animeCollection.length > 0 ? animeCollection : (cachedAnime ?? [])
  );
  const [animeReady, setAnimeReady] = useState(() =>
    Boolean(animeCollection.length > 0 || cachedAnime?.length)
  );
  const [christmasMovies, setChristmasMovies] = useState<MovieOrShow[]>(() => cachedChristmas ?? []);
  const [christmasReady, setChristmasReady] = useState(() => Boolean(cachedChristmas?.length));

  useEffect(() => {
    let cancelled = false;
    void Promise.resolve(heroSlidesPromise).then((slides) => {
      if (!cancelled && slides?.length) setDisplayHeroSlides(slides);
    }).catch((error) => {
      if (!cancelled) console.error("Failed to finish home hero slides:", error);
    });
    void Promise.resolve(popularSeriesPromise).then((series) => {
      if (cancelled) return;
      if (series?.length) setResolvedPopularSeries(series);
      setPopularSeriesReady(true);
    }).catch(() => {
      if (!cancelled) setPopularSeriesReady(true);
    });
    void Promise.resolve(animeCollectionPromise).then((anime) => {
      if (cancelled) return;
      if (anime?.length) setResolvedAnimeCollection(anime);
      setAnimeReady(true);
    }).catch(() => {
      if (!cancelled) setAnimeReady(true);
    });
    void Promise.resolve(christmasMoviesPromise).then((christmas) => {
      if (cancelled) return;
      if (christmas?.length) setChristmasMovies(christmas);
      setChristmasReady(true);
    }).catch(() => {
      if (!cancelled) setChristmasReady(true);
    });
    return () => { cancelled = true; };
  }, [heroSlidesPromise, popularSeriesPromise, animeCollectionPromise, christmasMoviesPromise]);

  // Seed le cache react-query avec les données déjà fournies par le RSC :
  // toute requête client ultérieure (useHomeData, prefetch) répondra instantanément.
  useEffect(() => {
    if (resolvedPopularSeries.length > 0) {
      queryClient.setQueryData(["home", "popular-tv"], resolvedPopularSeries);
    }
    if (resolvedAnimeCollection.length > 0) {
      queryClient.setQueryData(["home", "anime"], resolvedAnimeCollection);
    }
    if (displayHeroSlides.length > 0) {
      queryClient.setQueryData(["home", "hero-slides"], displayHeroSlides);
    }
    if (christmasMovies.length > 0) {
      queryClient.setQueryData(["home", "christmas"], christmasMovies);
    }
  }, [queryClient, resolvedPopularSeries, resolvedAnimeCollection, displayHeroSlides, christmasMovies]);

  // Resolve deferred promises on client side
  useEffect(() => {
    let cancelled = false;

    // Les rangées tendances sont critiques et leurs données sont déjà prêtes
    // côté serveur. Ne les bloque pas derrière la requête indépendante « À venir ».
    void Promise.all([
      Promise.resolve(trendingMoviesPromise),
      Promise.resolve(trendingTVPromise),
    ])
      .then(([trendingMovies, trendingTV]) => {
        if (cancelled) return;
        setTrendingAll([...trendingMovies, ...trendingTV]);
        setTrendingReady(true);
        queryClient.setQueryData(["home", "trending-movies"], trendingMovies);
        queryClient.setQueryData(["home", "trending-tv"], trendingTV);
      })
      .catch((e) => {
        if (!cancelled) {
          console.error("Failed to load trending data:", e);
          setTrendingReady(true);
        }
      });

    // Cette rangée peut arriver plus tard sans retarder les tendances visibles.
    void Promise.resolve(upcomingMoviesPromise)
      .then((upcomingMovies) => {
        if (cancelled) return;
        setNewReleases(upcomingMovies);
        setUpcomingReady(true);
        queryClient.setQueryData(["home", "upcoming-movies"], upcomingMovies);
      })
      .catch((e) => {
        if (!cancelled) {
          console.error("Failed to load upcoming movies:", e);
          setUpcomingReady(true);
        }
      });

    return () => { cancelled = true; };
  }, [trendingMoviesPromise, trendingTVPromise, upcomingMoviesPromise, queryClient]);

  // Filter strictly unreleased upcoming movies with poster for the full-width spotlight banner
  const upcomingList = useMemo(() => {
    const list = newReleases && newReleases.length > 0 ? newReleases : newReleases;
    const today = new Date().toISOString().split("T")[0];
    const unreleased = list.filter((m) => Boolean(m.posterUrl) && Boolean(m.releaseDate && m.releaseDate >= today));
    return unreleased.length > 0 ? unreleased : list.filter((m) => Boolean(m.posterUrl));
  }, [newReleases]);

  // Primary rows (Critical above-the-fold)
  const primaryRows = useMemo(() => {
    const rows: Array<{
      title: string;
      items: MovieOrShow[];
      accent: "primary" | "secondary";
      variant?: "poster";
    }> = [];
    const seen = new Set<string>();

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

      const filtered = uniqueItems.filter((it) => !seen.has(String(it.id)));
      const fresh = filtered.slice(0, 8);
      if (fresh.length < 3) return;

      fresh.forEach((it) => seen.add(String(it.id)));
      rows.push({ title, items: fresh, accent, variant });
    };

    push(_("home.trending"), trendingAll, "primary", "poster");
    push("Nouveautés", newReleases, "primary", "poster");
    push(_("home.popularSeries"), resolvedPopularSeries, "primary", "poster");
    // Filter out promotional cards (like "Propulsée par Anime Kai")
    const animeWithoutPromo = resolvedAnimeCollection.filter(item => !item.sourceProvider || item.sourceProvider === "Black");
    push(_("home.animeCollection"), animeWithoutPromo, "secondary", "poster");

    return rows;
  }, [trendingAll, newReleases, resolvedPopularSeries, resolvedAnimeCollection, _]);

  // Load Continue Watching
  useEffect(() => {
    const history: any[] = [];
    if (user && user.continueWatching) {
      user.continueWatching.forEach((cw: any) => {
        history.push({
          item: {
            id: cw.tmdbId,
            title: cw.title,
            type: cw.mediaType,
            posterUrl: cw.posterPath || '',
            backdropUrl: cw.backdropPath || '',
            description: '',
            synopsis: '',
            rating: 0,
            year: 0,
            duration: '',
            genres: [],
            cast: [],
            videoUrl: '',
          },
          progress: cw.progress ? Math.min((cw.progress / cw.duration) * 100, 100) : 0,
          remaining: cw.duration && cw.progress ? `${Math.round((cw.duration - cw.progress) / 60)}m left` : '',
          episodeName: cw.season && cw.episode ? `S${String(cw.season).padStart(2, "0")}E${String(cw.episode).padStart(2, "0")}` : undefined,
          season: cw.season,
          episode: cw.episode,
          updatedAt: new Date(cw.updatedAt).getTime(),
        });
      });
    } else {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith("chiller_progress_")) {
          try {
            const raw = localStorage.getItem(key);
            if (raw) {
              const parsed = JSON.parse(raw);
              if (parsed.title) {
                history.push({
                  item: {
                    id: parsed.id,
                    title: parsed.title,
                    type: parsed.type || 'movie',
                    posterUrl: parsed.posterUrl || '',
                    backdropUrl: parsed.backdropUrl || '',
                  },
                  progress: parsed.progress,
                  remaining: parsed.remaining,
                  episodeName: parsed.episodeName,
                  season: parsed.season,
                  episode: parsed.episode,
                  updatedAt: parsed.updatedAt || 0,
                });
              }
            }
          } catch (e) {}
        }
      }
    }
    history.sort((a, b) => b.updatedAt - a.updatedAt);
    // Déduplication stricte par ID + saison + épisode
    const seen = new Set<string>();
    const uniqueHistory = history.filter((entry) => {
      const uniqueKey = `${entry.item.id}_${entry.season || 0}_${entry.episode || 0}`;
      if (seen.has(uniqueKey)) return false;
      seen.add(uniqueKey);
      return true;
    });
    setContinueWatching(uniqueHistory);
  }, [user]);

  const handleOpenDetails = useCallback((item: MovieOrShow) => {
    router.push(item.type === "series" || item.type === "anime" ? `/tv/${item.id}` : `/media/${item.id}`);
  }, [router]);

  const handleWatchNow = useCallback((item: MovieOrShow, season?: number, episode?: number, lang?: "fr" | "vostfr") => {
    const typeParam = item.type === "series" || item.type === "anime" ? "tv" : "movie";
    const preferredLang = lang || (typeof window !== "undefined" ? (localStorage.getItem("chillers_preferred_lang") as "fr" | "vostfr") : null) || "fr";
    let url = `/watch/${item.id}?type=${typeParam}&lang=${preferredLang}`;
    if (season) url += `&season=${season}`;
    if (episode) url += `&episode=${episode}`;
    startTransition(() => {
      router.push(url);
    });
  }, [router]);

  const handleResume = useCallback((item: MovieOrShow, season?: number, episode?: number) => {
    if (!user || (user?.subscription?.features && !user.subscription.features.hasContinueWatching)) {
      setShowUpgradeModal(true);
      return;
    }
    handleWatchNow(item, season, episode);
  }, [user, handleWatchNow]);

  const actionContextValue = useMemo(() => ({
    onWatchNow: handleWatchNow,
    onOpenDetails: handleOpenDetails,
    onResume: handleResume,
  }), [handleWatchNow, handleOpenDetails, handleResume]);

  // Preload Web Components on idle
  useEffect(() => {
    preloadOnIdle();
  }, []);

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

  return (
    <HomeActionProvider value={actionContextValue}>
      <div className="flex-1 flex flex-col bg-brand-dark transition-colors duration-300">
        <main className="flex-grow transition-all duration-300">
          <div className="space-y-10 pb-24">
            
            <HeroCarousel
              slides={displayHeroSlides}
              onWatchNow={handleWatchNow}
              onOpenDetails={handleOpenDetails}
              slideTimings={[20000, 20000, 20000, 20000, 20000, 20000, 20000, 20000, 20000, 20000]}
            />

            {!christmasReady ? (
              <div className="max-w-full mx-auto px-2 lg:px-3">
                <RowSkeleton title="🎄 Films de Noël" accent="primary" />
              </div>
            ) : christmasMovies.length > 0 ? (
              <div className="max-w-full mx-auto px-2 lg:px-3">
                <ScrollRow
                  title="🎄 Films de Noël"
                  festive={true}
                  accentColor="primary"
                  seeAllHref="/christmas"
                  seeAllText="Idées ce soir 🎁"
                  christmasTheme={true}
                >
                  {christmasMovies.slice(0, 10).map((item) => {
                    const badge = getAudioBadge(item);
                    const type = getTypeBadge(item);
                    const detailsUrl = item.type === "series" || item.type === "anime" ? `/tv/${item.id}` : `/media/${item.id}`;
                    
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
                        badge={badge}
                        variant="poster"
                        detailsUrl={detailsUrl}
                        onPlay={(detail) => handleWatchNow(item)}
                        onDetails={(detail) => handleOpenDetails(item)}
                      />
                    );
                  })}
                </ScrollRow>
              </div>
            ) : null}

            {continueWatching.length > 0 && (
              <div className="max-w-full mx-auto px-2 lg:px-3">
                <ScrollRow title={_("home.continueWatching")} accentColor="secondary">
                  {continueWatching.map(({ item, progress, remaining, episodeName, season, episode }) => {
                    const detailsUrl = item.type === "series" || item.type === "anime" ? `/tv/${item.id}` : `/media/${item.id}`;
                    
                    return (
                      <ChillersContinueCardWrapper
                        key={`${item.id}-${season ?? 0}-${episode ?? 0}`}
                        itemId={item.id}
                        title={item.title}
                        backdropUrl={item.backdropUrl || item.posterUrl}
                        posterUrl={item.posterUrl}
                        progress={progress}
                        episodeName={episodeName}
                        remainingTime={remaining}
                        detailsUrl={detailsUrl}
                        onResume={() => handleResume(item, season, episode)}
                        onDetails={() => handleOpenDetails(item)}
                      />
                    );
                  })}
                </ScrollRow>
              </div>
            )}

            <div className="max-w-full mx-auto px-2 lg:px-3 space-y-8">
              <SportsMatchesRow />

              {!trendingReady ? (
                <RowSkeleton title={_("home.trending")} accent="primary" />
              ) : null}
              {!upcomingReady ? (
                <RowSkeleton title="Nouveautés" accent="primary" />
              ) : null}

              {primaryRows.slice(0, 2).map((row, rowIndex) => (
                <LazyMount
                  key={row.title}
                  minHeight={400}
                  fallback={<RowSkeleton title={row.title} accent={row.accent} />}
                >
                  <ScrollRow
                    title={row.title}
                    accentColor={row.accent}
                  >
                    {row.items.map((item) => {
                      // All rows now use Web Components
                      const badge = getAudioBadge(item);
                      const type = getTypeBadge(item);
                      const detailsUrl = item.type === "series" || item.type === "anime" ? `/tv/${item.id}` : `/media/${item.id}`;
                      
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
                          badge={badge}
                          variant="poster"
                          detailsUrl={detailsUrl}
                          onPlay={(detail) => handleWatchNow(item)}
                          onDetails={(detail) => handleOpenDetails(item)}
                        />
                      );
                    })}
                  </ScrollRow>
                </LazyMount>
              ))}

              {!upcomingReady && !trendingReady ? (
                <MostViewedSkeleton />
              ) : (upcomingList.length > 0 || trendingAll.length > 0) ? (
                <LazyMount minHeight={320} fallback={<MostViewedSkeleton />}>
                  <MostViewedMovie
                    items={upcomingList.length > 0 ? upcomingList : trendingAll}
                    onWatchNow={handleWatchNow}
                    onOpenDetails={handleOpenDetails}
                  />
                </LazyMount>
              ) : null}

              <LazyMount
                minHeight={320}
                fallback={
                  <Top10Row
                    title="Top 10 : Ce que tout le monde regarde"
                    items={[]}
                    isLoading
                  />
                }
              >
                <Top10Row
                  title="Top 10 : Ce que tout le monde regarde"
                  items={trendingAll}
                  isLoading={!trendingReady}
                />
              </LazyMount>

              {!popularSeriesReady ? (
                <RowSkeleton title={_("home.popularSeries")} accent="primary" />
              ) : null}
              {!animeReady ? (
                <RowSkeleton title={_("home.animeCollection")} accent="secondary" />
              ) : null}

              {primaryRows.slice(2).map((row) => (
                <LazyMount
                  key={row.title}
                  minHeight={400}
                  fallback={<RowSkeleton title={row.title} accent={row.accent} />}
                >
                  <ScrollRow
                    title={row.title}
                    accentColor={row.accent}
                  >
                    {row.items.map((item) => {
                      const badge = getAudioBadge(item);
                      const type = getTypeBadge(item);
                      const detailsUrl = item.type === "series" || item.type === "anime" ? `/tv/${item.id}` : `/media/${item.id}`;
                      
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
                          badge={badge}
                          variant="poster"
                          detailsUrl={detailsUrl}
                          onPlay={(detail) => handleWatchNow(item)}
                          onDetails={(detail) => handleOpenDetails(item)}
                        />
                      );
                    })}
                  </ScrollRow>
                </LazyMount>
              ))}

              {!trendingReady ? (
                <SpotlightGridSkeleton />
              ) : trendingAll.length >= 6 ? (
                <LazyMount minHeight={200} fallback={<SpotlightGridSkeleton />}>
                  <SpotlightGrid
                    items={trendingAll.slice(1, 6)}
                    onWatchNow={handleWatchNow}
                    onOpenDetails={handleOpenDetails}
                  />
                </LazyMount>
              ) : null}

              {/* Streamed Below-the-fold content */}
              {children}
            </div>
          </div>
        </main>

        <UpgradeModal 
          isOpen={showUpgradeModal} 
          onClose={() => setShowUpgradeModal(false)} 
          featureName="La reprise de lecture"
        />
      </div>
    </HomeActionProvider>
  );
}
