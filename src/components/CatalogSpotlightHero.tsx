"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import type { MovieOrShow } from "@/types/media";
import { Snowflake, Info, Star, CaretLeft, CaretRight, Sparkle, ListNumbers } from "@phosphor-icons/react";
import { useLanguage } from "@/i18n/LanguageContext";
import { useAuthStore } from "@/stores/useAuthStore";
import AddToPlaylistModal from "@/components/AddToPlaylistModal";
import Button from "@/components/Button";

interface CatalogSpotlightHeroProps {
  items: MovieOrShow[];
  type: "movies" | "series" | "anime" | string;
  onPlay: (item: MovieOrShow) => void;
  onOpenDetails: (item: MovieOrShow) => void;
}

export default function CatalogSpotlightHero({
  items,
  type,
  onPlay,
  onOpenDetails,
}: CatalogSpotlightHeroProps) {
  const { translate: _ } = useLanguage();
  const { user } = useAuthStore();
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFading, setIsFading] = useState(false);

  const slides = items.slice(0, 5);
  const current = slides[currentIndex];

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      handleNext();
    }, 8000);
    return () => clearInterval(timer);
  }, [currentIndex, slides.length]);

  const handleNext = () => {
    setIsFading(true);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
      setIsFading(false);
    }, 300);
  };

  const handlePrev = () => {
    setIsFading(true);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
      setIsFading(false);
    }, 300);
  };

  if (!current) return null;

  const categoryBadge =
    type === "movies"
      ? { label: "À la une · Films", color: "bg-rose-500/15 border-rose-500/30 text-rose-300", icon: "🎬" }
      : type === "series"
      ? { label: "À la une · Séries", color: "bg-brand-primary/15 border-brand-primary/30 text-brand-primary", icon: "📺" }
      : { label: "À la une · Anime", color: "bg-amber-500/15 border-amber-500/30 text-amber-300", icon: "✨" };

  return (
    <div className="relative w-full px-2 sm:px-6 md:px-12 lg:px-[3%] pt-2 pb-4">
      <div className="relative w-full rounded-2xl sm:rounded-3xl overflow-hidden border border-white/10 bg-zinc-950 min-h-[320px] sm:min-h-[380px] md:min-h-[440px] flex flex-col justify-end">
        
        {/* Background Backdrop - Bright & Crisp comme Prime Video */}
        <div className="absolute inset-0 z-0">
          {(current.backdropOriginalUrl || current.backdropUrl) ? (
            <Image
              src={current.backdropOriginalUrl || current.backdropUrl}
              alt={current.title}
              fill
              priority
              quality={85}
              className={`object-cover object-center sm:object-right transition-all duration-700 ease-out ${
                isFading ? "opacity-40 scale-105" : "opacity-100 scale-100"
              }`}
            />
          ) : current.posterUrl ? (
            <Image
              src={current.posterUrl}
              alt={current.title}
              fill
              priority
              className={`object-cover object-center sm:object-right transition-all duration-700 ease-out ${
                isFading ? "opacity-40 scale-105" : "opacity-100 scale-100"
              }`}
            />
          ) : null}

          {/* Gradient subtil uniquement en bas pour la lisibilité du texte */}
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/90 via-transparent to-transparent" />
        </div>

        {/* Content Body */}
        <div className="relative z-10 p-5 sm:p-8 md:p-10 flex flex-col items-center text-center md:flex-row md:items-end justify-between gap-6 md:text-left">
          
          <div className="mx-auto max-w-2xl space-y-3 sm:space-y-4 md:mx-0">
            
            {/* Category Tag & Rating */}
            <div className="flex items-center justify-center gap-2.5 flex-wrap md:justify-start">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider border backdrop-blur-md ${categoryBadge.color}`}>
                <span>{categoryBadge.icon}</span>
                <span>{categoryBadge.label}</span>
              </span>

              {Boolean(current.rating) && (
                <div className="flex items-center gap-1 bg-black/70 backdrop-blur-md px-2.5 py-1 rounded-full text-xs font-bold border border-white/10 text-amber-400">
                  <Star className="h-3.5 w-3.5 fill-amber-400" />
                  <span>{current.rating}</span>
                </div>
              )}

              {current.year && (
                <span className="text-xs font-bold text-zinc-300 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10">
                  {current.year}
                </span>
              )}
            </div>

            {/* Title */}
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-white leading-tight tracking-tight drop-shadow-md line-clamp-2">
              {current.title}
            </h2>

            {/* Synopsis */}
            {current.description && (
              <p className="mx-auto max-w-xl text-xs sm:text-sm text-zinc-200 font-normal line-clamp-2 sm:line-clamp-3 leading-relaxed md:mx-0">
                {current.description}
              </p>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 pt-1 md:justify-start">
              <Button
                onClick={() => onPlay(current)}
                variant="primary"
                size="md"
                leftIcon={<Snowflake className="h-4 w-4 fill-current" />}
                ariaLabel={`Regarder ${current.title}`}
                className="max-sm:!bg-white max-sm:!text-black max-sm:border-white max-sm:shadow-none"
              >
                Regarder
              </Button>

              <Button
                onClick={() => onOpenDetails(current)}
                variant="dark"
                size="md"
                leftIcon={<Info className="h-4 w-4" />}
                ariaLabel={`Détails de ${current.title}`}
                className="bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/15 max-sm:!bg-white max-sm:!text-black max-sm:border-white"
              >
                Détails
              </Button>

              {user && (
                <Button
                  onClick={() => setShowPlaylistModal(true)}
                  variant="outline"
                  size="md"
                  leftIcon={<ListNumbers className="h-4 w-4 text-cyan-400" />}
                  title="Enregistrer dans une playlist ou À regarder plus tard"
                  ariaLabel="Enregistrer dans une playlist"
                  className="bg-black/40 hover:bg-black/60 text-cyan-400 hover:text-white backdrop-blur-md border border-white/15"
                >
                  Enregistrer
                </Button>
              )}
            </div>
          </div>

          {/* Navigation Controls & Slide Thumbnails */}
          {slides.length > 1 && (
            <div className="flex items-center gap-2 self-center md:self-auto bg-black/40 backdrop-blur-md p-1.5 rounded-2xl border border-white/10">
              <button
                onClick={handlePrev}
                aria-label="Précédent"
                className="p-2 rounded-[5px] text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <CaretLeft className="h-4 w-4" />
              </button>

              {/* Slide Dots */}
              <div className="flex items-center gap-1.5 px-2">
                {slides.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setIsFading(true);
                      setTimeout(() => {
                        setCurrentIndex(idx);
                        setIsFading(false);
                      }, 200);
                    }}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      idx === currentIndex ? "w-6 bg-brand-primary" : "w-2 bg-zinc-600 hover:bg-zinc-400"
                    }`}
                  />
                ))}
              </div>

              <button
                onClick={handleNext}
                aria-label="Suivant"
                className="p-2 rounded-[5px] text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <CaretRight className="h-4 w-4" />
              </button>
            </div>
          )}

        </div>
      </div>

      {showPlaylistModal && current && (
        <AddToPlaylistModal
          isOpen={showPlaylistModal}
          onClose={() => setShowPlaylistModal(false)}
          media={{
            tmdbId: String(current.id),
            mediaType: current.type === "series" ? "series" : current.type === "anime" ? "anime" : "movie",
            title: current.title,
            posterPath: current.posterUrl,
            backdropPath: current.backdropUrl,
          }}
        />
      )}
    </div>
  );
}
