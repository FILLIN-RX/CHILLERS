'use client';

import { useEffect, useRef } from 'react';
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

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const handlePlay = (e: Event) => {
      if (onPlay) {
        onPlay((e as CustomEvent).detail);
      }
    };

    const handleDetails = (e: Event) => {
      if (onDetails) {
        onDetails((e as CustomEvent).detail);
      }
    };

    el.addEventListener('chillers-play', handlePlay);
    el.addEventListener('chillers-details', handleDetails);

    return () => {
      el.removeEventListener('chillers-play', handlePlay);
      el.removeEventListener('chillers-details', handleDetails);
    };
  }, [onPlay, onDetails]);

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
    />
  );
}
