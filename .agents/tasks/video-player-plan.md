# Implementation Plan: Complete chillers-video-player Web Component

This plan covers the implementation of 10 features to bring the `chillers-video-player` Web Component to feature parity with the reference `VideoPlayer.tsx` React component.

## Context

**Current state**: The Web Component (`src/components/web-components/chillers-video-player.ts`) is ~1000 lines with basic HLS playback, quality selection, volume control, PiP, and fullscreen support.

**Reference**: The React component (`src/components/VideoPlayer.tsx`) is 1873 lines with extensive features including subtitles, next episode overlay, theater mode, skip intro/outro, audio track switching, and more.

**Technology stack**:
- Lit 3.3.3 (Web Components framework)
- HLS.js 1.5.0 (adaptive streaming)
- TypeScript 5
- Jest (testing framework)
- Next.js 16.4.6 (React 19.2.4)

**Build/Test commands**:
- Build: `npm run build`
- Test: `npm test` (Jest)
- Dev: `npm run dev`

---

## Feature 1: External Subtitles Support

**What**: Implement WebVTT subtitle loading from fileId with track selection menu, subtitle display, positioning, styling, and toggle on/off capability.

**Why first**: Subtitles are a fundamental accessibility feature and don't depend on other features. The reference component shows they load from `/api/subtitles/file/{fileId}` and are stored as `<track>` elements.

**New props**:
```typescript
@property({ type: Array }) declare subtitles: Array<{
  fileId: number;
  lang: string;
  langName?: string;
}>;
```

**New state**:
```typescript
@state() private declare activeSubtitleId: number | null;
@state() private declare showSubtitleMenu: boolean;
```

**HTML structure**: Add subtitle menu container (similar to quality menu) in controls overlay:
```html
<div class="subtitle-container">
  <button class="control-button" @click=${this.toggleSubtitleMenu}>
    <!-- CC icon SVG -->
  </button>
  <div class="subtitle-menu ${this.showSubtitleMenu ? 'show' : ''}">
    <div class="subtitle-option" @click=${() => this.setSubtitle(null)}>Off</div>
    ${this.subtitles.map(sub => html`
      <div class="subtitle-option ${sub.fileId === this.activeSubtitleId ? 'active' : ''}"
           @click=${() => this.setSubtitle(sub.fileId)}>
        ${sub.langName || sub.lang}
      </div>
    `)}
  </div>
</div>
```

**Implementation steps**:
1. Add `subtitles` property and state variables
2. Add subtitle menu CSS (position: absolute, bottom: 100%, similar to quality menu)
3. Create `toggleSubtitleMenu()` method
4. Create `setSubtitle(fileId)` method that:
   - Updates `activeSubtitleId` state
   - Finds existing `<track>` elements in video and sets `mode` to 'showing'/'hidden'
   - Dispatches `chillers-video-subtitle-change` event
5. In `firstUpdated()`, dynamically create `<track>` elements for each subtitle:
   ```typescript
   this.subtitles.forEach(sub => {
     const track = document.createElement('track');
     track.kind = 'subtitles';
     track.src = `/api/subtitles/file/${sub.fileId}`;
     track.srclang = sub.lang;
     track.label = sub.langName || sub.lang;
     track.mode = sub.fileId === this.activeSubtitleId ? 'showing' : 'hidden';
     this.videoRef.appendChild(track);
   });
   ```
6. Add subtitle menu button to controls (between quality and PiP buttons)

**New event**:
```typescript
new CustomEvent('chillers-video-subtitle-change', {
  bubbles: true,
  composed: true,
  detail: { subtitleId: number | null }
})
```

**Files**:
- `src/components/web-components/chillers-video-player.ts`

**Verify**: 
1. Run `npm run build` - should compile without errors
2. Manual test: Load player with subtitles prop, verify menu appears, verify track selection works
3. Console: Check that `chillers-video-subtitle-change` event fires

---

## Feature 2: Next Episode Overlay

**What**: Show countdown overlay at 90% progress (or last 30 seconds), with skip button and auto-advance on countdown end.

