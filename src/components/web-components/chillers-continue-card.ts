import { LitElement, html, css } from 'lit';
import { property, state } from 'lit/decorators.js';

/** Cache de session pour les images déjà chargées — survit aux remontages DOM. */
const _loadedImageCache = new Set<string>();

export class ChillersContinueCard extends LitElement {
  @property({ attribute: 'item-id' }) declare itemId: string | number;
  @property() declare title: string;
  @property({ attribute: 'backdrop-url' }) declare backdropUrl?: string;
  @property({ attribute: 'poster-url' }) declare posterUrl?: string;
  @property({ type: Number }) declare progress: number;
  @property({ attribute: 'episode-name' }) declare episodeName?: string;
  @property({ attribute: 'remaining-time' }) declare remainingTime: string;
  @property({ attribute: 'details-url' }) declare detailsUrl?: string;

  @state() private declare hovered: boolean;
  @state() private declare imageLoaded: boolean;
  @state() private declare glarePos: { x: number; y: number };

  static styles = css`
    :host {
      display: block;
      position: relative;
      width: 100%;
      height: 100%;
      flex-shrink: 0;
    }

    .card-container {
      position: relative;
      width: 100%;
      aspect-ratio: 16/9;
      border-radius: 12px;
      overflow: hidden;
      cursor: pointer;
      transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      background: #1c1c1e;
    }

    .card-container:hover {
      transform: translateY(-4px) scale(1.03);
    }

    .card-link {
      display: block;
      text-decoration: none;
      color: inherit;
      width: 100%;
      height: 100%;
    }

    .card-image {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: opacity 0.3s ease, transform 0.5s cubic-bezier(0.4, 0, 0.2, 1);
    }

    .card-image.loading {
      opacity: 0;
    }

    .card-image.loaded {
      opacity: 1;
    }

    .card-container:hover .card-image {
      transform: scale(1.08);
    }

    /* Apple-style subtle inner border */
    .card-container::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: 12px;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
      pointer-events: none;
      z-index: 2;
    }

    /* Glare overlay */
    .glare-overlay {
      position: absolute;
      inset: 0;
      border-radius: 12px;
      opacity: 0;
      transition: opacity 0.3s ease;
      background: radial-gradient(
        circle 280px at var(--glare-x, 50%) var(--glare-y, 50%),
        rgba(255, 255, 255, 0.22) 0%,
        rgba(255, 255, 255, 0) 100%
      );
      mix-blend-mode: overlay;
      pointer-events: none;
      z-index: 1;
    }

    .card-container:hover .glare-overlay {
      opacity: 1;
    }

    /* Dark overlay */
    .dark-overlay {
      position: absolute;
      inset: 0;
      background: rgba(0, 0, 0, 0.35);
      transition: background 0.3s ease;
      z-index: 1;
    }

    .card-container:hover .dark-overlay {
      background: rgba(0, 0, 0, 0.15);
    }

    /* Bottom gradient for title/info */
    .info-gradient {
      position: absolute;
      inset: 0;
      background: linear-gradient(
        to top,
        rgba(0, 0, 0, 0.95) 0%,
        rgba(0, 0, 0, 0.5) 50%,
        transparent 75%
      );
      pointer-events: none;
      z-index: 2;
    }

    /* Title and meta container */
    .info-container {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      padding: 0 14px 12px;
      z-index: 3;
      pointer-events: none;
    }

    .info-title {
      font-size: 14px;
      font-weight: 700;
      color: white;
      margin: 0 0 4px;
      line-height: 1.2;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
    }

    .info-meta {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 10px;
      font-weight: 500;
      color: rgba(255, 255, 255, 0.85);
    }

    /* Glass badge for episode name */
    .glass-badge {
      display: inline-block;
      padding: 2px 6px;
      border-radius: 4px;
      background: rgba(255, 255, 255, 0.15);
      backdrop-filter: blur(8px);
      color: white;
      font-weight: 600;
      font-size: 10px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 120px;
    }

    .remaining-time {
      color: rgba(255, 255, 255, 0.65);
    }

    /* Play button */
    .play-button {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%) scale(0.8);
      width: 48px;
      height: 48px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.95);
      border: none;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      opacity: 0;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      z-index: 4;
      backdrop-filter: blur(8px);
      pointer-events: auto;
    }

    .card-container:hover .play-button {
      opacity: 1;
      transform: translate(-50%, -50%) scale(1);
    }

    .play-button:hover {
      background: white;
      transform: translate(-50%, -50%) scale(1.1);
    }

    .play-button::before {
      content: '';
      width: 0;
      height: 0;
      border-style: solid;
      border-width: 8px 0 8px 14px;
      border-color: transparent transparent transparent #000;
      margin-left: 3px;
    }

    /* Progress bar at bottom */
    .progress-container {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      height: 4px;
      background: rgba(63, 63, 70, 0.8);
      z-index: 3;
    }

    .progress-bar {
      height: 100%;
      background: rgb(215, 4, 102);
      box-shadow: 0 0 8px rgba(215, 4, 102, 0.8);
      transition: width 0.5s ease;
      width: 0;
    }

    /* Mobile responsiveness */
    @media (max-width: 640px) {
      :host {
        width: 180px;
        min-width: 180px;
        max-width: 180px;
      }

      .play-button {
        opacity: 1;
        transform: translate(-50%, -50%) scale(0.85);
      }
    }

    @media (min-width: 641px) and (max-width: 768px) {
      :host {
        width: 220px;
        min-width: 220px;
        max-width: 220px;
      }
    }

    @media (min-width: 769px) and (max-width: 1024px) {
      :host {
        width: 260px;
        min-width: 260px;
        max-width: 260px;
      }
    }

    @media (min-width: 1025px) {
      :host {
        width: 300px;
        min-width: 300px;
        max-width: 300px;
      }
    }
  `;

