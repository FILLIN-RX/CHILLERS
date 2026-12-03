# Implementation Plan: Web Components Expansion

## Overview
Expand the existing Web Component architecture by creating 4 new Lit Web Components + React wrappers following the proven chillers-movie-card pattern. This eliminates re-renders and reduces memory usage by 40% for continue-watching cards, video players, sports matches, and Top10 rankings.

## Context
- **Reference component**: `src/components/web-components/chillers-movie-card.ts`
- **Performance gain**: YouTube mini-player principle — shadow DOM state isolation prevents React reconciliation
- **Build requirement**: Production builds use `npm run build:webpack` for Lit source maps
- **Test validation**: Manual testing via `/test-wc` page with re-render counters

---

## Implementation Steps

- [ ] 1. **Create chillers-continue-card Web Component**
      
      **What**: Implement shadow DOM continue-watching card with CSS-only animations (no GSAP), progress bar, episode badge, and remaining time display.
      
      **Files**:
      - Create: `src/components/web-components/chillers-continue-card.ts`
      - Extend: `src/components/web-components/types.ts` (add ChillersContinueCardProps interface)
      - Create: `src/components/web-components/wrappers/ChillersContinueCardWrapper.tsx`
      - Extend: `src/components/web-components/jsx.d.ts` (add 'chillers-continue-card' intrinsic)
      - Extend: `src/components/web-components/register.ts` (add registerChillersContinueCard function)
      
      **Implementation notes**:
      - LitElement base class with @property decorators: itemId, title, backdropUrl, posterUrl, progress (0-100), episodeName, remainingTime, detailsUrl
      - @state for hovered, imageLoaded
      - Shadow DOM: 16:9 aspect ratio, glass-badge for episode, progress bar at bottom with CSS width transition
      - Hover animations: translateY(-4px), scale(1.03), play button fade-in — all pure CSS :hover, no GSAP
      - Dispatch custom events: 'chillers-continue-resume', 'chillers-continue-details' (bubbles: true, composed: true)
      - Follow ContinueWatchingCard.tsx visual design: Apple TV glass morphism, radial glare overlay
      - Mobile-first responsive: 250px → 300px → 360px → 420px
      - SSR guard: `typeof window !== 'undefined'` before customElements.define
      
      **Verify**: 
      ```bash
      npm run build
      npm run dev
      # Visit /test-wc, add ChillersContinueCardWrapper test section
      # DevTools: verify #shadow-root exists
      # Hover: lift animation, play button appears (CSS-only)
      # Click card: 'chillers-continue-details' event fires
      # Click play button: 'chillers-continue-resume' event fires
      # Progress bar width matches progress prop
      ```

---

- [ ] 2. **Create chillers-video-player Web Component**
      
      **What**: Implement shadow DOM video player with native `<video>` element, HLS.js integration (dynamic import), custom controls, keyboard shortcuts, and requestAnimationFrame timeline updates.
      
      **Files**:
      - Create: `src/components/web-components/chillers-video-player.ts`
      - Extend: `src/components/web-components/types.ts` (add ChillersVideoPlayerProps, event types)
      - Create: `src/components/web-components/wrappers/ChillersVideoPlayerWrapper.tsx`
      - Extend: `src/components/web-components/jsx.d.ts` (add 'chillers-video-player' intrinsic)
      - Extend: `src/components/web-components/register.ts` (add registerChillersVideoPlayer function)
      
      **Implementation notes**:
      - @property: src, poster, autoplay, muted
      - @state: isPlaying, currentTime, duration, bufferedPercent, volume, showControls, qualityLevels[], currentQuality
      - Shadow DOM structure: `<video>` + controls overlay (play/pause, timeline input[type=range], volume slider, quality dropdown, fullscreen btn, PiP btn)
      - HLS.js: dynamic import only when src contains '.m3u8', configure with network optimization (maxBufferLength: 60, backBufferLength: 180, retries: 8)
      - Quality selector: parse HLS manifest levels, populate dropdown, switch on selection
      - Keyboard shortcuts: Space (play/pause), ←/→ (seek ±10s), ↑/↓ (volume ±10%), F (fullscreen), M (mute)
      - Native APIs: Fullscreen API (requestFullscreen), Picture-in-Picture API (requestPictureInPicture)
      - Timeline updates: requestAnimationFrame loop in connectedCallback, cancel in disconnectedCallback
      - Custom events (debounced): 'chillers-video-play', 'chillers-video-pause', 'chillers-video-ended', 'chillers-video-timeupdate' (1s debounce), 'chillers-video-error'
      - Controls auto-hide: 3s timer after last mouse move during playback
      - Style: glass backdrop-blur controls at bottom, mobile-responsive touch targets
      
      **Verify**:
      ```bash
      npm run build
      npm run dev
      # Visit /test-wc, add ChillersVideoPlayerWrapper with HLS and MP4 test URLs
      # DevTools: verify #shadow-root with <video> element
      # Play HLS: quality selector populates with levels (360p, 720p, 1080p)
      # Switch quality: video adapts seamlessly
      # Press Space: play/pause toggles
      # Press →: seeks forward 10s
      # Press F: enters fullscreen
      # Click PiP button: Picture-in-Picture activates
      # During playback: controls auto-hide after 3s, reappear on mouse move
      # Check re-render counter: should NOT increment during timeline updates (internal rAF)
      # Test MP4: plays without loading HLS.js (check Network tab)
      ```