**Why second**: Depends only on time tracking (already implemented) and doesn't interfere with other features.

**New props**:
```typescript
@property({ type: Boolean }) declare hasNextEpisode: boolean;
@property() declare nextEpisodeLabel?: string;
```

**New state**:
```typescript
@state() private declare showNextOverlay: boolean;
@state() private declare nextCountdown: number | null; // seconds remaining
```

**HTML structure**: Add overlay outside controls (before closing `</div>` of video-container):
```html
${this.showNextOverlay ? html`
  <div class="next-episode-overlay">
    <div class="next-episode-content">
      <p class="next-episode-title">
        ${this.nextEpisodeLabel || 'Next Episode'}
      </p>
      <div class="next-episode-actions">
        <button class="next-episode-button" @click=${this.skipToNext}>
          Play Now
        </button>
        ${this.nextCountdown !== null ? html`
          <p class="next-episode-countdown">
            Starting in ${this.nextCountdown}s
          </p>
        ` : ''}
        <button class="next-episode-cancel" @click=${this.cancelNext}>
          Cancel
        </button>
      </div>
    </div>
  </div>
` : ''}
```

**CSS**:
```css
.next-episode-overlay {
  position: absolute;
  bottom: 80px;
  right: 24px;
  background: rgba(28, 28, 30, 0.95);
  backdrop-filter: blur(16px);
  border-radius: 12px;
  padding: 20px;
  min-width: 280px;
  z-index: 15;
  animation: slideInRight 0.3s ease;
}

@keyframes slideInRight {
  from { opacity: 0; transform: translateX(20px); }
  to { opacity: 1; transform: translateX(0); }
}
```

**Implementation steps**:
1. Add props and state
2. In the time update animation loop (or timeupdate handler), check if:
   - `hasNextEpisode === true`
   - `currentTime >= duration * 0.9` OR `duration - currentTime <= 30`
   - Set `showNextOverlay = true` and start countdown with `nextCountdown = 10`
3. Create countdown interval in `updated()` lifecycle:
   ```typescript
   if (this.nextCountdown !== null && this.nextCountdown > 0) {
     setTimeout(() => {
       this.nextCountdown! -= 1;
       if (this.nextCountdown === 0) {
         this.skipToNext();
       }
     }, 1000);
   }
   ```
4. Create `skipToNext()` method that dispatches event and resets state
5. Create `cancelNext()` method that hides overlay and clears countdown
6. Add overlay CSS styles

**New event**:
```typescript
new CustomEvent('chillers-video-next-episode', {
  bubbles: true,
  composed: true,
  detail: { currentTime: this.currentTime }
})
```

**Files**:
- `src/components/web-components/chillers-video-player.ts`

**Verify**: 
1. Run `npm run build` - should compile without errors
2. Manual test: Load video with `hasNextEpisode="true"`, seek to 90%, verify overlay appears with countdown
3. Console: Check that `chillers-video-next-episode` event fires when countdown completes or button clicked

---

## Feature 3: Theater Mode

**What**: Toggle between normal and theater mode (wider player with dimmed background), save preference, add button to controls.

**Why third**: Independent feature, adds visual enhancement without complex logic.

**New state**:
```typescript
@state() private declare isTheater: boolean;
```

**Implementation steps**:
1. Add `isTheater` state, initialize to `false`
2. On `connectedCallback`, read from localStorage:
   ```typescript
   this.isTheater = localStorage.getItem('chillers_theater_mode') === 'true';
   ```
3. Create `toggleTheater()` method:
   - Toggle `isTheater` state
   - Save to localStorage
   - Dispatch `chillers-video-theater-toggle` event
4. Add CSS class to `:host`:
   ```css
   :host(.theater-mode) {
     max-width: 95vw;
     margin: 0 auto;
   }
   ```
5. In `render()`, conditionally add class:
   ```typescript
   updated() {
     if (this.isTheater) {
       this.classList.add('theater-mode');
     } else {
       this.classList.remove('theater-mode');
     }
   }
   ```
