# Implementation Plan: Christmas Film Features

## Project Context

- **Project type**: Next.js 16 (App Router) + React 19 streaming app
- **Language**: TypeScript
- **Build system**: npm + Next.js build
- **Test framework**: Jest + Playwright
- **Build command**: `npm run build`
- **Test command**: `npm test`
- **Key patterns**: 
  - RSC (React Server Components) with streaming
  - `unstable_cache` with 300s revalidation for data fetching
  - Promise-based props pattern for client components
  - `fetchDirectTMDB` utility for TMDB API calls
  - Dedicated page structure: `page.tsx` (RSC) + client components
  - French-first UI with Christmas theming support

## Implementation Steps

- [ ] 1. Verify that `getChristmasMovies()` function already exists in `/home/ruxel/CHILLERS/src/services/media.ts`.
      The function already implements TMDB keyword 207317 (christmas) with `discover/movie` endpoint, sorted by popularity.
      Files: `/home/ruxel/CHILLERS/src/services/media.ts` (read-only verification)
      Verify: `grep -n "getChristmasMovies" /home/ruxel/CHILLERS/src/services/media.ts` — confirm function exists at line ~914

- [ ] 2. Create `getChristmasSeries()` function in `/home/ruxel/CHILLERS/src/services/media.ts`.
      Add after `getChristmasMovies`, using TMDB keyword 207317 with `/discover/tv` endpoint, sorted by popularity, with vote_count filter.
      Files: `/home/ruxel/CHILLERS/src/services/media.ts`
      Verify: `npm run build` — build succeeds without TypeScript errors

- [ ] 3. Create the Christmas page at `/home/ruxel/CHILLERS/src/app/(main)/christmas/page.tsx`.
      Implement as RSC with metadata (title: "Films et Séries de Noël", description in French, canonical URL `/christmas`).
      Fetch 4 data sources with `unstable_cache` (revalidate: 300): popular Christmas movies (page 1), Christmas comedies (genre 35 + keyword 207317), Christmas classics (sorted by vote_count.desc + keyword 207317), Christmas series.
      Pass data as props to a client wrapper component `ChristmasClientWrapper`.
      Include OG tags and Twitter card metadata following the pattern in `/home/ruxel/CHILLERS/src/app/(main)/categories/page.tsx`.
      Files: `/home/ruxel/CHILLERS/src/app/(main)/christmas/page.tsx`
      Verify: `npm run build && curl -s http://localhost:3000/christmas | grep -i "noël"` — page renders with French title

