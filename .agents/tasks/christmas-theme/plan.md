# Implementation Plan: Christmas Theme Updates

## Context
This plan addresses Christmas theming updates based on user feedback. The app already has Christmas styles defined in `src/app/globals.css` (`.christmas-hero-play`, `.christmas-card-frost`, etc.) and Christmas assets in `/public/noel/`. The Header component already uses the Christmas background image on the topbar.

## Changes Required

### 1. Apply Christmas background to all Christmas-related buttons

**Task:** Add Christmas background image with opacity overlay to Christmas-themed buttons throughout the app.

**Files to modify:**
- `src/app/(main)/christmas/ChristmasClientWrapper.tsx` — The "Choisir un film pour moi" button, "Regarder", "Plus d'infos", and "Autre film" buttons in the suggestion modal
- `src/components/ScrollRow.tsx` — The "Idées ce soir 🎁" button already has `christmasTheme` flag but needs background image
- `src/app/(main)/page.tsx` or `src/app/(main)/HomeClientWrapper.tsx` — Any other Christmas-related UI elements

**Implementation approach:**
- Create a new CSS class `.christmas-button-bg` in `src/app/globals.css` that applies `/noel/vecteezy_christmas-greeting-card-with-fir-garland-and-ornaments-on_51890531.jpg` as background with `background-size: cover`, `background-position: center`, and an overlay using `::before` pseudo-element with `bg-black/40` to maintain text readability
- Apply this class to all buttons with `christmasTheme` or Christmas-related content in ChristmasClientWrapper
- Update ScrollRow component: when `christmasTheme={true}`, add the `.christmas-button-bg` class to the "See All" button

**Verify:** `npm run build` succeeds, and visually inspect `/christmas` page and home page Christmas row button to confirm background image is visible with readable text.

---

### 2. Replace all Play icon imports with Snowflake

**Task:** Replace every usage of the `Play` icon from `@phosphor-icons/react` with `Snowflake` icon throughout the entire app.

**Files to modify (found via grep):**
- `src/features/downloads/DownloadFloatingBar.tsx`
- `src/features/downloads/DownloadListItem.tsx`
- `src/components/HeroCarousel.tsx`
- `src/components/PromoBanner.tsx`
- `src/components/SpotlightGrid.tsx`
- `src/components/VideoPlayer.tsx` — already imports Snowflake, just replace Play with Snowflake
- `src/components/CatalogSpotlightHero.tsx`
- `src/components/LivePlayer.tsx`
- `src/components/live/LiveChannelCard.tsx`
- `src/components/AppleMovieCard.tsx`
- `src/components/live/TvChannelCard.tsx`
- `src/components/MovieModal.tsx`
- `src/components/live/ChannelPosterCard.tsx`
- `src/components/Footer.tsx`
- `src/components/ContinueWatchingCard.tsx`
- `src/app/(sport)/matches/[id]/channels/channels-content.tsx`
- `src/app/(main)/about/page-content.tsx`
- `src/app/test-player/page.tsx`
- `src/app/(main)/watch/[id]/watch-content.tsx`
- `src/app/(main)/christmas/ChristmasClientWrapper.tsx`
- `src/app/(main)/tv/[id]/TvClientWrapper.tsx`
- `src/app/(main)/media/[slug]/client-page.tsx`
- `src/app/(main)/profile/ProfileClient.tsx`

**Implementation approach:**
- For each file listed above:
  1. Update the import statement: change `Play` to `Snowflake` in the import from `@phosphor-icons/react`
  2. Find all JSX usages of `<Play` and replace with `<Snowflake`
  3. Keep all props (className, fill, size, etc.) exactly the same
- Some files import both Play and other icons; only replace Play references

**Verify:** `npm run build` succeeds with no TypeScript errors. Manually test one or two pages (home hero, media detail) to confirm Snowflake icons render correctly in place of Play.

---

### 3. Restore and update Christmas garlands component

