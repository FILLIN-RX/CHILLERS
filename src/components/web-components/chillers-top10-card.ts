import { LitElement, html, css } from 'lit';
import { property, state } from 'lit/decorators.js';

/** Cache de session pour les images déjà chargées — survit aux remontages DOM. */
const _loadedImageCache = new Set<string>();

export class ChillersTop10Card extends LitElement {
  @property({ type: Number }) declare rank: number;
  @property({ attribute: 'item-id' }) declare itemId: string | number;
  @property() declare title: string;
  @property({ attribute: 'poster-url' }) declare posterUrl?: string;
  @property({ attribute: 'year' }) declare year?: number | string;
  @property({ type: Boolean, attribute: 'is-premium' }) declare isPremium: boolean;
  @property({ attribute: 'details-url' }) declare detailsUrl: string;

  @state() private declare hovered: boolean;
  @state() private declare imageLoaded: boolean;

  static styles = css`
    :host {
      display: block;
      position: relative;
    }

    .card-container {
      position: relative;
      display: flex;
      align-items: flex-end;
      flex-shrink: 0;
      cursor: pointer;
      transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      transform-origin: bottom;
    }

    .card-container:hover {
      transform: scale(1.03);
    }

    /* Rank number with outlined effect and semi-transparent fill */
    .rank-number {
      position: relative;
      z-index: 10;
      user-select: none;
      display: flex;
      align-items: flex-end;
      line-height: 1;
      pointer-events: none;
    }

    .rank-number span {
      font-size: 100px;
      font-weight: 900;
      line-height: 0.75;
      letter-spacing: -0.08em;
      color: rgba(255, 255, 255, 0.35);
      -webkit-text-stroke: 3px rgba(255, 255, 255, 0.95);
      text-stroke: 3px rgba(255, 255, 255, 0.95);
      filter: drop-shadow(0 8px 24px rgba(0, 0, 0, 0.9));
      transition: all 0.3s ease;
    }

    @media (min-width: 640px) {
      .rank-number span {
        font-size: 130px;
      }
    }

    @media (min-width: 768px) {
      .rank-number span {
        font-size: 150px;
      }
    }

    .card-container:hover .rank-number span {
      color: rgba(255, 255, 255, 0.6);
      -webkit-text-stroke: 4px #fff;
      text-stroke: 4px #fff;
    }

    /* Poster overlapping the rank number */
    .poster-container {
      position: relative;
      z-index: 20;
      width: 115px;
      aspect-ratio: 2/3;
      margin-left: -20px;
      border-radius: 12px;
      overflow: hidden;
      background: #18181b;
      border: 1px solid rgba(255, 255, 255, 0.05);
    }

    @media (min-width: 640px) {
      .poster-container {
        width: 135px;
        margin-left: -28px;
      }
    }

    @media (min-width: 768px) {
      .poster-container {
        width: 155px;
        margin-left: -32px;
      }
    }

    .poster-image {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: opacity 0.3s ease;
    }

    .poster-image.loading {
      opacity: 0;
    }

    .poster-image.loaded {
      opacity: 1;
    }

    .poster-skeleton {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px;
      text-align: center;
    }

    .poster-skeleton span {
      color: #71717a;
      font-weight: 700;
      font-size: 12px;
    }

    /* VIP Premium badge */
    .vip-badge {
      position: absolute;
      top: 8px;
      right: 8px;
      background: linear-gradient(to right, #ef4444, #f97316);
      color: white;
      font-size: 10px;
      font-weight: 900;
      padding: 2px 8px;
      border-radius: 9999px;
      text-transform: uppercase;
      z-index: 2;
    }

    /* Hover info overlay */
    .info-overlay {
      position: absolute;
      inset: 0;
      background: linear-gradient(
        to top,
        rgba(0, 0, 0, 0.9) 0%,
        rgba(0, 0, 0, 0.3) 60%,
        transparent 100%
      );
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      padding: 12px;
      opacity: 0;
      transition: opacity 0.3s ease;
    }

    .card-container:hover .info-overlay {
      opacity: 1;
    }

    .info-title {
      color: white;
      font-weight: 700;
      font-size: 12px;
      line-height: 1.2;
      margin: 0 0 2px 0;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    @media (min-width: 640px) {
      .info-title {
        font-size: 14px;
      }
    }

    .info-year {
      color: rgba(161, 161, 170, 1);
      font-size: 10px;
      margin: 0;
    }

    @media (min-width: 640px) {
      .info-year {
        font-size: 12px;
      }
    }

    .card-link {
      display: block;
      text-decoration: none;
      color: inherit;
    }
  `;

  constructor() {
    super();
    // Initialize default values
    this.rank = 1;
    this.itemId = '';
    this.title = '';
    this.isPremium = false;
    this.detailsUrl = '';
    this.hovered = false;
    this.imageLoaded = false;
  }

  override updated(changedProperties: Map<string, unknown>) {
    super.updated(changedProperties);
    if (changedProperties.has('posterUrl') && !this.imageLoaded) {
      if (this.posterUrl && _loadedImageCache.has(this.posterUrl)) {
        this.imageLoaded = true;
      }
    }
  }

  private getImageUrl(src: string | undefined, width: number): string {
    if (!src) return '';
    if (src.includes('image.tmdb.org')) {
      let size = 'w342';
      if (width <= 185) size = 'w185';
      else if (width <= 342) size = 'w342';
      else size = 'w500';
      return src.replace(/\/t\/p\/(original|w\d+)\//, `/t/p/${size}/`);
    }
    return src;
  }

  private handleImageLoad() {
    this.imageLoaded = true;
    if (this.posterUrl) _loadedImageCache.add(this.posterUrl);
  }

  private handleCardClick(e: Event) {
    e.preventDefault();
    this.dispatchEvent(
      new CustomEvent('chillers-top10-click', {
        bubbles: true,
        composed: true,
        detail: {
          itemId: this.itemId,
          rank: this.rank,
          detailsUrl: this.detailsUrl,
        },
      })
    );
  }

  render() {
    const imageUrl = this.getImageUrl(this.posterUrl, 342);

    const cardContent = html`
      <div
        class="card-container"
        @mouseenter=${() => (this.hovered = true)}
        @mouseleave=${() => (this.hovered = false)}
        @click=${this.handleCardClick}
      >
        <!-- Large rank number with outlined effect -->
        <div class="rank-number">
          <span>${this.rank}</span>
        </div>

        <!-- Poster overlapping the rank -->
        <div class="poster-container">
          ${imageUrl
            ? html`
                <img
                  src="${imageUrl}"
                  alt="${this.title}"
                  class="poster-image ${this.imageLoaded ? 'loaded' : 'loading'}"
                  loading="lazy"
                  @load=${this.handleImageLoad}
                />
              `
            : html`
                <div class="poster-skeleton">
                  <span>${this.title}</span>
                </div>
              `}

          <!-- VIP Premium badge -->
          ${this.isPremium ? html`<div class="vip-badge">VIP</div>` : ''}

          <!-- Hover info overlay -->
          <div class="info-overlay">
            <p class="info-title">${this.title}</p>
            ${this.year ? html`<p class="info-year">${this.year}</p>` : ''}
          </div>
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
