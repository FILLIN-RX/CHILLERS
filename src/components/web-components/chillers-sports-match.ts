import { LitElement, html, css } from 'lit';
import { property, state } from 'lit/decorators.js';

export class ChillersSportsMatch extends LitElement {
  @property({ attribute: 'match-id' }) declare matchId: string;
  @property({ attribute: 'home-team-name' }) declare homeTeamName: string;
  @property({ attribute: 'home-team-logo' }) declare homeTeamLogo?: string;
  @property({ type: Number, attribute: 'home-team-score' }) declare homeTeamScore?: number;
  @property({ attribute: 'away-team-name' }) declare awayTeamName: string;
  @property({ attribute: 'away-team-logo' }) declare awayTeamLogo?: string;
  @property({ type: Number, attribute: 'away-team-score' }) declare awayTeamScore?: number;
  @property() declare status: 'live' | 'upcoming' | 'finished';
  @property({ attribute: 'status-label' }) declare statusLabel?: string;
  @property({ attribute: 'competition-name' }) declare competitionName?: string;
  @property({ attribute: 'competition-logo' }) declare competitionLogo?: string;
  @property({ attribute: 'start-time' }) declare startTime?: string;
  @property({ attribute: 'match-url' }) declare matchUrl: string;

  @state() private declare homeLogoLoaded: boolean;
  @state() private declare awayLogoLoaded: boolean;
  @state() private declare compLogoLoaded: boolean;

  static styles = css`
    :host {
      display: block;
      width: 100%;
    }

    .match-card {
      position: relative;
      width: 290px;
      aspect-ratio: 5/2;
      border-radius: 10px;
      background: rgb(24, 24, 27);
      overflow: hidden;
      cursor: pointer;
      transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      padding: 10px 12px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    @media (min-width: 640px) {
      .match-card {
        width: 330px;
        padding: 12px;
      }
    }

    .match-card:hover {
      transform: scale(1.015);
    }

    /* Glass border effect */
    .match-card::after {
      content: '';
      position: absolute;
      inset: 0;
      border-radius: 10px;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.05);
      pointer-events: none;
    }

    /* Backdrop gradient panels */
    .backdrop {
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: 0;
    }

    .backdrop-home {
      position: absolute;
      inset: 0;
      clip-path: polygon(0 0, 58% 0, 42% 100%, 0 100%);
    }

    .backdrop-away {
      position: absolute;
      inset: 0;
      clip-path: polygon(58% 0, 100% 0, 100% 100%, 42% 100%);
    }

    .backdrop-overlay {
      position: absolute;
      inset: 0;
      background: linear-gradient(to top, rgba(0, 0, 0, 0.85) 0%, rgba(0, 0, 0, 0.25) 50%, rgba(0, 0, 0, 0.55) 100%);
    }

    /* Row content */
    .row {
      position: relative;
      z-index: 1;
      display: flex;
      align-items: center;
    }

    .top-row {
      justify-content: space-between;
      gap: 8px;
    }

    .middle-row {
      justify-content: space-around;
      flex: 1;
    }

    .bottom-row {
      justify-content: space-between;
      gap: 8px;
    }

    /* Competition badge */
    .competition-badge {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
      max-width: 150px;
    }

    .comp-logo-wrapper {
      display: flex;
      width: 16px;
      height: 16px;
      flex-shrink: 0;
      border-radius: 4px;
      background: white;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }

    .comp-logo {
      width: 14px;
      height: 14px;
      object-fit: contain;
    }

    .comp-logo.loading {
      opacity: 0;
    }

    .comp-logo.loaded {
      opacity: 1;
      transition: opacity 0.3s ease;
    }

    .comp-name {
      font-size: 10px;
      font-weight: 700;
      color: rgb(161, 161, 170);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* Status badge */
    .status-badge {
      display: flex;
      align-items: center;
      gap: 4px;
      flex-shrink: 0;
      font-size: 12px;
      font-weight: 800;
      color: rgb(239, 68, 68);
      font-variant-numeric: tabular-nums;
    }

    .status-badge.live .pulse-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: rgb(239, 68, 68);
      animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
    }

    @keyframes pulse {
      0%, 100% {
        opacity: 1;
      }
      50% {
        opacity: 0.5;
      }
    }

    /* Team crests */
    .team-crest-wrapper {
      width: 36px;
      height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    @media (min-width: 640px) {
      .team-crest-wrapper {
        width: 42px;
        height: 42px;
      }
    }

    .team-crest {
      width: 36px;
      height: 36px;
      object-fit: contain;
      filter: drop-shadow(0 4px 6px rgba(0, 0, 0, 0.3));
    }

    @media (min-width: 640px) {
      .team-crest {
        width: 42px;
        height: 42px;
      }
    }

    .team-crest.loading {
      opacity: 0;
    }

    .team-crest.loaded {
      opacity: 1;
      transition: opacity 0.3s ease;
    }

    .team-crest-placeholder {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.06);
      border: 2px solid rgba(255, 255, 255, 0.1);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      font-weight: 800;
      color: rgb(113, 113, 122);
    }

    @media (min-width: 640px) {
      .team-crest-placeholder {
        width: 42px;
        height: 42px;
        font-size: 11px;
      }
    }

    /* Skeleton loading */
    .skeleton-loading {
      animation: skeleton-pulse 1.5s ease-in-out infinite;
    }

    @keyframes skeleton-pulse {
      0%, 100% {
        opacity: 1;
      }
      50% {
        opacity: 0.5;
      }
    }

    /* Team names and score */
    .teams-names {
      min-width: 0;
      flex: 1;
      font-size: 13px;
      font-weight: 700;
      color: white;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .score-time {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
      font-variant-numeric: tabular-nums;
    }

    .score {
      font-size: 14px;
      font-weight: 800;
      color: white;
    }

    .time {
      font-size: 13px;
      font-weight: 800;
      color: rgb(161, 161, 170);
    }
  `;

