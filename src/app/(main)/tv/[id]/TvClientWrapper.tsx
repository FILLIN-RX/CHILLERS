"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getDisponible, AvailabilityEntry, mapTMDBToMovieOrShow, getMediaLogo, getSeasonDetails } from "@/services/media";
import { useMediaDetails } from "@/hooks/useMediaDetails";
import { useSeasonAvailability } from "@/hooks/useSeasonAvailability";
import { httpJson } from "@/services/http";
import type { MovieOrShow, Episode } from "@/types/media";
import { useLanguage } from "@/i18n/LanguageContext";
import { useAuthStore } from "@/stores/useAuthStore";
import { userService } from "@/services/user";
import ScrollRow from "@/components/ScrollRow";
import ChillersCardWrapper from "@/components/web-components/chillers-card-wrapper";
import AddToPlaylistModal from "@/components/AddToPlaylistModal";
import SeriesDownloadModal from "@/features/downloads/SeriesDownloadModal";
import Button from "@/components/Button";
import CardImage from "@/components/CardImage";
import MediaLogo from "@/components/MediaLogo";
import TvDetailSkeleton from "@/components/TvDetailSkeleton";
import LiquidGlassIndicator from "@/components/ui/LiquidGlassIndicator";
import ChristmasGarland from "@/components/christmas/ChristmasGarland";
import { ArrowLeft, Snowflake, Star, CalendarBlank, FilmSlate, ShareNetwork, BookmarkSimple, X, Check, LinkSimple, ListNumbers, DownloadSimple } from "@phosphor-icons/react";

interface TvClientWrapperProps {
  id: string;
  initialItem: MovieOrShow | null;
  initialSimilar: MovieOrShow[];
}

