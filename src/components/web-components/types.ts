export interface ChillersMovieCardProps {
  movieId: string | number;
  title: string;
  posterUrl?: string;
  backdropUrl?: string;
  rating?: number;
  year?: number | string;
  type?: 'FILM' | 'SÉRIE' | 'ANIME';
  detailsUrl?: string;
  variant?: 'poster' | 'landscape';
  badge?: 'VF' | 'VOSTFR' | 'VO';
}

export interface ChillersPlayEvent extends CustomEvent {
  detail: { movieId: string | number; title: string };
}

export interface ChillersDetailsEvent extends CustomEvent {
  detail: { movieId: string | number; detailsUrl?: string };
}