  constructor() {
    super();
    // Initialize default values
    this.itemId = '';
    this.title = '';
    this.progress = 0;
    this.remainingTime = '';
    this.hovered = false;
    this.imageLoaded = false;
    this.glarePos = { x: 50, y: 50 };
  }

  override updated(changedProperties: Map<string, unknown>) {
    super.updated(changedProperties);
    if (
      (changedProperties.has('backdropUrl') || changedProperties.has('posterUrl')) &&
      !this.imageLoaded
    ) {
      const src = this.backdropUrl || this.posterUrl;
      if (src && _loadedImageCache.has(src)) {
        this.imageLoaded = true;
      }
    }
  }

  private getImageUrl(src: string | undefined, width: number): string {
    if (!src) return '';
    if (src.includes('image.tmdb.org')) {
      let size = 'w500';
      if (width <= 300) size = 'w300';
      else if (width <= 500) size = 'w500';
      else if (width <= 780) size = 'w780';
      else size = 'w1280';
      return src.replace(/\/t\/p\/(original|w\d+)\//, `/t/p/${size}/`);
    }
    return src;
  }

  private handleMouseMove(e: MouseEvent) {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    this.glarePos = { x, y };
  }

  private handlePlay(e: Event) {
    e.preventDefault();
    e.stopPropagation();
    this.dispatchEvent(
      new CustomEvent('chillers-continue-resume', {
        bubbles: true,
        composed: true,
        detail: { 
          itemId: this.itemId, 
          title: this.title,
          progress: this.progress 
        },
      })
    );
  }

  private handleCardClick(e: Event) {
    if ((e.target as HTMLElement).closest('.play-button')) {
      return; // Play button handles its own event
    }
    this.dispatchEvent(
      new CustomEvent('chillers-continue-details', {
        bubbles: true,
        composed: true,
        detail: { 
          itemId: this.itemId, 
          detailsUrl: this.detailsUrl 
        },
      })
    );
  }

  private handleImageLoad() {
    this.imageLoaded = true;
    const src = this.backdropUrl || this.posterUrl;
    if (src) _loadedImageCache.add(src);
  }

  render() {
    // Prefer backdrop for 16:9 landscape format
    const imageUrl = this.getImageUrl(
      this.backdropUrl || this.posterUrl,
      780
    );

    const cardContent = html`
      <div
        class="card-container"
        @mouseenter=${() => (this.hovered = true)}
        @mouseleave=${() => (this.hovered = false)}
        @mousemove=${this.handleMouseMove}
        @click=${this.handleCardClick}
        style="--glare-x: ${this.glarePos.x}%; --glare-y: ${this.glarePos.y}%;"
      >
        <img
          src="${imageUrl}"
          alt="${this.title}"
          class="card-image ${this.imageLoaded ? 'loaded' : 'loading'}"
          loading="lazy"
          @load=${this.handleImageLoad}
        />

        <div class="dark-overlay"></div>
        <div class="glare-overlay"></div>
        <div class="info-gradient"></div>

        <button 
          class="play-button" 
          @click=${this.handlePlay} 
          aria-label="Resume ${this.title}"
        ></button>

        <div class="info-container">
          <h3 class="info-title">${this.title}</h3>
          <div class="info-meta">
            ${this.episodeName 
              ? html`<span class="glass-badge">${this.episodeName}</span>` 
              : ''}
            <span class="remaining-time">${this.remainingTime}</span>
          </div>
        </div>

        <div class="progress-container">
          <div class="progress-bar" style="width: ${this.progress}%"></div>
        </div>
      </div>
    `;

    // If detailsUrl is provided, wrap in anchor
    if (this.detailsUrl) {
      return html`<a href="${this.detailsUrl}" class="card-link">${cardContent}</a>`;
    }

    return cardContent;
  }
}