6. Add theater button to controls (between PiP and fullscreen):
   ```html
   <button class="control-button" @click=${this.toggleTheater}>
     <!-- Theater icon SVG -->
   </button>
   ```

**New event**:
```typescript
new CustomEvent('chillers-video-theater-toggle', {
  bubbles: true,
  composed: true,
  detail: { isTheater: boolean }
})
```

**Files**:
- `src/components/web-components/chillers-video-player.ts`

**Verify**: 
1. Run `npm run build` - should compile without errors
2. Manual test: Click theater button, verify player width changes and preference persists on page reload
3. Console: Check that `chillers-video-theater-toggle` event fires

---

## Feature 4: Portrait Mode Detection

**What**: Detect portrait video orientation, show dismissible "rotate device" prompt on mobile devices only.

**Why fourth**: Enhancement for mobile UX, doesn't depend on other features.

**New state**:
```typescript
@state() private declare isPortraitVideo: boolean;
@state() private declare showRotatePrompt: boolean;
```

**HTML structure**: Add prompt overlay (after center play button):
```html
${this.showRotatePrompt && this.isPortraitVideo ? html`
  <div class="rotate-prompt">
    <div class="rotate-prompt-content">
      <svg class="rotate-icon" viewBox="0 0 24 24">
        <!-- Rotate device icon -->
      </svg>
      <p>Rotate your device for better viewing</p>
      <button class="rotate-dismiss" @click=${() => this.showRotatePrompt = false}>
        Dismiss
      </button>
    </div>
  </div>
` : ''}
```

**CSS**:
```css
.rotate-prompt {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: rgba(0, 0, 0, 0.9);
  padding: 24px;
  border-radius: 12px;
  text-align: center;
  z-index: 20;
}
```

**Implementation steps**:
1. Add state variables
2. In `firstUpdated()` after video loads metadata, check video dimensions:
   ```typescript
   video.addEventListener('loadedmetadata', () => {
     const videoWidth = video.videoWidth;
     const videoHeight = video.videoHeight;
     this.isPortraitVideo = videoHeight > videoWidth;
     
     // Only show prompt on mobile
     const isMobile = window.innerWidth < 768;
     if (this.isPortraitVideo && isMobile) {
       this.showRotatePrompt = true;
     }
   });
   ```
3. Add prompt HTML and CSS
4. Add dismiss button handler

**Files**:
- `src/components/web-components/chillers-video-player.ts`

**Verify**: 
1. Run `npm run build` - should compile without errors
2. Manual test: Load portrait video on mobile viewport (<768px), verify prompt appears
3. Manual test: Dismiss prompt, verify it disappears and doesn't reappear on this session

---

## Feature 5: Audio/Language Switching

**What**: Support multiple audio tracks (fr, vostfr, en) with audio track menu and change events.

**Why fifth**: Core playback feature, needs HLS manifest parsing (already implemented for quality levels).

**New props**:
```typescript
@property() declare audioVersion?: 'fr' | 'vostfr' | 'en';
```

**New state**:
```typescript
@state() private declare audioTracks: Array<{ index: number; label: string; lang: string }>;
@state() private declare currentAudioTrack: number;
@state() private declare showAudioMenu: boolean;
```

**HTML structure**: Add audio menu (similar to quality/subtitle menus):
```html
<div class="audio-container">
  <button class="control-button" @click=${this.toggleAudioMenu}>
    <!-- Audio/Language icon SVG -->
  </button>
  <div class="audio-menu ${this.showAudioMenu ? 'show' : ''}">
    ${this.audioTracks.map(track => html`
      <div class="audio-option ${track.index === this.currentAudioTrack ? 'active' : ''}"
           @click=${() => this.changeAudioTrack(track.index)}>
        ${track.label}
      </div>
    `)}
  </div>
</div>
```