**Task:** The user mentions that Christmas garlands were removed and need to be restored. The garland should use the SVG at `/public/noel/the-creative-idea-MURTs40FhO0-unsplash.svg`.

**Current state:** 
- No `ChristmasGarland` component exists in the codebase (search returned no results)
- CSS classes `.christmas-garland` exist in `src/app/globals.css` with positioning and glow animations
- The garland was likely a component rendering the SVG with the `.christmas-garland` class

**Files to create/modify:**
1. **Create** `src/components/christmas/ChristmasGarland.tsx`:
   - A client component that renders an `<img>` or `<Image>` tag with `src="/noel/the-creative-idea-MURTs40FhO0-unsplash.svg"`
   - Apply the `.christmas-garland` CSS class from globals.css
   - Accept optional `className` prop for additional styling

2. **Modify** `src/components/HeroCarousel.tsx`:
   - Import `ChristmasGarland` component
   - Add `<ChristmasGarland />` near the top of the component JSX (before or after the main carousel container)

3. **Modify** `src/app/(main)/media/[slug]/client-page.tsx`:
   - Import `ChristmasGarland` component
   - Add `<ChristmasGarland />` in the main container (likely near the top of the return JSX)

4. **Modify** `src/app/(main)/tv/[id]/TvClientWrapper.tsx`:
   - Import `ChristmasGarland` component
   - Add `<ChristmasGarland />` in the main container (likely near the top of the return JSX)

**Implementation approach:**
- The ChristmasGarland component should be simple and stateless
- Use `position: fixed` via the CSS class to overlay at the top of the viewport
- The SVG will be decorative, so use `aria-hidden="true"` and empty `alt=""`

**Verify:** `npm run build` succeeds. Visually inspect home page, a movie detail page (`/media/[slug]`), and a TV series detail page (`/tv/[id]`) to confirm the garland SVG appears at the top.

---

### 4. Ensure topbar merges visually with hero sections

**Task:** Confirm that the Header (topbar) with its Christmas background image blends smoothly into the HeroCarousel and media/TV detail hero sections.

**Current state:**
- `src/components/Header.tsx` already has the Christmas background image applied with opacity
- `src/components/HeroCarousel.tsx` has gradient overlays at the top: `bg-gradient-to-b from-black/80 via-black/30 to-transparent` (line ~308)
- `src/app/(main)/media/[slug]/client-page.tsx` and `src/app/(main)/tv/[id]/TvClientWrapper.tsx` both have similar gradient overlays

**Files to review/modify:**
- `src/components/HeroCarousel.tsx` — The hero section already has `pt-[var(--header-offset,70px)] -mt-[var(--header-offset,70px)]` to merge with the header; gradient at top should blend with topbar
- `src/app/(main)/media/[slug]/client-page.tsx` — The hero has gradient overlays; check if additional blending is needed
- `src/app/(main)/tv/[id]/TvClientWrapper.tsx` — Similar structure to media detail

**Implementation approach:**
- Verify existing gradients provide smooth transition from Header to hero
- If the merge is broken (sharp line between header and hero), adjust the gradient's `from-black/80` to `from-transparent` or reduce opacity at the top of hero sections
- The Header has `overflow-hidden` which may clip effects; this should remain
- Test on both desktop and mobile viewports

**Verify:** Visually inspect home page, `/media/[slug]`, and `/tv/[id]` pages. The topbar should visually blend into the hero section without a harsh horizontal line. The Christmas background on the topbar should feel like part of the hero gradient.

---

## Build and Test Commands

**Build:** `npm run build`  
**Dev server:** `npm run dev`  
**Lint:** `npm run lint`

## Notes

- All Christmas assets exist in `/public/noel/`
- The `.christmas-hero-play` class is already applied to Play buttons in HeroCarousel
- The user wants ALL Play icons changed to Snowflake icons app-wide (not just Christmas pages)
- Christmas garlands should be restored exactly as they were before removal, using the specified SVG
- The Button component supports a `christmasReindeer` prop that shows a reindeer SVG; this is separate from the background image task
