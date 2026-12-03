"use client";

import React, { useState, useEffect, useCallback, startTransition, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import HeroCarousel from "@/components/HeroCarousel";
import MovieCard from "@/components/MovieCard";
import MovieCardSkeleton from "@/components/MovieCardSkeleton";
import Button from "@/components/Button";
import ScrollRow from "@/components/ScrollRow";
import type { MovieOrShow } from "@/types/media";
import { Snowflake, Sparkle } from "@phosphor-icons/react";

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
  
  // Random picker state
  const [isPickingRandom, setIsPickingRandom] = useState(false);
  const [randomPickIndex, setRandomPickIndex] = useState(0);
  const [suggestedMovie, setSuggestedMovie] = useState<MovieOrShow | null>(null);
  const [showSuggestion, setShowSuggestion] = useState(false);
  const pickerIntervalRef = useRef<NodeJS.Timeout | null>(null);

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

  // Get all content for random picker
  const allContent = React.useMemo(() => {
    const all = [
      ...popularChristmas,
      ...christmasComedies,
      ...christmasClassics,
      ...christmasSeries,
    ];
    
    // Remove duplicates by id
    const uniqueMap = new Map<string | number, MovieOrShow>();
    all.forEach(movie => {
      if (movie && movie.id && !uniqueMap.has(movie.id)) {
        uniqueMap.set(movie.id, movie);
      }
    });
    
    return Array.from(uniqueMap.values());
  }, [popularChristmas, christmasComedies, christmasClassics, christmasSeries]);

  const allReady = popularReady && comediesReady && classicsReady && seriesReady;

  // Random movie picker with visual effect
  const pickRandomMovie = useCallback(() => {
    if (allContent.length === 0 || isPickingRandom) return;

    setIsPickingRandom(true);
    setShowSuggestion(false);
    let counter = 0;
    const maxIterations = 30;

    pickerIntervalRef.current = setInterval(() => {
      setRandomPickIndex(Math.floor(Math.random() * allContent.length));
      counter++;

      if (counter >= maxIterations) {
        if (pickerIntervalRef.current) {
          clearInterval(pickerIntervalRef.current);
        }
        const finalMovie = allContent[Math.floor(Math.random() * allContent.length)];
        setSuggestedMovie(finalMovie);
        setShowSuggestion(true);
        setIsPickingRandom(false);
      }
    }, 80);
  }, [allContent, isPickingRandom]);

  // Cleanup interval on unmount
  useEffect(() => {
    return () => {
      if (pickerIntervalRef.current) {
        clearInterval(pickerIntervalRef.current);
      }
    };
  }, []);

  return (
    <div className="flex-1 flex flex-col relative min-h-screen">
      {/* Fixed Christmas Background - Blends with topbar */}
      <div className="fixed inset-0 z-0 overflow-hidden">
        <Image
          src="/noel/vecteezy_christmas-greeting-card-with-fir-garland-and-ornaments-on_51890531.jpg"
          alt=""
          fill
          className="object-cover object-top"
          priority
          unoptimized
        />
        {/* Gradient overlay pour lisibilité et fusion avec le topbar */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/70 to-black/85" />
        {/* Gradient supplémentaire en haut pour fusionner avec le header */}
        <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-b from-black via-black/95 to-transparent" />
      </div>

      {/* Content wrapper avec z-index pour être au-dessus du background */}
      <main className="relative z-10 flex-grow transition-all duration-300">
        <div className="space-y-10 pb-24">
          
          {/* TOPBAR FESTIF - Films pour Noël - Propre et net */}
          <div className="relative w-full py-6 sm:py-8 bg-red-600">
            <div className="max-w-full mx-auto px-2 lg:px-3">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-white tracking-tight">
                    Films pour Noël
                  </h1>
                  <p className="text-sm sm:text-base text-white/90 mt-1">
                    Découvrez notre sélection festive de films et séries pour toute la famille
                  </p>
                </div>
                {/* Santa SVG - visible sur desktop uniquement */}
                <div className="hidden lg:block flex-shrink-0 ml-6">
                  <Image
                    src="/noel/mega-agustina-rahayu-kehgCtHzWqY-unsplash.svg"
                    alt="Santa Claus"
                    width={120}
                    height={120}
                    className="drop-shadow-2xl"
                    priority
                  />
                </div>
              </div>
            </div>
          </div>

          {/* HERO CAROUSEL - Sans décalage */}
          {heroSlides.length > 0 && (
            <HeroCarousel
              slides={heroSlides}
              onWatchNow={handleWatchNow}
              onOpenDetails={handleOpenDetails}
              slideTimings={[20000, 20000, 20000, 20000, 20000, 20000, 20000, 20000, 20000, 20000]}
            />
          )}

          {/* Bouton Choisir un film - Design system clean */}
          <div className="max-w-full mx-auto px-2 lg:px-3">
            <div className="flex justify-center">
              <Button
                onClick={pickRandomMovie}
                disabled={isPickingRandom || !allReady}
                variant="primary"
                size="lg"
                leftIcon={<Sparkle className={`h-5 w-5 ${isPickingRandom ? 'animate-spin' : ''}`} />}
                ariaLabel="Choisir un film aléatoire"
                className="christmas-button-bg"
              >
                {isPickingRandom ? "Recherche..." : "Choisir un film pour moi"}
              </Button>
            </div>
          </div>

          {/* SUGGESTION BOTTOM SHEET - Design system propre */}
          {showSuggestion && suggestedMovie && (
            <div 
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
              onClick={() => setShowSuggestion(false)}
            >
              <div 
                className="absolute bottom-0 left-0 right-0 bg-zinc-900 rounded-t-3xl shadow-2xl animate-in slide-in-from-bottom duration-300"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Handle bar */}
                <div className="flex justify-center pt-3 pb-2">
                  <div className="w-12 h-1 bg-zinc-700 rounded-full" />
                </div>

                <div className="p-6 max-h-[85vh] overflow-y-auto">
                  <div className="flex flex-col sm:flex-row gap-6">
                    {/* Poster */}
                    <div className="flex-shrink-0 w-40 mx-auto sm:mx-0">
                      <div className="relative aspect-[2/3] rounded-xl overflow-hidden shadow-xl">
                        {suggestedMovie.posterUrl && (
                          <Image
                            src={suggestedMovie.posterUrl}
                            alt={suggestedMovie.title}
                            fill
                            className="object-cover"
                          />
                        )}
                      </div>
                    </div>

                    {/* Info */}
                    <div className="flex-1 space-y-4">
                      <div>
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-primary/20 mb-3">
                          <Sparkle className="h-4 w-4 text-brand-primary" />
                          <span className="text-xs font-bold text-brand-primary uppercase">Notre suggestion</span>
                        </div>
                        <h2 className="text-xl sm:text-2xl font-black text-white mb-2">{suggestedMovie.title}</h2>
                        <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-400">
                          {suggestedMovie.year > 0 && <span>{suggestedMovie.year}</span>}
                          {suggestedMovie.duration && <span>• {suggestedMovie.duration}</span>}
                          {suggestedMovie.rating > 0 && (
                            <span className="flex items-center gap-1 text-amber-400">
                              • ★ {suggestedMovie.rating}
                            </span>
                          )}
                        </div>
                      </div>

                      {suggestedMovie.description && (
                        <p className="text-sm text-zinc-300 line-clamp-3">{suggestedMovie.description}</p>
                      )}

                      {suggestedMovie.genres && suggestedMovie.genres.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {suggestedMovie.genres.slice(0, 3).map((genre) => (
                            <span
                              key={genre}
                              className="px-3 py-1 rounded-full bg-white/5 text-xs text-zinc-300 border border-white/10"
                            >
                              {genre}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex flex-wrap gap-3 pt-2">
                        <Button
                          onClick={() => {
                            handleWatchNow(suggestedMovie);
                            setShowSuggestion(false);
                          }}
                          variant="primary"
                          size="md"
                          leftIcon={<Snowflake className="h-4 w-4 fill-current" />}
                          className="christmas-button-bg"
                        >
                          Regarder
                        </Button>
                        <Button
                          onClick={() => {
                            handleOpenDetails(suggestedMovie);
                            setShowSuggestion(false);
                          }}
                          variant="outline"
                          size="md"
                          className="christmas-button-bg"
                        >
                          Plus d'infos
                        </Button>
                        <Button
                          onClick={() => {
                            setShowSuggestion(false);
                            setTimeout(pickRandomMovie, 300);
                          }}
                          variant="outline"
                          size="md"
                          leftIcon={<Sparkle className="h-4 w-4" />}
                          className="christmas-button-bg"
                        >
                          Autre film
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* CONTENT SECTIONS - Rows comme la home */}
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
