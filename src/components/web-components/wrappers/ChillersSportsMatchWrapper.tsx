'use client';

import { useEffect, useRef } from 'react';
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

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const handleClick = (e: Event) => {
      if (onClick) {
        onClick((e as CustomEvent).detail);
      }
    };

    el.addEventListener('chillers-match-click', handleClick);

    return () => {
      el.removeEventListener('chillers-match-click', handleClick);
    };
  }, [onClick]);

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
