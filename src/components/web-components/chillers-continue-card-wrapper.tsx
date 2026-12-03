'use client';

import { useEffect, useRef, useCallback } from 'react';
import type { ChillersContinueCardProps } from './types';
import { registerChillersContinueCard } from './register';

// Type declarations are in jsx.d.ts

interface WrapperProps extends ChillersContinueCardProps {
  onResume?: (detail: { itemId: string | number; title: string; progress: number }) => void;
  onDetails?: (detail: { itemId: string | number; detailsUrl?: string }) => void;
  className?: string;
}

export default function ChillersContinueCardWrapper({
  onResume,
  onDetails,
  className,
  ...props
}: WrapperProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    registerChillersContinueCard();
  }, []);

  // Stabilize event handlers with useCallback
  const stableOnResume = useCallback((e: Event) => {
    if (onResume) {
      onResume((e as CustomEvent).detail);
    }
  }, [onResume]);

  const stableOnDetails = useCallback((e: Event) => {
    if (onDetails) {
      onDetails((e as CustomEvent).detail);
    }
  }, [onDetails]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    el.addEventListener('chillers-continue-resume', stableOnResume);
    el.addEventListener('chillers-continue-details', stableOnDetails);

    return () => {
      el.removeEventListener('chillers-continue-resume', stableOnResume);
      el.removeEventListener('chillers-continue-details', stableOnDetails);
    };
  }, [stableOnResume, stableOnDetails]);

  return (
    <chillers-continue-card
      ref={ref}
      class={className}
      item-id={String(props.itemId)}
      title={props.title}
      backdrop-url={props.backdropUrl}
      poster-url={props.posterUrl}
      progress={props.progress}
      episode-name={props.episodeName}
      remaining-time={props.remainingTime}
      details-url={props.detailsUrl}
    />
  );
}
