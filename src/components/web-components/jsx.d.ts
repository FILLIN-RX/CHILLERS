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
        class?: string;
      };
    }
  }
}
