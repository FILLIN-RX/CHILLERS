import { LitElement, html, css } from 'lit';
import { property, state } from 'lit/decorators.js';

export class ChillersChristmasModal extends LitElement {
  @property({ type: Boolean, reflect: true }) declare open: boolean;
  @property({ attribute: 'greeting-text' }) declare greetingText: string;
  @property({ attribute: 'santa-svg-url' }) declare santaSvgUrl: string;

  @state() private declare isAnimating: boolean;

  constructor() {
    super();
    this.open = false;
    this.greetingText = 'Joyeux Noël! 🎄';
    this.santaSvgUrl = '/noel/mega-agustina-rahayu-kehgCtHzWqY-unsplash.svg';
    this.isAnimating = false;
  }

  static styles = css`
    :host {
      display: none;
      position: fixed;
      inset: 0;
      z-index: 9999;
      pointer-events: none;
    }

    :host([open]) {
      display: block;
      pointer-events: auto;
    }

    /* Overlay backdrop */
    .modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.75);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      animation: fadeIn 0.3s ease-out;
    }

    @keyframes fadeIn {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }

    /* Modal container */
    .modal-container {
      position: fixed;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1rem;
      animation: modalSlideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1);
    }

    @keyframes modalSlideUp {
      from {
        opacity: 0;
        transform: translateY(2rem) scale(0.95);
      }
      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }

    /* Modal card */
    .modal-card {
      position: relative;
      max-width: 500px;
      width: 100%;
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
      border-radius: 1.5rem;
      overflow: hidden;
      box-shadow: 
        0 25px 50px -12px rgba(0, 0, 0, 0.5),
        0 0 0 1px rgba(255, 255, 255, 0.1),
        inset 0 1px 0 rgba(255, 255, 255, 0.1);
    }

    /* Christmas decorative border */
    .modal-card::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 8px;
      background: linear-gradient(
        90deg,
        #dc2626 0%,
        #ef4444 25%,
        #22c55e 25%,
        #16a34a 50%,
        #dc2626 50%,
        #ef4444 75%,
        #22c55e 75%,
        #16a34a 100%
      );
      background-size: 40px 100%;
      animation: candyCaneScroll 2s linear infinite;
    }

    @keyframes candyCaneScroll {
      from {
        background-position: 0 0;
      }
      to {
        background-position: 40px 0;
      }
    }

    /* Close button */
    .close-button {
      position: absolute;
      top: 1rem;
      right: 1rem;
      width: 2.5rem;
      height: 2.5rem;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(0, 0, 0, 0.3);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 50%;
      color: white;
      font-size: 1.5rem;
      cursor: pointer;
      transition: all 0.2s;
      z-index: 10;
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
    }

    .close-button:hover {
      background: rgba(220, 38, 38, 0.8);
      transform: rotate(90deg) scale(1.1);
      border-color: rgba(239, 68, 68, 0.5);
    }

    .close-button:active {
      transform: rotate(90deg) scale(0.95);
    }

    /* Content wrapper */
    .modal-content {
      padding: 3rem 2rem 2rem;
      text-align: center;
    }

    /* Santa SVG container */
    .santa-container {
      position: relative;
      width: 100%;
      max-width: 280px;
      height: 280px;
      margin: 0 auto 2rem;
      animation: santaBounce 2s ease-in-out infinite;
    }

    @keyframes santaBounce {
      0%, 100% {
        transform: translateY(0) rotate(-2deg);
      }
      50% {
        transform: translateY(-10px) rotate(2deg);
      }
    }

    .santa-svg {
      width: 100%;
      height: 100%;
      object-fit: contain;
      filter: drop-shadow(0 20px 40px rgba(0, 0, 0, 0.4));
    }

    /* Snowflakes decoration */
    .snowflakes {
      position: absolute;
      inset: 0;
      pointer-events: none;
      overflow: hidden;
    }

    .snowflake {
      position: absolute;
      color: white;
      opacity: 0.6;
      font-size: 1.5rem;
      animation: snowfall linear infinite;
    }

    @keyframes snowfall {
      from {
        transform: translateY(-10%) rotate(0deg);
      }
      to {
        transform: translateY(110vh) rotate(360deg);
      }
    }

    .snowflake:nth-child(1) { left: 10%; animation-duration: 8s; animation-delay: 0s; }
    .snowflake:nth-child(2) { left: 20%; animation-duration: 10s; animation-delay: 2s; }
    .snowflake:nth-child(3) { left: 30%; animation-duration: 7s; animation-delay: 1s; }
    .snowflake:nth-child(4) { left: 40%; animation-duration: 9s; animation-delay: 3s; }
    .snowflake:nth-child(5) { left: 50%; animation-duration: 11s; animation-delay: 0.5s; }
    .snowflake:nth-child(6) { left: 60%; animation-duration: 8.5s; animation-delay: 1.5s; }
    .snowflake:nth-child(7) { left: 70%; animation-duration: 10.5s; animation-delay: 2.5s; }
    .snowflake:nth-child(8) { left: 80%; animation-duration: 9.5s; animation-delay: 0.8s; }
    .snowflake:nth-child(9) { left: 90%; animation-duration: 7.5s; animation-delay: 1.8s; }

    /* Greeting text */
    .greeting-text {
      font-size: 2rem;
      font-weight: 800;
      background: linear-gradient(135deg, #fef3c7, #fde047, #facc15, #ef4444, #dc2626);
      background-clip: text;
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      text-shadow: 0 2px 10px rgba(239, 68, 68, 0.3);
      margin-bottom: 1rem;
      animation: textShine 3s ease-in-out infinite;
    }

    @keyframes textShine {
      0%, 100% {
        filter: brightness(1);
      }
      50% {
        filter: brightness(1.3);
      }
    }

    .greeting-subtext {
      font-size: 1rem;
      color: rgba(255, 255, 255, 0.9);
      margin-bottom: 2rem;
      line-height: 1.6;
    }

    /* CTA Button */
    .cta-button {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.875rem 2rem;
      background: linear-gradient(135deg, #dc2626, #ef4444);
      color: white;
      font-weight: 700;
      font-size: 1rem;
      border: none;
      border-radius: 9999px;
      cursor: pointer;
      transition: all 0.3s;
      box-shadow: 
        0 4px 14px rgba(220, 38, 38, 0.4),
        inset 0 1px 0 rgba(255, 255, 255, 0.2);
    }

    .cta-button:hover {
      transform: translateY(-2px) scale(1.05);
      box-shadow: 
        0 8px 25px rgba(220, 38, 38, 0.5),
        inset 0 1px 0 rgba(255, 255, 255, 0.3);
    }

    .cta-button:active {
      transform: translateY(0) scale(0.98);
    }

    /* Responsive */
    @media (max-width: 640px) {
      .modal-content {
        padding: 2.5rem 1.5rem 1.5rem;
      }

      .santa-container {
        max-width: 220px;
        height: 220px;
        margin-bottom: 1.5rem;
      }

      .greeting-text {
        font-size: 1.5rem;
      }

      .greeting-subtext {
        font-size: 0.875rem;
      }
    }
  `;

