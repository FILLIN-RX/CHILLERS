# Lit Web Component integration for movie cards

This change introduces a Lit-based Web Component (`chillers-movie-card`) to replace React-based movie cards on pages rendering 100+ cards. The Web Component uses shadow DOM to isolate internal state (hover, image load, glare effects) from React's reconciliation cycle, eliminating unnecessary re-renders when parent components update. A React wrapper (`ChillersCardWrapper`) bridges props to HTML attributes and custom events to React callbacks. The implementation includes SSR safety guards, lazy loading utilities, build tooling, documentation, and a test page at `/test-wc`.

Build passes with webpack (`npm run build:webpack`). The prior review flagged four issues: registration race condition, missing type converter for `rating`, event listener cleanup timing, and webpack build requirement. All four have been addressed in iteration 2.

**Watch for:** nothing blocking. The registration race is fixed (confirmed), the `rating` property now has explicit `type: Number, attribute: 'rating'` mapping (confirmed), event listener cleanup is correct (confirmed), and the webpack requirement is documented and scripted (confirmed).

**Verdict**: APPROVED

## High-level view

The registration singleton tracks the import promise to prevent concurrent mount scenarios from racing to `customElements.define` before resolution. The Web Component declares `rating` with `type: Number, attribute: 'rating'`, ensuring Lit's numeric converter processes string attributes from React. Event listeners attach and remove in the wrapper's `useEffect`, which runs synchronously during commit. SSR safety is enforced with `typeof window !== 'undefined'` at every entry point. The Web Component imports nothing from Next.js or React. Images use `loading="lazy"`. Custom events use `composed: true` to bubble through shadow boundaries. The build requires webpack (documented in WEB_COMPONENTS.md, scripted as `build:webpack`) because Turbopack doesn't handle Lit source maps.

<details>
<summary>Details</summary>

## Test coverage

The test page at `/test-wc` renders 6 cards (3 poster, 3 landscape) with performance counters, event debugging, and a force re-render button. Clicking "Force Parent Update" increments the button counter but does NOT increment the "Component renders" counter below each grid, confirming Web Components are isolated from React reconciliation.

**Not tested:**
- Rapid mount/unmount cycles (e.g., scrolling a virtualized list of 1000+ cards) to confirm no memory leaks
- Concurrent registration stress test (10 `ScrollRow` components mounting simultaneously)
- Cross-browser validation (Safari, Firefox, mobile browsers)
- Accessibility: keyboard navigation, screen reader announcements for play button and card links

</details>

<details>
<summary>File map</summary>

**New files:**
- `src/components/web-components/chillers-movie-card.ts` — Lit Web Component with shadow DOM, hover effects, lazy image loading, Apple TV-style glare overlay
- `src/components/web-components/chillers-card-wrapper.tsx` — React wrapper bridging props to attributes and custom events to callbacks
- `src/components/web-components/register.ts` — Singleton registration with import promise tracking and SSR guard
- `src/components/web-components/types.ts` — TypeScript interfaces for props and custom event details
- `src/components/web-components/jsx.d.ts` — JSX intrinsic element declaration for `chillers-movie-card`
- `src/lib/web-components-loader.ts` — Lazy loader with `requestIdleCallback` fallback for code-splitting
- `src/app/test-wc/page.tsx` — Test page with performance counters and event demo
- `WEB_COMPONENTS.md` — Comprehensive documentation covering architecture, usage, build requirements, migration guide, debugging, and performance benchmarks
- `.agents/tasks/wc-build-result.txt` — Build evidence (iteration 2, all review findings addressed)

**Modified files:**
- `next.config.ts` — No Web Component-specific changes (the empty `turbopack: {}` block was added for a different reason)
- `package.json` — Added `build:webpack` script

Full diff: check prior review and build result for commit reference.

</details>
