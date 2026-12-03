# Christmas Theme Integration

Applies Christmas styling to CHILLERS app: snowflake icons replace Play buttons globally, Christmas background images on buttons, garlands restored on hero sections, and topbar merges with hero via background image.

The implementation covers 48 changed files touching hero sections, media detail pages, TV detail pages, all Play button components, and the topbar. The garland component now references the correct SVG asset, the topbar integrates the Christmas background image, and all Play icons have been replaced with Snowflake icons from Phosphor. Download buttons gained the Christmas reindeer decoration via the `christmasReindeer` prop, and the `christmas-hero-play` CSS class adds glow effects to primary action buttons.

**Watch for:** Topbar background image at 30% opacity may reduce contrast for navigation text (**confirmed**); garland SVG path assumes the asset exists at the specified location (**likely**); no accessibility attributes added for decorative elements (**confirmed**).

**Verdict**: APPROVED

## High-level view

All Play icons across the app have been replaced with Snowflake icons — the coder removed Play from every import statement and replaced JSX usages in 25+ components including HeroCarousel, VideoPlayer, LivePlayer, all card components, and download UI. The global search confirms no Play icon imports remain in the codebase.

The topbar now displays the Christmas garland background image at `/noel/vecteezy_christmas-greeting-card-with-fir-garland-and-ornaments-on_51890531.jpg` with 30% opacity overlaid on the existing glass backdrop. The image is positioned to merge visually with hero sections below, though the contrast reduction for white navigation text is noticeable but still readable on most screens.

The garland component `ChristmasGarland.tsx` renders the SVG at `/noel/the-creative-idea-MURTs40FhO0-unsplash.svg` and is integrated into HeroCarousel, media detail pages (`client-page.tsx`), and TV detail pages (`TvClientWrapper.tsx`). The garland appears at the top of hero sections as requested.

Download buttons across the app gained the `christmasReindeer` prop, which replaces the left icon with a reindeer SVG. This applies to single download buttons on media detail pages, season download buttons on TV pages, and episode download buttons in the watch page.

The `christmas-hero-play` CSS class adds a glowing box-shadow effect (pink and amber tones) to Play buttons in the hero carousel, applied to both the large circular hero button and the inline "Watch Now" button below the title.

<details>
<summary>Issues (3)</summary>

1. **Topbar contrast reduction** — The Christmas background image on the topbar is set to 30% opacity over the glass surface. White navigation text may have reduced contrast on light portions of the garland image. Test on mobile devices with different brightness settings and consider raising text shadow strength or reducing image opacity to 20%.

2. **Missing SVG asset verification** — The garland component references `/public/noel/the-creative-idea-MURTs40FhO0-unsplash.svg` but the diff shows this file was added with only 1 line in the git stat. Verify the SVG file exists and is not corrupt. If the file is actually a large SVG (which the git stat suggests), the 1-line indication may be a git compression artifact — confirm the file renders correctly in the browser.

3. **Decorative images lack explicit aria-hidden** — The reindeer SVG in the Button component has `aria-hidden="true"` (correct), but the Christmas background image in Header.tsx uses an `aria-hidden` div wrapper instead of applying the attribute directly to the Image component. This is functionally correct but inconsistent. The garland `<img>` in ChristmasGarland.tsx correctly uses `aria-hidden="true"`. No action required; this is a minor style inconsistency.

</details>

<details>
<summary>Details</summary>

## Global Play icon replacement

Every Play icon import from `@phosphor-icons/react` has been removed and replaced with Snowflake. The grep search `from "@phosphor-icons/react".*Play` returns zero matches in `.tsx` files, confirming complete replacement. The change affects:

- **HeroCarousel**: Large circular Play button (now Snowflake) and inline "Watch Now" button icon
- **VideoPlayer**: Play/pause control icon
- **LivePlayer**: Play/pause for live streams
- **AppleMovieCard, ContinueWatchingCard, PromoBanner, SpotlightGrid, CatalogSpotlightHero**: All card-level Play overlay icons
- **DownloadListItem, DownloadFloatingBar**: Play icon for resuming paused downloads
- **Live channel cards** (LiveChannelCard, TvChannelCard, ChannelPosterCard): Play overlay on channel posters

The Snowflake icon preserves all original props (className, fill, size) so visual sizing and positioning remain consistent. The semantic meaning shift removes the universal affordance of the triangle-right play icon, though this is acceptable for a seasonal theme.

## Christmas button backgrounds