  private handleClose() {
    this.open = false;
    this.dispatchEvent(
      new CustomEvent('chillers-christmas-close', {
        bubbles: true,
        composed: true,
      })
    );
  }

  private handleExplore() {
    this.dispatchEvent(
      new CustomEvent('chillers-christmas-explore', {
        bubbles: true,
        composed: true,
        detail: { url: '/christmas' },
      })
    );
    this.handleClose();
  }

  private handleOverlayClick(e: MouseEvent) {
    if (e.target === e.currentTarget) {
      this.handleClose();
    }
  }

  render() {
    if (!this.open) return html``;

    return html`
      <div class="modal-overlay" @click=${this.handleOverlayClick}>
        <!-- Animated snowflakes -->
        <div class="snowflakes">
          <div class="snowflake">❄️</div>
          <div class="snowflake">❄️</div>
          <div class="snowflake">❄️</div>
          <div class="snowflake">❄️</div>
          <div class="snowflake">❄️</div>
          <div class="snowflake">❄️</div>
          <div class="snowflake">❄️</div>
          <div class="snowflake">❄️</div>
          <div class="snowflake">❄️</div>
        </div>

        <div class="modal-container">
          <div class="modal-card">
            <button 
              class="close-button" 
              @click=${this.handleClose}
              aria-label="Fermer"
            >
              ×
            </button>

            <div class="modal-content">
              <!-- Santa SVG -->
              <div class="santa-container">
                <img 
                  src=${this.santaSvgUrl} 
                  alt="Santa Claus"
                  class="santa-svg"
                />
              </div>

              <!-- Greeting -->
              <h2 class="greeting-text">${this.greetingText}</h2>
              <p class="greeting-subtext">
                Découvrez notre collection festive de films et séries pour toute la famille. 
                Des classiques intemporels aux nouveautés magiques! 🎁✨
              </p>

              <!-- CTA Button -->
              <button class="cta-button" @click=${this.handleExplore}>
                <span>Voir les films de Noël</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }
}

// Auto-register
if (!customElements.get('chillers-christmas-modal')) {
  customElements.define('chillers-christmas-modal', ChillersChristmasModal);
}
