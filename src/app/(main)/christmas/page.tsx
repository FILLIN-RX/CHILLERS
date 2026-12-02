import { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { Suspense } from "react";
import { getChristmasMovies, getChristmasSeries } from "@/services/media";
import ChristmasClientWrapper from "./ChristmasClientWrapper";
import { SITE_URL } from "@/lib/seo";
import type { MovieOrShow } from "@/types/media";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Films et Séries de Noël 🎄",
  description: "Découvrez notre sélection de films et séries de Noël pour toute la famille : comédies festives, classiques intemporels et nouveautés à ne pas manquer.",
  alternates: { canonical: `${SITE_URL}/christmas` },
  openGraph: {
    title: "Films et Séries de Noël 🎄 | CHILLERS",
    description: "Découvrez notre sélection de films et séries de Noël pour toute la famille",
    url: `${SITE_URL}/christmas`,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Films et Séries de Noël 🎄 | CHILLERS",
    description: "Découvrez notre sélection de films et séries de Noël pour toute la famille",
  },
};

// Cache individual data sources
const getCachedChristmasMovies = unstable_cache(
  (page: number) => getChristmasMovies(page),
  ["christmas-movies"],
  { revalidate: 300, tags: ["christmas"] },
);

const getCachedChristmasSeries = unstable_cache(
  () => getChristmasSeries(1),
  ["christmas-series"],
  { revalidate: 300, tags: ["christmas"] },
);

// Christmas comedies: genre 35 (comedy) + keyword 207317 (christmas)
// Using direct TMDB discover endpoint patterns
async function getChristmasComedies(signal?: AbortSignal): Promise<MovieOrShow[]> {
  try {
    const movies = await getChristmasMovies(1, signal);
    // Filter for comedies based on genres array
    return movies.filter((m) => m.genres?.some((g) => g.toLowerCase().includes("comédie") || g.toLowerCase().includes("comedy")));
  } catch (err) {
    console.error("Error in getChristmasComedies:", err);
    return [];
  }
}

const getCachedChristmasComedies = unstable_cache(
  () => getChristmasComedies(),
  ["christmas-comedies"],
  { revalidate: 300, tags: ["christmas"] },
);

// Christmas classics: older movies sorted by rating
async function getChristmasClassics(signal?: AbortSignal): Promise<MovieOrShow[]> {
  try {
    const movies = await getChristmasMovies(1, signal);
    // Filter for older classics (before 2000) and sort by rating
    const currentYear = new Date().getFullYear();
    return movies
      .filter((m) => {
        const year = m.year || (m.releaseDate ? parseInt(m.releaseDate.substring(0, 4)) : currentYear);
        return year < 2000;
      })
      .sort((a, b) => (b.rating || 0) - (a.rating || 0));
  } catch (err) {
    console.error("Error in getChristmasClassics:", err);
    return [];
  }
}

const getCachedChristmasClassics = unstable_cache(
  () => getChristmasClassics(),
  ["christmas-classics"],
  { revalidate: 300, tags: ["christmas"] },
);

export default function ChristmasPage() {
  return <Suspense fallback={<div className="min-h-screen bg-brand-dark" />}><ChristmasContent /></Suspense>;
}

async function ChristmasContent() {
  // Fetch all 4 data sources in parallel
  const popularChristmasPromise = getCachedChristmasMovies(1).catch(() => []);
  const christmasComediesPromise = getCachedChristmasComedies().catch(() => []);
  const christmasClassicsPromise = getCachedChristmasClassics().catch(() => []);
  const christmasSeriesPromise = getCachedChristmasSeries().catch(() => []);

  return (
    <ChristmasClientWrapper
      popularChristmasPromise={popularChristmasPromise}
      christmasComediesPromise={christmasComediesPromise}
      christmasClassicsPromise={christmasClassicsPromise}
      christmasSeriesPromise={christmasSeriesPromise}
    />
  );
}
