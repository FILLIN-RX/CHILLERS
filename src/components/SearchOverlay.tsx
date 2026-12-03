"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import type { MovieOrShow } from "@/types/media";
import { useTrendingMovies } from "@/hooks/useTrendingMovies";
import { useMovieGenres } from "@/hooks/useMovieGenres";
import { useSearchSuggestions } from "@/hooks/useSearchSuggestions";
import { useChristmasMovies } from "@/hooks/useChristmasMovies";
import { X, MagnifyingGlass, ArrowLeft, FilmSlate, Flame, SquaresFour, Snowflake } from "@phosphor-icons/react";
import { useLanguage } from "@/i18n/LanguageContext";
import { useAuthStore } from "@/stores/useAuthStore";
import { acquireModalScrollLock, releaseModalScrollLock } from "@/lib/modalScrollLock";
import ChillersCardWrapper from "./web-components/chillers-card-wrapper";
import UserAvatar from "./UserAvatar";
import { searchTMDBForRequest, getChristmasMovies } from "@/services/media";

// La modale de demande n'est utile qu'en cas de recherche approfondie :
// on la sort du chunk initial pour ne pas ralentir l'ouverture de la recherche.
const RequestModal = dynamic(() => import("@/features/requests/RequestModal"), {
  ssr: false,
});

const SESSION_KEY = "chillers_search_query";

interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenDetails: (item: MovieOrShow) => void;
}