**Implementation steps**:
1. Add props and state
2. In HLS setup (`setupHls`), listen for audio track list:
   ```typescript
   hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, (_event, data) => {
     if (data && data.audioTracks) {
       this.audioTracks = data.audioTracks.map((t, idx) => ({
         index: idx,
         label: t.name || t.lang || `Track ${idx + 1}`,
         lang: t.lang || 'unknown'
       }));
     }
   });
   ```
3. Create `changeAudioTrack(index)` method:
   ```typescript
   private changeAudioTrack(index: number) {
     if (this.hlsRef) {
       this.hlsRef.audioTrack = index;
       this.currentAudioTrack = index;
     }
     this.showAudioMenu = false;
     this.dispatchEvent(
       new CustomEvent('chillers-video-audio-change', {
         bubbles: true,
         composed: true,
         detail: { audioTrack: index, lang: this.audioTracks[index]?.lang }
       })
     );
   }
   ```
4. Add audio menu button to controls (after subtitle button)
5. Add audio menu CSS (consistent with quality/subtitle menus)

**New event**:
```typescript
new CustomEvent('chillers-video-audio-change', {
  bubbles: true,
  composed: true,
  detail: { audioTrack: number; lang: string }
})
```

**Files**:
- `src/components/web-components/chillers-video-player.ts`

**Verify**: 
1. Run `npm run build` - should compile without errors
2. Manual test: Load HLS stream with multiple audio tracks, verify menu appears with options
3. Console: Check that `chillers-video-audio-change` event fires when track changed

---

## Feature 6: Enhanced Keyboard Shortcuts

**What**: Add keyboard shortcuts: T (theater mode), C (captions toggle), N (next episode) to existing Space/Arrow/F/M shortcuts.

**Why sixth**: Builds on features 1-3, improves accessibility.

**Implementation steps**:
1. In `setupKeyboardShortcuts()` method (already exists), add new cases to the switch statement:
   ```typescript
   case 'KeyT':
     e.preventDefault();
     this.toggleTheater();
     break;
   case 'KeyC':
     e.preventDefault();
     if (this.subtitles.length > 0) {
       const nextSub = this.activeSubtitleId === null 
         ? this.subtitles[0].fileId 
         : null;
       this.setSubtitle(nextSub);
     }
     break;
   case 'KeyN':
     e.preventDefault();
     if (this.hasNextEpisode && this.showNextOverlay) {
       this.skipToNext();
     }
     break;
   ```
2. Document shortcuts in a keyboard shortcut help overlay (optional but recommended):
   - Add state: `@state() private declare showKeyboardHelp: boolean;`
   - Add '?' key handler to toggle help
   - Add help modal overlay with shortcut list

**Files**:
- `src/components/web-components/chillers-video-player.ts`

**Verify**: 
1. Run `npm run build` - should compile without errors
2. Manual test: Press T, C, N keys and verify they trigger correct actions
3. Test that shortcuts don't fire when typing in input/textarea (already prevented in existing code)

---

## Feature 7: Improved UI/UX

**What**: Add center feedback icons for play/pause/seek (animated), hover preview on timeline (time display), and skip intro/outro buttons.

**Why seventh**: Enhances user experience, builds on existing UI.

**New props**:
```typescript
@property({ type: Number }) declare skipIntroStart?: number;
@property({ type: Number }) declare skipIntroEnd?: number;
@property({ type: Number }) declare skipOutroStart?: number;
```

**New state**:
```typescript
@state() private declare centerFeedback: { icon: 'play' | 'pause' | 'forward' | 'backward'; key: number } | null;
@state() private declare hoverTime: number | null;
@state() private declare hoverPos: number;
@state() private declare showSkipIntro: boolean;
@state() private declare showSkipOutro: boolean;
```

**HTML structure**:

Center feedback (after loading spinner):
```html
${this.centerFeedback ? html`
  <div class="center-feedback" key=${this.centerFeedback.key}>
    ${this.centerFeedback.icon === 'play' ? html`<svg>...</svg>` : ''}
    ${this.centerFeedback.icon === 'pause' ? html`<svg>...</svg>` : ''}
    ${this.centerFeedback.icon === 'forward' ? html`<div>+10s</div>` : ''}
    ${this.centerFeedback.icon === 'backward' ? html`<div>-10s</div>` : ''}
  </div>
