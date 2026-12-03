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

export interface ChillersContinueCardProps {
  itemId: string | number;
  title: string;
  backdropUrl?: string;
  posterUrl?: string;
  progress: number; // 0-100 percentage
  episodeName?: string;
  remainingTime: string;
  detailsUrl?: string;
}

export interface ChillersContinueResumeEvent extends CustomEvent {
  detail: { itemId: string | number; title: string; progress: number };
}

export interface ChillersContinueDetailsEvent extends CustomEvent {
  detail: { itemId: string | number; detailsUrl?: string };
}