- [ ] 4. Create Christmas page client wrapper at `/home/ruxel/CHILLERS/src/app/(main)/christmas/ChristmasClientWrapper.tsx`.
      Accept 4 Promise props: `popularChristmasPromise`, `christmasComediesPromise`, `christmasClassicsPromise`, `christmasSeriesPromise`.
      Implement festive hero banner with HeroCarousel using first 8-10 items from popular Christmas movies (mix hero images from all 4 sources).
      Add 4 ScrollRow sections below hero: "Films de Noël populaires", "Comédies de Noël", "Classiques de Noël", "Séries de Noël" — each with festive accent (red #c41e3a or green #165b33 via `accentColor` or `festive` prop).
      Use existing `MovieCard`, `ScrollRow`, `HeroCarousel` components from `/home/ruxel/CHILLERS/src/components/`.
      Apply festive design: Christmas color accents, optionally Christmas-themed decorations if `ChristmasGarland` or similar components exist.
      Handle loading states with skeletons (follow pattern from `HomeClientWrapper.tsx` lines 50-120).
      Files: `/home/ruxel/CHILLERS/src/app/(main)/christmas/ChristmasClientWrapper.tsx`
      Verify: `npm run build && npm run dev` — visit `/christmas`, confirm 4 sections render with festive styling

- [ ] 5. Extend `HomeClientWrapperProps` interface in `/home/ruxel/CHILLERS/src/app/(main)/HomeClientWrapper.tsx`.
      Add `christmasMoviesPromise: Promise<MovieOrShow[]>` to the interface (line ~149).
      Files: `/home/ruxel/CHILLERS/src/app/(main)/HomeClientWrapper.tsx`
      Verify: `npm run build` — TypeScript compiles without errors

- [ ] 6. Add Christmas section to `HomeClientWrapper` component in `/home/ruxel/CHILLERS/src/app/(main)/HomeClientWrapper.tsx`.
      Add state: `const [christmasMovies, setChristmasMovies] = useState<MovieOrShow[]>(() => cachedChristmas ?? [])` and `const [christmasReady, setChristmasReady] = useState(false)`.
      In the Promise resolution `useEffect` (line ~230), add `Promise.resolve(christmasMoviesPromise)` to fetch and set Christmas movies, then `setChristmasReady(true)`.
      In the JSX, insert a new `ScrollRow` BEFORE the continueWatching section (after `HeroCarousel`, before line ~321).
      The row title should be "🎄 Films de Noël" with `festive={true}`, `seeAllHref="/christmas"`, `seeAllText="Voir tout"`, `accentColor="primary"`.
      Render `MovieCard` for each item in `christmasMovies.slice(0, 10)`.
      Add skeleton fallback `{!christmasReady ? <RowSkeleton title="🎄 Films de Noël" accent="primary" /> : null}` before the LazyMount.
      Files: `/home/ruxel/CHILLERS/src/app/(main)/HomeClientWrapper.tsx`
      Verify: `npm run build && npm run dev` — home page shows Christmas row as first content section with "Voir tout" button

- [ ] 7. Update `page.tsx` to fetch and pass Christmas movies in `/home/ruxel/CHILLERS/src/app/(main)/page.tsx`.
      Add cached fetch: `const getCachedChristmasMovies = unstable_cache(() => getChristmasMovies(1), ["home-christmas"], { revalidate: 300, tags: ["home"] })` after line ~47.
      In `HomeCriticalContent`, add `const christmasMoviesPromise = getCachedChristmasMovies().catch(() => [])` (around line ~80).
      Pass `christmasMoviesPromise={christmasMoviesPromise.then(trimRowItems)}` to `HomeClientWrapper` props (line ~110).
      Files: `/home/ruxel/CHILLERS/src/app/(main)/page.tsx`
      Verify: `npm run build && npm test` — build succeeds, home page renders with Christmas data

- [ ] 8. Final integration test and styling polish.
      Test full flow: home page → Christmas section visible → click "Voir tout" → `/christmas` page renders with hero + 4 sections.
      Confirm festive colors (red #c41e3a, green #165b33) are applied via ScrollRow `festive` or `accentColor` props.
      Verify Christmas movies appear before "Continue Watching" row on home page.
      Verify metadata and OG tags on `/christmas` page.
      Files: N/A (manual testing)
      Verify: `npm run build && npm run dev` — full user journey works, festive styling applied, no console errors

## Notes

- The `getChristmasMovies` function already exists (discovered during exploration at line ~914 in `media.ts`), so step 1 is verification only.
- The `ScrollRow` component supports a `festive` prop and `seeAllHref` for navigation (confirmed in `/home/ruxel/CHILLERS/src/components/ScrollRow.tsx`).
- The `HeroCarousel` component already includes `ChristmasGarland` import (line 20 of `HeroCarousel.tsx`), so festive decorations are available.
- Use `trimRowItems` helper from `/home/ruxel/CHILLERS/src/app/(main)/homeMedia.ts` to reduce payload size for row data.
- Follow the existing pattern: RSC fetches data with `unstable_cache`, passes Promise props to client wrapper, client wrapper resolves and renders with skeletons.
- Christmas section must appear BEFORE "Continue Watching" (first content row after hero) as specified in requirements.