` : ''}
```

Timeline hover preview (in timeline-container):
```html
${this.hoverTime !== null ? html`
  <div class="timeline-tooltip" style="left: ${this.hoverPos}px">
    ${this.formatTime(this.hoverTime)}
  </div>
` : ''}
```

Skip intro button (in controls overlay, above timeline):
```html
${this.showSkipIntro ? html`
  <button class="skip-intro-button" @click=${this.skipIntro}>
    Skip Intro →
  </button>
` : ''}
```

**CSS**:
```css
.center-feedback {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 80px;
  height: 80px;
  background: rgba(0, 0, 0, 0.7);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  animation: feedbackPulse 0.6s ease;
  pointer-events: none;
  z-index: 15;
}

@keyframes feedbackPulse {
  0% { opacity: 0; transform: translate(-50%, -50%) scale(0.8); }
  50% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
  100% { opacity: 0; transform: translate(-50%, -50%) scale(1.1); }
}

.timeline-tooltip {
  position: absolute;
  bottom: 100%;
  transform: translateX(-50%);
  background: rgba(0, 0, 0, 0.9);
  color: white;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  margin-bottom: 8px;
  pointer-events: none;
  white-space: nowrap;
}

.skip-intro-button {
  position: absolute;
  bottom: 80px;
  right: 24px;
  background: rgba(255, 255, 255, 0.95);
  color: #000;
  border: none;
  padding: 10px 20px;
  border-radius: 6px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  z-index: 15;
}

.skip-intro-button:hover {
  background: white;
  transform: scale(1.05);
}
```

**Implementation steps**:
1. Add props and state
2. Create `triggerFeedback(icon)` method:
   ```typescript
   private triggerFeedback(icon: 'play' | 'pause' | 'forward' | 'backward') {
     this.centerFeedback = { icon, key: Date.now() };
     setTimeout(() => {
       this.centerFeedback = null;
     }, 600);
   }
   ```
3. Call `triggerFeedback` in `togglePlay()`, `seek()` methods
4. Add timeline hover handlers:
   ```typescript
   private handleTimelineMouseMove(e: MouseEvent) {
     const rect = e.currentTarget.getBoundingClientRect();
     const percent = (e.clientX - rect.left) / rect.width;
     this.hoverPos = e.clientX - rect.left;
     this.hoverTime = percent * this.duration;
   }
   
   private handleTimelineMouseLeave() {
     this.hoverTime = null;
   }
   ```
5. Add skip intro/outro logic in time update:
   ```typescript
   if (this.skipIntroStart && this.skipIntroEnd) {
     this.showSkipIntro = this.currentTime >= this.skipIntroStart 
                       && this.currentTime < this.skipIntroEnd;
   }
   if (this.skipOutroStart) {
     this.showSkipOutro = this.currentTime >= this.skipOutroStart;
   }
   ```
6. Create `skipIntro()` and `skipOutro()` methods that seek to end of segment

**Files**:
- `src/components/web-components/chillers-video-player.ts`

**Verify**: 
1. Run `npm run build` - should compile without errors
2. Manual test: Play/pause video, verify center icon appears and fades
3. Manual test: Hover over timeline, verify timestamp tooltip follows cursor
4. Manual test: Load video with skipIntroStart/End props, verify button appears at correct time

---

## Feature 8: Type System Updates - New Props

**What**: Update TypeScript types in `types.ts` to include all new properties.

**Why eighth**: Type safety ensures all new props are properly defined for consumers.

