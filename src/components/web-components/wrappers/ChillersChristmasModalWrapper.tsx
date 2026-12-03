'use client';

import { useEffect, useRef, useCallback } from 'react';
import { registerChillersChristmasModal } from '../register';

interface ChillersChristmasModalProps {
  open: boolean;
  greetingText?: string;
  santaSvgUrl?: string;
  onClose?: () => void;
  onExplore?: (url: string) => void;
}

export default function ChillersChristmasModalWrapper({
  open,
  greetingText = 'Joyeux Noël! 🎄',
  santaSvgUrl = '/noel/mega-agustina-rahayu-kehgCtHzWqY-unsplash.svg',
  onClose,
  onExplore,
}: ChillersChristmasModalProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    registerChillersChristmasModal();
  }, []);

  const stableOnClose = useCallback(() => {
    if (onClose) {
      onClose();
    }
  }, [onClose]);

  const stableOnExplore = useCallback((e: Event) => {
    if (onExplore) {
      const detail = (e as CustomEvent).detail;
      onExplore(detail.url);
    }
  }, [onExplore]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    el.addEventListener('chillers-christmas-close', stableOnClose);
    el.addEventListener('chillers-christmas-explore', stableOnExplore);

    return () => {
      el.removeEventListener('chillers-christmas-close', stableOnClose);
      el.removeEventListener('chillers-christmas-explore', stableOnExplore);
    };
  }, [stableOnClose, stableOnExplore]);

  return (
    <chillers-christmas-modal
      ref={ref}
      open={open || undefined}
      greeting-text={greetingText}
      santa-svg-url={santaSvgUrl}
    />
  );
}