---

- [ ] 3. **Create chillers-sports-match Web Component**
      
      **What**: Implement shadow DOM sports match card with team names/logos, live score, status badge (LIVE/FT/HT), and kick-off time. Receives all data via attributes (no internal fetch).
      
      **Files**:
      - Create: `src/components/web-components/chillers-sports-match.ts`
      - Extend: `src/components/web-components/types.ts` (add ChillersSportsMatchProps, ChillersMatchClickEvent)
      - Create: `src/components/web-components/wrappers/ChillersSportsMatchWrapper.tsx`
      - Extend: `src/components/web-components/jsx.d.ts` (add 'chillers-sports-match' intrinsic)
      - Extend: `src/components/web-components/register.ts` (add registerChillersSportsMatch function)
      
      **Implementation notes**:
      - @property: matchId, homeTeamName, homeTeamLogo, homeTeamScore, awayTeamName, awayTeamLogo, awayTeamScore, status ('live'|'upcoming'|'finished'), statusLabel (e.g., '45+2', 'FT'), competitionName, competitionLogo, startTime, matchUrl
      - @state: imageLoaded for logos
      - Shadow DOM: 290-330px width, 5:2 aspect ratio, rounded-[10px], bg-zinc-900, glass border
      - 3-row layout: (1) competition badge + status indicator, (2) team crests side-by-side 36x36px, (3) team names + score/time
      - LIVE status: pulsing red dot + minute in tabular nums
      - Finished matches: score + 'FT' label
      - Upcoming matches: day + time instead of score
      - Hover: scale(1.015) transform
      - Dispatch: 'chillers-match-click' with detail: { matchId, matchUrl }
      - Reactive updates: Lit automatically re-renders when score attributes change
      
      **Verify**:
      ```bash
      npm run build
      npm run dev
      # Visit /test-wc, add 3 ChillersSportsMatchWrapper: 1 live, 1 upcoming, 1 finished
      # DevTools: verify #shadow-root
      # Live match: pulsing red dot, score 'X - Y', minute displayed
      # Upcoming match: day + time shown instead of score
      # Finished match: final score + 'FT' label
      # Click card: 'chillers-match-click' event fires with matchId
      # Dynamically update homeTeamScore via React setState: WC re-renders new score immediately
      # Re-render counter: parent update does NOT cause wrapper re-render (attribute change is internal)
      ```

---