**Implementation steps**:
1. Update `ChillersVideoPlayerProps` interface in `src/components/web-components/types.ts`:
   ```typescript
   export interface ChillersVideoPlayerProps {
     src: string;
     poster?: string;
     autoplay?: boolean;
     muted?: boolean;
     // NEW: Subtitles
     subtitles?: Array<{
       fileId: number;
       lang: string;
       langName?: string;
     }>;
     // NEW: Next episode
     hasNextEpisode?: boolean;
     nextEpisodeLabel?: string;
     // NEW: Audio/Language
     audioVersion?: 'fr' | 'vostfr' | 'en';
     // NEW: Skip intro/outro
     skipIntroStart?: number;
     skipIntroEnd?: number;
     skipOutroStart?: number;
   }
   ```

2. Add new event interfaces:
   ```typescript
   export interface ChillersVideoSubtitleChangeEvent extends CustomEvent {
     detail: { subtitleId: number | null };
   }

   export interface ChillersVideoNextEpisodeEvent extends CustomEvent {
     detail: { currentTime: number };
   }

   export interface ChillersVideoAudioChangeEvent extends CustomEvent {
     detail: { audioTrack: number; lang: string };
   }

   export interface ChillersVideoTheaterToggleEvent extends CustomEvent {
     detail: { isTheater: boolean };
   }
   ```

**Files**:
- `src/components/web-components/types.ts`

**Verify**: 
1. Run `npm run build` - should compile without TypeScript errors
2. Check that no type errors appear in IDE for the updated interface

---

## Feature 9: Type System Updates - JSX Declarations

**What**: Update `jsx.d.ts` to include new props and attributes for React/JSX consumers.

**Why ninth**: Ensures React components can use the Web Component with full type safety.

**Implementation steps**:
1. Update `chillers-video-player` declaration in `src/components/web-components/jsx.d.ts`:
   ```typescript
   'chillers-video-player': React.DetailedHTMLProps<
     React.HTMLAttributes<HTMLElement>,
     HTMLElement
   > & {
     src?: string;
     poster?: string;
     autoplay?: boolean;
     muted?: boolean;
     // NEW: Subtitles (note: arrays/objects passed as properties, not attributes)
     subtitles?: Array<{
       fileId: number;
       lang: string;
       langName?: string;
     }>;
     // NEW: Next episode
     'has-next-episode'?: boolean;
     'next-episode-label'?: string;
     // NEW: Audio/Language
     'audio-version'?: 'fr' | 'vostfr' | 'en';
     // NEW: Skip intro/outro
     'skip-intro-start'?: number;
     'skip-intro-end'?: number;
     'skip-outro-start'?: number;
     class?: string;
   };
   ```

**Files**:
- `src/components/web-components/jsx.d.ts`

**Verify**: 
1. Run `npm run build` - should compile without TypeScript errors
2. Verify React component can import and use the updated types

---

## Feature 10: Wrapper Component Updates

**What**: Update `ChillersVideoPlayerWrapper.tsx` to handle new props and events.

**Why last**: This is the bridge between React and the Web Component, requires all previous features to be implemented.

**Implementation steps**:
1. Update `WrapperProps` interface in `src/components/web-components/wrappers/ChillersVideoPlayerWrapper.tsx`:
   ```typescript
   interface WrapperProps extends ChillersVideoPlayerProps {
     // Existing event handlers
     onPlay?: (detail: { currentTime: number; duration: number }) => void;
     onPause?: (detail: { currentTime: number; duration: number }) => void;
     onEnded?: (detail: { currentTime: number; duration: number }) => void;
     onTimeUpdate?: (detail: { currentTime: number; duration: number }) => void;
     onError?: (detail: { error: string; currentTime: number; duration: number }) => void;
     // NEW event handlers
     onSubtitleChange?: (detail: { subtitleId: number | null }) => void;
     onNextEpisode?: (detail: { currentTime: number }) => void;
     onAudioChange?: (detail: { audioTrack: number; lang: string }) => void;
     onTheaterToggle?: (detail: { isTheater: boolean }) => void;
     className?: string;
   }
   ```