export default function TvClientWrapper({ id, initialItem, initialSimilar }: TvClientWrapperProps) {
  const router = useRouter();
  const { translate: _ } = useLanguage();
  const { user, token, updateUser } = useAuthStore();

  const normalizedInitial = useMemo(() => {
    if (!initialItem) return null;
    const raw = initialItem as any;
    if (
      raw.title &&
      (raw.posterUrl || raw.poster_path) &&
      Array.isArray(raw.genres) &&
      typeof raw.genres[0] === "string" &&
      raw.seasons?.[0]?.seasonNumber !== undefined
    ) {
      return initialItem;
    }
    try {
      return mapTMDBToMovieOrShow(raw, "series");
    } catch {
      return initialItem;
    }
  }, [initialItem]);

  const { data: itemData, isLoading: itemLoading } = useMediaDetails(id, true, {
    initialData: normalizedInitial ?? undefined,
    staleTime: 5 * 60_000,
  });
  const item = itemData ?? null;
  const { isUnavailable: isSeasonUnavailable, getSeasonInfo } = useSeasonAvailability(id);

  const [similar] = useState<MovieOrShow[]>(initialSimilar);
  const [disponible, setDisponible] = useState<AvailabilityEntry | null>(null);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [downloadEpisodes, setDownloadEpisodes] = useState<Episode[]>([]);
  const [downloadLoading, setDownloadLoading] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [selectedLang, setSelectedLang] = useState<"fr" | "vostfr">("fr");
  const audioLangRef = useRef<HTMLDivElement>(null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  
  const castScrollRef = useRef<HTMLDivElement>(null);
  const [castCanScrollLeft, setCastCanScrollLeft] = useState(false);
  const [castCanScrollRight, setCastCanScrollRight] = useState(false);

  const checkCastScroll = useCallback(() => {
    const el = castScrollRef.current;
    if (!el) return;
    setCastCanScrollLeft(el.scrollLeft > 4);
    setCastCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  const openSeasonDownload = useCallback(
    async (seasonNumber: number) => {
      if (!id || downloadLoading) return;
      setDownloadLoading(true);
      try {
        const data = await getSeasonDetails(id, String(seasonNumber), undefined);
        const eps: Episode[] = (data?.episodes || []).map((ep: any) => ({
          id: String(ep.id),
          title: ep.name || `${_("media.episode")} ${ep.episode_number}`,
          duration: `${ep.runtime || 24}m`,
          number: ep.episode_number,
          season: seasonNumber,
          thumbnail: ep.still_path
            ? String(ep.still_path).startsWith("http")
              ? ep.still_path
              : `https://image.tmdb.org/t/p/original${ep.still_path}`
            : item?.backdropUrl || item?.posterUrl || "",
          synopsis: ep.overview || "",
        }));
        if (!eps.length) return;
        setDownloadEpisodes(eps);
        setDownloadOpen(true);
      } catch {
        // La fiche reste affichée ; l'utilisateur peut toujours ouvrir /watch.
      } finally {
        setDownloadLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id, downloadLoading, item, _]
  );

  const isFavorite = user?.favorites?.some(
    (f) => f.tmdbId === String(item?.id) && (f.mediaType === "series" || f.mediaType === "anime")
  );

  /** true si la série n'est pas encore sortie */
  const isUpcoming = Boolean(item?.releaseDate && new Date(item.releaseDate).getTime() > Date.now());
  const releaseDateLabel = useMemo(() => {
    if (!item?.releaseDate) return null;
    try {
      return new Date(item.releaseDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
    } catch { return item.releaseDate; }
  }, [item?.releaseDate]);

  // Client-side polling for availability and automatic requests
  useEffect(() => {
    if (!item) return;
    let cancelled = false;

    const checkDispo = async () => {
      // Si la série n'est pas encore sortie, ne pas spammer /api/requests
      const unreleased = item.releaseDate && new Date(item.releaseDate).getTime() > Date.now();
      if (unreleased) {
        if (!cancelled) setDisponible({ disponible: false, streaming: false, download: false });
        return;
      }

      const dispo = await getDisponible(id, "series", item.title).catch(() => null);
      if (cancelled) return;
      if (dispo) setDisponible(dispo);

      if (!dispo?.disponible && item.title) {
        httpJson("/api/requests", {
          method: "POST",
          body: {
            tmdbId: Number(id),
            title: item.title,
            type: "series",
            season: 1,
            episode: 1,
            year: typeof item.year === "number" ? item.year : undefined,
            posterUrl: item.posterUrl,
          },
        }).catch(() => {});

        let attempts = 0;
        const pollTimer = setInterval(async () => {
          attempts++;
          if (attempts > 2 || cancelled) {
            clearInterval(pollTimer);
            return;
          }
          const updatedDispo = await getDisponible(id, "series", item.title).catch(() => null);
          if (updatedDispo?.disponible) {
            setDisponible(updatedDispo);
            clearInterval(pollTimer);
          }
        }, 8000);
      }
    };
    checkDispo();

    return () => {
      cancelled = true;
    };
  }, [item, id]);

  useEffect(() => {
    if (item?.castDetails?.length) {
      requestAnimationFrame(checkCastScroll);
    }
  }, [item?.castDetails, checkCastScroll]);

  // Load logo on item change
  useEffect(() => {
    if (!item || !id || item.logoUrl) return;
    let cancelled = false;
    
    const loadLogo = async () => {
      try {
        const logo = await getMediaLogo(id, true);
        if (logo && !cancelled) {
          setLogoUrl(logo);
        }
      } catch {}
    };
    
    loadLogo();
    return () => { cancelled = true; };
  }, [item?.id, id]);

  // Toggle Favoris
  const toggleFavorite = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!token || !user || !item) return;
    setFavoriteLoading(true);
    try {
      const res = await userService.toggleFavorite(token, {
        mediaType: item.type === "anime" ? "anime" : "series",
        tmdbId: String(item.id),
        title: item.title,
        posterPath: item.posterUrl,
      });
      if (res.success) {
        updateUser({ favorites: res.favorites });
      }
    } catch (error) {
      console.error(error);
    } finally {
      setFavoriteLoading(false);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    const title = item ? `Regardez ${item.title} sur CHILLERS` : "CHILLERS";
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {}
    }
    setShareOpen(!shareOpen);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => {
      setCopiedLink(false);
      setShareOpen(false);
    }, 2000);
  };

  if (itemLoading && !item) {
    return <TvDetailSkeleton />;
  }

  if (!item) {
    return (
      <div className="min-h-screen bg-[#1F1F1F] text-white flex flex-col items-center justify-center p-4 text-center">
        <h2 className="text-2xl font-bold mb-2">Série introuvable</h2>
        <p className="text-zinc-400 mb-6">Cette série n&apos;est pas disponible ou a été déplacée.</p>
        <button
          onClick={() => router.back()}
          className="px-6 py-2.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-white font-medium transition-all"
        >
          Retourner au catalogue
        </button>
      </div>
    );
  }

  const audioTag = disponible?.langueAudio || item.langueAudio;
  const isFrench = disponible?.isFrenchAudio ?? (audioTag === "VF" || audioTag === "VFF" || audioTag === "VFQ");
  
  const rawItem = item as any;
  const validSeasons = useMemo(() => {
    if (!item?.seasons) return [];
    return item.seasons
      .map((s: any) => ({
        ...s,
        id: String(s.id || s.seasonNumber || s.season_number || 1),
        name: s.name || `Saison ${s.seasonNumber ?? s.season_number ?? 1}`,
        seasonNumber: Number(s.seasonNumber ?? s.season_number ?? 1),
        episodeCount: Number(s.episodeCount ?? s.episode_count ?? 0),
        posterUrl: s.posterUrl || (s.poster_path ? `https://image.tmdb.org/t/p/w500${s.poster_path}` : item?.posterUrl || ""),
      }))
      .filter((s) => s.seasonNumber > 0);
  }, [item]);

  const firstSeasonNumber = validSeasons.length > 0 ? validSeasons[0].seasonNumber : 1;
  const firstPlayableSeasonNumber =
    validSeasons.find(
      (s) => disponible?.disponible !== false && !isSeasonUnavailable(s.seasonNumber),
    )?.seasonNumber ?? firstSeasonNumber;
  const displayTitle = item.title || rawItem.name || "Série";
  const displayRating = item.rating || (rawItem.vote_average ? Number(rawItem.vote_average).toFixed(1) : "8.0");
  const displayYear = item.year || (rawItem.first_air_date ? new Date(rawItem.first_air_date).getFullYear() : "");
  const displayPoster = item.posterUrl || (rawItem.poster_path ? `https://image.tmdb.org/t/p/w500${rawItem.poster_path}` : "");
  const displayBackdrop = item.backdropUrl || item.backdropOriginalUrl || (rawItem.backdrop_path ? `https://image.tmdb.org/t/p/w1280${rawItem.backdrop_path}` : "");

  return (
    <div className="min-h-screen text-white select-none pb-20">
      <ChristmasGarland />
      {/* Ambiance du reste de la page : backdrop flouté, assombri pour la lisibilité */}
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#1F1F1F]">
        {displayBackdrop && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={displayBackdrop}
              alt=""
              className="h-full w-full scale-110 object-cover object-top opacity-50 blur-2xl saturate-150 sm:scale-125 sm:opacity-70 sm:blur-3xl"
            />
            <div className="absolute inset-0 bg-[#1F1F1F]/40" />
          </>
        )}
      </div>
      <div className="relative flex w-full flex-col justify-end overflow-hidden sm:min-h-[75vh] lg:min-h-[82vh]">
        <img src="/noel/tree.svg" alt="" aria-hidden="true" className="christmas-tree-hero" />
        {displayPoster || displayBackdrop ? (
          <>
            {/* Mobile : affiche entière plein cadre, ratio 2/3 conservé — rien
                n'est rogné, posée sur le backdrop flouté de la page. */}
            <div className="relative aspect-[20/27] w-full shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-zinc-900 ring-1 ring-white/5 sm:hidden">
              <Image
                src={displayPoster || displayBackdrop}
                alt={displayTitle}
                fill
                priority
                quality={85}
                className="object-contain"
                sizes="100vw"
              />
            </div>
            {/* Desktop : backdrop plein écran */}
            {displayBackdrop && (
              <div className="relative hidden sm:absolute sm:inset-0 sm:block">
                <Image
                  src={displayBackdrop}
                  alt={displayTitle}
                  fill
                  priority
                  quality={85}
                  className="object-cover object-top"
                  sizes="100vw"
                />
              </div>
            )}
          </>
        ) : (
          <div className="h-56 w-full bg-gradient-to-b from-zinc-800 to-[#09090B] sm:absolute sm:inset-0 sm:h-full" />
        )}

        {/* Dégradé gauche à droite (desktop) */}
        <div className="absolute inset-0 hidden max-w-4xl bg-gradient-to-r from-black via-black/60 to-transparent sm:block" />

        {/* Dégradé du bas avec petite hauteur (desktop) */}
        <div className="absolute bottom-0 left-0 right-0 hidden h-16 bg-gradient-to-t from-[#1F1F1F] via-[#1F1F1F]/40 to-transparent sm:block sm:from-[#09090B] sm:via-[#09090B]/40" />

        <div className="fixed top-4 left-4 z-50">
          <button
            onClick={() => { window.scrollTo(0, 0); router.back(); }}
            aria-label={_("media.back") || "Retour"}
            className="flex items-center justify-center w-10 h-10 rounded-full bg-black/60 hover:bg-black/90 backdrop-blur-xl border border-white/15 text-white transition-all shadow-xl hover:scale-105 active:scale-95 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>

        {/* Contenu du Hero - grille 7 colonnes : 2 vides, poster, texte collé sur 4 */}
        <div className="relative z-20 w-full px-4 pb-8 pt-2 sm:px-8 sm:pb-12 sm:pt-24 md:px-12 lg:px-16">
          <div className="mx-auto flex w-full max-w-[1600px] flex-col items-center gap-4 text-center sm:grid sm:grid-cols-7 sm:items-end sm:gap-0 sm:text-left">
            {/* Poster vertical (desktop) : masqué sur mobile pour un hero image simple */}
            <div className="relative hidden aspect-[2/3] w-full shrink-0 overflow-hidden rounded-2xl border border-white/10 bg-zinc-900 sm:block">
              <CardImage
                src={displayPoster}
                alt={displayTitle}
                fill
                className="object-cover object-top"
                sizes="160px, (max-width: 1024px) 165px, 265px"
                priority
                fallbackText={displayTitle}
              />
            </div>

            {/* Boîte de texte en bas à gauche - style Prime Video */}
            <div className="w-full min-w-0 sm:col-span-6">
            <div className="p-4 sm:p-6 lg:p-8 space-y-3.5 w-full">
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold sm:justify-start">
              {item.networks && item.networks.length > 0 && item.networks[0].logoUrl && (
                <div className="bg-white/90 px-2 py-0.5 rounded-md flex items-center h-6">
                  <Image
                    src={item.networks[0].logoUrl}
                    alt={item.networks[0].name}
                    width={60}
                    height={18}
                    className="object-contain h-4 w-auto"
                  />
                </div>
              )}

              {isUpcoming && releaseDateLabel ? (
                <span className="max-sm:hidden px-3 py-1 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-wider bg-blue-500/20 text-blue-300 border-0 flex items-center shadow-none">
                  <span>Sortie le {releaseDateLabel}</span>
                </span>
              ) : item.statusLabel && (
                <span
                  className={`max-sm:hidden px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-wider border-0 ${
                    item.statusLabel === "En cours"
                      ? "bg-brand-primary/20 text-brand-primary"
                      : "bg-white/10 text-zinc-300"
                  }`}
                >
                  ● {item.statusLabel}
                </span>
              )}

              {audioTag && audioTag !== "UNKNOWN" && (
                <span
                  className={`max-sm:hidden px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-wider border-0 shadow-none ${
                    isFrench
                      ? "bg-brand-primary/90 text-white"
                      : "bg-amber-600/90 text-white"
                  }`}
                >
                  {audioTag === "VFF" ? "VF (TrueFrench)" : audioTag === "VFQ" ? "VF (Québec)" : audioTag}
                </span>
              )}

              {item.contentRating && (
                <span className="px-2 py-0.5 rounded bg-zinc-900/80 border-0 text-zinc-300 text-[10px] sm:text-xs font-mono">
                  {item.contentRating}
                </span>
              )}
            </div>

            {/* Logo officiel (principale), fallback titre — masqué en mobile (l'affiche porte déjà le titre) */}
            <div className="max-sm:hidden">
              {(item.logoUrl || logoUrl) ? (
                <MediaLogo src={item.logoUrl || logoUrl || ""} alt={`Logo ${displayTitle}`} />
              ) : (
                <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight drop-shadow-2xl leading-tight">
                  {displayTitle}
                </h1>
              )}
            </div>

            {item.tagline && (
              <p className="text-zinc-300 italic text-xs sm:text-sm font-medium line-clamp-1">
                &ldquo;{item.tagline}&rdquo;
              </p>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-zinc-300 sm:justify-start sm:text-sm">
              <div className="flex items-center gap-1.5 text-amber-400 font-bold bg-amber-400/10 px-2.5 py-0.5 rounded-full border-0">
                <Star className="h-3.5 w-3.5 fill-amber-400" />
                <span>{displayRating}</span>
                <span className="text-zinc-500 text-[11px]">/10</span>
              </div>

              <span className="text-zinc-600">•</span>
              <div className="flex items-center gap-1">
                <span>{isUpcoming ? "Bientôt dispo" : displayYear}</span>
              </div>

              <span className="text-zinc-600">•</span>
              <span>{validSeasons.length} Saison{validSeasons.length > 1 ? "s" : ""}</span>

              {item.genres && item.genres.length > 0 && (
                <div className="flex items-center gap-3">
                  <span className="text-zinc-600">•</span>
                  <span className="text-zinc-400">
                    {item.genres
                      .slice(0, 3)
                      .map((g: any) => (typeof g === "string" ? g : g?.name || ""))
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                </div>
              )}
            </div>

            <p className="mx-auto max-w-2xl text-zinc-300 text-xs sm:text-sm leading-relaxed line-clamp-2 font-normal sm:mx-0">
              {item.synopsis || item.description}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {isUpcoming ? (
                <Button
                  disabled
                  variant="dark"
                  size="md"
                  text="Bientôt dispo"
                  ariaLabel={`Sortie prévue le ${releaseDateLabel}`}
                  className="max-sm:flex-1 cursor-not-allowed border-0 bg-blue-600/20 font-bold text-blue-200 opacity-90 shadow-none sm:w-auto"
                />
              ) : (
                <>
                <Link href={`/tv/${id}/season/${firstPlayableSeasonNumber}?lang=${selectedLang}`} className="max-sm:flex-1 sm:flex-none sm:w-auto">
                  <Button
                    variant="primary"
                    size="md"
                    text={`Regarder`}
                    leftIcon={<Snowflake className="h-4 w-4 fill-current" />}
                    ariaLabel={`Regarder la saison ${firstPlayableSeasonNumber} de ${item.title}`}
                    className="max-sm:flex-1 max-sm:!bg-white max-sm:!text-black max-sm:border-white max-sm:shadow-none sm:w-auto"
                  />
                </Link>
                  <Button
                    variant="dark"
                    size="md"
                    text={downloadLoading ? "Chargement…" : "Télécharger"}
                    christmasReindeer
                    leftIcon={<DownloadSimple className="h-4 w-4" />}
                    onClick={() => openSeasonDownload(firstPlayableSeasonNumber)}
                    disabled={downloadLoading}
                    ariaLabel="Télécharger les épisodes de cette série"
                    className="max-sm:flex-1 max-sm:justify-center sm:w-auto"
                  />
                </>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2.5 sm:contents sm:justify-start sm:gap-3">
                {!isUpcoming && (
                  <div className="liquid-glass-surface liquid-glass-surface-page flex items-center rounded-full p-1">
                    <div ref={audioLangRef} className="relative flex items-center">
                      <LiquidGlassIndicator
                        containerRef={audioLangRef}
                        activeKey={selectedLang}
                        variant="page"
                      />
                      <button
                        type="button"
                        onClick={() => setSelectedLang("fr")}
                        data-liquid-active={selectedLang === "fr"}
                        className={`relative z-10 px-3 py-2 rounded-full text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer ${
                          selectedLang === "fr"
                            ? "text-white"
                            : "text-zinc-300 hover:text-white"
                        }`}
                      >
                        <span>VF</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedLang("vostfr")}
                        data-liquid-active={selectedLang === "vostfr"}
                        className={`relative z-10 px-3 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                          selectedLang === "vostfr"
                            ? "text-white"
                            : "text-zinc-300 hover:text-white"
                        }`}
                      >
                        <span>VOSTFR</span>
                      </button>
                    </div>
                  </div>
                )}

                {user && (
                  <Button
                    onClick={() => setShowPlaylistModal(true)}
                    variant="outline"
                    size="icon"
                    title="Enregistrer dans une playlist ou À regarder plus tard"
                    ariaLabel="Enregistrer dans une playlist"
                    icon={<ListNumbers className="w-4 h-4 text-cyan-400" />}
                    className="max-sm:!rounded-full max-sm:!border-0 max-sm:!bg-white/10"
                  />
                )}

                {user && (
                  <Button
                    onClick={toggleFavorite}
                    disabled={favoriteLoading}
                    variant={isFavorite ? "primary" : "outline"}
                    size="icon"
                    ariaLabel={isFavorite ? "Retirer des favoris" : "Ajouter aux favoris"}
                    icon={<BookmarkSimple className="w-4 h-4" />}
                    className={`max-sm:!rounded-full max-sm:!border-0 ${isFavorite ? "" : "max-sm:!bg-white/10"}`}
                  />
                )}

                <div className="relative">
                  <Button
                    onClick={handleShare}
                    variant="outline"
                    size="icon"
                    ariaLabel="Partager la série"
                    icon={<ShareNetwork className="w-4 h-4" />}
                    className="max-sm:!rounded-full max-sm:!border-0 max-sm:!bg-white/10"
                  />

                  {shareOpen && (
                    <div className="absolute left-0 bottom-full mb-2 w-48 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl p-1 z-50 overflow-hidden">
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent((item.title || "Chillers") + " " + window.location.href)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2.5 px-3 py-2 text-xs text-white hover:bg-zinc-800 rounded-[5px] transition-colors"
                      >
                        <span>WhatsApp</span>
                      </a>
                      <button
                        onClick={copyToClipboard}
                        className="w-full text-left flex items-center justify-between px-3 py-2 text-xs text-white hover:bg-zinc-800 rounded-[5px] transition-colors"
                      >
                        <span>{copiedLink ? "Lien copié !" : "Copier le lien"}</span>
                        {copiedLink && <Check className="w-3.5 h-3.5 text-brand-primary" />}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
            </div>
            </div>
          </div>
        </div>
      </div>

      <div className="w-full px-4 sm:px-8 md:px-12 lg:px-16 py-6 sm:py-10 space-y-12">
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
              <LinkSimple className="w-6 h-6 text-brand-primary" />
              <span>Saisons Disponibles</span>
              <span className="text-xs text-zinc-500 font-normal">({validSeasons.length})</span>
            </h2>
          </div>

          <div className="hidden sm:grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-6 w-full">
            {validSeasons.map((season) => {
              const poster = season.posterUrl || item.posterUrl;
              const info = getSeasonInfo(season.seasonNumber);
              const seasonBlocked = disponible?.disponible === false || isSeasonUnavailable(season.seasonNumber);
              const isAiring = info?.airing === true;
              return (
                <div
                  key={season.id}
                  onClick={() => seasonBlocked ? undefined : router.push(`/tv/${id}/season/${season.seasonNumber}`)}
                  className={seasonBlocked
                    ? "group space-y-2 opacity-50 cursor-not-allowed"
                    : "group cursor-pointer space-y-2 transition-transform duration-300 hover:scale-[1.03]"
                  }
                >
                  <div className={`relative aspect-[2/3] w-full rounded-2xl overflow-hidden bg-zinc-900 ${isAiring && !seasonBlocked ? 'liquid-glass-surface ring-1 ring-white/20' : ''}`}>
                    <CardImage
                      src={poster}
                      alt={season.name}
                      fill
                      className="object-cover object-top transition-transform duration-500 group-hover:scale-105"
                      sizes="(max-width: 768px) 50vw, (max-width: 1200px) 25vw, 16vw"
                      fallbackText={season.name}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60 group-hover:opacity-30 transition-opacity pointer-events-none" />
                    <div className="absolute top-2.5 right-2.5 z-20">
                      <span className="px-2 py-0.5 rounded-md bg-black/80 backdrop-blur-md text-white font-bold text-[10px]">
                        {season.episodeCount} épisodes
                      </span>
                    </div>
                    {isAiring && !seasonBlocked && (
                      <div className="absolute top-2.5 left-2.5 z-20">
                        <span className="liquid-glass-surface liquid-glass-surface-page px-2 py-0.5 rounded-md text-white font-bold text-[10px] tracking-wide">
                          {info && info.episodeCount > 0 ? `${info.airedEpisodes}/${info.episodeCount} sortis` : 'En cours'}
                        </span>
                      </div>
                    )}
                    {seasonBlocked && (
                      <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-10">
                        <span className="px-3 py-1.5 rounded-md bg-red-500/80 text-white font-bold text-xs">
                          Bientôt disponible
                        </span>
                      </div>
                    )}
                    {!seasonBlocked && (
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40 z-20 pointer-events-none">
                      <div className="w-12 h-12 rounded-full bg-brand-primary flex items-center justify-center text-white shadow-xl transform scale-90 group-hover:scale-100 transition-transform">
                        <Snowflake className="w-5 h-5 fill-white translate-x-0.5" />
                      </div>
                    </div>
                    )}
                  </div>
                  <div className="space-y-0.5 pt-1">
                    <h3 className="text-sm sm:text-base font-bold text-white group-hover:text-brand-primary transition-colors truncate">
                      {season.name || `Saison ${season.seasonNumber}`}
                    </h3>
                    <p className="text-xs text-zinc-400">
                      {isAiring && info ? `${info.airedEpisodes}/${info.episodeCount} sortis` : `${season.episodeCount} épisodes`} {season.airDate ? `• ${new Date(season.airDate).getFullYear()}` : ""}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="sm:hidden">
            <ScrollRow title="" accentColor="primary" className="space-y-0">
              {validSeasons.map((season) => {
                const poster = season.posterUrl || item.posterUrl;
                const info = getSeasonInfo(season.seasonNumber);
                const seasonBlocked = disponible?.disponible === false || isSeasonUnavailable(season.seasonNumber);
                const isAiring = info?.airing === true;
                return (
                  <div
                    key={season.id}
                    onClick={() => seasonBlocked ? undefined : router.push(`/tv/${id}/season/${season.seasonNumber}`)}
                    className={seasonBlocked
                      ? "group space-y-2 opacity-50 cursor-not-allowed flex-shrink-0"
                      : "group cursor-pointer space-y-2 transition-transform duration-300 hover:scale-[1.03] flex-shrink-0"
                    }
                  >
                    <div className={`relative aspect-[2/3] w-32 rounded-2xl overflow-hidden bg-zinc-900 ${isAiring && !seasonBlocked ? 'liquid-glass-surface ring-1 ring-white/20' : ''}`}>
                      <CardImage
                        src={poster}
                        alt={season.name}
                        fill
                        className="object-cover w-full h-full group-hover:scale-110 transition-transform duration-300"
                        sizes="(max-width: 768px) 128px"
                        fallbackText={season.name}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60 group-hover:opacity-30 transition-opacity pointer-events-none" />
                      <div className="absolute top-2.5 right-2.5 z-20">
                        <span className="px-2 py-0.5 rounded-md bg-black/80 backdrop-blur-md text-white font-bold text-[10px]">
                          {season.episodeCount}
                        </span>
                      </div>
                      {isAiring && !seasonBlocked && (
                        <div className="absolute top-2.5 left-2.5 z-20">
                          <span className="liquid-glass-surface liquid-glass-surface-page px-1.5 py-0.5 rounded-md text-white font-bold text-[9px]">
                            {info && info.episodeCount > 0 ? `${info.airedEpisodes}/${info.episodeCount}` : 'En cours'}
                          </span>
                        </div>
                      )}
                      {seasonBlocked && (
                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-10">
                          <span className="px-2 py-1 rounded-md bg-red-500/80 text-white font-bold text-[10px]">
                            Bientôt
                          </span>
                        </div>
                      )}
                      {!seasonBlocked && (
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40">
                        <div className="w-10 h-10 rounded-full bg-brand-primary flex items-center justify-center text-white shadow-xl">
                          <Snowflake className="w-4 h-4 fill-white translate-x-0.5" />
                        </div>
                      </div>
                      )}
                    </div>
                    <div className="space-y-0.5 pt-1 w-32">
                      <h3 className="text-xs font-bold text-white truncate">{season.name}</h3>
                      <p className="text-[10px] text-zinc-400 truncate">
                        {isAiring && info ? `${info.airedEpisodes}/${info.episodeCount} sortis` : `${season.episodeCount} épisodes`}
                      </p>
                    </div>
                  </div>
                );
              })}
            </ScrollRow>
          </div>
        </section>

        {item.castDetails && item.castDetails.length > 0 && (
          <section className="space-y-4 pt-6 border-t border-zinc-800/80">
            <div className="flex items-center justify-between">
              <h2 className="text-lg sm:text-2xl font-black text-white">Casting & Personnages</h2>
              <span className="text-xs text-zinc-500 font-medium">{item.castDetails.length} acteurs</span>
            </div>
            <div className="relative group/cast">
              <div ref={castScrollRef} onScroll={checkCastScroll} className="flex items-start gap-4 sm:gap-6 overflow-x-auto no-scrollbar scroll-smooth py-2 px-1">
                {item.castDetails.map((actor) => (
                  <Link
                    key={actor.id}
                    href={`/person/${actor.id}`}
                    className="flex flex-col items-center text-center space-y-2 flex-shrink-0 w-20 sm:w-24 group cursor-pointer"
                  >
                    <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden bg-zinc-800 shadow-md ring-2 ring-white/5 group-hover:ring-brand-primary group-hover:scale-105 transition-all duration-300">
                      {actor.profileUrl ? (
                        <Image src={actor.profileUrl} alt={actor.name} fill className="object-cover object-top" sizes="80px" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-zinc-600 font-bold text-sm">
                          {actor.name.charAt(0)}
                        </div>
                      )}
                    </div>
                    <div className="w-full">
                      <p className="text-[11px] sm:text-xs font-bold text-white truncate group-hover:text-brand-primary transition-colors" title={actor.name}>{actor.name}</p>
                      <p className="text-[10px] text-zinc-400 truncate" title={actor.character}>{actor.character}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {similar.length > 0 && (
          <section className="space-y-4 sm:space-y-6 pt-6 sm:pt-8 border-t border-zinc-800/80 w-full">
            <div className="flex items-center justify-between">
              <h2 className="text-lg sm:text-2xl font-black text-white flex items-center gap-3">
                <span className="h-5 w-1 rounded-full bg-[#7C3AED]" />
                <span>Séries Similaires & Recommandées</span>
              </h2>
              <span className="text-xs text-zinc-400 font-semibold">{similar.length} titres</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 lg:gap-5 w-full">
              {similar.slice(0, 18).map((show) => {
                const badge = show.langueAudio && show.langueAudio !== "UNKNOWN"
                  ? (show.isFrenchAudio ? "VF" : show.langueAudio as 'VF' | 'VOSTFR')
                  : undefined;
                const type = show.type === "anime" ? "ANIME" : "SÉRIE";
                const detailsUrl = `/tv/${show.id}`;
                
                return (
                  <ChillersCardWrapper
                    key={show.id}
                    movieId={show.id}
                    title={show.title}
                    posterUrl={show.posterUrl}
                    backdropUrl={show.backdropUrl}
                    rating={show.rating}
                    year={show.year}
                    type={type}
                    badge={badge}
                    variant="grid-poster"
                    detailsUrl={detailsUrl}
                    onPlay={(detail) => router.push(`/tv/${show.id}`)}
                    onDetails={(detail) => router.push(`/tv/${show.id}`)}
                  />
                );
              })}
            </div>
          </section>
        )}
      </div>

      {trailerOpen && item.trailerUrl && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="relative w-full max-w-4xl aspect-video bg-black rounded-2xl overflow-hidden border border-zinc-800">
            <button onClick={() => setTrailerOpen(false)} className="absolute top-4 right-4 z-20 p-2 rounded-full bg-black/60 text-white hover:bg-black/90 transition-colors">
              <X className="w-6 h-6" />
            </button>
            <iframe
              src={`${item.trailerUrl}?autoplay=1`}
              className="w-full h-full border-none"
              allow="autoplay; encrypted-media; fullscreen"
              title="Bande-annonce"
            />
          </div>
        </div>
      )}

      {downloadOpen && item && (
        <SeriesDownloadModal
          isOpen={downloadOpen}
          onClose={() => setDownloadOpen(false)}
          seriesTitle={displayTitle}
          tmdbId={String(item.id)}
          episodes={downloadEpisodes}
          initialLanguage={selectedLang}
        />
      )}

      {showPlaylistModal && item && (
        <AddToPlaylistModal
          isOpen={showPlaylistModal}
          onClose={() => setShowPlaylistModal(false)}
          media={{
            tmdbId: String(item.id),
            mediaType: item.type === "anime" ? "anime" : "series",
            title: item.title,
            posterPath: item.posterUrl,
            backdropPath: item.backdropUrl,
          }}
        />
      )}
    </div>
  );
}