  constructor() {
    super();
    // Initialize default values
    this.matchId = '';
    this.homeTeamName = '';
    this.awayTeamName = '';
    this.status = 'upcoming';
    this.matchUrl = '';
    this.homeLogoLoaded = false;
    this.awayLogoLoaded = false;
    this.compLogoLoaded = false;
  }

  private getTeamInitials(name: string): string {
    return name
      .split(/[\s-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase() || '?';
  }

  private getPanelTint(name: string): { from: string; to: string } {
    let hue = 0;
    for (const char of name) {
      hue = (hue * 31 + (char.codePointAt(0) ?? 0)) % 360;
    }
    return {
      from: `hsl(${hue} 40% 32%)`,
      to: `hsl(${hue} 34% 14%)`,
    };
  }

  private handleCardClick() {
    this.dispatchEvent(
      new CustomEvent('chillers-match-click', {
        bubbles: true,
        composed: true,
        detail: { matchId: this.matchId, matchUrl: this.matchUrl },
      })
    );
  }

  private renderTeamCrest(logo: string | undefined, name: string, loaded: boolean, onLoad: () => void) {
    if (!logo) {
      return html`
        <div class="team-crest-placeholder">
          ${this.getTeamInitials(name)}
        </div>
      `;
    }

    return html`
      <div class="team-crest-wrapper">
        ${!loaded ? html`<div class="team-crest-placeholder skeleton-loading">${this.getTeamInitials(name)}</div>` : ''}
        <img
          src="${logo}"
          alt="${name}"
          class="team-crest ${loaded ? 'loaded' : 'loading'}"
          loading="lazy"
          @load=${onLoad}
        />
      </div>
    `;
  }

  render() {
    const isLive = this.status === 'live';
    const isUpcoming = this.status === 'upcoming';
    const scoreline = `${this.homeTeamScore ?? 0} - ${this.awayTeamScore ?? 0}`;

    const homeTint = this.getPanelTint(this.homeTeamName);
    const awayTint = this.getPanelTint(this.awayTeamName);

    // Parse and format start time for upcoming matches
    let formattedTime = '';
    if (isUpcoming && this.startTime) {
      try {
        const date = new Date(this.startTime);
        if (!isNaN(date.getTime())) {
          const now = new Date();
          const isToday = date.toDateString() === now.toDateString();
          const tomorrow = new Date(now);
          tomorrow.setDate(tomorrow.getDate() + 1);
          const isTomorrow = date.toDateString() === tomorrow.toDateString();

          const timeStr = date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

          if (isToday) {
            formattedTime = `Aujourd'hui · ${timeStr}`;
          } else if (isTomorrow) {
            formattedTime = `Demain · ${timeStr}`;
          } else {
            const dayStr = date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
            formattedTime = `${dayStr} · ${timeStr}`;
          }
        }
      } catch {
        formattedTime = this.startTime;
      }
    }

    return html`
      <div class="match-card" @click=${this.handleCardClick}>
        <div class="backdrop">
          <div
            class="backdrop-home"
            style="background: linear-gradient(150deg, ${homeTint.from}, ${homeTint.to});"
          ></div>
          <div
            class="backdrop-away"
            style="background: linear-gradient(150deg, ${awayTint.from}, ${awayTint.to});"
          ></div>
          <div class="backdrop-overlay"></div>
        </div>

        <div class="row top-row">
          <div class="competition-badge">
            ${this.competitionLogo
              ? html`
                  <span class="comp-logo-wrapper">
                    <img
                      src="${this.competitionLogo}"
                      alt=""
                      class="comp-logo ${this.compLogoLoaded ? 'loaded' : 'loading'}"
                      loading="lazy"
                      @load=${() => (this.compLogoLoaded = true)}
                    />
                  </span>
                `
              : ''}
            <span class="comp-name">${this.competitionName || 'Football'}</span>
          </div>

          ${isLive
            ? html`
                <span class="status-badge live">
                  <span class="pulse-dot"></span>
                  ${this.statusLabel || 'DIRECT'}
                </span>
              `
            : ''}
        </div>

        <div class="row middle-row">
          ${this.renderTeamCrest(this.homeTeamLogo, this.homeTeamName, this.homeLogoLoaded, () => (this.homeLogoLoaded = true))}
          ${this.renderTeamCrest(this.awayTeamLogo, this.awayTeamName, this.awayLogoLoaded, () => (this.awayLogoLoaded = true))}
        </div>

        <div class="row bottom-row">
          <p class="teams-names">
            ${this.homeTeamName} - ${this.awayTeamName}
          </p>
          <span class="score-time">
            ${isLive
              ? html`<span class="score">${scoreline}</span>`
              : this.status === 'finished'
              ? html`<span class="score">${scoreline}</span>`
              : html`<span class="time">${formattedTime || 'Bientôt'}</span>`}
          </span>
        </div>
      </div>
    `;
  }
}
