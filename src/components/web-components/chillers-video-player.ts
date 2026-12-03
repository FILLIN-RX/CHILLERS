import { LitElement, html, css } from 'lit';
import { property, state } from 'lit/decorators.js';
import type Hls from 'hls.js';

export class ChillersVideoPlayer extends LitElement {
  @property() declare src: string;
  @property() declare poster?: string;
  @property({ type: Boolean }) declare autoplay: boolean;
  @property({ type: Boolean }) declare muted: boolean;
  @property() declare subtitles?: string; // JSON string
  @property({ type: Boolean, attribute: 'has-next-episode' }) declare hasNextEpisode: boolean;
  @property({ attribute: 'next-episode-label' }) declare nextEpisodeLabel?: string;
  @property({ attribute: 'audio-version' }) declare audioVersion?: string;
  @property({ type: Number, attribute: 'skip-intro-start' }) declare skipIntroStart?: number;
  @property({ type: Number, attribute: 'skip-intro-end' }) declare skipIntroEnd?: number;
  @property({ type: Number, attribute: 'skip-outro-start' }) declare skipOutroStart?: number;

  @state() private declare isPlaying: boolean;
  @state() private declare currentTime: number;
  @state() private declare duration: number;
  @state() private declare bufferedPercent: number;
  @state() private declare volume: number;
  @state() private declare showControls: boolean;
  @state() private declare qualityLevels: Array<{ index: number; height: number; label: string }>;
  @state() private declare currentQuality: number;
  @state() private declare showQualityMenu: boolean;
  @state() private declare isFullscreen: boolean;
  @state() private declare isPiP: boolean;
  @state() private declare isBuffering: boolean;

  // New state for subtitles
  @state() private declare parsedSubtitles: Array<{ id: number; label: string; url: string; lang: string }>;
  @state() private declare activeSubId: number | null;
  @state() private declare showSubtitleMenu: boolean;

  // New state for next episode
  @state() private declare showNextEpisodeOverlay: boolean;
  @state() private declare nextEpisodeCountdown: number;

  // New state for theater mode
  @state() private declare isTheaterMode: boolean;

  // New state for portrait detection
  @state() private declare isPortraitVideo: boolean;
  @state() private declare portraitPromptDismissed: boolean;

  // New state for audio tracks
  @state() private declare audioTracks: Array<{ id: number; name: string; lang: string }>;
  @state() private declare currentAudioTrack: number;
  @state() private declare showAudioMenu: boolean;

  // New state for improved UI/UX
  @state() private declare feedbackIcon: { type: 'play' | 'pause' | 'forward' | 'backward'; key: number } | null;
  @state() private declare hoverTime: number | null;
  @state() private declare hoverX: number | null;

  private videoRef?: HTMLVideoElement;
  private hlsRef?: Hls;
  private animationFrameId?: number;
  private hideControlsTimer?: number;
  private timeUpdateDebounceTimer?: number;
  private keydownListener?: (e: KeyboardEvent) => void;
  private nextEpisodeCountdownInterval?: number;

