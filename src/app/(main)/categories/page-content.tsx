"use client";

import React, { useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useInfiniteQuery } from "@tanstack/react-query";
import ChillersCardWrapper from "@/components/web-components/chillers-card-wrapper";
import MovieCardSkeleton from "@/components/MovieCardSkeleton";
import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";
import { httpJson } from "@/services/http";
import { mapTMDBToMovieOrShow, type TmdbRawItem } from "@/services/media";
import type { MovieOrShow } from "@/types/media";

type AfrolandFilm = {
  id: string;
  title: string;
  year?: number;
  description?: string;
  posterUrl?: string;
  language?: string;
  tmdbId?: number;
  matched: boolean;
  card?: TmdbRawItem;
};

type CatalogPage = { items: AfrolandFilm[]; totalPages: number };
type ApiEnvelope<T> = { success: boolean; data?: T };

function mapAfrolandFilm(film: AfrolandFilm): MovieOrShow {
  const fallbackDate = film.year ? `${film.year}-01-01` : undefined;
  const raw: TmdbRawItem = film.matched && film.card
    ? {
        ...film.card,
        id: film.tmdbId || film.card.id,
        media_type: "movie",
        title: film.title,
        overview: film.description || film.card.overview,
        posterUrl: film.posterUrl || film.card.posterUrl,
        release_date: film.card.release_date || fallbackDate,
        sourceProvider: "Black",
      }
    : {
        id: 0,
        media_type: "movie",
        title: film.title,
        overview: film.description || "",
        posterUrl: film.posterUrl,
        year: film.year,
        release_date: fallbackDate,
        sourceProvider: "Black",
      };
  const mapped = mapTMDBToMovieOrShow(raw, "movie");
  return {
    ...mapped,
    id: film.matched && film.tmdbId ? String(film.tmdbId) : `afroland-${film.id}`,
    sourceProvider: "Black",
    langueAudio: film.language || "UNKNOWN",
    isFrenchAudio: ["VF", "VFF", "VFQ"].includes(film.language || ""),
  };
}

export default function CategoriesPage() {
  const router = useRouter();

  const {
    data,
    isLoading,
    isFetchingNextPage: isLoadingMore,
    isError: hasError,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteQuery({
    queryKey: ["catalog", "afroland", "movie"] as const,
    initialPageParam: 1,
    queryFn: async ({ pageParam, signal }) => {
      const response = await httpJson<ApiEnvelope<CatalogPage>>("/catalog/list", {
        query: { provider: "afroland", type: "movie", matched: "all", page: pageParam, limit: 24 },
        signal,
        timeoutMs: 15_000,
      });
      if (!response.success || !response.data) {
        throw new Error("Catalogue AfroLand indisponible");
      }
      return {
        items: response.data.items.map(mapAfrolandFilm),
        totalPages: response.data.totalPages || 1,
      };
    },
    getNextPageParam: (lastPage, allPages) => {
      const next = allPages.length + 1;
      return next <= (lastPage.totalPages || 1) ? next : undefined;
    },
    staleTime: 5 * 60_000,
  });

  const visibleItems = useMemo(() => {
    if (!data?.pages) return [];
    const seen = new Set<string>();
    const merged: MovieOrShow[] = [];
    for (const page of data.pages) {
      for (const item of page.items) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          merged.push(item);
        }
      }
    }
    return merged;
  }, [data]);

  const hasMore = Boolean(hasNextPage);
  const loadMore = useCallback(() => {
    if (!isLoading && !isLoadingMore && hasMore) {
      void fetchNextPage();
    }
  }, [hasMore, isLoading, isLoadingMore, fetchNextPage]);
  const { sentinelRef } = useInfiniteScroll({
    onLoadMore: loadMore,
    hasMore,
    isLoading: isLoading || isLoadingMore,
    rootMargin: "600px",
  });

  const openDetails = (item: MovieOrShow) => {
    router.push(`/media/${item.id}`);
  };
  const play = (item: MovieOrShow) => {
    router.push(`/watch/${item.id}?type=movie`);
  };

  return (
    <main className="min-h-screen bg-brand-dark pb-28 pt-24 sm:pt-28 lg:pt-24">
      <div className="mb-2 px-2 py-2 sm:px-6 md:px-12 lg:px-[3%]">
        <h1 className="text-xl font-black tracking-tight text-white sm:text-2xl">Nollywood</h1>
      </div>

      <div className="px-2 pt-2 sm:px-6 md:px-12 lg:px-[3%]">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 md:gap-4 lg:grid-cols-8">
          {visibleItems.map((item) => {
            const badge = item.langueAudio && item.langueAudio !== "UNKNOWN" 
              ? (item.isFrenchAudio ? "VF" : item.langueAudio as 'VF' | 'VOSTFR')
              : undefined;
            const detailsUrl = `/media/${item.id}`;
            
            return (
              <ChillersCardWrapper
                key={item.id}
                movieId={item.id}
                title={item.title}
                posterUrl={item.posterUrl}
                backdropUrl={item.backdropUrl}
                rating={item.rating}
                year={item.year}
                type="FILM"
                badge={badge}
                variant="grid-poster"
                detailsUrl={detailsUrl}
                onPlay={(detail) => play(item)}
                onDetails={(detail) => openDetails(item)}
              />
            );
          })}
          {(isLoading || isLoadingMore) &&
            Array.from({ length: isLoading ? 15 : 10 }).map((_, index) => (
              <MovieCardSkeleton key={`skeleton-${index}`} variant="grid-poster" />
            ))}
        </div>

        {hasMore && (
          <div ref={sentinelRef} className="flex w-full flex-col items-center justify-center gap-2 py-8">
            {isLoadingMore && (
              <div className="flex items-center gap-2.5 rounded-full border border-white/10 bg-zinc-900/80 px-4 py-2 text-xs font-semibold text-zinc-400">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-brand-primary border-t-transparent" />
                <span>Chargement des films suivants…</span>
              </div>
            )}
          </div>
        )}

        {!isLoading && !isLoadingMore && visibleItems.length === 0 && (
          <p className="py-16 text-center text-sm text-zinc-500">
            {hasError ? "Le catalogue AfroLand est momentanément indisponible." : "Aucun film disponible."}
          </p>
        )}
      </div>
    </main>
  );
}
