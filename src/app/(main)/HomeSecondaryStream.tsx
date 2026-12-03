import { unstable_cache } from "next/cache";
import {
  getAfricanMovies,
  getAfricanTV,
  getTopRatedMovies,
  getTopRatedTV,
  getMoviesByGenre,
  getTVByGenrePage,
  getBoxOfficeMovies,
  getNewAnime,
  getPopularTVPage,
  getChristmasMovies,
} from "@/services/media";
import HomeSecondaryClientRows from "./HomeSecondaryClientRows";
import { trimRowItems } from "./homeMedia";

function settleWithin<T>(promise: Promise<T>, fallback: T, timeoutMs = 4_000): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(fallback);
      },
    );
  });
}

const getCachedSecondaryRows = unstable_cache(
  async () => {
    // 10 appels en parallèle, bornés par settleWithin pour éviter qu'un upstream lent
    // ne bloque tout le stream below-the-fold.
    const [
      africanM,
      africanS,
      topRatedMovies,
      topRatedTV,
      actionMovies,
      comedyMovies,
      actionSeries,
      boxOffice,
      newAnime,
      tvForYouPage,
      christmasMovies,
    ] = await Promise.all([
      settleWithin(getAfricanMovies(1).catch(() => []), []),
      settleWithin(getAfricanTV(1).catch(() => []), []),
      settleWithin(getTopRatedMovies().catch(() => []), []),
      settleWithin(getTopRatedTV().catch(() => []), []),
      settleWithin(getMoviesByGenre("28", 1).catch(() => []), []),
      settleWithin(getMoviesByGenre("35", 1).catch(() => []), []),
      settleWithin(getTVByGenrePage("10759", 1).catch(() => ({ results: [], totalPages: 1 })), { results: [], totalPages: 1 }),
      settleWithin(getBoxOfficeMovies(1).catch(() => []), []),
      settleWithin(getNewAnime(1).catch(() => []), []),
      settleWithin(getPopularTVPage(2).catch(() => ({ results: [], totalPages: 1 })), { results: [], totalPages: 1 }),
      settleWithin(getChristmasMovies(1).catch(() => []), []),
    ]);

    return {
      africanMovies: trimRowItems(africanM || []),
      africanSeries: trimRowItems(africanS || []),
      topRatedMovies: trimRowItems(topRatedMovies),
      topRatedTV: trimRowItems(topRatedTV),
      actionMovies: trimRowItems(actionMovies),
      comedyMovies: trimRowItems(comedyMovies),
      actionSeries: trimRowItems(actionSeries.results || []),
      boxOffice: trimRowItems(boxOffice),
      newAnime: trimRowItems(newAnime),
      tvForYou: trimRowItems(tvForYouPage.results || []),
      christmasMovies: trimRowItems(christmasMovies || []),
    };
  },
  ["home-secondary-rows"],
  { revalidate: 600, tags: ["home"] },
);

export default async function HomeSecondaryStream() {
  const data = await getCachedSecondaryRows();

  return (
    <div className="space-y-5">
      <HomeSecondaryClientRows
        africanMovies={data.africanMovies}
        africanSeries={data.africanSeries}
        topRatedMovies={data.topRatedMovies}
        topRatedTV={data.topRatedTV}
        actionMovies={data.actionMovies}
        comedyMovies={data.comedyMovies}
        actionSeries={data.actionSeries}
        animationSeries={[]}
        boxOffice={data.boxOffice}
        newAnime={data.newAnime}
        martialArts={[]}
        tvForYou={data.tvForYou}
        saDrama={[]}
        madeInChina={[]}
        barbieMovies={[]}
        realityShows={[]}
        allTimeFavorites={[]}
        christmasMovies={data.christmasMovies}
      />
    </div>
  );
}
