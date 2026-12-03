export interface ChillersMovieCardProps {
  movieId: string | number;
  title: string;
  posterUrl?: string;
  backdropUrl?: string;
  rating?: number;
  year?: number | string;
  type?: 'FILM' | 'SÉRIE' | 'ANIME';
  detailsUrl?: string;
  variant?: 'poster' | 'landscape' | 'grid-poster';
  badge?: 'VF' | 'VOSTFR' | 'VO' | 'Noël';
  isTrending?: boolean;
  sourceProvider?: string;
  festive?: boolean;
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

export interface ChillersVideoPlayerProps {
  src: string;
  poster?: string;
  autoplay?: boolean;
  muted?: boolean;
}

export interface ChillersVideoPlayEvent extends CustomEvent {
  detail: { currentTime: number; duration: number };
}

export interface ChillersVideoPauseEvent extends CustomEvent {
  detail: { currentTime: number; duration: number };
}

export interface ChillersVideoEndedEvent extends CustomEvent {
  detail: { currentTime: number; duration: number };
}

export interface ChillersVideoTimeUpdateEvent extends CustomEvent {
  detail: { currentTime: number; duration: number };
}

export interface ChillersVideoErrorEvent extends CustomEvent {
  detail: { error: string; currentTime: number; duration: number };
}

export interface ChillersSportsMatchProps {
  matchId: string;
  homeTeamName: string;
  homeTeamLogo?: string;
  homeTeamScore?: number;
  awayTeamName: string;
  awayTeamLogo?: string;
  awayTeamScore?: number;
  status: 'live' | 'upcoming' | 'finished';
  statusLabel?: string;
  competitionName?: string;
  competitionLogo?: string;
  startTime?: string;
  matchUrl: string;
}

export interface ChillersMatchClickEvent extends CustomEvent {
  detail: { matchId: string; matchUrl: string };
}

export interface ChillersTop10CardProps {
  rank: number;
  itemId: string | number;
  title: string;
  posterUrl?: string;
  year?: number | string;
  isPremium?: boolean;
  detailsUrl?: string;
}

export interface ChillersTop10ClickEvent extends CustomEvent {
  detail: { itemId: string | number; rank: number; detailsUrl: string };
}