2. Add event listeners for new events:
   ```typescript
   const stableOnSubtitleChange = useCallback((e: Event) => {
     if (onSubtitleChange) {
       onSubtitleChange((e as CustomEvent).detail);
     }
   }, [onSubtitleChange]);

   const stableOnNextEpisode = useCallback((e: Event) => {
     if (onNextEpisode) {
       onNextEpisode((e as CustomEvent).detail);
     }
   }, [onNextEpisode]);

   const stableOnAudioChange = useCallback((e: Event) => {
     if (onAudioChange) {
       onAudioChange((e as CustomEvent).detail);
     }
   }, [onAudioChange]);

   const stableOnTheaterToggle = useCallback((e: Event) => {
     if (onTheaterToggle) {
       onTheaterToggle((e as CustomEvent).detail);
     }
   }, [onTheaterToggle]);
   ```

3. Register new event listeners in useEffect:
   ```typescript
   useEffect(() => {
     const el = ref.current;
     if (!el) return;

     // Existing listeners...
     el.addEventListener('chillers-video-subtitle-change', stableOnSubtitleChange);
     el.addEventListener('chillers-video-next-episode', stableOnNextEpisode);
     el.addEventListener('chillers-video-audio-change', stableOnAudioChange);
     el.addEventListener('chillers-video-theater-toggle', stableOnTheaterToggle);

     return () => {
       // Existing cleanup...
       el.removeEventListener('chillers-video-subtitle-change', stableOnSubtitleChange);
       el.removeEventListener('chillers-video-next-episode', stableOnNextEpisode);
       el.removeEventListener('chillers-video-audio-change', stableOnAudioChange);
       el.removeEventListener('chillers-video-theater-toggle', stableOnTheaterToggle);
     };
   }, [/* add new stable callbacks to deps */]);
   ```

4. Pass new props to Web Component (note: complex props like arrays must be set via property, not attribute):
   ```typescript
   useEffect(() => {
     const el = ref.current;
     if (!el) return;
     
     // Set complex props via property assignment
     if (props.subtitles) {
       (el as any).subtitles = props.subtitles;
     }
   }, [props.subtitles]);
   ```

5. Update JSX return to include new attribute props:
   ```tsx
   return (
     <chillers-video-player
       ref={ref}
       class={className}
       src={props.src}
       poster={props.poster}
       autoplay={props.autoplay}
       muted={props.muted}
       has-next-episode={props.hasNextEpisode}
       next-episode-label={props.nextEpisodeLabel}
       audio-version={props.audioVersion}
       skip-intro-start={props.skipIntroStart}
       skip-intro-end={props.skipIntroEnd}
       skip-outro-start={props.skipOutroStart}
     />
   );
   ```

**Files**:
- `src/components/web-components/wrappers/ChillersVideoPlayerWrapper.tsx`

**Verify**: 
1. Run `npm run build` - should compile without errors
2. Run `npm test` - all existing tests should still pass
3. Manual test: Import and use wrapper in a React component, verify all props and events work
4. Check that subtitles array is properly passed and accessible in the Web Component

---

## Post-Implementation Testing Plan

After all 10 features are implemented, perform the following comprehensive tests:

### Unit Tests (Jest)
Create `src/components/web-components/__tests__/chillers-video-player.test.ts`:

```typescript
import { ChillersVideoPlayer } from '../chillers-video-player';

describe('ChillersVideoPlayer', () => {
  let element: ChillersVideoPlayer;

  beforeEach(() => {
    element = document.createElement('chillers-video-player') as ChillersVideoPlayer;
    document.body.appendChild(element);
  });

  afterEach(() => {
    document.body.removeChild(element);
  });

  it('should register custom element', () => {
    expect(customElements.get('chillers-video-player')).toBeDefined();
  });

  it('should accept src property', () => {
    element.src = 'https://example.com/video.m3u8';
    expect(element.src).toBe('https://example.com/video.m3u8');
  });

  it('should accept subtitles array', () => {
    const subtitles = [
      { fileId: 1, lang: 'fr', langName: 'Français' },
      { fileId: 2, lang: 'en', langName: 'English' }
    ];
    element.subtitles = subtitles;
    expect(element.subtitles).toEqual(subtitles);
  });

  it('should emit chillers-video-subtitle-change event', (done) => {
    element.addEventListener('chillers-video-subtitle-change', (e: Event) => {
      const detail = (e as CustomEvent).detail;
      expect(detail).toHaveProperty('subtitleId');
      done();
    });
    // Trigger subtitle change programmatically
  });

  // Additional tests for each feature...
});
```