  static styles = css`
    :host {
      display: block;
      position: relative;
      width: 100%;
      background: #000;
      border-radius: 12px;
      overflow: hidden;
    }

    .video-container {
      position: relative;
      width: 100%;
      aspect-ratio: 16/9;
      background: #000;
    }

    video {
      width: 100%;
      height: 100%;
      display: block;
    }

    .controls-overlay {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      padding: 24px 16px 16px;
      background: linear-gradient(
        to top,
        rgba(0, 0, 0, 0.9) 0%,
        rgba(0, 0, 0, 0.6) 50%,
        rgba(0, 0, 0, 0) 100%
      );
      transition: opacity 0.3s ease, transform 0.3s ease;
      z-index: 10;
    }

    .controls-overlay.hidden {
      opacity: 0;
      transform: translateY(20px);
      pointer-events: none;
    }

    /* Timeline container */
    .timeline-container {
      width: 100%;
      margin-bottom: 12px;
      position: relative;
    }

    .timeline {
      width: 100%;
      height: 6px;
      background: rgba(255, 255, 255, 0.2);
      border-radius: 3px;
      position: relative;
      cursor: pointer;
      overflow: hidden;
    }

    .timeline:hover {
      height: 8px;
    }

    .buffer-bar {
      position: absolute;
      left: 0;
      top: 0;
      height: 100%;
      background: rgba(255, 255, 255, 0.4);
      pointer-events: none;
      border-radius: 3px;
    }

    .progress-bar {
      position: absolute;
      left: 0;
      top: 0;
      height: 100%;
      background: #ef4444;
      pointer-events: none;
      border-radius: 3px;
    }

    .scrubber {
      position: absolute;
      top: 50%;
      transform: translate(-50%, -50%);
      width: 16px;
      height: 16px;
      background: white;
      border-radius: 50%;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.2s ease;
    }

    .timeline:hover .scrubber {
      opacity: 1;
    }

    /* Controls row */
    .controls-row {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .controls-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .controls-right {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-left: auto;
    }

    .control-button {
      background: none;
      border: none;
      color: white;
      cursor: pointer;
      padding: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 6px;
      transition: background 0.2s ease;
      min-width: 40px;
      height: 40px;
    }

    .control-button:hover {
      background: rgba(255, 255, 255, 0.1);
    }

    .control-button svg {
      width: 24px;
      height: 24px;
      fill: white;
    }

    .play-button svg {
      width: 28px;
      height: 28px;
    }

    .time-display {
      color: white;
      font-size: 14px;
      font-weight: 500;
      white-space: nowrap;
      min-width: 100px;
      text-align: center;
    }

    /* Volume control */
    .volume-container {
      position: relative;
      display: flex;
      align-items: center;
    }

    .volume-slider-container {
      position: absolute;
      bottom: 100%;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(28, 28, 30, 0.95);
      backdrop-filter: blur(12px);
      padding: 12px 8px;
      border-radius: 8px;
      margin-bottom: 8px;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.2s ease;
    }

    .volume-container:hover .volume-slider-container {
      opacity: 1;
      pointer-events: all;
    }

    .volume-slider {
      -webkit-appearance: none;
      appearance: none;
      width: 80px;
      height: 4px;
      background: rgba(255, 255, 255, 0.3);
      border-radius: 2px;
      outline: none;
      transform: rotate(-90deg);
      transform-origin: center;
    }

    .volume-slider::-webkit-slider-thumb {
      -webkit-appearance: none;
      appearance: none;
      width: 14px;
      height: 14px;
      background: white;
      border-radius: 50%;
      cursor: pointer;
    }

    .volume-slider::-moz-range-thumb {
      width: 14px;
      height: 14px;
      background: white;
      border-radius: 50%;
      cursor: pointer;
      border: none;
    }

    /* Quality menu */
    .quality-container {
      position: relative;
    }

    .quality-menu {
      position: absolute;
      bottom: 100%;
      right: 0;
      background: rgba(28, 28, 30, 0.95);
      backdrop-filter: blur(12px);
      border-radius: 8px;
      margin-bottom: 8px;
      min-width: 120px;
      max-height: 300px;
      overflow-y: auto;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.2s ease;
    }

    .quality-menu.show {
      opacity: 1;
      pointer-events: all;
    }

    .quality-option {
      padding: 12px 16px;
      color: white;
      cursor: pointer;
      transition: background 0.2s ease;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 14px;
    }

    .quality-option:hover {
      background: rgba(255, 255, 255, 0.1);
    }

    .quality-option.active {
      background: rgba(239, 68, 68, 0.2);
      color: #ef4444;
    }

    .quality-option.active::after {
      content: '✓';
      margin-left: 8px;
    }

    /* Loading spinner */
    .loading-spinner {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 48px;
      height: 48px;
      border: 4px solid rgba(255, 255, 255, 0.2);
      border-top-color: white;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.2s ease;
      z-index: 5;
    }

    .loading-spinner.show {
      opacity: 1;
    }

    @keyframes spin {
      to {
        transform: translate(-50%, -50%) rotate(360deg);
      }
    }

    /* Center play button */
    .center-play-button {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 80px;
      height: 80px;
      background: rgba(255, 255, 255, 0.95);
      border: none;
      border-radius: 50%;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.3s ease;
      opacity: 0;
      z-index: 5;
    }

    .center-play-button.show {
      opacity: 1;
    }

    .center-play-button:hover {
      transform: translate(-50%, -50%) scale(1.1);
      background: white;
    }

    .center-play-button svg {
      width: 32px;
      height: 32px;
      fill: #000;
      margin-left: 4px;
    }

    /* Responsive adjustments */
    @media (max-width: 768px) {
      .controls-overlay {
        padding: 16px 12px 12px;
      }

      .control-button {
        min-width: 36px;
        height: 36px;
        padding: 6px;
      }

      .control-button svg {
        width: 20px;
        height: 20px;
      }

      .play-button svg {
        width: 24px;
        height: 24px;
      }

      .time-display {
        font-size: 12px;
        min-width: 80px;
      }
    }

    /* Fullscreen styles */
    :host(:fullscreen) .video-container,
    :host(:-webkit-full-screen) .video-container,
    :host(:-moz-full-screen) .video-container {
      aspect-ratio: unset;
      height: 100vh;
    }

    /* Theater mode */
    :host([theater-mode]) {
      max-width: 95vw;
      margin: 0 auto;
    }

    /* Center feedback icon */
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
      color: white;
      font-size: 14px;
      font-weight: bold;
    }

    .center-feedback svg {
      width: 32px;
      height: 32px;
      fill: white;
    }

    @keyframes feedbackPulse {
      0% { opacity: 0; transform: translate(-50%, -50%) scale(0.8); }
      50% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
      100% { opacity: 0; transform: translate(-50%, -50%) scale(1.1); }
    }

    /* Timeline tooltip */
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
      z-index: 20;
    }

    /* Next episode overlay */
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

    .next-episode-title {
      color: white;
      font-size: 16px;
      font-weight: 600;
      margin: 0 0 16px 0;
    }

    .next-episode-actions {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .next-episode-button {
      background: #ef4444;
      color: white;
      border: none;
      padding: 10px 20px;
      border-radius: 6px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.2s ease;
    }

    .next-episode-button:hover {
      background: #dc2626;
    }

    .next-episode-countdown {
      color: rgba(255, 255, 255, 0.7);
      font-size: 14px;
      text-align: center;
      margin: 0;
    }

    .next-episode-cancel {
      background: rgba(255, 255, 255, 0.1);
      color: white;
      border: none;
      padding: 8px 16px;
      border-radius: 6px;
      cursor: pointer;
      transition: background 0.2s ease;
    }

    .next-episode-cancel:hover {
      background: rgba(255, 255, 255, 0.2);
    }

    @keyframes slideInRight {
      from { opacity: 0; transform: translateX(20px); }
      to { opacity: 1; transform: translateX(0); }
    }

    /* Rotate prompt */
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
      max-width: 300px;
    }

    .rotate-icon {
      width: 48px;
      height: 48px;
      fill: white;
      margin-bottom: 12px;
    }

    .rotate-prompt p {
      color: white;
      font-size: 14px;
      margin: 0 0 16px 0;
    }

    .rotate-dismiss {
      background: rgba(255, 255, 255, 0.2);
      color: white;
      border: none;
      padding: 8px 16px;
      border-radius: 6px;
      cursor: pointer;
      transition: background 0.2s ease;
    }

    .rotate-dismiss:hover {
      background: rgba(255, 255, 255, 0.3);
    }

    /* Skip intro/outro buttons */
    .skip-intro-button,
    .skip-outro-button {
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
      font-size: 14px;
    }

    /* Move skip buttons higher when next episode overlay is visible */
    .skip-intro-button.has-overlay,
    .skip-outro-button.has-overlay {
      bottom: 200px;
    }

    .skip-intro-button:hover,
    .skip-outro-button:hover {
      background: white;
      transform: scale(1.05);
    }

    /* Subtitle and audio menus */
    .subtitle-container,
    .audio-container {
      position: relative;
    }

    .subtitle-menu,
    .audio-menu {
      position: absolute;
      bottom: 100%;
      right: 0;
      background: rgba(28, 28, 30, 0.95);
      backdrop-filter: blur(12px);
      border-radius: 8px;
      margin-bottom: 8px;
      min-width: 150px;
      max-height: 300px;
      overflow-y: auto;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.2s ease;
    }

    .subtitle-menu.show,
    .audio-menu.show {
      opacity: 1;
      pointer-events: all;
    }

    .subtitle-option,
    .audio-option {
      padding: 12px 16px;
      color: white;
      cursor: pointer;
      transition: background 0.2s ease;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 14px;
    }

    .subtitle-option:hover,
    .audio-option:hover {
      background: rgba(255, 255, 255, 0.1);
    }

    .subtitle-option.active,
    .audio-option.active {
      background: rgba(239, 68, 68, 0.2);
      color: #ef4444;
    }

    .subtitle-option.active::after,
    .audio-option.active::after {
      content: '✓';
      margin-left: 8px;
    }
  `;

