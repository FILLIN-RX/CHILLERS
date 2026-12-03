import { LitElement, html, css, nothing } from 'lit';
import { property, state } from 'lit/decorators.js';

/**
 * Cache d'URLs d'images déjà chargées par le navigateur pendant cette session.
 * Survit aux démontages/remontages du custom element (navigation Next.js).
 * Quand l'utilisateur revient sur la page après avoir regardé un film,
 * les posters déjà chargés apparaissent instantanément sans shimmer.
 */
const _loadedImageCache = new Set<string>();

export class ChillersMovieCard extends LitElement {
  @property({ attribute: 'movie-id' }) declare movieId: string | number;
  @property() declare title: string;
  @property({ attribute: 'poster-url' }) declare posterUrl?: string;
  @property({ attribute: 'backdrop-url' }) declare backdropUrl?: string;
  @property({ type: Number, attribute: 'rating' }) declare rating?: number;
  @property({ attribute: 'year' }) declare year?: number | string;
  @property() declare type?: 'FILM' | 'SÉRIE' | 'ANIME';
  @property({ attribute: 'details-url' }) declare detailsUrl?: string;
  @property() declare variant: 'poster' | 'landscape' | 'grid-poster';
  @property() declare badge?: 'VF' | 'VOSTFR' | 'VO' | 'Noël';
  @property({ attribute: 'is-trending', type: Boolean }) declare isTrending?: boolean;
  @property({ attribute: 'source-provider' }) declare sourceProvider?: string;

  @state() private declare imageLoaded: boolean;
  @state() private declare imageError: boolean;
  @state() private declare glarePos: { x: number; y: number };

