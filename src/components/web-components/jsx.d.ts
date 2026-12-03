import 'react';

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'chillers-movie-card': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        'movie-id'?: string;
        title?: string;
        'poster-url'?: string;
        'backdrop-url'?: string;
        rating?: string;
        year?: string;
        type?: string;
        'details-url'?: string;
        variant?: string;
        badge?: string;
        'is-trending'?: boolean;
        'source-provider'?: string;
        class?: string;
      };
      'chillers-continue-card': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        'item-id'?: string;
        title?: string;
        'backdrop-url'?: string;
        'poster-url'?: string;
        progress?: number;
        'episode-name'?: string;
        'remaining-time'?: string;
        'details-url'?: string;
        class?: string;
      };
      'chillers-video-player': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        src?: string;
        poster?: string;
        autoplay?: boolean;
        muted?: boolean;
        subtitles?: string; // JSON string
        'has-next-episode'?: boolean;
        'next-episode-label'?: string;
        'audio-version'?: string;
        'skip-intro-start'?: number;
        'skip-intro-end'?: number;
        'skip-outro-start'?: number;
        class?: string;
      };
      'chillers-sports-match': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        'match-id'?: string;
        'home-team-name'?: string;
        'home-team-logo'?: string;
        'home-team-score'?: number;
        'away-team-name'?: string;
        'away-team-logo'?: string;
        'away-team-score'?: number;
        status?: string;
        'status-label'?: string;
        'competition-name'?: string;
        'competition-logo'?: string;
        'start-time'?: string;
        'match-url'?: string;
        class?: string;
      };
      'chillers-top10-card': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        rank?: number;
        'item-id'?: string;
        title?: string;
        'poster-url'?: string;
        year?: string;
        'is-premium'?: boolean;
        'details-url'?: string;
        class?: string;
      };
      'chillers-christmas-modal': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        open?: boolean;
        'greeting-text'?: string;
        'santa-svg-url'?: string;
        class?: string;
      };
    }
  }
}