  constructor() {
    super();
    // Initialize default values
    this.src = '';
    this.autoplay = false;
    this.muted = false;
    this.isPlaying = false;
    this.currentTime = 0;
    this.duration = 0;
    this.bufferedPercent = 0;
    this.volume = 1;
    this.showControls = true;
    this.qualityLevels = [];
    this.currentQuality = -1;
    this.showQualityMenu = false;
    this.isFullscreen = false;
    this.isPiP = false;
    this.isBuffering = false;
    
    // Initialize new props
    this.hasNextEpisode = false;
    this.parsedSubtitles = [];
    this.activeSubId = null;
    this.showSubtitleMenu = false;
    this.showNextEpisodeOverlay = false;
    this.nextEpisodeCountdown = 0;
    this.isTheaterMode = false;
    this.isPortraitVideo = false;
    this.portraitPromptDismissed = false;
    this.audioTracks = [];
    this.currentAudioTrack = -1;
    this.showAudioMenu = false;
    this.feedbackIcon = null;
    this.hoverTime = null;
    this.hoverX = null;
  }

  connectedCallback() {
    super.connectedCallback();
    this.startTimelineAnimation();
    this.setupKeyboardShortcuts();
    
    // Load theater mode preference from localStorage
    const theaterPref = localStorage.getItem('chillers_theater_mode');
    if (theaterPref === 'true') {
      this.isTheaterMode = true;
      this.setAttribute('theater-mode', '');
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.stopTimelineAnimation();
    this.cleanupHls();
    this.removeKeyboardShortcuts();
    if (this.hideControlsTimer) {
      clearTimeout(this.hideControlsTimer);
    }
    if (this.timeUpdateDebounceTimer) {
      clearTimeout(this.timeUpdateDebounceTimer);
    }
    if (this.nextEpisodeCountdownInterval) {
      clearInterval(this.nextEpisodeCountdownInterval);
    }
  }

  private setupKeyboardShortcuts() {
    this.keydownListener = (e: KeyboardEvent) => {
      if (!this.videoRef) return;

      switch (e.code) {
        case 'Space':
          e.preventDefault();
          this.togglePlay();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          this.seek(this.currentTime - 10);
          this.triggerFeedback('backward');
          break;
        case 'ArrowRight':
          e.preventDefault();
          this.seek(this.currentTime + 10);
          this.triggerFeedback('forward');
          break;
        case 'ArrowUp':
          e.preventDefault();
          this.setVolume(Math.min(1, this.volume + 0.1));
          break;
        case 'ArrowDown':
          e.preventDefault();
          this.setVolume(Math.max(0, this.volume - 0.1));
          break;
        case 'KeyF':
          e.preventDefault();
          this.toggleFullscreen();
          break;
        case 'KeyM':
          e.preventDefault();
          this.toggleMute();
          break;
        case 'KeyT':
          e.preventDefault();
          this.toggleTheater();
          break;
        case 'KeyC':
          e.preventDefault();
          this.cycleSubtitles();
          break;
        case 'KeyN':
          e.preventDefault();
          if (this.hasNextEpisode) {
            this.skipToNext();
          }
          break;
      }
    };
    document.addEventListener('keydown', this.keydownListener);
  }

  private removeKeyboardShortcuts() {
    if (this.keydownListener) {
      document.removeEventListener('keydown', this.keydownListener);
    }
  }

  private startTimelineAnimation() {
    const updateTimeline = () => {
      if (this.videoRef && this.isPlaying) {
        this.currentTime = this.videoRef.currentTime;
        this.duration = this.videoRef.duration || 0;
        this.updateBuffered();
        this.checkNextEpisodeOverlay();
      }
      this.animationFrameId = requestAnimationFrame(updateTimeline);
    };
    this.animationFrameId = requestAnimationFrame(updateTimeline);
  }

  private stopTimelineAnimation() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
  }