  static styles = css`
    :host {
      display: block;
      width: 100%;
    }

    /* ═══ Poster Variant ═══ */
    .card-container.poster {
      position: relative;
      flex: none;
      height: 250px;
      width: 165px;
      border-radius: 1rem;
      overflow: hidden;
      background: #09090b;
      cursor: pointer;
      transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      touch-action: manipulation;
      user-select: none;
    }

    @media (min-width: 640px) {
      .card-container.poster {
        height: 295px;
        width: 195px;
      }
    }

    @media (min-width: 768px) {
      .card-container.poster {
        height: 340px;
        width: 225px;
      }
    }

    @media (min-width: 1024px) {
      .card-container.poster {
        height: 385px;
        width: 255px;
      }
    }

    @media (hover: hover) and (pointer: fine) {
      .card-container.poster:hover {
        transform: translateY(-0.25rem) scale(1.035);
      }
    }

    .card-container.poster:active {
      transform: scale(0.98);
    }

    /* ═══ Landscape Variant ═══ */
    .card-container.landscape {
      position: relative;
      width: 100%;
      aspect-ratio: 16/9;
      border-radius: 1rem;
      overflow: hidden;
      background: #09090b;
      cursor: pointer;
      transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1);
      touch-action: manipulation;
      user-select: none;
    }

    @media (hover: hover) and (pointer: fine) {
      .card-container.landscape:hover {
        transform: translateY(-0.25rem) scale(1.03);
      }
    }

    .card-container.landscape:active {
      transform: scale(0.98);
    }

    /* ═══ Grid-Poster Variant (pour les grilles de listing) ═══ */
    .card-container.grid-poster {
      position: relative;
      width: 100%;
      aspect-ratio: 2/3;
      border-radius: 0.75rem;
      overflow: hidden;
      background: #09090b;
      cursor: pointer;
      transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1);
      touch-action: manipulation;
      user-select: none;
    }

    @media (hover: hover) and (pointer: fine) {
      .card-container.grid-poster:hover {
        transform: translateY(-0.25rem) scale(1.025);
      }
    }

    .card-container.grid-poster:active {
      transform: scale(0.98);
    }

    /* ═══ Image ═══ */
    .card-image {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: top;
      transition: transform 0.5s, filter 0.5s, opacity 0.5s;
      opacity: 1;
      z-index: 10;
    }

    @media (hover: hover) and (pointer: fine) {
      .card-container:hover .card-image {
        transform: scale(1.05);
        filter: brightness(1.05);
      }
    }

    .card-image.loading {
      opacity: 0;
    }

    /* ═══ Shimmer Placeholder ═══ */
    .skeleton {
      position: absolute;
      inset: 0;
      background: linear-gradient(90deg, #18181b 0%, #27272a 50%, #18181b 100%);
      background-size: 200% 100%;
      animation: shimmer 1.5s infinite ease-in-out;
      z-index: 10;
      pointer-events: none;
      transition: opacity 0.5s ease-out;
    }

    @keyframes shimmer {
      0% {
        background-position: 200% 0;
      }
      100% {
        background-position: -200% 0;
      }
    }

    /* ═══ Apple TV Parabolic Glare (Exact Copy) ═══ */
    .glare-overlay {
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: 20;
      opacity: 0;
      transition: opacity 0.3s;
      mix-blend-mode: overlay;
      background: radial-gradient(
        circle 280px at var(--glare-x, 50%) var(--glare-y, 50%),
        rgba(255, 255, 255, 0.22),
        transparent 70%
      );
    }

    @media (hover: hover) and (pointer: fine) {
      .card-container:hover .glare-overlay {
        opacity: 1;
      }
    }

    /* ═══ Glass Chips (Exact Copy from globals.css) ═══ */
    /* NOTE: Values are synced with globals.css --movie-chip-rgb variables.
       Shadow DOM cannot access global CSS variables, so these must be hardcoded.
       If globals.css chip colors change, update these values to match:
       - brand: 215, 4, 102
       - cyan: 34, 211, 238
       - blue: 59, 130, 246
       - neutral: 161, 161, 170
    */
    .glass-chip {
      display: inline-flex;
      align-items: center;
      border: 1px solid rgba(161, 161, 170, 0.28);
      background: linear-gradient(
          135deg,
          rgba(255, 255, 255, 0.14),
          rgba(161, 161, 170, 0.3) 48%,
          rgba(161, 161, 170, 0.18)
        ),
        rgba(10, 10, 12, 0.58);
      backdrop-filter: blur(6px) saturate(155%);
      -webkit-backdrop-filter: blur(6px) saturate(155%);
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22), 0 2px 8px rgba(0, 0, 0, 0.24);
    }

    .glass-chip--brand {
      border-color: rgba(215, 4, 102, 0.28);
      background: linear-gradient(
          135deg,
          rgba(255, 255, 255, 0.14),
          rgba(215, 4, 102, 0.3) 48%,
          rgba(215, 4, 102, 0.18)
        ),
        rgba(10, 10, 12, 0.58);
    }

    .glass-chip--cyan {
      border-color: rgba(34, 211, 238, 0.28);
      background: linear-gradient(
          135deg,
          rgba(255, 255, 255, 0.14),
          rgba(34, 211, 238, 0.3) 48%,
          rgba(34, 211, 238, 0.18)
        ),
        rgba(10, 10, 12, 0.58);
    }

    .glass-chip--blue {
      border-color: rgba(59, 130, 246, 0.28);
      background: linear-gradient(
          135deg,
          rgba(255, 255, 255, 0.14),
          rgba(59, 130, 246, 0.3) 48%,
          rgba(59, 130, 246, 0.18)
        ),
        rgba(10, 10, 12, 0.58);
    }

    .glass-chip--neutral {
      border-color: rgba(161, 161, 170, 0.28);
      background: linear-gradient(
          135deg,
          rgba(255, 255, 255, 0.14),
          rgba(161, 161, 170, 0.3) 48%,
          rgba(161, 161, 170, 0.18)
        ),
        rgba(10, 10, 12, 0.58);
    }

    /* ═══ Badges Container ═══ */
    .badges-container {
      position: absolute;
      top: 0.625rem;
      left: 0.625rem;
      right: 0.625rem;
      z-index: 20;
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      pointer-events: none;
    }

    .badges-left,
    .badges-right {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 0.375rem;
    }

    .badges-right {
      align-items: flex-end;
    }

    .badge {
      border-radius: 9999px;
      padding: 0.125rem 0.5rem;
      font-size: 10px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .badge-rating {
      display: flex;
      align-items: center;
      gap: 0.25rem;
      border-radius: 9999px;
      padding: 0.125rem 0.5rem;
      background: rgba(0, 0, 0, 0.6);
      backdrop-filter: blur(24px);
      -webkit-backdrop-filter: blur(24px);
      color: #fbbf24;
      font-size: 10px;
      font-weight: 700;
      transition: opacity 0.3s;
    }

    @media (hover: hover) and (pointer: fine) {
      .badge-rating {
        opacity: 0;
      }
      .card-container:hover .badge-rating {
        opacity: 1;
      }
    }

    .badge-rating svg {
      width: 0.75rem;
      height: 0.75rem;
      fill: #fbbf24;
    }

    .badge-type {
      border-radius: 0.375rem;
      padding: 0.125rem 0.5rem;
      font-size: 9px;
      transition: opacity 0.3s;
    }

    @media (hover: hover) and (pointer: fine) {
      .badge-type {
        opacity: 0;
      }
      .card-container:hover .badge-type {
        opacity: 1;
      }
    }

    /* Badge color variants */
    .text-rose-50 {
      color: #fff1f2;
    }

    .text-cyan-100 {
      color: #cffafe;
    }

    .text-blue-50 {
      color: #eff6ff;
    }

    .text-zinc-100 {
      color: #f4f4f5;
    }

    /* ═══ Mobile Title Gradient (Always Visible) ═══ */
    .mobile-title {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      z-index: 20;
      pointer-events: none;
      background: linear-gradient(to top, rgba(0, 0, 0, 1), rgba(0, 0, 0, 0.6), transparent);
      padding: 1.5rem 0.625rem 0.625rem;
    }

    @media (min-width: 768px) {
      .mobile-title {
        display: none;
      }
    }

    .mobile-title h3 {
      font-size: 11px;
      font-weight: 700;
      color: white;
      line-height: 1.25;
      margin: 0;
      display: -webkit-box;
      -webkit-line-clamp: 1;
      -webkit-box-orient: vertical;
      overflow: hidden;
      text-shadow: 0 2px 4px rgba(0, 0, 0, 0.6);
      letter-spacing: -0.015em;
    }

    /* ═══ Center Quick Play Button (Desktop Hover Only) ═══ */
    .play-center {
      position: absolute;
      inset: 0;
      margin: auto;
      width: 2.75rem;
      height: 2.75rem;
      border-radius: 9999px;
      background: rgba(255, 255, 255, 0.95);
      color: black;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 8px 25px rgba(0, 0, 0, 0.6), 0 0 18px rgba(224, 242, 254, 0.28);
      border: 1px solid rgba(224, 242, 254, 0.5);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      z-index: 20;
      pointer-events: none;
      transition: transform 0.2s, opacity 0.2s;
      opacity: 0;
      transform: scale(0.75);
    }

    @media (hover: hover) and (pointer: fine) {
      .card-container.landscape:hover .play-center {
        opacity: 1;
        transform: scale(1);
      }
    }

    @media (max-width: 767px) {
      .play-center {
        display: none;
      }
    }

    .play-center svg {
      width: 1rem;
      height: 1rem;
      fill: black;
      margin-left: 2px;
    }

    /* ═══ Glassmorphic Info Overlay (Desktop Hover Only) ═══ */
    .info-overlay {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      z-index: 30;
      background: rgba(0, 0, 0, 0.85);
      backdrop-filter: blur(32px);
      -webkit-backdrop-filter: blur(32px);
      padding: 0.75rem;
      border-bottom-left-radius: 1rem;
      border-bottom-right-radius: 1rem;
      animation: fade-in 0.15s ease-out;
      pointer-events: auto;
    }

    @keyframes fade-in {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }

    @media (max-width: 767px) {
      .info-overlay {
        display: none;
      }
    }

    @media (hover: hover) and (pointer: fine) {
      .info-overlay {
        display: none;
      }
      .card-container:hover .info-overlay {
        display: block;
      }
    }

    .info-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      margin-bottom: 0.375rem;
    }

    .info-title {
      font-size: 12px;
      font-weight: 700;
      color: white;
      line-height: 1.25;
      letter-spacing: -0.015em;
      margin: 0;
      display: -webkit-box;
      -webkit-line-clamp: 1;
      -webkit-box-orient: vertical;
      overflow: hidden;
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
    }

    .info-actions {
      display: flex;
      align-items: center;
      gap: 0.375rem;
      flex-shrink: 0;
    }

    .info-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 1.75rem;
      height: 1.75rem;
      border-radius: 9999px;
      border: none;
      cursor: pointer;
      transition: transform 0.2s, background-color 0.2s;
    }

    .info-btn-play {
      background: white;
      color: black;
    }

    .info-btn-play:hover {
      background: #e5e5e5;
      transform: scale(1.05);
    }

    .info-btn-play:active {
      transform: scale(0.95);
    }

    .info-btn-info {
      background: rgba(255, 255, 255, 0.15);
      color: white;
    }

    .info-btn-info:hover {
      background: rgba(255, 255, 255, 0.25);
      transform: scale(1.05);
    }

    .info-btn-info:active {
      transform: scale(0.95);
    }

    .info-btn svg {
      width: 0.875rem;
      height: 0.875rem;
    }

    .info-btn-play svg {
      fill: black;
      margin-left: 1px;
    }

    .info-meta {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 10px;
      color: #d4d4d8;
      font-weight: 500;
    }

    .info-meta-rating {
      padding: 0.125rem 0.375rem;
      border-radius: 9999px;
      background: rgba(251, 191, 36, 0.2);
      color: #fcd34d;
      font-weight: 700;
    }

    /* ═══ Error Fallback ═══ */
    .error-fallback {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      background: linear-gradient(to bottom right, #27272a, #18181b, #09090b);
      padding: 0.75rem;
      text-align: center;
    }

    .error-icon {
      width: 2rem;
      height: 2rem;
      color: rgba(255, 255, 255, 0.4);
    }

    .error-title {
      font-size: 12px;
      font-weight: 600;
      color: rgba(255, 255, 255, 0.7);
      line-height: 1.4;
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
  `;