**Verify**: Run `npm test` and ensure all tests pass.

### Integration Tests
1. Create a test page in `src/app/test-video-player/page.tsx`:
   ```tsx
   'use client';
   import ChillersVideoPlayerWrapper from '@/components/web-components/wrappers/ChillersVideoPlayerWrapper';

   export default function TestPage() {
     return (
       <div className="p-8">
         <h1>Video Player Test</h1>
         <ChillersVideoPlayerWrapper
           src="https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8"
           poster="https://via.placeholder.com/1280x720"
           autoplay={false}
           muted={false}
           subtitles={[
             { fileId: 1, lang: 'fr', langName: 'Français' },
             { fileId: 2, lang: 'en', langName: 'English' }
           ]}
           hasNextEpisode={true}
           nextEpisodeLabel="S01E02"
           skipIntroStart={10}
           skipIntroEnd={30}
           onPlay={(detail) => console.log('Play:', detail)}
           onSubtitleChange={(detail) => console.log('Subtitle change:', detail)}
           onNextEpisode={(detail) => console.log('Next episode:', detail)}
           onTheaterToggle={(detail) => console.log('Theater toggle:', detail)}
         />
       </div>
     );
   }
   ```

2. Manual test checklist:
   - [ ] Video loads and plays
   - [ ] Subtitles menu appears and tracks can be selected
   - [ ] Next episode overlay appears at 90% progress
   - [ ] Theater mode button toggles wider layout
   - [ ] Portrait detection works on mobile
   - [ ] Audio tracks menu appears (if stream has multiple audio tracks)
   - [ ] Keyboard shortcuts work (Space, T, C, N, Arrow keys)
   - [ ] Center feedback animations appear on play/pause/seek
   - [ ] Timeline hover shows time preview
   - [ ] Skip intro button appears between skipIntroStart and skipIntroEnd
   - [ ] All events fire in console

**Verify**: Run `npm run dev`, navigate to `/test-video-player`, perform all manual tests.

### Browser Compatibility Tests
Test in:
- Chrome/Edge (latest)
- Firefox (latest)
- Safari (iOS and macOS)
- Mobile browsers (Chrome Android, Safari iOS)

### Performance Tests
1. Check bundle size: `npm run build` and inspect `.next/static/chunks/`
2. Verify HLS.js is not in initial bundle (dynamic import)
3. Test memory usage with long playback sessions
4. Test with slow 3G connection throttling

---

## Implementation Order Summary

1. **Feature 1: External Subtitles** - Foundation for accessibility
2. **Feature 2: Next Episode Overlay** - Core UX for series playback
3. **Feature 3: Theater Mode** - Independent visual enhancement
4. **Feature 4: Portrait Detection** - Mobile UX improvement
5. **Feature 5: Audio/Language Switching** - Core playback feature
6. **Feature 6: Keyboard Shortcuts** - Builds on features 1-3
7. **Feature 7: Improved UI/UX** - Polish and refinement
8. **Feature 8: Type Updates (types.ts)** - Type safety layer
9. **Feature 9: JSX Declarations** - React integration types
10. **Feature 10: Wrapper Updates** - Final integration bridge

Each feature leaves the codebase in a buildable, testable state.

---

## Success Criteria

- All 10 features implemented and working
- `npm run build` completes without errors
- `npm test` passes all tests
- All new events fire correctly with proper detail payloads
- TypeScript types are complete and accurate
- Wrapper component properly bridges React and Web Component
- Manual testing confirms all features work as expected
- Code follows existing Lit patterns (css``, html``, @property, @state)
- Shadow DOM compatibility maintained
- HLS.js integration remains unchanged
- No ads/downloads logic added (per constraints)
