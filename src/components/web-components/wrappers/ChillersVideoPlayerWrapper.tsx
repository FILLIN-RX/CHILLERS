'use client';

import { useEffect, useRef, useCallback } from 'react';
import type { ChillersVideoPlayerProps, SubtitleTrack } from '../types';
import { registerChillersVideoPlayer } from '../register';

interface WrapperProps extends ChillersVideoPlayerProps {
  onPlay?: (detail: { currentTime: number; duration: number }) => void;
  onPause?: (detail: { currentTime: number; duration: number }) => void;
  onEnded?: (detail: { currentTime: number; duration: number }) => void;
  onTimeUpdate?: (detail: { currentTime: number; duration: number }) => void;
  onError?: (detail: { error: string; currentTime: number; duration: number }) => void;
  onNextEpisode?: (detail: { triggeredBy: 'countdown' | 'button' }) => void;
  onAudioChange?: (detail: { trackId: number; lang: string; name: string }) => void;
  onSubtitleChange?: (detail: { lang: string | null; label: string | null }) => void;
  onTheaterToggle?: (detail: { active: boolean }) => void;
  className?: string;
}

export default function ChillersVideoPlayerWrapper({
  onPlay,
  onPause,
  onEnded,
  onTimeUpdate,
  onError,
  onNextEpisode,
  onAudioChange,
  onSubtitleChange,
  onTheaterToggle,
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

  const stableOnNextEpisode = useCallback((e: Event) => {
    if (onNextEpisode) {
      onNextEpisode((e as CustomEvent).detail);
    }
  }, [onNextEpisode]);

  const stableOnAudioChange = useCallback((e: Event) => {
    if (onAudioChange) {
      onAudioChange((e as CustomEvent).detail);
    }
  }, [onAudioChange]);

  const stableOnSubtitleChange = useCallback((e: Event) => {
    if (onSubtitleChange) {
      onSubtitleChange((e as CustomEvent).detail);
    }
  }, [onSubtitleChange]);

  const stableOnTheaterToggle = useCallback((e: Event) => {
    if (onTheaterToggle) {
      onTheaterToggle((e as CustomEvent).detail);
    }
  }, [onTheaterToggle]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    el.addEventListener('chillers-video-play', stableOnPlay);
    el.addEventListener('chillers-video-pause', stableOnPause);
    el.addEventListener('chillers-video-ended', stableOnEnded);
    el.addEventListener('chillers-video-timeupdate', stableOnTimeUpdate);
    el.addEventListener('chillers-video-error', stableOnError);
    el.addEventListener('chillers-video-next-episode', stableOnNextEpisode);
    el.addEventListener('chillers-video-audio-change', stableOnAudioChange);
    el.addEventListener('chillers-video-subtitle-change', stableOnSubtitleChange);
    el.addEventListener('chillers-video-theater-toggle', stableOnTheaterToggle);

    return () => {
      el.removeEventListener('chillers-video-play', stableOnPlay);
      el.removeEventListener('chillers-video-pause', stableOnPause);
      el.removeEventListener('chillers-video-ended', stableOnEnded);
      el.removeEventListener('chillers-video-timeupdate', stableOnTimeUpdate);
      el.removeEventListener('chillers-video-error', stableOnError);
      el.removeEventListener('chillers-video-next-episode', stableOnNextEpisode);
      el.removeEventListener('chillers-video-audio-change', stableOnAudioChange);
      el.removeEventListener('chillers-video-subtitle-change', stableOnSubtitleChange);
      el.removeEventListener('chillers-video-theater-toggle', stableOnTheaterToggle);
    };
  }, [
    stableOnPlay,
    stableOnPause,
    stableOnEnded,
    stableOnTimeUpdate,
    stableOnError,
    stableOnNextEpisode,
    stableOnAudioChange,
    stableOnSubtitleChange,
    stableOnTheaterToggle
  ]);

  // Serialize subtitles array to JSON string for attribute
  const subtitlesAttr = props.subtitles 
    ? (typeof props.subtitles === 'string' 
        ? props.subtitles 
        : JSON.stringify(props.subtitles))
    : undefined;

  return (
    <chillers-video-player
      ref={ref}
      class={className}
      src={props.src}
      poster={props.poster}
      autoplay={props.autoplay}
      muted={props.muted}
      subtitles={subtitlesAttr}
      has-next-episode={props.hasNextEpisode}
      next-episode-label={props.nextEpisodeLabel}
      audio-version={props.audioVersion}
      skip-intro-start={props.skipIntroStart}
      skip-intro-end={props.skipIntroEnd}
      skip-outro-start={props.skipOutroStart}
    />
  );
}
