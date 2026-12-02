import { LitElement, html, css } from 'lit';
import { property, state } from 'lit/decorators.js';

export class ChillersMovieCard extends LitElement {
  @property({ attribute: 'movie-id' }) movieId: string | number = '';
  @property() title = '';
  @property({ attribute: 'poster-url' }) posterUrl?: string;
  @property({ attribute: 'backdrop-url' }) backdropUrl?: string;
  @property({ type: Number, attribute: 'rating' }) rating?: number;
  @property({ attribute: 'year' }) year?: number | string;
  @property() type?: 'FILM' | 'SÉRIE' | 'ANIME';
  @property({ attribute: 'details-url' }) detailsUrl?: string;
  @property() variant: 'poster' | 'landscape' = 'poster';
  @property() badge?: 'VF' | 'VOSTFR' | 'VO';

  @state() private hovered = false;
  @state() private imageLoaded = false;
  @state() private glarePos = { x: 50, y: 50 };

  static styles = css`
    :host {
      display: block;
      position: relative;
      width: 100%;
      height: 100%;
    }

    .card-container {
      position: relative;
      width: 100%;
      height: 100%;
      border-radius: 16px;
      overflow: hidden;
      cursor: pointer;
      transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      background: #1c1c1e;
    }

    .card-container.poster {
      aspect-ratio: 2/3;
    }

    .card-container.landscape {
      aspect-ratio: 16/9;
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
      transition: opacity 0.3s ease;
    }

    .card-image.loading {
      opacity: 0;
    }

    .card-image.loaded {
      opacity: 1;
    }

    /* Apple-style subtle inner border */
    .card-container::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: 16px;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.08);
      pointer-events: none;
    }

    /* Glare overlay */
    .glare-overlay {
      position: absolute;
      inset: 0;
      border-radius: 16px;
      opacity: 0;
      transition: opacity 0.3s ease;
      background: radial-gradient(
        circle 240px at var(--glare-x, 50%) var(--glare-y, 50%),
        rgba(255, 255, 255, 0.22) 0%,
        rgba(255, 255, 255, 0) 100%
      );
      mix-blend-mode: overlay;
      pointer-events: none;
    }

    .card-container:hover .glare-overlay {
      opacity: 1;
    }

    /* Badges container */
    .badges {
      position: absolute;
      top: 8px;
      left: 8px;
      right: 8px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      z-index: 2;
      pointer-events: none;
    }

    .badge {
      padding: 4px 8px;
      border-radius: 6px;
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      backdrop-filter: blur(8px);
      letter-spacing: 0.5px;
    }

    .badge.type {
      background: rgba(28, 28, 30, 0.85);
      color: white;
    }

    .badge.language {
      background: rgba(220, 38, 38, 0.9);
      color: white;
    }

    .badge.language.vostfr {
      background: rgba(103, 232, 249, 0.9);
      color: rgb(8, 47, 73);
    }

    .badge.rating {
      background: rgba(251, 191, 36, 0.9);
      color: rgb(69, 26, 3);
      display: flex;
      align-items: center;
      gap: 2px;
    }

    .badges-left,
    .badges-right {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    /* Info overlay (bottom gradient title for mobile, hover panel for desktop) */
    .info-overlay {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      padding: 24px 12px 12px;
      background: linear-gradient(
        to top,
        rgba(0, 0, 0, 0.9) 0%,
        rgba(0, 0, 0, 0.6) 50%,
        rgba(0, 0, 0, 0) 100%
      );
      z-index: 1;
      transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.3s ease;
    }

    @media (min-width: 768px) {
      .info-overlay {
        opacity: 0;
        transform: translateY(20px);
      }

      .card-container:hover .info-overlay {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .info-title {
      font-size: 14px;
      font-weight: 700;
      color: white;
      margin: 0 0 4px;
      line-height: 1.2;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .info-meta {
      font-size: 11px;
      color: rgba(255, 255, 255, 0.7);
      margin: 0;
    }

    /* Play button */
    .play-button {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%) scale(0.7);
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.95);
      border: none;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      opacity: 0;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      z-index: 3;
      backdrop-filter: blur(8px);
    }

    @media (min-width: 768px) {
      .card-container:hover .play-button {
        opacity: 1;
        transform: translate(-50%, -50%) scale(1);
      }
    }

    @media (max-width: 767px) {
      .play-button {
        opacity: 1;
        transform: translate(-50%, -50%) scale(0.85);
      }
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
      border-width: 10px 0 10px 16px;
      border-color: transparent transparent transparent #000;
      margin-left: 3px;
    }

    /* Landscape variant specific */
    .card-container.landscape .info-overlay {
      padding: 32px 16px 16px;
      background: linear-gradient(
        to top,
        rgba(0, 0, 0, 0.95) 0%,
        rgba(0, 0, 0, 0.7) 70%,
        rgba(0, 0, 0, 0) 100%
      );
    }

    .card-container.landscape:hover .glare-overlay {
      background: radial-gradient(
        circle 280px at var(--glare-x, 50%) var(--glare-y, 50%),
        rgba(255, 255, 255, 0.22) 0%,
        rgba(255, 255, 255, 0) 100%
      );
    }
  `;

  private getImageUrl(src: string | undefined, width: number): string {
    if (!src) return '';
    if (src.includes('image.tmdb.org')) {
      let size = 'w500';
      if (width <= 185) size = 'w185';
      else if (width <= 342) size = 'w342';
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
      new CustomEvent('chillers-play', {
        bubbles: true,
        composed: true,
        detail: { movieId: this.movieId, title: this.title },
      })
    );
  }

  private handleCardClick(e: Event) {
    if ((e.target as HTMLElement).closest('.play-button')) {
      return; // Play button handles its own event
    }
    this.dispatchEvent(
      new CustomEvent('chillers-details', {
        bubbles: true,
        composed: true,
        detail: { movieId: this.movieId, detailsUrl: this.detailsUrl },
      })
    );
  }

  private handleImageLoad() {
    this.imageLoaded = true;
  }

  render() {
    const imageUrl = this.getImageUrl(
      this.variant === 'landscape' ? this.backdropUrl : this.posterUrl,
      this.variant === 'landscape' ? 780 : 342
    );

    const cardContent = html`
      <div
        class="card-container ${this.variant}"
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

        <div class="glare-overlay"></div>

        <div class="badges">
          <div class="badges-left">
            ${this.type ? html`<span class="badge type">${this.type}</span>` : ''}
            ${this.rating
              ? html`<span class="badge rating">⭐ ${this.rating.toFixed(1)}</span>`
              : ''}
          </div>
          <div class="badges-right">
            ${this.badge
              ? html`<span class="badge language ${this.badge.toLowerCase()}">${this.badge}</span>`
              : ''}
          </div>
        </div>

        <button class="play-button" @click=${this.handlePlay} aria-label="Play ${this.title}">
        </button>

        <div class="info-overlay">
          <h3 class="info-title">${this.title}</h3>
          <p class="info-meta">
            ${this.year || ''} ${this.type ? `• ${this.type}` : ''}
          </p>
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