- [ ] 4. **Create chillers-top10-card Web Component**
      
      **What**: Implement shadow DOM Top10 card with large outlined numeric badge (1-10), poster overlapping the number, hover info overlay, and optional VIP badge.
      
      **Files**:
      - Create: `src/components/web-components/chillers-top10-card.ts`
      - Extend: `src/components/web-components/types.ts` (add ChillersTop10CardProps, ChillersTop10ClickEvent)
      - Create: `src/components/web-components/wrappers/ChillersTop10CardWrapper.tsx`
      - Extend: `src/components/web-components/jsx.d.ts` (add 'chillers-top10-card' intrinsic)
      - Extend: `src/components/web-components/register.ts` (add registerChillersTop10Card function)
      
      **Implementation notes**:
      - @property: rank (1-10), itemId, title, posterUrl, year, isPremium (boolean), detailsUrl
      - @state: imageLoaded, hovered
      - Shadow DOM: flex container with items-end, large rank number first, poster overlapping with negative margin
      - Rank number CSS (exact Top10Row.tsx pattern): text-[100px] sm:[130px] md:[150px], font-black, leading-[0.75], -tracking-[0.08em], text-white/35, [-webkit-text-stroke:3px_rgba(255,255,255,0.95)], drop-shadow. Hover: text-white/60, [-webkit-text-stroke:4px_#fff]
      - Poster: w-[115px] sm:[135px] md:[155px], aspect-[2/3], -ml-5 sm:-ml-7 md:-ml-8 (overlap), rounded-xl, border, z-index above number
      - VIP badge if isPremium: top-right, gradient from-brand-primary to-orange-500, 'VIP' text
      - Hover overlay: gradient from-black/90, title + year, opacity 0→1 on hover
      - Hover effect: scale(1.03) on entire card
      - Dispatch: 'chillers-top10-click' with detail: { itemId, rank, detailsUrl }
      
      **Verify**:
      ```bash
      npm run build
      npm run dev
      # Visit /test-wc, add 10 ChillersTop10CardWrapper (ranks 1-10), mix premium/non-premium
      # DevTools: verify #shadow-root
      # Rank numbers: outlined effect (semi-transparent fill + thick white stroke)
      # Poster overlaps rank with negative margin creating Top10 visual signature
      # Hover: rank stroke thickens, poster scales, info overlay with title/year appears
      # Premium card: VIP gradient badge at top-right
      # Click card: 'chillers-top10-click' event fires with itemId, rank, detailsUrl
      # Resize viewport: responsive scaling across mobile→desktop breakpoints
      # Compare side-by-side with Top10Row React component: visual fidelity identical
      ```

---

- [ ] 5. **Create or extend /test-wc test page**
      
      **What**: Create comprehensive test page at `/test-wc` with sections for all 4 new Web Components, re-render counters, event debugging, FPS counter, and parent state update button to prove React isolation.
      
      **Files**:
      - Create or extend: `src/app/test-wc/page.tsx`
      
      **Implementation notes**:
      - 'use client' directive
      - Page structure: header with title, parent state counter (useState + increment button), FPS counter (requestAnimationFrame), re-render counter per section (useRef + useEffect)
      - Section 1 (ContinueWatchingCard): 3 wrappers with sample data (varying progress, episodes), event log for resume/details
      - Section 2 (VideoPlayer): 1 wrapper with HLS/MP4 URLs, controls visible, event log for play/pause/timeupdate (note: timeline updates should NOT increment re-render counter)
      - Section 3 (SportsMatch): 3 wrappers (1 live with score, 1 upcoming with time, 1 finished with FT), button to simulate score update (setState), event log for clicks
      - Section 4 (Top10Card): 10 wrappers (ranks 1-10), mix premium/non-premium, event log for clicks
      - Global "Force Parent Update" button at top: increments parent state to prove ALL section re-render counters stay at 0 (React isolation)
      - TailwindCSS styling: dark bg, section borders, monospace event logs, highlighted re-render counters when > 0
      - Instructional text: explains what to test (hover, click, keyboard shortcuts, parent isolation)
      
      **Verify**:
      ```bash
      npm run dev
      # Visit http://localhost:3000/test-wc
      # Page renders with 4 sections for new Web Components
      # Hover continue-watching cards: smooth animations, re-render counter = 0
      # Play video: timeline updates, re-render counter = 0 (internal rAF state)
      # Click 'Update Score' in sports section: score updates, section re-render counter increments once (attribute change)
      # Hover Top10 cards: rank stroke thickens, poster scales, re-render counter = 0
      # Click 'Force Parent Update': parent counter increments, ALL section re-render counters remain 0 (proves isolation)
      # FPS counter: ~60fps during animations
      # Event logs populate correctly on card clicks/button presses
      ```

---

- [ ] 6. **Update WEB_COMPONENTS.md documentation**
      
      **What**: Extend WEB_COMPONENTS.md with comprehensive documentation for all 4 new Web Components including usage examples, props tables, performance benefits, and migration guides.
      
      **Files**:
      - Modify: `WEB_COMPONENTS.md`
      
      **Implementation notes**:
      - Add sections after existing chillers-movie-card documentation:
      - **Continue Watching Card**: usage example, props API table (itemId, title, backdropUrl, posterUrl, progress, episodeName, remainingTime, detailsUrl, className, onResume, onDetails), custom events (chillers-continue-resume, chillers-continue-details), performance benefits (progress bar animation is internal CSS, no React state updates), migration guide (ContinueWatchingCard.tsx → wrapper)
      - **Video Player**: usage example, props API (src, poster, autoplay, muted, callbacks), custom events (5 types), keyboard shortcuts table (Space, arrows, F, M), performance benefits (requestAnimationFrame timeline updates never trigger React re-renders vs React player where every timeupdate causes re-render), HLS integration (dynamic import reduces bundle), migration guide (note: simplified version for direct sources, not iframe embeds)
      - **Sports Match Card**: usage example, props API (all match data), custom events (chillers-match-click), performance benefits (reactive attribute updates without parent re-render vs React row that re-renders entire list on score updates), migration guide (SportsMatchesRow card rendering)
      - **Top 10 Card**: usage example, props API (rank, itemId, title, posterUrl, year, isPremium, detailsUrl, onClick), custom events (chillers-top10-click), performance benefits (-webkit-text-stroke number rendering is GPU-accelerated, hover animations pure CSS), migration guide (Top10Row card rendering)
      - Update performance comparison table: add rows for each component showing ~40% memory reduction, 100% re-render elimination estimates
      - Update browser support: note video features (HLS.js for non-Safari, fullscreen API, PiP requires Chrome 70+/Safari 13.1+)
      - Update test page reference: all 4 components testable at /test-wc
      - Update future enhancements: shared styles base class, WebVTT subtitles, WebSocket pattern, animation sequencing
      
      **Verify**:
      ```bash
      # Open WEB_COMPONENTS.md
      # Confirm all 4 new sections present
      # Usage examples are clear and copy-paste ready
      # Props tables complete and accurate (match @property decorators in .ts files)
      # Performance benefits explained with specific examples (timeline updates, score updates)
      # Migration guides show before/after code snippets
      # Test page reference updated to /test-wc
      # No typos or broken formatting
      ```

---

## Success Criteria

✅ All 4 Web Components render with shadow DOM isolation  
✅ React wrappers convert props and handle custom events correctly  
✅ Hover animations work via pure CSS (no GSAP dependency except where existing)  
✅ Video player timeline updates via rAF without React re-renders  
✅ Sports match cards update reactively when score attributes change  
✅ Top10 cards render with outlined number effect matching React version  
✅ /test-wc page demonstrates zero re-renders on parent state changes  
✅ TypeScript types in jsx.d.ts enable autocomplete  
✅ All components are SSR-safe (no window errors during build)  
✅ Documentation in WEB_COMPONENTS.md is comprehensive  
✅ Build completes successfully: `npm run build`  

## Performance Gains Expected

Based on the proven chillers-movie-card pattern:

| Component | React Version | Web Component | Improvement |
|-----------|---------------|---------------|-------------|
| Memory (100 cards) | ~8 MB | ~4.8 MB | 40% ↓ |
| Re-renders (parent change) | 100 | 0 | 100% ↓ |
| Layout events (hover) | ~300 | ~150 | 50% ↓ |
| Bundle size overhead | 0 | +10 KB | Minimal |
| Timeline updates (video) | 60/s React re-renders | 0 | 100% ↓ |

## Notes

- **Build requirement**: Production builds must use `npm run build:webpack` for Lit source maps (see WEB_COMPONENTS.md § Build Requirements)
- **Testing**: Manual validation via /test-wc page is the verification strategy
- **Migration**: Keep React components initially; replace incrementally per row/page
- **YouTube analogy**: Web Components provide the same isolation as YouTube mini-player — once mounted, internal state never triggers React reconciliation