export default function SearchOverlay({ isOpen, onClose }: SearchOverlayProps) {
  const router = useRouter();
  const { translate: _ } = useLanguage();
  const user = useAuthStore((s) => s.user);
  const inputRef = useRef<HTMLInputElement>(null);

  const [initialized, setInitialized] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const [deepSearchState, setDeepSearchState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [deepSearchResults, setDeepSearchResults] = useState<MovieOrShow[]>([]);
  const [requestCandidate, setRequestCandidate] = useState<MovieOrShow | null>(null);
  // Suggestions (tendances + genres) chargées après le premier rendu : la barre
  // de recherche et la saisie passent avant le contenu secondaire.
  const [contentReady, setContentReady] = useState(false);
  const [showAllChristmas, setShowAllChristmas] = useState(false);
  const [allChristmasMovies, setAllChristmasMovies] = useState<MovieOrShow[]>([]);
  const [christmasPage, setChristmasPage] = useState(1);
  const [loadingMoreChristmas, setLoadingMoreChristmas] = useState(false);
  const search = useSearchSuggestions("");
  const trendingQuery = useTrendingMovies({ enabled: isOpen && contentReady });
  const genresQuery = useMovieGenres({ enabled: isOpen && contentReady });
  const christmasQuery = useChristmasMovies({ enabled: isOpen && contentReady });

  useEffect(() => {
    if (!isOpen) return;
    const t = setTimeout(() => setContentReady(true), 250);
    return () => clearTimeout(t);
  }, [isOpen]);

  // Restore query from sessionStorage on first open
  useEffect(() => {
    if (!isOpen || initialized) return;
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (saved) search.setQuery(saved);
    setInitialized(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Persist query to sessionStorage
  useEffect(() => {
    if (!isOpen) return;
    if (search.query.trim()) sessionStorage.setItem(SESSION_KEY, search.query);
    else sessionStorage.removeItem(SESSION_KEY);
  }, [search.query, isOpen]);

  useEffect(() => {
    setDeepSearchState("idle");
    setDeepSearchResults([]);
    setRequestCandidate(null);
  }, [search.query]);

  useEffect(() => {
    if (!isOpen) return;
    acquireModalScrollLock();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    // Focus the input immediately when the overlay opens
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
    return () => {
      releaseModalScrollLock();
      window.removeEventListener("keydown", handleKey);
      clearTimeout(timer);
    };
  }, [isOpen, onClose]);

  const goToDetail = (item: MovieOrShow) => {
    if (item.type === "series" || item.type === "anime") {
      router.push(`/tv/${item.id}`);
    } else {
      router.push(`/media/${item.id}`);
    }
  };

  const dedup = (items: MovieOrShow[]) => {
    const seen = new Set<string>();
    return items.filter((m) => (seen.has(m.id) ? false : (seen.add(m.id), true)));
  };

  const trendingMovies = useMemo(() => dedup(trendingQuery.data ?? []), [trendingQuery.data]);
  const genres = genresQuery.data ?? [];
  const results = useMemo(() => dedup(search.results), [search.results]);
  const christmasMovies = useMemo(() => dedup(christmasQuery.data ?? []), [christmasQuery.data]);

  const deepenSearch = async () => {
    const query = search.query.trim();
    if (!query || deepSearchState === "loading") return;
    setDeepSearchState("loading");
    setDeepSearchResults([]);
    try {
      setDeepSearchResults(await searchTMDBForRequest(query));
      setDeepSearchState("done");
    } catch {
      setDeepSearchState("error");
    }
  };

  const loadAllChristmasMovies = async () => {
    setShowAllChristmas(true);
    setLoadingMoreChristmas(true);
    try {
      // Load first 3 pages at once for a good initial set
      const [page1, page2, page3] = await Promise.all([
        getChristmasMovies(1),
        getChristmasMovies(2),
        getChristmasMovies(3),
      ]);
      setAllChristmasMovies([...page1, ...page2, ...page3]);
      setChristmasPage(3);
    } catch (error) {
      console.error("Failed to load Christmas movies:", error);
    } finally {
      setLoadingMoreChristmas(false);
    }
  };

  const loadMoreChristmasMovies = async () => {
    if (loadingMoreChristmas) return;
    setLoadingMoreChristmas(true);
    try {
      const nextPage = christmasPage + 1;
      const moreMovies = await getChristmasMovies(nextPage);
      setAllChristmasMovies((prev) => [...prev, ...moreMovies]);
      setChristmasPage(nextPage);
    } catch (error) {
      console.error("Failed to load more Christmas movies:", error);
    } finally {
      setLoadingMoreChristmas(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-[#1F1F1F] text-white animate-fade-in h-dvh overflow-hidden">
      <RequestModal
        key={`${requestCandidate?.id ?? search.query.trim()}-${requestOpen ? "open" : "closed"}`}
        isOpen={requestOpen}
        onClose={() => { setRequestOpen(false); setRequestCandidate(null); }}
        initialTitle={requestCandidate?.title ?? search.query.trim()}
        initialType={requestCandidate?.type === "series" || requestCandidate?.type === "anime" ? "series" : "movie"}
        tmdbId={requestCandidate ? Number(requestCandidate.id) : undefined}
        posterUrl={requestCandidate?.posterUrl}
        year={requestCandidate?.year}
        tmdbVerified={Boolean(requestCandidate)}
      />
      {/* ── Barre de recherche (verre Apple TV) ───────────────────── */}
      <div className="shrink-0 z-10 border-b border-white/10 bg-[#1F1F1F]/80 backdrop-blur-2xl">
        <div className="mx-auto max-w-8xl h-16 sm:h-20 px-4 sm:px-8 lg:px-16 xl:px-20 flex items-center gap-2.5 sm:gap-4">
          {/* Gauche : retour mobile / logo desktop */}
          <div className="flex-none sm:flex-1 flex items-center gap-2 min-w-0">
            <button
              onClick={onClose}
              aria-label="Fermer la recherche"
              className="sm:hidden flex shrink-0 items-center justify-center w-10 h-10 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white/80 hover:text-white hover:bg-white/20 active:scale-95 transition-all cursor-pointer"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>

            <Link href="/" onClick={onClose} className="hidden sm:flex items-center focus:outline-none shrink-0 group">
              <Image
                src="/favicon-32x32.png"
                alt="CHILLERS"
                width={28}
                height={28}
                sizes="28px"
                className="h-7 w-auto object-contain transition-transform duration-300 group-hover:scale-105"
                priority
              />
              <span className="text-lg font-black tracking-tight text-white font-sans -ml-1.5">
                HILL<span className="text-white">ERS</span>
              </span>
            </Link>
          </div>

          {/* Centre : champ de recherche en pastille de verre */}
          <div className="flex-1 sm:flex-none w-auto sm:w-full max-w-2xl min-w-0">
            <div
              onClick={() => inputRef.current?.focus()}
              className="relative w-full bg-white/10 backdrop-blur-md border border-white/15 focus-within:border-white/40 focus-within:bg-white/15 rounded-2xl px-4 py-2.5 sm:py-3 flex items-center gap-3 transition-all cursor-text"
            >
              <MagnifyingGlass className="h-5 w-5 text-white/50 shrink-0" />

              <input
                ref={inputRef}
                type="text"
                inputMode="search"
                enterKeyHint="search"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                value={search.query}
                onChange={(e) => search.setQuery(e.target.value)}
                placeholder="Rechercher un film, une série..."
                style={{ outline: "none", boxShadow: "none" }}
                className="no-focus-outline w-full bg-transparent border-0 text-[16px] sm:text-base font-medium text-white placeholder-white/40 focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 !outline-none p-0"
              />

              {search.query && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    search.setQuery("");
                    inputRef.current?.focus();
                  }}
                  className="p-1.5 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-all cursor-pointer shrink-0"
                  aria-label="Effacer le texte"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Droite : avatar / ESC */}
          <div className="hidden sm:flex flex-1 items-center justify-end gap-2 min-w-0">
            <button
              onClick={onClose}
              className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs text-zinc-300 hover:text-white transition-all cursor-pointer font-medium"
              title="Fermer (Échap)"
            >
              <span className="text-[10px] text-white/40 font-mono">ESC</span>
              <X className="h-3.5 w-3.5" />
            </button>

            {user && (
              <div className="cursor-pointer" onClick={() => { router.push("/profile"); }}>
                <UserAvatar user={user} size="sm" showBadge={false} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Corps (Tendances / Genres / Résultats) ────────────────── */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 lg:px-16 xl:px-20 py-5 sm:py-8 pb-28 sm:pb-14 overscroll-contain">
        {showAllChristmas ? (
          /* Vue : Tous les films de Noël */
          <div className="max-w-8xl mx-auto space-y-5">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowAllChristmas(false)}
                className="flex items-center justify-center w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-all cursor-pointer"
                aria-label="Retour"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <h2 className="text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
                <Snowflake className="h-6 w-6 text-red-500" />
                <span>Films de Noël</span>
              </h2>
            </div>

            <p className="text-sm text-white/50 font-medium">
              <span className="text-white font-bold">{allChristmasMovies.length}</span> films disponibles
            </p>

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-8 gap-4 sm:gap-5 lg:gap-6">
              {allChristmasMovies.map((m) => {
                const badge = m.langueAudio && m.langueAudio !== "UNKNOWN"
                  ? (m.isFrenchAudio ? "VF" : m.langueAudio as 'VF' | 'VOSTFR')
                  : undefined;
                const type = m.type === "series" ? "SÉRIE" : m.type === "anime" ? "ANIME" : "FILM";
                const detailsUrl = m.type === "series" || m.type === "anime" ? `/tv/${m.id}` : `/media/${m.id}`;
                
                return (
                  <ChillersCardWrapper
                    key={m.id}
                    movieId={m.id}
                    title={m.title}
                    posterUrl={m.posterUrl}
                    backdropUrl={m.backdropUrl}
                    rating={m.rating}
                    year={m.year}
                    type={type}
                    badge={badge}
                    variant="grid-poster"
                    detailsUrl={detailsUrl}
                    onPlay={(detail) => {
                      const typeParam = m.type === "series" || m.type === "anime" ? "tv" : "movie";
                      router.push(`/watch/${m.id}?type=${typeParam}`);
                    }}
                    onDetails={(detail) => goToDetail(m)}
                  />
                );
              })}
            </div>

            {/* Bouton Charger plus */}
            <div className="flex justify-center pt-6">
              <button
                onClick={loadMoreChristmasMovies}
                disabled={loadingMoreChristmas}
                className="flex items-center gap-2 px-6 py-3 rounded-full bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 hover:border-red-500/50 text-sm font-semibold text-red-100 hover:text-white transition-all cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loadingMoreChristmas ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    <span>Chargement...</span>
                  </>
                ) : (
                  <>
                    <span>Charger plus</span>
                    <Snowflake className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        ) : search.query.trim() === "" ? (
          <div className="max-w-8xl mx-auto space-y-10 sm:space-y-12">
            {/* Suggestions : cartes de films qui remplissent l'espace */}
            {trendingMovies.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                  <Flame className="h-5 w-5 text-brand-primary" />
                  <span>Suggestions</span>
                </h3>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-8 gap-4 sm:gap-5 lg:gap-6">
                  {trendingMovies.slice(0, 12).map((m) => {
                    const badge = m.langueAudio && m.langueAudio !== "UNKNOWN"
                      ? (m.isFrenchAudio ? "VF" : m.langueAudio as 'VF' | 'VOSTFR')
                      : undefined;
                    const type = m.type === "series" ? "SÉRIE" : m.type === "anime" ? "ANIME" : "FILM";
                    const detailsUrl = m.type === "series" || m.type === "anime" ? `/tv/${m.id}` : `/media/${m.id}`;
                    
                    return (
                      <ChillersCardWrapper
                        key={m.id}
                        movieId={m.id}
                        title={m.title}
                        posterUrl={m.posterUrl}
                        backdropUrl={m.backdropUrl}
                        rating={m.rating}
                        year={m.year}
                        type={type}
                        badge={badge}
                        variant="grid-poster"
                        detailsUrl={detailsUrl}
                        onPlay={(detail) => {
                          const typeParam = m.type === "series" || m.type === "anime" ? "tv" : "movie";
                          router.push(`/watch/${m.id}?type=${typeParam}`);
                        }}
                        onDetails={(detail) => goToDetail(m)}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {/* 2. Films de Noël */}
            {christmasMovies.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                    <Snowflake className="h-5 w-5 text-red-500" />
                    <span>Films de Noël</span>
                  </h3>
                  <button
                    onClick={loadAllChristmasMovies}
                    className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 hover:border-red-500/50 text-xs sm:text-sm font-semibold text-red-100 hover:text-white transition-all cursor-pointer active:scale-95"
                  >
                    <span>Voir tout</span>
                    <Snowflake className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-8 gap-4 sm:gap-5 lg:gap-6">
                  {christmasMovies.slice(0, 8).map((m) => {
                    const badge = m.langueAudio && m.langueAudio !== "UNKNOWN"
                      ? (m.isFrenchAudio ? "VF" : m.langueAudio as 'VF' | 'VOSTFR')
                      : undefined;
                    const type = m.type === "series" ? "SÉRIE" : m.type === "anime" ? "ANIME" : "FILM";
                    const detailsUrl = m.type === "series" || m.type === "anime" ? `/tv/${m.id}` : `/media/${m.id}`;
                    
                    return (
                      <ChillersCardWrapper
                        key={m.id}
                        movieId={m.id}
                        title={m.title}
                        posterUrl={m.posterUrl}
                        backdropUrl={m.backdropUrl}
                        rating={m.rating}
                        year={m.year}
                        type={type}
                        badge={badge}
                        variant="grid-poster"
                        detailsUrl={detailsUrl}
                        onPlay={(detail) => {
                          const typeParam = m.type === "series" || m.type === "anime" ? "tv" : "movie";
                          router.push(`/watch/${m.id}?type=${typeParam}`);
                        }}
                        onDetails={(detail) => goToDetail(m)}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {/* 3. Genres */}
            {genres.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                  <SquaresFour className="h-5 w-5 text-white/70" />
                  <span>Explorer par genre</span>
                </h3>
                <div className="flex flex-wrap gap-2.5 sm:gap-3">
                  {genres.slice(0, 18).map((g) => (
                    <button
                      key={g.id}
                      onClick={() => search.setQuery(g.name)}
                      className="rounded-full bg-white/10 backdrop-blur-md border border-white/15 hover:bg-white/20 hover:border-white/30 px-4 sm:px-5 py-2 sm:py-2.5 text-sm font-medium text-white/90 hover:text-white transition-all cursor-pointer active:scale-95"
                    >
                      {g.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : search.isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <div className="h-8 w-8 border-3 border-white/15 border-t-white rounded-full animate-spin" />
            <p className="text-xs text-white/50 font-medium">Recherche en cours…</p>
          </div>
        ) : results.length > 0 ? (
          <div className="max-w-8xl mx-auto space-y-5">
            <p className="text-sm text-white/50 font-medium">
              <span className="text-white font-bold">{results.length}</span> résultats pour &quot;
              <span className="text-white font-semibold">{search.query}</span>&quot;
            </p>
            {/* Grille de cartes Apple (même habillage que l'accueil) */}
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-8 gap-4 sm:gap-5 lg:gap-6">
              {results.map((item) => {
                const badge = item.langueAudio && item.langueAudio !== "UNKNOWN"
                  ? (item.isFrenchAudio ? "VF" : item.langueAudio as 'VF' | 'VOSTFR')
                  : undefined;
                const type = item.type === "series" ? "SÉRIE" : item.type === "anime" ? "ANIME" : "FILM";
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
                    variant="grid-poster"
                    detailsUrl={detailsUrl}
                    onPlay={(detail) => {
                      const typeParam = item.type === "series" || item.type === "anime" ? "tv" : "movie";
                      router.push(`/watch/${item.id}?type=${typeParam}`);
                    }}
                    onDetails={(detail) => goToDetail(item)}
                  />
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-24 text-center space-y-3">
            <FilmSlate className="h-12 w-12 text-white/20" />
            <h3 className="text-base sm:text-lg font-bold text-white">Ce titre n&apos;est pas disponible pour le moment</h3>
            <p className="text-xs text-white/40 max-w-sm">
              Nous ne l&apos;avons pas trouvé chez nos sources. Vous pouvez approfondir la recherche pour vérifier son titre sur TMDB.
            </p>
            <button
              type="button"
              onClick={deepenSearch}
              disabled={deepSearchState === "loading"}
              className="mt-3 inline-flex items-center gap-2 rounded-full bg-brand-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
            >
              {deepSearchState === "loading" ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" /> : <MagnifyingGlass className="h-4 w-4" />}
              {deepSearchState === "loading" ? "Vérification sur TMDB…" : "Approfondir la recherche"}
            </button>
            {deepSearchState === "error" && <p className="text-xs text-red-300">La vérification TMDB a échoué. Réessayez dans un instant.</p>}
            {deepSearchState === "done" && deepSearchResults.length === 0 && (
              <p className="max-w-sm text-xs text-white/50">TMDB n&apos;a pas trouvé de titre correspondant. Vérifiez l&apos;orthographe ou essayez le titre original.</p>
            )}
            {deepSearchResults.length > 0 && (
              <div className="mt-3 w-full max-w-5xl space-y-3 text-left">
                <p className="text-center text-xs text-white/50">Titres trouvés sur TMDB — choisis le bon pour lancer une recherche chez nos sources :</p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {deepSearchResults.map((candidate) => (
                    <button
                      key={`${candidate.type}-${candidate.id}`}
                      type="button"
                      onClick={() => { setRequestCandidate(candidate); setRequestOpen(true); }}
                      className="group overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] text-left transition hover:-translate-y-0.5 hover:border-brand-primary/70 hover:bg-white/[0.08]"
                    >
                      <span className="relative block aspect-[2/3] overflow-hidden bg-zinc-900">
                        {candidate.posterUrl ? (
                          <Image
                            src={candidate.posterUrl}
                            alt={`Affiche de ${candidate.title}`}
                            fill
                            sizes="(max-width: 640px) 45vw, (max-width: 1024px) 28vw, 220px"
                            className="object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                          />
                        ) : (
                          <span className="flex h-full items-center justify-center text-white/25"><FilmSlate className="h-8 w-8" /></span>
                        )}
                        <span className="absolute left-2 top-2 rounded-full bg-black/75 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur">
                          À rechercher
                        </span>
                      </span>
                      <span className="block p-3">
                        <span className="block line-clamp-2 min-h-10 text-sm font-semibold text-white">{candidate.title}</span>
                        <span className="mt-1 block text-xs text-white/45">{candidate.type === "series" || candidate.type === "anime" ? "Série" : "Film"}{candidate.year ? ` · ${candidate.year}` : ""}</span>
                        <span className="mt-2 block text-xs font-semibold text-brand-primary">Lancer la recherche</span>
                      </span>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => inputRef.current?.focus()}
                  className="mx-auto block rounded-full border border-white/15 px-4 py-2 text-xs font-medium text-white/70 transition hover:border-white/30 hover:text-white"
                >
                  Aucun de ces titres ? Modifier ma recherche
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
