'use client';

import { useEffect, useRef } from 'react';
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

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const handleResume = (e: Event) => {
      if (onResume) {
        onResume((e as CustomEvent).detail);
      }
    };

    const handleDetails = (e: Event) => {
      if (onDetails) {
        onDetails((e as CustomEvent).detail);
      }
    };

    el.addEventListener('chillers-continue-resume', handleResume);
    el.addEventListener('chillers-continue-details', handleDetails);

    return () => {
      el.removeEventListener('chillers-continue-resume', handleResume);
      el.removeEventListener('chillers-continue-details', handleDetails);
    };
  }, [onResume, onDetails]);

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
