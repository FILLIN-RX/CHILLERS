'use client';

import { useEffect, useRef, useCallback } from 'react';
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

  // Stabilize event handlers with useCallback
  const stableOnPlay = useCallback((e: Event) => {
    if (onPlay) {
      onPlay((e as CustomEvent).detail);
    }
  }, [onPlay]);

  const stableOnPause = useCallback((e: Event) => {
    if (onPause) {
      onPause((e as CustomEvent).detail);
    }
  }, [onPause]);

  const stableOnEnded = useCallback((e: Event) => {
    if (onEnded) {
      onEnded((e as CustomEvent).detail);
    }
  }, [onEnded]);

  const stableOnTimeUpdate = useCallback((e: Event) => {
    if (onTimeUpdate) {
      onTimeUpdate((e as CustomEvent).detail);
    }
  }, [onTimeUpdate]);

  const stableOnError = useCallback((e: Event) => {
    if (onError) {
      onError((e as CustomEvent).detail);
    }
  }, [onError]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    el.addEventListener('chillers-video-play', stableOnPlay);
    el.addEventListener('chillers-video-pause', stableOnPause);
    el.addEventListener('chillers-video-ended', stableOnEnded);
    el.addEventListener('chillers-video-timeupdate', stableOnTimeUpdate);
    el.addEventListener('chillers-video-error', stableOnError);

    return () => {
      el.removeEventListener('chillers-video-play', stableOnPlay);
      el.removeEventListener('chillers-video-pause', stableOnPause);
      el.removeEventListener('chillers-video-ended', stableOnEnded);
      el.removeEventListener('chillers-video-timeupdate', stableOnTimeUpdate);
      el.removeEventListener('chillers-video-error', stableOnError);
    };
  }, [stableOnPlay, stableOnPause, stableOnEnded, stableOnTimeUpdate, stableOnError]);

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
