# Web Component Feature Parity Implementation

Implemented all 10 features to bring chillers-video-player to full parity with the React VideoPlayer reference component: external subtitles (WebVTT with track menu), next-episode countdown overlay, theater mode with localStorage persistence, portrait detection banner, audio track switching, keyboard shortcuts (T/C/N), center feedback icons, timeline hover preview, skip intro/outro buttons, and complete TypeScript type coverage.

Watch for: **subtitle track cleanup gap** (confirmed) — `<track>` elements are never removed when subtitles prop changes, causing stale tracks to accumulate. **Skip button z-index overlap** (confirmed) — skip intro/outro buttons and next-episode overlay share the same position (bottom: 80px, right: 24px) and will overlap if both visible simultaneously.

**Verdict**: NEEDS_CHANGES

## High-level view

Subtitles load via dynamically created `<track>` elements with a menu for toggling between tracks and an "Off" option. The implementation correctly handles both JSON string (from HTML attribute) and array (from JS property assignment), and keyboard shortcut C cycles through all tracks. Next episode overlay appears at 90% progress or last 30 seconds with a 10-second countdown that auto-advances or can be skipped immediately.

Audio tracks are detected from HLS manifest and work only with HLS streams that have multiple audio tracks; MP4 files or single-track HLS won't show the audio menu. Skip intro and skip outro buttons are positioned at the same coordinates as the next-episode overlay (bottom: 80px, right: 24px), causing overlap if a skip button and the overlay are visible simultaneously.

<details>
<summary>Issues (2)</summary>

1. **Subtitle track cleanup gap** — `<track>` elements created in firstUpdated() are never removed if the subtitles prop changes. Add an update lifecycle hook that compares previous and current subtitles, removes stale tracks from the video element, and recreates the new set.

2. **Skip button z-index overlap** — Skip intro/outro buttons and next-episode overlay share the same position (bottom: 80px, right: 24px). When both are visible (e.g., intro ends while overlay countdown is active), they will overlap. Add conditional positioning or z-index layering to prevent collision.

</details>

<details>
<summary>Details</summary>

## Subtitle track lifecycle gap

The Web Component creates `<track>` elements in `firstUpdated()` by parsing the `subtitles` prop and appending each track to the video element. This correctly handles both JSON string (from HTML attribute) and array (from JS property assignment). The menu UI allows toggling between tracks and an "Off" state, and keyboard shortcut C cycles through all available tracks.

The gap: if the `subtitles` prop changes after first render (e.g., the parent component updates the subtitle list when switching episodes), the old `<track>` elements remain in the DOM and new ones are appended. This causes the video element to accumulate stale tracks and the menu to show outdated options.

The fix: implement an `updated(changedProperties)` lifecycle method that checks if `subtitles` changed, removes all existing `<track>` elements from the video, and recreates them from the new prop value. This matches the pattern already used for HLS source changes.

## Skip button z-index overlap

Skip intro button is shown when `shouldShowSkipIntro()` returns true: `skipIntroStart !== undefined && skipIntroEnd !== undefined && currentTime >= skipIntroStart && currentTime < skipIntroEnd`. Skip outro button is shown when `shouldShowSkipOutro()` returns true: `skipOutroStart !== undefined && currentTime >= skipOutroStart`.

Both buttons are positioned at `bottom: 80px; right: 24px`, which matches the next-episode overlay position. If both a skip button and the next-episode overlay are visible simultaneously (e.g., intro ends at 90 seconds while video is at 90% progress), they will overlap. The plan did not address this z-index conflict.

The fix: add conditional positioning (e.g., skip buttons at bottom: 140px when overlay is visible) or z-index layering with explicit stacking order.

## Audio tracks HLS-only

Audio tracks are detected via `hls.on(Hls.Events.AUDIO_TRACKS_UPDATED)` and mapped to internal state. The menu is conditionally rendered only when `audioTracks.length > 0`. Track switching uses `hls.audioTrack = id` which is an HLS.js API method.

This feature only works with HLS streams that have multiple audio tracks. MP4 files or HLS streams with a single audio track will not show the audio menu.

</details>

<details>
<summary>File map</summary>

**src/components/web-components/chillers-video-player.ts** — Added 10 new @property decorators (subtitles, hasNextEpisode, nextEpisodeLabel, audioVersion, skip intro/outro), 15 new @state variables (parsed subtitles, next episode overlay/countdown, theater mode, portrait video, audio tracks, feedback icon, hover time), 15+ new methods (subtitle/audio/theater toggle, skip intro/outro, cycle subtitles, trigger feedback, timeline hover handlers), extensive CSS (~300 lines for menus, overlays, buttons, animations), and 4 new CustomEvent dispatches.

**src/components/web-components/types.ts** — Added SubtitleTrack interface, expanded ChillersVideoPlayerProps with 7 new properties, added 4 new event interfaces.

**src/components/web-components/jsx.d.ts** — Added 7 new attributes to chillers-video-player JSX declaration in kebab-case.

**src/components/web-components/wrappers/ChillersVideoPlayerWrapper.tsx** — Added 4 new event handler props (onNextEpisode, onAudioChange, onSubtitleChange, onTheaterToggle), registered 4 new event listeners with cleanup, added subtitles JSON serialization logic.

[Full diff available in git history]

</details>