  constructor() {
    super();
    this.movieId = '';
    this.title = '';
    this.variant = 'poster';
    this.imageLoaded = false;
    this.imageError = false;
    this.glarePos = { x: 50, y: 50 };
  }

  /**
   * Dès que les propriétés sont connues (ou mises à jour), on vérifie si
   * l'image est déjà dans le cache de session. Si oui, on passe directement
   * à imageLoaded = true pour éviter le shimmer au retour sur la page.
   */
  override updated(changedProperties: Map<string, unknown>) {
    super.updated(changedProperties);
    if (
      (changedProperties.has('posterUrl') || changedProperties.has('backdropUrl') || changedProperties.has('variant')) &&
      !this.imageLoaded
    ) {
      const src =
        this.variant === 'poster' || this.variant === 'grid-poster'
          ? this.posterUrl
          : this.backdropUrl;
      if (src && _loadedImageCache.has(src)) {
        this.imageLoaded = true;
      }
    }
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

  private handleCardClick() {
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
    // Mettre en cache l'URL pour que les remontages futurs (retour navigation)
    // n'affichent pas le shimmer — l'image est déjà dans le cache navigateur.
    const src =
      this.variant === 'poster' || this.variant === 'grid-poster'
        ? this.posterUrl
        : this.backdropUrl;
    if (src) _loadedImageCache.add(src);
  }

  private handleImageError() {
    this.imageError = true;
    this.imageLoaded = true;
  }

  render() {
    // Use poster for 'poster' and 'grid-poster' variants, backdrop for 'landscape'
    const primarySrc = (this.variant === 'poster' || this.variant === 'grid-poster') 
      ? this.posterUrl 
      : this.backdropUrl;

    // Determine badge variant
    const badgeIsFrench = this.badge === 'VF';
    const badgeClass = badgeIsFrench ? 'glass-chip glass-chip--brand text-rose-50' : 'glass-chip glass-chip--cyan text-cyan-100';

    return html`
      <div
        class="card-container ${this.variant}"
        @mousemove=${this.handleMouseMove}
        @click=${this.handleCardClick}
        style="--glare-x: ${this.glarePos.x}%; --glare-y: ${this.glarePos.y}%;"
      >
        ${!this.imageLoaded && !this.imageError ? html`<div class="skeleton"></div>` : nothing}

        ${primarySrc && !this.imageError
          ? html`<img
              src="${primarySrc}"
              alt="${this.title}"
              class="card-image ${this.imageLoaded ? '' : 'loading'}"
              loading="lazy"
              @load=${this.handleImageLoad}
              @error=${this.handleImageError}
            />`
          : html`<div class="error-fallback">
              <svg class="error-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z"
                />
              </svg>
              ${this.imageError ? html`<span class="error-title">${this.title}</span>` : nothing}
            </div>`}

        <div class="glare-overlay"></div>

        <div class="badges-container">
          <div class="badges-left">
            ${this.sourceProvider || this.badge
              ? html`<span class="glass-chip glass-chip--brand text-rose-50 badge">
                  ${this.sourceProvider || this.badge}
                </span>`
              : this.rating
              ? html`<div class="badge-rating">
                  <svg viewBox="0 0 24 24">
                    <path
                      d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
                    />
                  </svg>
                  <span>${this.rating}</span>
                </div>`
              : nothing}
          </div>

          <div class="badges-right">
            ${this.badge && !this.sourceProvider
              ? html`<span class="${badgeClass} badge-type">${this.badge}</span>`
              : nothing}
            ${this.type
              ? html`<span class="glass-chip glass-chip--neutral text-zinc-100 badge-type">
                  ${this.isTrending ? 'NOUVEAU' : this.type}
                </span>`
              : nothing}
          </div>
        </div>

        ${this.variant === 'landscape'
          ? html`<div class="play-center">
              <svg viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>`
          : nothing}

        <div class="mobile-title">
          <h3>${this.title}</h3>
        </div>

        ${this.variant === 'landscape'
          ? html`<div class="info-overlay">
              <div class="info-header">
                <h3 class="info-title">${this.title}</h3>
                <div class="info-actions">
                  <button
                    class="info-btn info-btn-play"
                    @click=${this.handlePlay}
                    aria-label="Play ${this.title}"
                  >
                    <svg viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </button>
                  <button
                    class="info-btn info-btn-info"
                    @click=${this.handleCardClick}
                    aria-label="Details"
                  >
                    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  </button>
                </div>
              </div>
              <div class="info-meta">
                ${this.year ? html`<span>${this.year}</span>` : nothing}
                ${this.rating ? html`<span class="info-meta-rating">★ ${this.rating}</span>` : nothing}
              </div>
            </div>`
          : nothing}
      </div>
    `;
  }
}
