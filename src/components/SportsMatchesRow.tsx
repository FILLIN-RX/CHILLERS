"use client";

/**
 * Rangée « Matchs de Football en Direct » : les grandes compétitions du jour
 * servies par notre API de scores (/api/matches — ESPN), en exclusivité.
 * Avant, la rangée dépendait de LiveBall : ids opaques, graphies françaises,
 * jointures d'écussons fragiles. Les ids natifs du service de score rendent la
 * carte directe (lien vers /matches/[id]).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CaretLeft, CaretRight } from "@phosphor-icons/react";
import { getMatches } from "@/services/matches";
import { isMajorCompetition, formatMatchDay, formatMatchTime } from "@/lib/match-poster";
import CompetitionBadge from "@/components/CompetitionBadge";
import { MatchBackdrop, TeamCrest } from "@/components/MatchCardBackdrop";
import type { SportMatch } from "@/types/matches";

function isAsianCompetition(name?: string): boolean {
  return /afc|asian|japan|kleague|j\.league/i.test(name ?? "");
}

function kickoffTs(match: SportMatch): number | undefined {
  if (typeof match.startTimestamp === "number" && Number.isFinite(match.startTimestamp)) {
    // Le service publie les millisecondes.
    return Math.floor(match.startTimestamp / 1000);
  }
  const parsed = Date.parse(match.startTime);
  return Number.isFinite(parsed) ? Math.floor(parsed / 1000) : undefined;
}

export default function SportsMatchesRow({
  title = "Matchs de Football en Direct",
  className = "space-y-3 my-6",
}: {
  title?: string;
  className?: string;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const autoScrollPausedRef = useRef(false);
  const userInteractedRef = useRef(false);
  const [isHovered, setIsHovered] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const { data: matches = [], isLoading } = useQuery({
    queryKey: ["matches", "football", "today"],
    queryFn: () => getMatches({ sport: "football" }),
    staleTime: 15_000,
    refetchInterval: 20_000,
  });

  // Garde tous les matchs en direct et les affiches à venir des grandes
  // compétitions. Ne filtre pas selon la disponibilité instantanée des sources
  // vidéo : le flux est résolu à l'ouverture de la carte.
  const cards = useMemo(() => {
    const byId = new Map<string, SportMatch>();
    for (const match of matches) {
      if (!match?.id || !match.homeTeam?.name || !match.awayTeam?.name) continue;
      if (match.status === "finished") continue;
      if (match.status !== "live" && !isMajorCompetition(match.league?.name)) continue;
      if (!byId.has(match.id)) byId.set(match.id, match);
    }
    return [...byId.values()].sort((a, b) => {
      const rank = (s?: string) => (s === "live" ? 0 : 1);
      if (a.status !== b.status) return rank(a.status) - rank(b.status);
      return (
        (a.startTimestamp ?? Number.MAX_SAFE_INTEGER) - (b.startTimestamp ?? Number.MAX_SAFE_INTEGER)
      );
    });
  }, [matches]);

  const updateScrollState = useCallback(() => {
    if (typeof window === "undefined") return;
    requestAnimationFrame(() => {
      const el = scrollRef.current;
      if (!el) return;
      const atLeft = el.scrollLeft > 8;
      const atRight = el.scrollLeft < el.scrollWidth - el.clientWidth - 8;
      setCanScrollLeft((prev) => (prev !== atLeft ? atLeft : prev));
      setCanScrollRight((prev) => (prev !== atRight ? atRight : prev));
    });
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener("scroll", updateScrollState, { passive: true });
    return () => {
      el.removeEventListener("scroll", updateScrollState);
    };
  }, [updateScrollState, cards.length]);

  // Carrousel : défilement automatique léger via requestAnimationFrame (sans GSAP).
  useEffect(() => {
    autoScrollPausedRef.current = isHovered;
  }, [isHovered]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.innerWidth < 768) return;
    const el = scrollRef.current;
    if (!el || cards.length === 0) return;

    let rafId = 0;
    let lastTime = performance.now();
    let pauseUntil = 0;
    const speedPxPerSec = 30;

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      if (!autoScrollPausedRef.current && !userInteractedRef.current && now >= pauseUntil) {
        const maxScroll = el.scrollWidth - el.clientWidth;
        if (maxScroll > 0) {
          if (el.scrollLeft >= maxScroll - 1) {
            el.scrollLeft = 0;
            pauseUntil = now + 800;
          } else {
            el.scrollLeft += speedPxPerSec * dt;
          }
        }
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [cards.length]);

  const scrollBy = (amount: number) => {
    const el = scrollRef.current;
    if (!el || !document.contains(el)) return;
    userInteractedRef.current = true;
    el.scrollBy({ left: amount, behavior: "smooth" });
  };

  if (!isLoading && cards.length === 0) return null;

  return (
    <div className={`relative ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 mb-2 pr-1">
        <h2 className="text-base sm:text-lg font-bold text-white tracking-tight flex items-center gap-2">
          <span className="h-3.5 w-1 bg-red-600 rounded-full" />
          {title}
        </h2>

        <div className="flex items-center gap-3 self-end sm:self-auto">
          <Link
            href="/matches"
            className="text-xs sm:text-sm font-bold text-red-400 hover:text-red-300 flex items-center gap-1.5 group transition-colors shrink-0"
          >
            <span>Scores &amp; Matchs</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link
            href="/live"
            className="text-xs sm:text-sm font-semibold text-zinc-400 hover:text-white flex items-center gap-1.5 group transition-colors shrink-0"
          >
            <span>Direct TV</span>
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>

      {isLoading ? (
        <div className="flex gap-4 sm:gap-5 overflow-hidden py-2 px-1" aria-busy="true">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="relative shrink-0 w-[290px] sm:w-[330px] aspect-[5/2] overflow-hidden rounded-[10px] bg-zinc-900/70 border border-white/5 p-2.5 sm:p-3 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="h-4 w-24 rounded bg-zinc-800 animate-pulse" />
                <div className="h-3.5 w-12 rounded bg-red-500/20 animate-pulse" />
              </div>
              <div className="flex items-center justify-around">
                <div className="h-9 w-9 rounded-full bg-zinc-800 skeleton-loading" />
                <div className="h-9 w-9 rounded-full bg-zinc-800 skeleton-loading" />
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="h-3.5 w-36 rounded bg-zinc-800 animate-pulse" />
                <div className="h-3.5 w-12 rounded bg-zinc-800 animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      ) : cards.length === 0 ? (
        <div className="py-8 px-4 rounded-2xl bg-zinc-900/40 text-center">
          <p className="text-xs text-zinc-500 font-medium">Aucune rencontre disponible.</p>
        </div>
      ) : (
        <div
          className="relative group/row"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <div
            ref={scrollRef}
            className="flex gap-4 sm:gap-5 overflow-x-auto no-scrollbar py-2 px-1"
          >
            {cards.map((match, idx) => {
              const isLive = match.status === "live";
              const ts = kickoffTs(match);
              const day = formatMatchDay(ts);
              const time = formatMatchTime(ts);
              // Comme les autres cartes de match, le direct reste lisible
              // même si le fournisseur n'a pas encore envoyé le score.
              const scoreline = `${match.homeTeam.score ?? 0} - ${match.awayTeam.score ?? 0}`;

              return (
                <Link
                  key={`${match.id}-${idx}`}
                  href={`/live/sp/${encodeURIComponent(match.id)}`}
                  className="group/card relative shrink-0 w-[290px] sm:w-[330px] aspect-[5/2] overflow-hidden rounded-[10px] bg-zinc-900 transition-transform duration-300 hover:scale-[1.015] cursor-pointer"
                >
                  <MatchBackdrop home={match.homeTeam.name} away={match.awayTeam.name} />

                  <div className="relative h-full p-2.5 sm:p-3 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex">
                        <CompetitionBadge competition={match.league?.name} logo={match.league?.logo} />
                      </div>
                      {isLive && (
                        <span className="flex shrink-0 items-center gap-1 text-[12px] font-black tabular-nums text-red-500">
                          <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
                          {match.minute || "DIRECT"}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center">
                      <div className="flex-1 flex justify-center">
                        <TeamCrest src={match.homeTeam.logo} alt={match.homeTeam.name} />
                      </div>
                      <div className="flex-1 flex justify-center">
                        <TeamCrest src={match.awayTeam.logo} alt={match.awayTeam.name || "?"} />
                      </div>
                    </div>

                    <div className="flex items-end justify-between gap-2">
                      <p className="min-w-0 flex-1 truncate text-[13px] font-bold text-white">
                        {match.homeTeam.name} - {match.awayTeam.name}
                      </p>
                      <span
                        className="flex shrink-0 items-center gap-2 tabular-nums"
                      >
                        {isLive ? (
                          <span className="text-[14px] font-black text-white">{scoreline}</span>
                        ) : (
                          <span className="text-[13px] font-black text-zinc-400">
                            {[day, time].filter(Boolean).join(" · ") || "Bientôt"}
                          </span>
                        )}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Chevron flottant — juste le chevron, au survol */}
          {canScrollLeft && isHovered && (
            <button
              onClick={() => scrollBy(-350)}
              className="hidden sm:flex absolute left-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/70 hover:bg-black/90 text-white items-center justify-center backdrop-blur shadow-lg border border-white/10 transition-transform active:scale-95 cursor-pointer z-30"
              aria-label="Défiler à gauche"
            >
              <CaretLeft weight="bold" className="h-5 w-5" />
            </button>
          )}

          {canScrollRight && isHovered && (
            <button
              onClick={() => scrollBy(350)}
              className="hidden sm:flex absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/70 hover:bg-black/90 text-white items-center justify-center backdrop-blur shadow-lg border border-white/10 transition-transform active:scale-95 cursor-pointer z-30"
              aria-label="Défiler à droite"
            >
              <CaretRight weight="bold" className="h-5 w-5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