  private updateBuffered() {
    if (!this.videoRef || !this.duration) return;
    const buffered = this.videoRef.buffered;
    if (buffered.length > 0) {
      const currentTime = this.videoRef.currentTime;
      for (let i = 0; i < buffered.length; i++) {
        if (buffered.start(i) <= currentTime && currentTime <= buffered.end(i)) {
          this.bufferedPercent = (buffered.end(i) / this.duration) * 100;
          return;
        }
      }
      this.bufferedPercent = (buffered.end(buffered.length - 1) / this.duration) * 100;
    }
  }

  private async setupHls(video: HTMLVideoElement) {
    if (!this.src.includes('.m3u8')) {
      video.src = this.src;
      return;
    }

    try {
      const { default: Hls } = await import('hls.js');

      if (Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: true,
          capLevelToPlayerSize: true,
          maxBufferLength: 60,
          backBufferLength: 180,
          fragLoadingMaxRetry: 8,
          fragLoadingRetryDelay: 1000,
          fragLoadingMaxRetryTimeout: 64000,
          manifestLoadingMaxRetry: 8,
          manifestLoadingRetryDelay: 1000,
          manifestLoadingMaxRetryTimeout: 64000,
          levelLoadingMaxRetry: 8,
          levelLoadingRetryDelay: 1000,
          levelLoadingMaxRetryTimeout: 64000,
        });

        hls.loadSource(this.src);
        hls.attachMedia(video);

        hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
          if (data && data.levels && data.levels.length > 1) {
            this.qualityLevels = data.levels.map((l, idx) => ({
              index: idx,
              height: l.height,
              label: l.height ? `${l.height}p` : `${Math.round(l.bitrate / 1000)}k`,
            }));
          }
          if (this.autoplay) {
            video.play().catch(() => {});
          }
        });

        // Listen for audio tracks
        hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, (_event, data) => {
          if (data && data.audioTracks) {
            this.audioTracks = data.audioTracks.map((t: any, idx: number) => ({
              id: idx,
              name: t.name || t.lang || `Track ${idx + 1}`,
              lang: t.lang || 'unknown'
            }));
          }
        });

        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) {
            switch (data.type) {
              case Hls.ErrorTypes.NETWORK_ERROR:
                console.warn('[HLS] Network error, recovering...', data);
                hls.startLoad();
                break;
              case Hls.ErrorTypes.MEDIA_ERROR:
                console.warn('[HLS] Media error, recovering...', data);
                hls.recoverMediaError();
                break;
              default:
                console.error('[HLS] Fatal error', data);
                hls.destroy();
                this.dispatchVideoError(data.details || 'Unknown HLS error');
                break;
            }
          }
        });

        this.hlsRef = hls;
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = this.src;
        if (this.autoplay) {
          video.play().catch(() => {});
        }
      }
    } catch (err) {
      console.error('[HLS] Failed to load HLS.js', err);
      this.dispatchVideoError('Failed to load HLS player');
    }
  }

  private cleanupHls() {
    if (this.hlsRef) {
      this.hlsRef.destroy();
      this.hlsRef = undefined;
    }
  }

  private setupSubtitles(video: HTMLVideoElement) {
    if (!this.subtitles) return;

    try {
      // Parse subtitles (can be JSON string or array)
      const parsedSubs = typeof this.subtitles === 'string' 
        ? JSON.parse(this.subtitles) 
        : this.subtitles;

      if (!Array.isArray(parsedSubs)) return;

      // Add track elements to video
      parsedSubs.forEach((sub: any) => {
        const track = document.createElement('track');
        track.kind = 'subtitles';
        track.label = sub.langName || sub.lang || 'Unknown';
        track.srclang = sub.lang || 'en';
        track.src = sub.url || sub.fileId ? `/api/subtitles/${sub.fileId}` : '';
        video.appendChild(track);
      });

      // Store parsed subtitles for menu
      this.parsedSubtitles = parsedSubs.map((sub: any, idx: number) => ({
        id: idx,
        lang: sub.lang || 'en',
        label: sub.langName || sub.lang || 'Unknown',
        url: sub.url || (sub.fileId ? `/api/subtitles/${sub.fileId}` : ''),
      }));
    } catch (err) {
      console.error('[Subtitles] Failed to parse subtitles', err);
    }
  }

  private cleanupSubtitles(video: HTMLVideoElement) {
    // Remove all existing track elements
    const tracks = video.querySelectorAll('track');
    tracks.forEach(track => track.remove());
    this.parsedSubtitles = [];
    this.activeSubId = null;
  }

  updated(changedProperties: Map<string, any>) {
    super.updated(changedProperties);

    // Handle subtitle prop changes
    if (changedProperties.has('subtitles') && this.videoRef) {
      this.cleanupSubtitles(this.videoRef);
      this.setupSubtitles(this.videoRef);
    }
  }

  firstUpdated() {
    const video = this.shadowRoot?.querySelector('video');
    if (!video) return;

    this.videoRef = video;
    video.muted = this.muted;
    video.volume = this.volume;

    if (this.poster) {
      video.poster = this.poster;
    }

    // Setup HLS if needed
    this.setupHls(video);

    // Parse and load subtitles
    this.setupSubtitles(video);

    // Video event listeners
    video.addEventListener('play', () => {
      this.isPlaying = true;
      this.scheduleHideControls();
      this.triggerFeedback('play');
      this.dispatchEvent(
        new CustomEvent('chillers-video-play', {
          bubbles: true,
          composed: true,
          detail: { currentTime: this.currentTime, duration: this.duration },
        })
      );
    });

    video.addEventListener('pause', () => {
      this.isPlaying = false;
      this.showControls = true;
      this.triggerFeedback('pause');
      this.dispatchEvent(
        new CustomEvent('chillers-video-pause', {
          bubbles: true,
          composed: true,
          detail: { currentTime: this.currentTime, duration: this.duration },
        })
      );
    });

    video.addEventListener('ended', () => {
      this.isPlaying = false;
      this.showControls = true;
      this.dispatchEvent(
        new CustomEvent('chillers-video-ended', {
          bubbles: true,
          composed: true,
          detail: { currentTime: this.currentTime, duration: this.duration },
        })
      );
    });

    video.addEventListener('timeupdate', () => {
      // Debounce timeupdate events to 1s intervals
      if (this.timeUpdateDebounceTimer) {
        clearTimeout(this.timeUpdateDebounceTimer);
      }
      this.timeUpdateDebounceTimer = window.setTimeout(() => {
        this.dispatchEvent(
          new CustomEvent('chillers-video-timeupdate', {
            bubbles: true,
            composed: true,
            detail: { currentTime: this.currentTime, duration: this.duration },
          })
        );
      }, 1000);
    });

    video.addEventListener('waiting', () => {
      this.isBuffering = true;
    });

    video.addEventListener('canplay', () => {
      this.isBuffering = false;
    });

    video.addEventListener('loadedmetadata', () => {
      this.duration = video.duration;
      
      // Check for portrait video
      const videoWidth = video.videoWidth;
      const videoHeight = video.videoHeight;
      this.isPortraitVideo = videoHeight > videoWidth;
      
      // Show rotate prompt on mobile only
      const isMobile = window.innerWidth < 768 || 'ontouchstart' in window;
      if (this.isPortraitVideo && isMobile && !this.portraitPromptDismissed) {
        // Will be shown in render
      }
    });

    video.addEventListener('volumechange', () => {
      this.volume = video.volume;
    });

    // Fullscreen change events
    document.addEventListener('fullscreenchange', () => {
      this.isFullscreen = !!document.fullscreenElement;
    });

    // PiP events
    video.addEventListener('enterpictureinpicture', () => {
      this.isPiP = true;
    });

    video.addEventListener('leavepictureinpicture', () => {
      this.isPiP = false;
    });
  }

  private togglePlay() {
    if (!this.videoRef) return;
    if (this.videoRef.paused) {
      this.videoRef.play().catch(() => {});
    } else {
      this.videoRef.pause();
    }
  }

  private seek(time: number) {
    if (!this.videoRef) return;
    this.videoRef.currentTime = Math.max(0, Math.min(time, this.duration));
    this.showControls = true;
    this.scheduleHideControls();
  }

  private handleTimelineClick(e: MouseEvent) {
    if (!this.videoRef) return;
    const timeline = e.currentTarget as HTMLElement;
    const rect = timeline.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    this.seek(percent * this.duration);
  }

  private setVolume(vol: number) {
    if (!this.videoRef) return;
    this.volume = vol;
    this.videoRef.volume = vol;
    if (vol > 0) {
      this.videoRef.muted = false;
    }
  }

  private toggleMute() {
    if (!this.videoRef) return;
    this.videoRef.muted = !this.videoRef.muted;
  }

  private changeQuality(index: number) {
    if (this.hlsRef) {
      this.hlsRef.currentLevel = index;
      this.currentQuality = index;
    }
    this.showQualityMenu = false;
  }

  private toggleQualityMenu() {
    this.showQualityMenu = !this.showQualityMenu;
    this.showSubtitleMenu = false;
    this.showAudioMenu = false;
  }

  private async toggleFullscreen() {
    const container = this.shadowRoot?.querySelector('.video-container') as HTMLElement;
    if (!container) return;

    try {
      if (!document.fullscreenElement) {
        await container.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.error('Fullscreen error:', err);
    }
  }

  private async togglePiP() {
    if (!this.videoRef) return;

    try {
      if (!document.pictureInPictureElement) {
        await this.videoRef.requestPictureInPicture();
      } else {
        await document.exitPictureInPicture();
      }
    } catch (err) {
      console.error('PiP error:', err);
    }
  }

  private scheduleHideControls() {
    if (this.hideControlsTimer) {
      clearTimeout(this.hideControlsTimer);
    }
    this.showControls = true;
    this.hideControlsTimer = window.setTimeout(() => {
      if (this.isPlaying) {
        this.showControls = false;
      }
    }, 3000);
  }

  private handleMouseMove() {
    this.scheduleHideControls();
  }

  private formatTime(seconds: number): string {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) {
      return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  // NEW: Subtitle methods
  private toggleSubtitleMenu() {
    this.showSubtitleMenu = !this.showSubtitleMenu;
    this.showQualityMenu = false;
    this.showAudioMenu = false;
  }

  private setSubtitle(index: number | null) {
    if (!this.videoRef) return;
    
    const tracks = this.videoRef.textTracks;
    for (let i = 0; i < tracks.length; i++) {
      const track = tracks[i];
      if (track) {
        (track as TextTrack).mode = i === index ? 'showing' : 'hidden';
      }
    }
    
    this.activeSubId = index;
    this.showSubtitleMenu = false;
    
    this.dispatchEvent(
      new CustomEvent('chillers-video-subtitle-change', {
        bubbles: true,
        composed: true,
        detail: { 
          lang: index !== null && this.parsedSubtitles[index] ? this.parsedSubtitles[index].lang : null,
          label: index !== null && this.parsedSubtitles[index] ? this.parsedSubtitles[index].label : null
        },
      })
    );
  }

  private cycleSubtitles() {
    if (this.parsedSubtitles.length === 0) return;
    
    if (this.activeSubId === null) {
      this.setSubtitle(0);
    } else if (this.activeSubId < this.parsedSubtitles.length - 1) {
      this.setSubtitle(this.activeSubId + 1);
    } else {
      this.setSubtitle(null);
    }
  }

  // NEW: Next episode methods
  private checkNextEpisodeOverlay() {
    if (!this.hasNextEpisode || this.duration === 0) return;
    
    const shouldShow = 
      (this.currentTime >= this.duration * 0.9) || 
      (this.duration - this.currentTime <= 30);
    
    if (shouldShow && !this.showNextEpisodeOverlay) {
      this.showNextEpisodeOverlay = true;
      this.nextEpisodeCountdown = 10;
      this.startNextEpisodeCountdown();
    }
  }

  private startNextEpisodeCountdown() {
    if (this.nextEpisodeCountdownInterval) {
      clearInterval(this.nextEpisodeCountdownInterval);
    }
    
    this.nextEpisodeCountdownInterval = window.setInterval(() => {
      if (this.nextEpisodeCountdown > 0) {
        this.nextEpisodeCountdown--;
        if (this.nextEpisodeCountdown === 0) {
          this.skipToNext();
        }
      }
    }, 1000);
  }

  private skipToNext() {
    this.showNextEpisodeOverlay = false;
    if (this.nextEpisodeCountdownInterval) {
      clearInterval(this.nextEpisodeCountdownInterval);
    }
    
    this.dispatchEvent(
      new CustomEvent('chillers-video-next-episode', {
        bubbles: true,
        composed: true,
        detail: { triggeredBy: this.nextEpisodeCountdown === 0 ? 'countdown' : 'button' },
      })
    );
  }

  private cancelNext() {
    this.showNextEpisodeOverlay = false;
    if (this.nextEpisodeCountdownInterval) {
      clearInterval(this.nextEpisodeCountdownInterval);
    }
  }

  // NEW: Theater mode methods
  private toggleTheater() {
    this.isTheaterMode = !this.isTheaterMode;
    
    if (this.isTheaterMode) {
      this.setAttribute('theater-mode', '');
    } else {
      this.removeAttribute('theater-mode');
    }
    
    localStorage.setItem('chillers_theater_mode', this.isTheaterMode.toString());
    
    this.dispatchEvent(
      new CustomEvent('chillers-video-theater-toggle', {
        bubbles: true,
        composed: true,
        detail: { active: this.isTheaterMode },
      })
    );
  }

  // NEW: Audio track methods
  private toggleAudioMenu() {
    this.showAudioMenu = !this.showAudioMenu;
    this.showQualityMenu = false;
    this.showSubtitleMenu = false;
  }

  private changeAudioTrack(id: number) {
    if (!this.hlsRef) return;
    
    this.hlsRef.audioTrack = id;
    this.currentAudioTrack = id;
    this.showAudioMenu = false;
    
    const track = this.audioTracks.find(t => t.id === id);
    if (track) {
      this.dispatchEvent(
        new CustomEvent('chillers-video-audio-change', {
          bubbles: true,
          composed: true,
          detail: { trackId: id, lang: track.lang, name: track.name },
        })
      );
    }
  }

  // NEW: Feedback methods
  private triggerFeedback(type: 'play' | 'pause' | 'forward' | 'backward') {
    this.feedbackIcon = { type, key: Date.now() };
    setTimeout(() => {
      this.feedbackIcon = null;
    }, 600);
  }

  // NEW: Timeline hover methods
  private handleTimelineMouseMove(e: MouseEvent) {
    const timeline = e.currentTarget as HTMLElement;
    const rect = timeline.getBoundingClientRect();
    this.hoverX = e.clientX - rect.left;
    const percent = this.hoverX / rect.width;
    this.hoverTime = percent * this.duration;
  }

  private handleTimelineMouseLeave() {
    this.hoverTime = null;
    this.hoverX = null;
  }

  // NEW: Skip intro/outro methods
  private skipIntro() {
    if (this.skipIntroEnd) {
      this.seek(this.skipIntroEnd);
    }
  }

  private skipOutro() {
    if (this.duration) {
      this.seek(this.duration - 1);
    }
  }

  private shouldShowSkipIntro(): boolean {
    return !!(
      this.skipIntroStart !== undefined &&
      this.skipIntroEnd !== undefined &&
      this.currentTime >= this.skipIntroStart &&
      this.currentTime < this.skipIntroEnd
    );
  }

  private shouldShowSkipOutro(): boolean {
    return !!(
      this.skipOutroStart !== undefined &&
      this.currentTime >= this.skipOutroStart
    );
  }

  private dispatchVideoError(error: string) {
    this.dispatchEvent(
      new CustomEvent('chillers-video-error', {
        bubbles: true,
        composed: true,
        detail: { error, currentTime: this.currentTime, duration: this.duration },
      })
    );
  }

  render() {
    const progressPercent = this.duration > 0 ? (this.currentTime / this.duration) * 100 : 0;

    return html`
      <div class="video-container" @mousemove=${this.handleMouseMove}>
        <video></video>

        <!-- Center play button (when paused) -->
        <button
          class="center-play-button ${!this.isPlaying ? 'show' : ''}"
          @click=${this.togglePlay}
          aria-label="Play"
        >
          <svg viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z" />
          </svg>
        </button>

        <!-- Loading spinner -->
        <div class="loading-spinner ${this.isBuffering ? 'show' : ''}"></div>

        <!-- Center feedback -->
        ${this.feedbackIcon ? html`
          <div class="center-feedback" key=${this.feedbackIcon.key}>
            ${this.feedbackIcon.type === 'play' ? html`
              <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
            ` : ''}
            ${this.feedbackIcon.type === 'pause' ? html`
              <svg viewBox="0 0 24 24"><path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" /></svg>
            ` : ''}
            ${this.feedbackIcon.type === 'forward' ? html`<div>+10s</div>` : ''}
            ${this.feedbackIcon.type === 'backward' ? html`<div>-10s</div>` : ''}
          </div>
        ` : ''}

        <!-- Portrait prompt -->
        ${this.isPortraitVideo && !this.portraitPromptDismissed ? html`
          <div class="rotate-prompt">
            <svg class="rotate-icon" viewBox="0 0 24 24">
              <path fill="currentColor" d="M16.48 2.52c3.27 1.55 5.61 4.72 5.97 8.48h1.5C23.44 4.84 18.29 0 12 0l-.66.03 3.81 3.81 1.33-1.32zm-6.25-.77c-.59-.59-1.54-.59-2.12 0L1.75 8.11c-.59.59-.59 1.54 0 2.12l12.02 12.02c.59.59 1.54.59 2.12 0l6.36-6.36c.59-.59.59-1.54 0-2.12L10.23 1.75zm4.6 19.44L2.81 9.17l6.36-6.36 12.02 12.02-6.36 6.36zm-7.31.29C4.25 19.94 1.91 16.76 1.55 13H.05C.56 19.16 5.71 24 12 24l.66-.03-3.81-3.81-1.33 1.32z"/>
            </svg>
            <p>Rotate your device for better viewing</p>
            <button class="rotate-dismiss" @click=${() => this.portraitPromptDismissed = true}>
              Dismiss
            </button>
          </div>
        ` : ''}

        <!-- Skip intro button -->
        ${this.shouldShowSkipIntro() ? html`
          <button class="skip-intro-button ${this.showNextEpisodeOverlay ? 'has-overlay' : ''}" @click=${this.skipIntro}>
            Skip Intro →
          </button>
        ` : ''}

        <!-- Skip outro button -->
        ${this.shouldShowSkipOutro() ? html`
          <button class="skip-outro-button ${this.showNextEpisodeOverlay ? 'has-overlay' : ''}" @click=${this.skipOutro}>
            Skip Outro →
          </button>
        ` : ''}

        <!-- Next episode overlay -->
        ${this.showNextEpisodeOverlay ? html`
          <div class="next-episode-overlay">
            <p class="next-episode-title">
              ${this.nextEpisodeLabel || 'Épisode suivant'}
            </p>
            <div class="next-episode-actions">
              <button class="next-episode-button" @click=${this.skipToNext}>
                Play Now
              </button>
              ${this.nextEpisodeCountdown > 0 ? html`
                <p class="next-episode-countdown">
                  Starting in ${this.nextEpisodeCountdown}s
                </p>
              ` : ''}
              <button class="next-episode-cancel" @click=${this.cancelNext}>
                Cancel
              </button>
            </div>
          </div>
        ` : ''}

        <!-- Controls overlay -->
        <div class="controls-overlay ${this.showControls ? '' : 'hidden'}">
          <!-- Timeline -->
          <div class="timeline-container">
            <div 
              class="timeline" 
              @click=${this.handleTimelineClick}
              @mousemove=${this.handleTimelineMouseMove}
              @mouseleave=${this.handleTimelineMouseLeave}
            >
              <div class="buffer-bar" style="width: ${this.bufferedPercent}%"></div>
              <div class="progress-bar" style="width: ${progressPercent}%"></div>
              <div class="scrubber" style="left: ${progressPercent}%"></div>
              ${this.hoverTime !== null && this.hoverX !== null ? html`
                <div class="timeline-tooltip" style="left: ${this.hoverX}px">
                  ${this.formatTime(this.hoverTime)}
                </div>
              ` : ''}
            </div>
          </div>

          <!-- Controls row -->
          <div class="controls-row">
            <div class="controls-left">
              <!-- Play/Pause -->
              <button class="control-button play-button" @click=${this.togglePlay} aria-label="Play/Pause">
                ${this.isPlaying
                  ? html`<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" /></svg>`
                  : html`<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>`}
              </button>

              <!-- Time display -->
              <div class="time-display">
                ${this.formatTime(this.currentTime)} / ${this.formatTime(this.duration)}
              </div>
            </div>

            <div class="controls-right">
              <!-- Volume -->
              <div class="volume-container">
                <button class="control-button" @click=${this.toggleMute} aria-label="Mute">
                  ${this.videoRef?.muted || this.volume === 0
                    ? html`<svg viewBox="0 0 24 24">
                        <path
                          d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"
                        />
                      </svg>`
                    : html`<svg viewBox="0 0 24 24">
                        <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z" />
                      </svg>`}
                </button>
                <div class="volume-slider-container">
                  <input
                    type="range"
                    class="volume-slider"
                    min="0"
                    max="1"
                    step="0.01"
                    .value=${String(this.volume)}
                    @input=${(e: Event) => this.setVolume(Number((e.target as HTMLInputElement).value))}
                  />
                </div>
              </div>

              <!-- Subtitles -->
              ${this.parsedSubtitles.length > 0 ? html`
                <div class="subtitle-container">
                  <button class="control-button" @click=${this.toggleSubtitleMenu} aria-label="Subtitles">
                    <svg viewBox="0 0 24 24">
                      <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zM4 12h4v2H4v-2zm10 6H4v-2h10v2zm6 0h-4v-2h4v2zm0-4H10v-2h10v2z"/>
                    </svg>
                  </button>
                  <div class="subtitle-menu ${this.showSubtitleMenu ? 'show' : ''}">
                    <div 
                      class="subtitle-option ${this.activeSubId === null ? 'active' : ''}"
                      @click=${() => this.setSubtitle(null)}
                    >
                      Off
                    </div>
                    ${this.parsedSubtitles.map((sub, idx) => html`
                      <div 
                        class="subtitle-option ${this.activeSubId === idx ? 'active' : ''}"
                        @click=${() => this.setSubtitle(idx)}
                      >
                        ${sub.label}
                      </div>
                    `)}
                  </div>
                </div>
              ` : ''}

              <!-- Audio tracks -->
              ${this.audioTracks.length > 0 ? html`
                <div class="audio-container">
                  <button class="control-button" @click=${this.toggleAudioMenu} aria-label="Audio">
                    <svg viewBox="0 0 24 24">
                      <path d="M12 3v9.28c-.47-.17-.97-.28-1.5-.28C8.01 12 6 14.01 6 16.5S8.01 21 10.5 21c2.31 0 4.2-1.75 4.45-4H15V6h4V3h-7z"/>
                    </svg>
                  </button>
                  <div class="audio-menu ${this.showAudioMenu ? 'show' : ''}">
                    ${this.audioTracks.map((track) => html`
                      <div 
                        class="audio-option ${this.currentAudioTrack === track.id ? 'active' : ''}"
                        @click=${() => this.changeAudioTrack(track.id)}
                      >
                        ${track.name}
                      </div>
                    `)}
                  </div>
                </div>
              ` : ''}

              <!-- Quality selector -->
              ${this.qualityLevels.length > 0
                ? html`
                    <div class="quality-container">
                      <button class="control-button" @click=${this.toggleQualityMenu} aria-label="Quality">
                        <svg viewBox="0 0 24 24">
                          <path
                            d="M19 3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14zM17.5 10.5h-2v-2h2v2zm0 4h-2v-2h2v2zm-5-4h-2v-2h2v2zm0 4h-2v-2h2v2zm0 4h-2v-2h2v2zm-5-8h-2v-2h2v2zm0 4h-2v-2h2v2zm0 4h-2v-2h2v2z"
                          />
                        </svg>
                      </button>
                      <div class="quality-menu ${this.showQualityMenu ? 'show' : ''}">
                        ${this.qualityLevels.map(
                          (level) => html`
                            <div
                              class="quality-option ${level.index === this.currentQuality ? 'active' : ''}"
                              @click=${() => this.changeQuality(level.index)}
                            >
                              ${level.label}
                            </div>
                          `
                        )}
                        <div
                          class="quality-option ${this.currentQuality === -1 ? 'active' : ''}"
                          @click=${() => this.changeQuality(-1)}
                        >
                          Auto
                        </div>
                      </div>
                    </div>
                  `
                : ''}

              <!-- Theater mode -->
              <button class="control-button" @click=${this.toggleTheater} aria-label="Theater mode">
                ${this.isTheaterMode 
                  ? html`<svg viewBox="0 0 24 24">
                      <path d="M19 7H5c-1.1 0-2 .9-2 2v6c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V9c0-1.1-.9-2-2-2zm0 8H5V9h14v6z"/>
                    </svg>`
                  : html`<svg viewBox="0 0 24 24">
                      <path d="M19 6H5c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm0 10H5V8h14v8z"/>
                    </svg>`
                }
              </button>

              <!-- PiP -->
              <button class="control-button" @click=${this.togglePiP} aria-label="Picture-in-Picture">
                <svg viewBox="0 0 24 24">
                  <path
                    d="M19 7h-8v6h8V7zm2-4H3c-1.1 0-2 .9-2 2v14c0 1.1.9 1.98 2 1.98h18c1.1 0 2-.88 2-1.98V5c0-1.1-.9-2-2-2zm0 16.01H3V4.98h18v14.03z"
                  />
                </svg>
              </button>

              <!-- Fullscreen -->
              <button class="control-button" @click=${this.toggleFullscreen} aria-label="Fullscreen">
                ${this.isFullscreen
                  ? html`<svg viewBox="0 0 24 24">
                      <path d="M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z" />
                    </svg>`
                  : html`<svg viewBox="0 0 24 24">
                      <path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z" />
                    </svg>`}
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }
}

