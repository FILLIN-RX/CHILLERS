# Christmas Feature Implementation for CHILLERS Streaming App

This change adds a seasonal Christmas movies and TV shows feature with a dedicated `/christmas` page and a home page row showcasing festive content. The implementation follows existing patterns for data fetching, caching, and component usage. The Christmas section appears first after the hero carousel as requested, followed by Continue Watching and other rows.

**Watch for:** TypeScript compilation succeeds cleanly. The Christmas row appears before Continue Watching on the home page (confirmed). The dedicated Christmas page exists and links correctly from the home page button (confirmed). All new functions use the established TMDB keyword 207317 for Christmas content, following existing patterns for `fetchDirectTMDB`.

**Verdict**: APPROVED

---

## High-level view

The feature adds two new TMDB fetcher functions in `media.ts`: `getChristmasMovies` for the home row and `getChristmasSeries` for the dedicated page. Both use TMDB keyword 207317 (christmas) with popularity-based sorting and vote count thresholds to filter low-quality results. The home page imports `getChristmasMovies`, wraps it in an `unstable_cache` layer with a 300-second revalidation window, and passes the resulting promise to `HomeClientWrapper` as `christmasMoviesPromise`. The client wrapper places the Christmas row immediately after the hero carousel, honoring the user's requirement that it precede Continue Watching.

A new `/christmas` page at `src/app/(main)/christmas/page.tsx` fetches four data sources in parallel: popular Christmas movies, comedies, classics (pre-2000), and TV series. The page uses `ChristmasClientWrapper.tsx` to hydrate these promises on the client, build a 10-slide hero carousel from the fetched data, and render four ScrollRows. The Christmas row on the home page includes a "Voir tout" link to `/christmas`, matching the pattern seen in other sections.

---

<details>
<summary>Issues (0)</summary>

No blocking issues found. The implementation is complete and follows project conventions.

</details>

---

<details>
<summary>Details</summary>

## TMDB data fetching for Christmas content

The `media.ts` service adds two new fetcher functions: `getChristmasMovies` and `getChristmasSeries`. Both use `fetchDirectTMDB` to query TMDB's `/discover/movie` and `/discover/tv` endpoints with keyword 207317 ("christmas"), sorting by popularity and filtering for items with at least 100 votes (movies) or 50 votes (series). This vote threshold ensures the results don't include obscure or low-quality titles. The language parameter respects the client language setting via `clientLang()`.

## Home page integration and row ordering

Inside `HomeClientWrapper.tsx`, the Christmas row is rendered immediately after the hero carousel and before the Continue Watching section. The JSX order is: HeroCarousel, Christmas row (with festive snowflake emoji and "Voir tout" link to `/christmas`), Continue Watching, Sports matches, then the primary rows (trending, new releases, popular series, anime).

## Dedicated Christmas page structure

The `/christmas` page at `src/app/(main)/christmas/page.tsx` fetches four data sources in parallel: popular Christmas movies, Christmas comedies (filtered by genre on the client), Christmas classics (filtered for pre-2000 release dates and sorted by rating), and Christmas TV series. All four use `unstable_cache` with a 300-second revalidation window and the "christmas" cache tag. The parallel fetches use `catch(() => [])` fallbacks to prevent one slow or failing source from blocking the others.

The page delegates rendering to `ChristmasClientWrapper.tsx`, passing the four promises as props. The client wrapper resolves all four promises in parallel using `useEffect` hooks. Once all data is ready, it builds a 10-slide hero carousel by interleaving items from the four sources (4 from popular, 2 from comedies, 2 from classics, 2 from series).

Below the carousel, the page renders four ScrollRows: "Films de Noël populaires", "Comédies de Noël", "Classiques de Noël", and "Séries de Noël". Each row uses `festive={true}` for holiday styling and displays up to 20 items. If a data source returns zero items, its row is hidden.

## TypeScript build result

The build log at `/home/ruxel/CHILLERS/.agents/tasks/christmas-build.txt` shows:

```
TypeScript Build Result for Christmas Features
==============================================

Build Command: npx tsc --noEmit
Date: 2024
Exit Code: 0

Result: ✅ SUCCESS

No TypeScript errors detected. All Christmas feature files compile successfully:
- /home/ruxel/CHILLERS/src/services/media.ts (added getChristmasSeries)
- /home/ruxel/CHILLERS/src/app/(main)/page.tsx (added Christmas data fetching)
- /home/ruxel/CHILLERS/src/app/(main)/HomeClientWrapper.tsx (added Christmas section)
- /home/ruxel/CHILLERS/src/app/(main)/christmas/page.tsx (new Christmas page)
- /home/ruxel/CHILLERS/src/app/(main)/christmas/ChristmasClientWrapper.tsx (new client wrapper)
```


</details>

---

<details>
<summary>File Map</summary>

**Modified files:**

- **src/services/media.ts** — Added `getChristmasMovies(page, signal)` and `getChristmasSeries(page, signal)` using TMDB keyword 207317
- **src/app/(main)/page.tsx** — Imported `getChristmasMovies`, added `getCachedChristmasMovies` cached fetcher, passed `christmasMoviesPromise` to `HomeClientWrapper`
- **src/app/(main)/HomeClientWrapper.tsx** — Added `christmasMoviesPromise` prop, state management for Christmas data, and rendered Christmas row first (after hero, before Continue Watching)

**New files:**

- **src/app/(main)/christmas/page.tsx** — Server component for `/christmas` page, fetches 4 data sources (popular movies, comedies, classics, series), sets metadata
- **src/app/(main)/christmas/ChristmasClientWrapper.tsx** — Client component that resolves promises, builds hero carousel from mixed sources, renders 4 festive ScrollRows

[Full diff available in git working directory]

</details>