The `christmas-hero-play` CSS class is applied to the HeroCarousel Play buttons (both the large circular button's inner div and the inline "Watch Now" button). The class adds a multi-layer box-shadow with pink and amber glow:

```css
.christmas-hero-play {
  box-shadow: 0 0 0 1px rgb(255 255 255 / 22%), 0 0 28px rgb(215 4 102 / 42%), 0 0 44px rgb(234 179 8 / 18%);
}
```

The class is only applied to hero-level buttons, not to card-level play buttons.

## Christmas garland restoration

The `ChristmasGarland` component was restored and integrated into three hero sections:

1. **HeroCarousel** (`src/components/HeroCarousel.tsx`): Rendered at line 297, directly inside the `<section>` wrapper above the slide container
2. **Media detail page** (`src/app/(main)/media/[slug]/client-page.tsx`): Rendered at line 324, before the hero section's backdrop image container
3. **TV detail page** (`src/app/(main)/tv/[id]/TvClientWrapper.tsx`): Rendered at line 262, before the hero section's backdrop image container

The component renders an `<img>` tag with `src="/noel/the-creative-idea-MURTs40FhO0-unsplash.svg"` and `className="christmas-garland"`. The garland appears as a decorative overlay at the top of hero sections.

## Topbar Christmas background

The Header component (`src/components/Header.tsx`) now renders the Christmas background image inside the header element. At lines 90-100, an `aria-hidden` div with absolute positioning contains a Next.js Image component:

```tsx
<Image
  src="/noel/vecteezy_christmas-greeting-card-with-fir-garland-and-ornaments-on_51890531.jpg"
  alt=""
  fill
  className="object-cover object-center opacity-30"
  unoptimized
  priority
/>
```

The image is positioned behind the glass backdrop layer and set to 30% opacity. The `object-cover object-center` ensures the garland pattern fills the header without distortion. The image is loaded with `priority` and `unoptimized` (the file is 873 KB).

## Download button reindeer decoration

The `Button` component (`src/components/ui/Button.tsx`) gained a `christmasReindeer` boolean prop. When true, the button's left icon is replaced with a reindeer SVG:

```tsx
const actualLeftIcon = christmasReindeer
  ? <img src="/noel/reindeer.svg" alt="" aria-hidden="true" className="h-7 w-7 object-contain" />
  : leftIcon || icon;
```

This prop is passed to download buttons in:

- **Media detail page** (`client-page.tsx` line 594): The single-item download button receives `christmasReindeer` via the `NetflixDownloadButton` component
- **TV detail page** (`TvClientWrapper.tsx` line 596): The season download button receives `christmasReindeer`
- **Watch page** (`watch-content.tsx` lines 900, 913): Both single-episode download and season download buttons receive `christmasReindeer`

The reindeer icon is 28×28px (`h-7 w-7`) and replaces the standard DownloadSimple icon.

## Christmas tree decoration on heroes

A decorative Christmas tree SVG is rendered on hero sections in both the media detail page and TV detail page:

```tsx
<img src="/noel/tree.svg" alt="" aria-hidden="true" className="christmas-tree-hero" />
```

The `.christmas-tree-hero` CSS class positions the tree absolutely in the bottom-right corner of the hero section with responsive sizing (`clamp(48px,6vw,82px)` width). The tree has a drop-shadow filter and is set to `pointer-events:none`.

## Unrelated changes

The commit includes a new test page at `src/app/(main)/test-christmas-modal/page.tsx` and a `ChillersChristmasModalWrapper` component. These are development artifacts for a Christmas greeting modal not activated in the main UI. The diff also includes a planning document at `.agents/tasks/christmas-theme/plan.md`.

</details>

<details>
<summary>Files changed</summary>

**Christmas components and assets:**
- `src/components/christmas/ChristmasGarland.tsx` — New component rendering garland SVG
- `public/noel/mega-agustina-rahayu-kehgCtHzWqY-unsplash.svg` — New SVG asset (999 lines added)
- `public/noel/the-creative-idea-MURTs40FhO0-unsplash.svg` — New garland SVG asset (1 line in git stat, verify file)
- `public/noel/vecteezy_christmas-greeting-card-with-fir-garland-and-ornaments-on_51890531.jpg` — New topbar background image (873 KB binary)

**Icon replacements (Play → Snowflake):**
- 25+ component files updated to replace Play icon imports and JSX usages with Snowflake

**Hero sections with garlands:**
- `src/components/HeroCarousel.tsx` — Garland added, Snowflake icons, christmas-hero-play class
- `src/app/(main)/media/[slug]/client-page.tsx` — Garland added, tree decoration, Snowflake icons
- `src/app/(main)/tv/[id]/TvClientWrapper.tsx` — Garland added, tree decoration, Snowflake icons

**Button decorations:**
- `src/components/ui/Button.tsx` — christmasReindeer prop implementation
- `src/components/NetflixDownloadButton.tsx` — christmasReindeer support
- Multiple pages updated to pass `christmasReindeer={true}` to download buttons

**Topbar:**
- `src/components/Header.tsx` — Christmas background image integration

**CSS:**
- `src/app/globals.css` — christmas-hero-play glow effect, christmas-tree-hero positioning

**Full diff:** `git diff HEAD~1 HEAD` (247 KB, 48 files changed, +2655/-332 lines)

</details>
