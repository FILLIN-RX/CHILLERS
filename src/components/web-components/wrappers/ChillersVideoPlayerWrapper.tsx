'use client';

import { useEffect, useRef } from 'react';
import type { ChillersVideoPlayerProps } from '../types';
import { registerChillersVideoPlayer } from '../register';

interface WrapperProps extends ChillersVideoPlayerProps {
  onPlay?: (detail: { currentTime: number; duration: number }) => void;
  onPause?: (detail: { currentTime: number; duration: number }) => void;
  onEnded?: (detail: { currentTime: number; duration: number }) => void;
  onTimeUpdate?: (detail: { currentTime: number; duration: number }) => void;
  onError?: (detail: { error: string; currentTime: number; duration: number }) => void;
  className?: string;
}

export default function ChillersVideoPlayerWrapper({
  onPlay,
  onPause,
  onEnded,
  onTimeUpdate,
  onError,
  className,
  ...props
}: WrapperProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    registerChillersVideoPlayer();
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const handlePlay = (e: Event) => {
      if (onPlay) {
        onPlay((e as CustomEvent).detail);
      }
    };

    const handlePause = (e: Event) => {
      if (onPause) {
        onPause((e as CustomEvent).detail);
      }
    };

    const handleEnded = (e: Event) => {
      if (onEnded) {
        onEnded((e as CustomEvent).detail);
      }
    };

    const handleTimeUpdate = (e: Event) => {
      if (onTimeUpdate) {
        onTimeUpdate((e as CustomEvent).detail);
      }
    };

    const handleError = (e: Event) => {
      if (onError) {
        onError((e as CustomEvent).detail);
      }
    };

    el.addEventListener('chillers-video-play', handlePlay);
    el.addEventListener('chillers-video-pause', handlePause);
    el.addEventListener('chillers-video-ended', handleEnded);
    el.addEventListener('chillers-video-timeupdate', handleTimeUpdate);
    el.addEventListener('chillers-video-error', handleError);

    return () => {
      el.removeEventListener('chillers-video-play', handlePlay);
      el.removeEventListener('chillers-video-pause', handlePause);
      el.removeEventListener('chillers-video-ended', handleEnded);
      el.removeEventListener('chillers-video-timeupdate', handleTimeUpdate);
      el.removeEventListener('chillers-video-error', handleError);
    };
  }, [onPlay, onPause, onEnded, onTimeUpdate, onError]);

  return (
    <chillers-video-player
      ref={ref}
      class={className}
      src={props.src}
      poster={props.poster}
      autoplay={props.autoplay}
      muted={props.muted}
    />
  );
}
