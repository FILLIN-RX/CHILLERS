"use client";

import { useQuery } from "@tanstack/react-query";
import { getChristmasMovies } from "@/services/media";
import type { MovieOrShow } from "@/types/media";

/** Fetch Christmas movies, used by SearchOverlay. */
export function useChristmasMovies(options?: { enabled?: boolean }) {
  return useQuery<MovieOrShow[]>({
    queryKey: ["christmas-movies"] as const,
    queryFn: ({ signal }) => getChristmasMovies(1, signal),
    staleTime: 300_000, // 5 minutes (Christmas content doesn't change often)
    enabled: options?.enabled !== false,
  });
}
