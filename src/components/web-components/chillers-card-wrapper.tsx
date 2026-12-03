'use client';

import { useEffect, useRef, useCallback } from 'react';
import type { ChillersMovieCardProps } from './types';
import { registerChillersWebComponents } from './register';

// Type declarations are in jsx.d.ts

interface WrapperProps extends ChillersMovieCardProps {
  onPlay?: (detail: { movieId: string | number; title: string }) => void;
  onDetails?: (detail: { movieId: string | number; detailsUrl?: string }) => void;
  className?: string;
}

export default function ChillersCardWrapper({
  onPlay,
  onDetails,
  className,
  ...props
}: WrapperProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    registerChillersWebComponents();
  }, []);

  // Stabilize event handlers with useCallback
  const stableOnPlay = useCallback((e: Event) => {
    if (onPlay) {
      onPlay((e as CustomEvent).detail);
    }
  }, [onPlay]);

  const stableOnDetails = useCallback((e: Event) => {
    if (onDetails) {
      onDetails((e as CustomEvent).detail);
    }
  }, [onDetails]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    el.addEventListener('chillers-play', stableOnPlay);
    el.addEventListener('chillers-details', stableOnDetails);

    return () => {
      el.removeEventListener('chillers-play', stableOnPlay);
      el.removeEventListener('chillers-details', stableOnDetails);
    };
  }, [stableOnPlay, stableOnDetails]);

  return (
    <chillers-movie-card
      ref={ref}
      class={className}
      movie-id={String(props.movieId)}
      title={props.title}
      poster-url={props.posterUrl}
      backdrop-url={props.backdropUrl}
      rating={props.rating != null ? String(props.rating) : undefined}
      year={props.year != null ? String(props.year) : undefined}
      type={props.type}
      details-url={props.detailsUrl}
      variant={props.variant || 'poster'}
      badge={props.badge}
      is-trending={props.isTrending}
      source-provider={props.sourceProvider}
    />
  );
}
