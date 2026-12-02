import { Metadata } from "next";
import { Suspense, cache } from "react";
import { API_BASE, getServerApiHeaders } from "@/lib/server-api";
import { buildMediaMetadata, buildMediaJsonLd, SITE_LOCALE, DEFAULT_OG_IMAGE } from "@/lib/seo";
import {
  filterAvailableTitles,
  getMediaDetails,
  getSimilarTitles,
  mapTMDBToMovieOrShow,
} from "@/services/media";
import TvClientWrapper from "./TvClientWrapper";
import TvDetailSkeleton from "@/components/TvDetailSkeleton";

export const revalidate = 3600;

type Props = {
  params: Promise<{ id: string }>;
};

const fetchTvData = cache(async function fetchTvData(id: string) {
  try {
    const details = await getMediaDetails(id, true);
    if (details) return details;
  } catch (err) {
    console.warn("getMediaDetails failed for tv details:", err);
  }

  // Direct TMDB fallback with proper MovieOrShow mapping
  const tmdbToken = process.env.TMDB_TOKEN || process.env.NEXT_PUBLIC_TMDB_TOKEN;
  if (tmdbToken) {
    try {
      const tmdbRes = await fetch(
        `https://api.themoviedb.org/3/tv/${id}?language=fr-FR&append_to_response=credits,videos,content_ratings,recommendations,similar`,
        {
          headers: { Authorization: `Bearer ${tmdbToken}` },
          next: { revalidate: 3600 },
          signal: AbortSignal.timeout(6000),
        }
      );
      const json = await tmdbRes.json();
      if (json && !json.status_code) {
        const mapped = mapTMDBToMovieOrShow(json, "series");
        if (mapped.similar?.length) {
          const kept = await filterAvailableTitles(mapped.similar, "series");
          mapped.similar = kept.length > 0 ? kept : undefined;
        }
        return mapped;
      }
    } catch (err) {
      console.warn("TMDB direct fetch failed in fetchTvData:", err);
    }
  }

  // Internal backend API fallback with proper MovieOrShow mapping
  try {
    const res = await fetch(`${API_BASE}/tv/${id}?language=fr`, {
      headers: getServerApiHeaders(),
      next: { revalidate: 600 },
      signal: AbortSignal.timeout(8000),
    });
    const json = await res.json().catch(() => null);
    if (json && json.success && json.data) {
      return mapTMDBToMovieOrShow(json.data, "series");
    }
  } catch (err) {
    console.warn("Backend fetch failed in fetchTvData:", err);
  }
  
  return null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  try {
    const d = await fetchTvData(id);
    if (d) {
      return buildMediaMetadata({
        id: id,
        title: d.title,
        type: "tv",
        overview: d.synopsis || d.description,
        posterPath: d.posterUrl,
        backdropPath: d.backdropUrl,
        year: d.year,
        rating: d.rating,
        genres: d.genres,
        path: `/tv/${id}`,
      });
    }
  } catch {}
  return {};
}

async function TvDetailLoader({ id }: { id: string }) {
  const item = await fetchTvData(id);
  const similar = await getSimilarTitles(id, true, item);

  const jsonLd = item
    ? buildMediaJsonLd({
        id,
        title: item.title,
        type: "tv",
        overview: item.synopsis || item.description,
        posterPath: item.posterUrl,
        backdropPath: item.backdropUrl,
        year: item.year,
        rating: item.rating,
        genres: item.genres,
        path: `/tv/${id}`,
      })
    : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <TvClientWrapper id={id} initialItem={item} initialSimilar={similar} />
    </>
  );
}

export default async function TvPage({ params }: Props) {
  const { id } = await params;

  return (
    <Suspense fallback={<TvDetailSkeleton />}>
      <TvDetailLoader id={id} />
    </Suspense>
  );
}
