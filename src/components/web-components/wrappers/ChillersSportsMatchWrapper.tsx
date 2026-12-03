'use client';

import { useEffect, useRef, useCallback } from 'react';
import type { ChillersSportsMatchProps } from '../types';
import { registerChillersSportsMatch } from '../register';

interface WrapperProps extends ChillersSportsMatchProps {
  onClick?: (detail: { matchId: string; matchUrl: string }) => void;
  className?: string;
}

export default function ChillersSportsMatchWrapper({
  onClick,
  className,
  ...props
}: WrapperProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    registerChillersSportsMatch();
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

    el.addEventListener('chillers-match-click', stableOnClick);

    return () => {
      el.removeEventListener('chillers-match-click', stableOnClick);
    };
  }, [stableOnClick]);

  return (
    <chillers-sports-match
      ref={ref}
      class={className}
      match-id={props.matchId}
      home-team-name={props.homeTeamName}
      home-team-logo={props.homeTeamLogo}
      home-team-score={props.homeTeamScore}
      away-team-name={props.awayTeamName}
      away-team-logo={props.awayTeamLogo}
      away-team-score={props.awayTeamScore}
      status={props.status}
      status-label={props.statusLabel}
      competition-name={props.competitionName}
      competition-logo={props.competitionLogo}
      start-time={props.startTime}
      match-url={props.matchUrl}
    />
  );
}
