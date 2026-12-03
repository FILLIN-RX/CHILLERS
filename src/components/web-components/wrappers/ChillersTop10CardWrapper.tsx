'use client';

import { useEffect, useRef, useCallback } from 'react';
import type { ChillersTop10CardProps } from '../types';
import { registerChillersTop10Card } from '../register';

// Type declarations are in jsx.d.ts

interface WrapperProps extends ChillersTop10CardProps {
  onClick?: (detail: { itemId: string | number; rank: number; detailsUrl: string }) => void;
  className?: string;
}

export default function ChillersTop10CardWrapper({
  onClick,
  className,
  ...props
}: WrapperProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    registerChillersTop10Card();
  }, []);

  // Stabilize event handler with useCallback
  const stableOnClick = useCallback((e: Event) => {
    if (onClick) {
      onClick((e as CustomEvent).detail);
    }
  }, [onClick]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    el.addEventListener('chillers-top10-click', stableOnClick);

    return () => {
      el.removeEventListener('chillers-top10-click', stableOnClick);
    };
  }, [stableOnClick]);

  return (
    <chillers-top10-card
      ref={ref}
      class={className}
      rank={props.rank}
      item-id={String(props.itemId)}
      title={props.title}
      poster-url={props.posterUrl}
      year={props.year != null ? String(props.year) : undefined}
      is-premium={props.isPremium || false}
      details-url={props.detailsUrl}
    />
  );
}
