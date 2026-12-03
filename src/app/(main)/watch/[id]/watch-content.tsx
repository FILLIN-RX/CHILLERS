"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import {
  getMediaDetails,
  getSeasonDetails,
  getStreamUrl,
  getMovieRecommendations,
  getPopularMovies,
  getPopularTV,
  getMediaLogo,
  getDisponible,
} from "@/services/media";
import type { MovieOrShow, Episode } from "@/types/media";

const VideoPlayer = dynamic(() => import("@/components/VideoPlayer"), { ssr: false });
import MediaLogo from "@/components/MediaLogo";
import NotificationModal from "@/components/NotificationModal";
import AuthModal from "@/components/AuthModal";
import SeriesDownloadModal from "@/features/downloads/SeriesDownloadModal";
import DownloadModal from "@/features/downloads/DownloadModal";
import ChillersCardWrapper from "@/components/web-components/chillers-card-wrapper";
import ScrollRow from "@/components/ScrollRow";
import { useLanguage } from "@/i18n/LanguageContext";
import { useSeasonAvailability } from "@/hooks/useSeasonAvailability";
import { useAuthStore } from "@/stores/useAuthStore";
import { userService } from "@/services/user";
import { PopupFirewall } from "@/lib/PopupFirewall";
import NetflixDownloadButton from "@/components/NetflixDownloadButton";
import Button from "@/components/Button";
import CardImage from "@/components/CardImage";
import { useMiniPlayer } from "@/components/providers/MiniPlayerContext";
import { ArrowLeft, Snowflake, Star, Clock, CalendarBlank, FilmSlate, DownloadSimple, ShareNetwork, CaretDown, CaretCircleRight, CaretCircleLeft, Translate } from "@phosphor-icons/react";

interface WatchContentProps {
  initialItem?: MovieOrShow | null;
  initialSeasonData?: any;
  initialStreamUrl?: string | null;
  initialStreamUnavailable?: boolean;
}

function WatchContent({ initialItem, initialSeasonData, initialStreamUrl, initialStreamUnavailable }: WatchContentProps) {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { translate: _ } = useLanguage();
  const { token, user, updateUser } = useAuthStore();
  const { setSession: setMiniPlayerSession } = useMiniPlayer();

  const id = params?.id as string;
  const typeParam = searchParams?.get("type");
  const isTV =
    typeParam === "tv" ||
    typeParam === "series" ||
    typeParam === "anime";
  const initialSeasonParam = searchParams?.get("season") || "1";
  const initialEpisodeParam = searchParams?.get("episode") || "1";
  const initialLangParam = (searchParams?.get("lang") === "vostfr" ? "vostfr" : "fr") as "fr" | "vostfr";

  const [item, setItem] = useState<MovieOrShow | null>(initialItem || null);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [currentSeason, setCurrentSeason] = useState<number>(parseInt(initialSeasonParam) || 1);
  const [audioVersion, setAudioVersion] = useState<"fr" | "vostfr">(initialLangParam);

  // Read preferred language from localStorage on client mount if not in URL
  useEffect(() => {
    if (!searchParams?.get("lang")) {
      const saved = localStorage.getItem("chillers_preferred_lang") as "fr" | "vostfr" | null;
      if (saved && (saved === "fr" || saved === "vostfr")) {
        setAudioVersion(saved);
      }
    }
  }, [searchParams]);
  const [streamUrl, setStreamUrl] = useState(initialStreamUrl || "");
  /** Referer CDN du flux direct (HLS Uqload/Vidzy) — transmis à VideoPlayer. */
  const [streamReferer, setStreamReferer] = useState<string | null>(null);
  /**
   * Applique un stream résolu : priorité à l'URL directe (HLS/MP4) pour que
   * VideoPlayer joue le flux natif au lieu de l'iframe embed (avec pubs).
   */
  const applyStream = (
    stream: { embedUrl: string; directUrl?: string | null; referer?: string | null } | null,
  ): boolean => {
    const url = stream?.directUrl || stream?.embedUrl;
    if (!url) return false;
    setStreamUrl(url);
    setStreamReferer(stream?.referer ?? null);
    return true;
  };
  const [streamLoading, setStreamLoading] = useState(!initialStreamUrl && !initialStreamUnavailable);
  const [streamUnavailable, setStreamUnavailable] = useState(initialStreamUnavailable || false);
  const [isUnreleased, setIsUnreleased] = useState(false);
  const [unreleasedDate, setUnreleasedDate] = useState<string | null>(null);
  const [pageLoading, setPageLoading] = useState(!initialItem);

  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [disponible, setDisponible] = useState<{ disponible: boolean } | null>(null);
  const { isUnavailable: isSeasonUnavailable, markUnavailable } = useSeasonAvailability(id);
  const currentSeasonUnavailable = isSeasonUnavailable(currentSeason);
  const [currentEpisodeIndex, setCurrentEpisodeIndex] = useState(0);
  const [seasonLoading, setSeasonLoading] = useState(false);

  const [similar, setSimilar] = useState<MovieOrShow[]>([]);

  // Modals state
  const [showSingleDownload, setShowSingleDownload] = useState(false);
  const [selectedDownloadEpisode, setSelectedDownloadEpisode] = useState<Episode | null>(null);
  const [showBatchDownloadModal, setShowBatchDownloadModal] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [notification, setNotification] = useState<{ title: string; message: string } | null>(null);

  const playerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const currentEpisode = episodes[currentEpisodeIndex];

  // Année de diffusion de l'épisode courant (s'il a une date air), sinon celle
  // de la série. Les providers utilisent cette année pour cibler la bonne
  // release : sans elle, une série dont la saison N est sortie bien après la
  // saison 1 (ex. Black Clover S2) chercherait la mauvaise année.
  const streamYear = (() => {
    const air = currentEpisode?.airDate;
    if (air) {
      const y = new Date(air).getFullYear();
      if (!isNaN(y) && y > 1900) return y;
    }
    return item?.year;
  })();

  useEffect(() => {
    const onChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // Initialize episodes from initialSeasonData if available
  useEffect(() => {
    if (isTV && initialSeasonData?.episodes?.length) {
      const targetEp = parseInt(initialEpisodeParam) || 1;
      let startIdx = 0;
      const eps: Episode[] = initialSeasonData.episodes.map((ep: any, idx: number) => {
        if (targetEp && ep.episode_number === targetEp) startIdx = idx;
        return {
          id: String(ep.id),
          title: ep.name || `${_("media.episode")} ${ep.episode_number}`,
          duration: `${ep.runtime || 24}m`,
          number: ep.episode_number,
          season: currentSeason,
          thumbnail: ep.still_path
            ? `https://image.tmdb.org/t/p/original${ep.still_path}`
            : "",
          synopsis: ep.overview || "",
          airDate: ep.air_date || undefined,
        };
      });
      setEpisodes(eps);
      setCurrentEpisodeIndex(startIdx);
    }
  }, [initialSeasonData, isTV, initialEpisodeParam, currentSeason, _]);

  // Initial Load (Media Details + Stream) in pure parallel
  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    const signal = controller.signal;
    let cancelled = false;

    setStreamLoading(true);
    setStreamUnavailable(false);

    (async () => {
      try {
        const targetSeason = parseInt(initialSeasonParam) || 1;
        const targetEp = parseInt(initialEpisodeParam) || 1;
        if (isTV) setCurrentSeason(targetSeason);

        // ── 1. Lancement parallèle immédiat de TMDB + Stream ──
        const mediaDetailsPromise = item
          ? Promise.resolve(item)
          : getMediaDetails(id, isTV, signal);

        const seasonDataPromise = isTV
          ? (initialSeasonData?.episodes?.length
              ? Promise.resolve(initialSeasonData)
              : getSeasonDetails(id, String(targetSeason), signal))
          : Promise.resolve(null);

        // Si item est déjà dispo (SSR), on transmet ses données tout de suite
        const streamPromise = getStreamUrl(
          id,
          isTV ? "series" : "movie",
          isTV ? targetSeason : undefined,
          isTV ? targetEp : undefined,
          item?.title,
          signal,
          (item as any)?.originalTitle || (item as any)?.original_title,
          item?.releaseDate,
          streamYear,
          audioVersion,
        );

        // On écoute la résolution du stream dès qu'il arrive (ultra-rapide)
        streamPromise.then((stream) => {
          if (cancelled) return;
          if (stream?.unreleased) {
            setIsUnreleased(true);
            setUnreleasedDate(stream.releaseDate || null);
            setStreamUnavailable(true);
          } else if (stream?.embedUrl) {
            applyStream(stream);
            setStreamUnavailable(false);
          } else {
            setStreamUnavailable(true);
          }
          setStreamLoading(false);
        }).catch((err) => {
          if (!cancelled && !(err instanceof DOMException && err.name === "AbortError")) {
            setStreamUnavailable(true);
            setStreamLoading(false);
          }
        });

        // Traitement des données médias & épisodes
        const [detail, seasonData] = await Promise.all([
          mediaDetailsPromise,
          seasonDataPromise,
        ]);

        if (cancelled) return;

        if (detail) {
          setItem(detail);
          if (detail.releaseDate && new Date(detail.releaseDate).getTime() > Date.now()) {
            setIsUnreleased(true);
            setUnreleasedDate(detail.releaseDate);
            setStreamUnavailable(true);
            setStreamLoading(false);
            setSeasonLoading(false);
            return;
          }
        }

        if (isTV && seasonData?.episodes?.length) {
          let startIdx = 0;
          const eps: Episode[] = seasonData.episodes.map((ep: any, idx: number) => {
            if (targetEp && ep.episode_number === targetEp) startIdx = idx;
            return {
              id: String(ep.id),
              title: ep.name || `${_("media.episode")} ${ep.episode_number}`,
              duration: `${ep.runtime || 24}m`,
              number: ep.episode_number,
              season: targetSeason,
              thumbnail: ep.still_path
                ? `https://image.tmdb.org/t/p/original${ep.still_path}`
                : "",
              synopsis: ep.overview || "",
              airDate: ep.air_date || undefined,
            };
          });
          setEpisodes(eps);
          setCurrentEpisodeIndex(startIdx);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        console.error("Watch page load error:", err);
      } finally {
        if (!cancelled) {
          setPageLoading(false);
          setSeasonLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [id, isTV, initialSeasonParam, initialEpisodeParam, audioVersion, _]);

  // Record into Watch History when media is ready
  useEffect(() => {
    if (!token || !item) return;
    userService.markAsWatched(token, {
      tmdbId: String(item.id),
      mediaType: isTV ? "series" : "movie",
      season: currentEpisode?.season || (isTV ? currentSeason : undefined),
      episode: currentEpisode?.number,
      title: item.title,
      posterPath: item.posterUrl,
    }).then((res) => {
      if (res?.success && res.watchHistory) {
        updateUser({ watchHistory: res.watchHistory });
      }
    }).catch(console.error);
  }, [token, item?.id, isTV, currentSeason, currentEpisode?.number, item?.title, item?.posterUrl, updateUser]);

  // Load official logo — fetch uniquement si item.logoUrl est absent
  // (le logo affiché est dérivé au rendu : item.logoUrl || logoUrl).
  useEffect(() => {
    if (!id || !item || item.logoUrl) return;
    const controller = new AbortController();
    let cancelled = false;
    getMediaLogo(id, isTV, controller.signal)
      .then((url) => {
        if (!cancelled) setLogoUrl(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [id, isTV, item?.logoUrl]);

  // Load Similar Content
  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    const signal = controller.signal;

    const loadSimilar = async () => {
      try {
        if (isTV) {
          const list = await getPopularTV(1, signal);
          setSimilar(list.filter((m) => m.id !== id).slice(0, 10));
          return;
        }

        const recs = await getMovieRecommendations(id, signal);
        if (recs.length > 0) {
          setSimilar(recs.slice(0, 10));
          return;
        }

        const popular = await getPopularMovies(1, signal);
        setSimilar(popular.filter((m) => m.id !== id).slice(0, 10));
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        console.error("Watch similar content load error:", err);
      }
    };

    loadSimilar();
    return () => controller.abort();
  }, [id, isTV]);

  // Anti-popup firewall
  useEffect(() => {
    PopupFirewall.activate();

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (streamUrl && !streamUnavailable) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      PopupFirewall.deactivate();
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [streamUrl, streamUnavailable]);

  // Switch Season Handler
  const handleSeasonChange = useCallback(
    async (newSeason: number) => {
      if (!id || newSeason === currentSeason || isSeasonUnavailable(newSeason)) return;
      setCurrentSeason(newSeason);
      setSeasonLoading(true);
      setStreamLoading(true);
      setStreamUrl("");
      setStreamReferer(null);
      setStreamUnavailable(false);

      try {
        const seasonData = await getSeasonDetails(id, String(newSeason));
        if (seasonData?.episodes?.length) {
          const eps: Episode[] = seasonData.episodes.map((ep: any) => ({
            id: String(ep.id),
            title: ep.name || `${_("media.episode")} ${ep.episode_number}`,
            duration: `${ep.runtime || 24}m`,
            number: ep.episode_number,
            season: newSeason,
            thumbnail: ep.still_path
              ? `https://image.tmdb.org/t/p/original${ep.still_path}`
              : "",
            synopsis: ep.overview || "",
            airDate: ep.air_date || undefined,
          }));
          setEpisodes(eps);
          setCurrentEpisodeIndex(0);

          const firstEp = eps[0];
          const stream = await getStreamUrl(
            id,
            "series",
            newSeason,
            firstEp ? firstEp.number : 1,
            item?.title || id,
            undefined,
            (item as any)?.originalTitle || (item as any)?.original_title,
            item?.releaseDate,
            streamYear,
            audioVersion,
          );
        if (!applyStream(stream)) {
          setStreamUnavailable(true);
          markUnavailable(newSeason);
        }

          // Update URL silently
          window.history.replaceState(
            null,
            "",
            `/watch/${id}?type=tv&season=${newSeason}&episode=${firstEp ? firstEp.number : 1}`
          );
        } else {
          setStreamUnavailable(true);
          markUnavailable(newSeason);
        }
      } catch (err) {
        console.error("Season switch error:", err);
        setStreamUnavailable(true);
        markUnavailable(newSeason);
      } finally {
        setSeasonLoading(false);
        setStreamLoading(false);
      }
    },
    [id, currentSeason, item, audioVersion, _, isSeasonUnavailable, markUnavailable]
  );

  // Play Specific Episode Handler
  const playEpisode = useCallback(
    async (idx: number) => {
      const ep = episodes[idx];
      if (!ep || !item) return;
      setCurrentEpisodeIndex(idx);
      setStreamLoading(true);
      setStreamUrl("");
      setStreamReferer(null);
      setStreamUnavailable(false);

      try {
        const stream = await getStreamUrl(
          id,
          "series",
          ep.season || currentSeason,
          ep.number,
          item.title || id,
          undefined,
          (item as any)?.originalTitle || (item as any)?.original_title,
          item?.releaseDate,
          streamYear,
          audioVersion,
        );
          if (!applyStream(stream)) {
            setStreamUnavailable(true);
            markUnavailable(currentSeason);
          }

        // Update URL silently
        window.history.replaceState(
          null,
          "",
          `/watch/${id}?type=tv&season=${ep.season || currentSeason}&episode=${ep.number}`
        );
      } catch (err) {
        console.error("Episode stream error:", err);
        setStreamUnavailable(true);
        markUnavailable(currentSeason);
      } finally {
        setStreamLoading(false);
      }
      setTimeout(
        () => playerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
        100
      );
    },
    [episodes, id, item, currentSeason, audioVersion, markUnavailable]
  );

  // Switch Audio Version (VF vs VOSTFR)
  const handleLanguageChange = useCallback(
    async (newLang: "fr" | "vostfr") => {
      if (newLang === audioVersion || !item) return;
      setAudioVersion(newLang);
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("chillers_preferred_lang", newLang);
        } catch {}
      }
      setStreamLoading(true);
      setStreamUnavailable(false);
      setStreamUrl("");
      setStreamReferer(null);

      try {
        const originalTitle = (item as any)?.originalTitle || (item as any)?.original_title;
        if (isTV) {
          const ep = episodes[currentEpisodeIndex];
          const stream = await getStreamUrl(
            id,
            "series",
            ep?.season || currentSeason,
            ep?.number || 1,
            item?.title || id,
            undefined,
            originalTitle,
            item?.releaseDate,
            streamYear,
            newLang,
          );
        if (!applyStream(stream)) {
          setStreamUnavailable(true);
        }
          // Update URL silently with new language
          window.history.replaceState(
            null,
            "",
            `/watch/${id}?type=tv&season=${ep?.season || currentSeason}&episode=${ep?.number || 1}&lang=${newLang}`
          );
        } else {
          const stream = await getStreamUrl(
            id,
            "movie",
            undefined,
            undefined,
            item?.title || id,
            undefined,
            originalTitle,
            item?.releaseDate,
            streamYear,
            newLang,
          );
        if (!applyStream(stream)) {
          setStreamUnavailable(true);
        }
          // Update URL silently with new language
          window.history.replaceState(
            null,
            "",
            `/watch/${id}?type=movie&lang=${newLang}`
          );
        }
      } catch (err) {
        console.error("Language switch stream error:", err);
        setStreamUnavailable(true);
      } finally {
        setStreamLoading(false);
      }
    },
    [audioVersion, id, isTV, episodes, currentEpisodeIndex, currentSeason, item]
  );

  // Next / Prev Episode Navigation
  const playNextEpisode = useCallback(() => {
    if (currentEpisodeIndex < episodes.length - 1) {
      playEpisode(currentEpisodeIndex + 1);
    }
  }, [currentEpisodeIndex, episodes.length, playEpisode]);

  const playPrevEpisode = useCallback(() => {
    if (currentEpisodeIndex > 0) {
      playEpisode(currentEpisodeIndex - 1);
    }
  }, [currentEpisodeIndex, playEpisode]);

  const handleDownloadSingle = (ep?: Episode) => {
    if (ep) {
      setSelectedDownloadEpisode(ep);
    } else if (currentEpisode) {
      setSelectedDownloadEpisode(currentEpisode);
    } else {
      setSelectedDownloadEpisode(null);
    }
    setShowSingleDownload(true);
  };

  const handleShare = async () => {
    if (typeof window === "undefined") return;
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: item ? `Regardez ${item.title} sur CHILLERS` : "CHILLERS",
          url,
        });
        return;
      } catch {}
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = url;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }
      setNotification({
        title: _("watch.linkCopied"),
        message: _("watch.linkCopiedDesc"),
      });
    } catch {}
  };

  useEffect(() => {
    if (!id) return;
    getDisponible(id, "series", item?.title).then((d) => {
      if (d) setDisponible(d);
    }).catch(() => {});
  }, [id, item?.title]);

  const availableSeasons = item?.seasons?.filter((s) => s.seasonNumber > 0) || [];

  const playerItem: MovieOrShow | null = useMemo(() => item
    ? currentEpisode
      ? {
          ...item,
          title: `${item.title} · S${currentEpisode.season || currentSeason}E${currentEpisode.number}`,
          backdropUrl: currentEpisode.thumbnail || item.backdropUrl,
          videoUrl: streamUrl,
        }
      : { ...item, videoUrl: streamUrl }
    : null, [item, currentEpisode, currentSeason, streamUrl]);

  useEffect(() => {
    if (!playerItem || !streamUrl || streamUnavailable || isUnreleased) return;
    setMiniPlayerSession({
      // Identité du contenu, pas URL signée : le mini-player conserve son
      // instance vidéo si le fournisseur renouvelle le lien de lecture.
      key: `${item?.id}:${currentEpisode?.id ?? "movie"}:${audioVersion}`,
      item: playerItem,
      episode: currentEpisode,
      audioVersion,
      streamReferer,
    });
  }, [setMiniPlayerSession, item?.id, currentEpisode?.id, audioVersion, streamUrl, streamReferer, playerItem, streamUnavailable, isUnreleased]);

  const showUnavailable = streamUnavailable || currentSeasonUnavailable;
  const episodesBlocked = disponible?.disponible === false || currentSeasonUnavailable;
  const showPlayerSkeleton = (streamLoading || !playerItem) && !showUnavailable;

  if (!pageLoading && !item) {
    return (
      <div className="min-h-screen bg-[#1F1F1F] text-white flex flex-col px-4">
        <div className="text-center space-y-4 max-w-md">
          <FilmSlate className="h-16 w-16 text-zinc-700 mx-auto" />
          <h1 className="text-xl font-bold text-white">{_("watch.contentNotFound")}</h1>
          <p className="text-zinc-400 text-sm">
            {_("watch.contentNotFoundDesc")}
          </p>
          <Button
            onClick={() => router.push("/")}
            variant="primary"
            size="md"
            text={_("watch.backToHome")}
          />
        </div>
      </div>
    );
  }

  const nextEpisode = isTV && currentEpisodeIndex < episodes.length - 1
    ? episodes[currentEpisodeIndex + 1]
    : undefined;

  const hasEpisodes = isTV && episodes.length > 0;
  const hasSidebar = hasEpisodes || (!isTV && similar.length > 0);

  return (
    <div className="min-h-screen bg-[#1F1F1F] text-white">
      <div
        className={`pt-[46px] sm:pt-[56px] pb-16 sm:pb-20 lg:pb-24 ${
          hasSidebar ? "lg:pr-[26rem] xl:pr-[28rem]" : ""
        }`}
      >
        {/* Main Video Player Section */}
        <div ref={playerRef} className="w-full bg-black">
          <div className="w-full relative mx-auto">
            {isUnreleased ? (
              <div className="w-full min-h-[240px] sm:min-h-[380px] aspect-video max-h-[75dvh] flex flex-col items-center justify-center gap-4 px-6 bg-zinc-950/95 border-0">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-blue-600/15 flex items-center justify-center border-0 shadow-none">
                  <Clock className="w-8 h-8 sm:w-10 sm:h-10 text-blue-400" />
                </div>
                <div className="text-center max-w-md space-y-2">
                  <span className="inline-block px-3 py-1 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-wider bg-blue-500/20 text-blue-300 border-0 shadow-none">
                    Bientôt disponible
                  </span>
                  <h3 className="text-lg sm:text-2xl font-black text-white">
                    {item?.title || "Ce titre"} n'est pas encore sorti
                  </h3>
                  <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed">
                    {unreleasedDate
                      ? `La sortie officielle est prévue le ${new Date(unreleasedDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}. Le contenu sera disponible en streaming sur CHILLERS peu après sa sortie.`
                      : "Ce contenu n'est pas encore disponible en streaming."}
                  </p>
                </div>
                <div className="flex items-center gap-3 pt-2">
                  <button
                    onClick={() => router.back()}
                    className="px-5 py-2 rounded-[5px] bg-white/10 hover:bg-white/15 text-white font-bold text-xs sm:text-sm transition-all active:scale-95 cursor-pointer"
                  >
                    Retour
                  </button>
                  <button
                    onClick={() => router.push("/")}
                    className="px-5 py-2 rounded-[5px] bg-brand-primary hover:bg-brand-primary/90 text-white font-bold text-xs sm:text-sm transition-all active:scale-95 shadow-lg shadow-brand-primary/30 cursor-pointer"
                  >
                    Explorer les nouveautés
                  </button>
                </div>
              </div>
            ) : showUnavailable ? (
              <div className="w-full min-h-[220px] sm:min-h-[360px] aspect-video max-h-[75dvh] flex flex-col items-center justify-center gap-4 px-6 bg-zinc-950/90">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-zinc-800/80 flex items-center justify-center border border-zinc-700/50">
                  <FilmSlate className="h-8 w-8 sm:h-10 sm:w-10 text-zinc-500" />
                </div>
                <div className="text-center max-w-md space-y-2">
                  <h3 className="text-base sm:text-xl font-bold text-white">
                    {currentSeasonUnavailable
                      ? `Saison ${currentSeason} non disponible`
                      : isUnreleased ? _("media.comingSoon") : _("media.streamUnavailable")}
                  </h3>
                  <p className="text-zinc-400 text-xs sm:text-sm leading-relaxed">
                    {currentSeasonUnavailable
                      ? "Aucun fournisseur ne diffuse cette saison pour le moment."
                      : isUnreleased ? _("media.comingSoonDesc") : _("media.streamUnavailableDesc")}
                  </p>
                </div>
                <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-brand-primary/10 border border-brand-primary/20">
                  <svg
                    className="animate-pulse h-3 w-3 text-brand-primary"
                    viewBox="0 0 8 8"
                    fill="currentColor"
                  >
                    <circle cx="4" cy="4" r="4" />
                  </svg>
                  <span className="text-xs font-bold text-brand-primary uppercase tracking-wider">
                    {isUnreleased ? _("media.comingSoon") : _("media.streamUnavailable")}
                  </span>
                </div>
              </div>
            ) : showPlayerSkeleton ? (
              <div className="w-full min-h-[220px] sm:min-h-[360px] aspect-video max-h-[75dvh] flex flex-col items-center justify-center gap-3 text-zinc-500 bg-zinc-950">
                <div className="animate-spin h-8 w-8 sm:h-10 sm:w-10 border-4 border-brand-primary border-t-transparent rounded-full" />
                <p className="text-[10px] sm:text-xs uppercase tracking-widest font-bold">
                  {seasonLoading
                    ? _("media.loadingEpisodes")
                    : _("media.loadingStream")}
                </p>
              </div>
            ) : (
              <>
                <VideoPlayer
                  key={`${currentEpisode?.id ?? item?.id ?? id}-${streamUrl}-${audioVersion}`}
                  item={playerItem!}
                  episode={currentEpisode}
                  audioVersion={audioVersion}
                  streamReferer={streamReferer}
                  onLanguageChange={handleLanguageChange}
                  hasNextEpisode={Boolean(nextEpisode)}
                  nextEpisodeLabel={
                    nextEpisode
                      ? `S${nextEpisode.season || currentSeason} · E${nextEpisode.number}${nextEpisode.title ? ` — ${nextEpisode.title}` : ""}`
                      : undefined
                  }
                  onNextEpisode={nextEpisode ? playNextEpisode : undefined}
                  onBack={() => router.back()}
                  onOpenDetails={(it) =>
                    router.push(
                      it.type === "series" || it.type === "anime"
                        ? `/tv/${it.id}`
                        : `/media/${it.id}`
                    )
                  }
                />
                {isFullscreen && (
                  <span className="pointer-events-none absolute top-4 left-4 z-50 text-xs sm:text-sm font-black tracking-widest uppercase text-brand-primary drop-shadow-lg">
                    CHILLERS
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        {/* Media Details & Controls */}
        <div className="mt-3 sm:mt-6 space-y-3 sm:space-y-5 px-3 sm:px-6 md:px-10 lg:px-[3%]">
          {/* Series Episode Switcher Quick Bar — liquid glass */}
          {hasEpisodes && (
            <div className="liquid-glass-surface liquid-glass-surface-page flex items-center justify-between gap-1.5 rounded-xl p-2 sm:gap-2 sm:p-3">
              <button
                onClick={playPrevEpisode}
                disabled={currentEpisodeIndex === 0}
                className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-white/10 border border-white/10 text-xs font-semibold text-zinc-200 hover:bg-white/20 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all flex-shrink-0 cursor-pointer"
              >
                <CaretCircleLeft className="h-4 w-4" />
                <span className="hidden sm:inline">{_("common.previous")}</span>
              </button>

              <div className="text-center truncate px-1 flex-1 min-w-0">
                <span className="text-[10px] sm:text-xs font-bold text-brand-primary uppercase tracking-wider block">
                  S{currentSeason} · E{currentEpisode?.number || 1}
                </span>
                <p className="text-xs sm:text-sm font-semibold text-white truncate max-w-[180px] xs:max-w-[240px] sm:max-w-md mx-auto">
                  {currentEpisode?.title}
                </p>
              </div>

              <button
                onClick={playNextEpisode}
                disabled={currentEpisodeIndex >= episodes.length - 1}
                className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-white/10 border border-white/10 text-xs font-semibold text-zinc-200 hover:bg-white/20 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-all flex-shrink-0 cursor-pointer"
              >
                <span className="hidden sm:inline">{_("common.next")}</span>
                <CaretCircleRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Title Header */}
          {item ? (
            <div className="space-y-1">
              {item.logoUrl || logoUrl ? (
                <MediaLogo src={item.logoUrl || logoUrl || ""} alt={`Logo ${item.title}`} />
              ) : (
                <h1 className="text-lg sm:text-2xl md:text-3xl lg:text-4xl font-black text-white leading-tight break-words">
                  {item.title}
                </h1>
              )}

              {currentEpisode && (
                <p className="text-zinc-400 text-[11px] sm:text-sm font-medium flex items-center gap-1.5 flex-wrap">
                  <span className="text-white font-bold">
                    S{currentSeason} · E{currentEpisode.number}
                  </span>
                  <span className="text-zinc-600">·</span>
                  <span className="text-zinc-300 truncate max-w-[200px] sm:max-w-md">
                    {currentEpisode.title}
                  </span>
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-2 animate-pulse">
              <div className="h-3 w-20 bg-zinc-800 rounded" />
              <div className="h-7 w-2/3 bg-zinc-800 rounded-lg" />
            </div>
          )}

          {/* Metadata Badges */}
          {item ? (
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-3 text-[11px] sm:text-sm text-zinc-400 font-medium">
              {item.rating > 0 && (
                <span className="text-amber-400 font-bold flex items-center gap-1">
                  <Star className="h-3.5 w-3.5 sm:h-4 sm:w-4 fill-amber-400" />
                  {Math.round(item.rating * 10)}%
                </span>
              )}
              {item.year > 0 && (
                <span className="flex items-center gap-1">
                  <CalendarBlank className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-zinc-500" />
                  {item.year}
                </span>
              )}
              <span className="px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-[9px] sm:text-[10px] uppercase font-bold text-zinc-200">
                HD
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-zinc-500" />
                {currentEpisode ? currentEpisode.duration : item.duration}
              </span>
              {isTV && availableSeasons.length > 0 && (
                <span className="text-[11px] sm:text-xs text-zinc-400">
                  {availableSeasons.length} saison{availableSeasons.length > 1 ? "s" : ""}
                </span>
              )}
            </div>
          ) : null}

          {/* Action Download Buttons */}
          {item ? (
            <div className="flex items-center gap-2 sm:gap-2.5 py-1 flex-wrap sm:flex-nowrap">
              <span className="flex-1 min-w-[140px]">
                <NetflixDownloadButton
                  tmdbId={item.id}
                  type={item.type === "anime" ? "anime" : item.type === "series" ? "series" : "movie"}
                  season={currentEpisode?.season}
                  episodeNumber={currentEpisode?.number}
                  title={isTV ? "Télécharger l'épisode" : "Télécharger le film"}
                  christmasReindeer
                  onClick={() => handleDownloadSingle(currentEpisode)}
                  className="w-full flex-1 min-w-[140px] justify-center"
                />
              </span>

              {isTV ? (
                <span className="flex-1 min-w-[140px]">
                  <Button
                    onClick={() => setShowBatchDownloadModal(true)}
                    variant="dark"
                    size="md"
                    text={_("download.series") || "Télécharger la saison"}
                    christmasReindeer
                    leftIcon={<DownloadSimple className="h-4 w-4" />}
                    ariaLabel={_("download.series") || "Télécharger la saison"}
                    className="w-full flex-1 min-w-[140px]"
                  />
                </span>
              ) : (
                <Button
                  onClick={handleShare}
                  variant="outline"
                  size="md"
                  text={_("media.share")}
                  leftIcon={<ShareNetwork className="h-4 w-4" />}
                  ariaLabel={_("media.share")}
                  className="flex-1 min-w-[120px]"
                />
              )}
            </div>
          ) : null}

          {/* Synopsis */}
          {(currentEpisode?.synopsis || item?.synopsis || item?.description) && (
            <p className="text-zinc-200 text-xs sm:text-sm leading-relaxed max-w-3xl">
              {currentEpisode?.synopsis || item?.synopsis || item?.description}
            </p>
          )}

          {/* Cast */}
          {item?.cast && item.cast.length > 0 && item.cast[0] !== "Cast Info Unavailable" && (
            <div className="text-[11px] sm:text-sm text-zinc-400">
              <span className="text-zinc-500 font-semibold">{_("media.cast")}: </span>
              {item.cast.join(", ")}
            </div>
          )}
        </div>

        {/* Mobile & Tablet Series Episode List */}
        {hasEpisodes && (
          <section className="lg:hidden mt-6 sm:mt-8 px-4 sm:px-6 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                <span className="h-4 w-1 rounded-full bg-brand-primary" />
                {_("media.episodes")}
              </h2>

              {/* Mobile Season Picker */}
              {availableSeasons.length > 1 && (
                <div className="relative">
                  <select
                    value={currentSeason}
                    onChange={(e) => handleSeasonChange(parseInt(e.target.value))}
                    className="appearance-none bg-zinc-800 text-white font-bold text-[11px] sm:text-xs py-1.5 pl-3 pr-8 rounded-lg border border-white/10 focus:outline-none focus:border-brand-primary"
                  >
                    {availableSeasons.map((s) => (
                      <option
                        key={s.seasonNumber}
                        value={s.seasonNumber}
                        disabled={isSeasonUnavailable(s.seasonNumber)}
                      >
                        {s.name || `S${s.seasonNumber}`} ({s.episodeCount} ép.){isSeasonUnavailable(s.seasonNumber) ? " — Non disponible" : ""}
                      </option>
                    ))}
                  </select>
                  <CaretDown className="absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400 pointer-events-none" />
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              {episodes.map((ep, idx) => (
                <EpisodeCard
                  key={ep.id}
                  ep={ep}
                  active={idx === currentEpisodeIndex}
                  onClick={() => playEpisode(idx)}
                  onDownload={() => handleDownloadSingle(ep)}
                  disponible={{ disponible: episodesBlocked }}
                />
              ))}
            </div>
          </section>
        )}

        {/* Similar / Recommendations Section (Mobile & TV Bottom) */}
        {similar.length > 0 && (
          <section className={`${isTV ? "" : "lg:hidden"} mt-8 sm:mt-12 px-4 sm:px-6 md:px-10 lg:px-[3%] space-y-3 sm:space-y-4`}>
            <h2 className="text-base sm:text-xl font-black text-white flex items-center gap-2 sm:gap-3">
              <span className="h-4 sm:h-5 w-1 rounded-full bg-brand-primary" />
              {_("media.youMightAlsoLike")}
            </h2>
            <div className="hidden sm:grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {similar.map((sim) => {
                const badge = sim.langueAudio && sim.langueAudio !== "UNKNOWN"
                  ? (sim.isFrenchAudio ? "VF" : sim.langueAudio as 'VF' | 'VOSTFR')
                  : undefined;
                const type = sim.type === "series" ? "SÉRIE" : sim.type === "anime" ? "ANIME" : "FILM";
                const detailsUrl = sim.type === "series" || sim.type === "anime" ? `/tv/${sim.id}` : `/media/${sim.id}`;
                
                return (
                  <ChillersCardWrapper
                    key={sim.id}
                    movieId={sim.id}
                    title={sim.title}
                    posterUrl={sim.posterUrl}
                    backdropUrl={sim.backdropUrl}
                    rating={sim.rating}
                    year={sim.year}
                    type={type}
                    badge={badge}
                    variant="grid-poster"
                    detailsUrl={detailsUrl}
                    onPlay={(detail) =>
                      router.push(
                        `/watch/${sim.id}?type=${
                          sim.type === "series" || sim.type === "anime" ? "tv" : "movie"
                        }`
                      )
                    }
                    onDetails={(detail) =>
                      router.push(
                        sim.type === "series" || sim.type === "anime"
                          ? `/tv/${sim.id}`
                          : `/media/${sim.id}`
                      )
                    }
                  />
                );
              })}
            </div>
            <div className="sm:hidden">
              <ScrollRow title="" accentColor="primary" className="space-y-0">
                {similar.map((sim) => {
                  const badge = sim.langueAudio && sim.langueAudio !== "UNKNOWN"
                    ? (sim.isFrenchAudio ? "VF" : sim.langueAudio as 'VF' | 'VOSTFR')
                    : undefined;
                  const type = sim.type === "series" ? "SÉRIE" : sim.type === "anime" ? "ANIME" : "FILM";
                  const detailsUrl = sim.type === "series" || sim.type === "anime" ? `/tv/${sim.id}` : `/media/${sim.id}`;
                  
                  return (
                    <ChillersCardWrapper
                      key={sim.id}
                      movieId={sim.id}
                      title={sim.title}
                      posterUrl={sim.posterUrl}
                      backdropUrl={sim.backdropUrl}
                      rating={sim.rating}
                      year={sim.year}
                      type={type}
                      badge={badge}
                      variant="poster"
                      detailsUrl={detailsUrl}
                      onPlay={(detail) =>
                        router.push(
                          `/watch/${sim.id}?type=${
                            sim.type === "series" || sim.type === "anime" ? "tv" : "movie"
                          }`
                        )
                      }
                      onDetails={(detail) =>
                        router.push(
                          sim.type === "series" || sim.type === "anime"
                            ? `/tv/${sim.id}`
                            : `/media/${sim.id}`
                        )
                      }
                    />
                  );
                })}
              </ScrollRow>
            </div>
          </section>
        )}
      </div>

      {/* ─── Desktop Persistent Right Sidebar (PC Only) ─── */}
      {/* Case 1: Series / Anime (Episodes Drawer) */}
      {hasEpisodes ? (
        <aside className="hidden lg:block fixed top-[46px] sm:top-[56px] right-0 w-[26rem] xl:w-[28rem] h-[calc(100dvh-46px)] sm:h-[calc(100dvh-56px)] bg-[#1F1F1F]/98 backdrop-blur-2xl border-l border-white/5 overflow-y-auto p-4 z-30 space-y-3">
          {/* Season Selector Dropdown */}
          <div className="sticky top-0 bg-[#1F1F1F] backdrop-blur-md pb-3 pt-1 z-30 border-b border-white/5 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                <span className="h-3 w-1 rounded-full bg-brand-primary" />
                Épisodes ({episodes.length})
              </h3>
            </div>

            {availableSeasons.length > 1 && (
              <div className="relative">
                <select
                  value={currentSeason}
                  onChange={(e) => handleSeasonChange(parseInt(e.target.value))}
                  className="w-full appearance-none bg-zinc-800/90 text-white font-bold text-sm py-2.5 pl-3.5 pr-10 rounded-xl border border-white/10 hover:border-white/20 focus:outline-none focus:border-brand-primary transition-all cursor-pointer"
                >
                    {availableSeasons.map((s) => (
                      <option
                        key={s.seasonNumber}
                        value={s.seasonNumber}
                        disabled={isSeasonUnavailable(s.seasonNumber)}
                        className="bg-zinc-900 text-white"
                      >
                        {s.name || `Saison ${s.seasonNumber}`} ({s.episodeCount} épisodes){isSeasonUnavailable(s.seasonNumber) ? " — Non disponible" : ""}
                      </option>
                    ))}
                </select>
                <CaretDown className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-400 pointer-events-none" />
              </div>
            )}
          </div>

          {/* Desktop Episode Cards */}
          <div className="space-y-2.5 pb-8">
            {episodes.map((ep, idx) => (
              <EpisodeCard
                key={ep.id}
                ep={ep}
                active={idx === currentEpisodeIndex}
                onClick={() => playEpisode(idx)}
                onDownload={() => handleDownloadSingle(ep)}
                disponible={{ disponible: episodesBlocked }}
              />
            ))}
          </div>
        </aside>
      ) : !isTV && similar.length > 0 ? (
        /* Case 2: Movies (Similar Recommendations Drawer on PC) */
        <aside className="hidden lg:block fixed top-[46px] sm:top-[56px] right-0 w-[26rem] xl:w-[28rem] h-[calc(100dvh-46px)] sm:h-[calc(100dvh-56px)] bg-[#1F1F1F]/98 backdrop-blur-2xl border-l border-white/5 p-4 z-30 flex flex-col">
          <div className="sticky top-0 bg-[#1F1F1F] backdrop-blur-md pb-3 pt-1 z-30 border-b border-white/5 flex items-center justify-between shrink-0">
            <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
              <span className="h-3 w-1 rounded-full bg-brand-primary" />
              {_("media.youMightAlsoLike")} ({similar.length})
            </h3>
          </div>

          <div className="max-h-[calc(100vh-160px)] overflow-y-auto mt-3 space-y-1 pr-2 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
            {similar.map((sim) => (
              <div
                key={sim.id}
                onClick={() => router.push(`/watch/${sim.id}?type=movie`)}
                className="group flex items-start gap-3 p-2.5 rounded-xl cursor-pointer transition-all hover:bg-white/5"
              >
                <div className="flex-none w-20 sm:w-24 aspect-[2/3] rounded-lg overflow-hidden bg-zinc-800 relative">
                  <CardImage
                    src={sim.posterUrl || sim.backdropUrl}
                    alt={sim.title}
                    fill
                    className="object-cover"
                    sizes="120px"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <div className="w-7 h-7 rounded-full bg-brand-primary flex items-center justify-center shadow-lg">
                      <Snowflake className="w-3 h-3 text-white fill-white ml-0.5" />
                    </div>
                  </div>
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-center">
                  <h4 className="text-sm font-bold text-white line-clamp-2 leading-tight group-hover:text-white transition-colors">
                    {sim.title}
                  </h4>
                  <div className="flex items-center gap-2 text-[10px] text-zinc-400 mt-1">
                    {sim.year > 0 && <span>{sim.year}</span>}
                    {sim.rating > 0 && (
                      <>
                        <span className="text-zinc-600">•</span>
                        <div className="flex items-center gap-0.5 text-amber-400">
                          <Star className="w-3 h-3 fill-amber-400" />
                          <span>{sim.rating}</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </aside>
      ) : null}

      {/* Modals */}
      {notification && (
        <NotificationModal
          isOpen={!!notification}
          onClose={() => setNotification(null)}
          title={notification.title}
          message={notification.message}
        />
      )}

      {isTV && item && (
        <SeriesDownloadModal
          isOpen={showBatchDownloadModal}
          onClose={() => setShowBatchDownloadModal(false)}
          seriesTitle={item.title}
          tmdbId={item.id}
          episodes={episodes}
        />
      )}

      {item && (
        <DownloadModal
          isOpen={showSingleDownload}
          onClose={() => {
            setShowSingleDownload(false);
            setSelectedDownloadEpisode(null);
          }}
          title={item.title}
          id={id}
          type={isTV ? "series" : "movie"}
          season={isTV ? (selectedDownloadEpisode?.season || currentSeason) : undefined}
          episode={isTV ? (selectedDownloadEpisode?.number || currentEpisode?.number || 1) : undefined}
          initialLanguage={audioVersion}
        />
      )}

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
      />
    </div>
  );
}

function EpisodeCard({
  ep,
  active,
  onClick,
  onDownload,
  disponible,
}: {
  ep: Episode;
  active: boolean;
  onClick: () => void;
  onDownload?: () => void;
  disponible?: { disponible: boolean } | null;
}) {
  const isComingSoon = !ep.airDate || new Date(ep.airDate) > new Date();
  const isUnavailable = disponible?.disponible === false;
  return (
    <div
      onClick={isComingSoon ? undefined : onClick}
      className={`group flex items-start gap-2.5 sm:gap-3 p-2 sm:p-2.5 rounded-xl cursor-pointer transition-all border ${
        active
          ? "bg-zinc-800/80 border-brand-primary/40 shadow-lg"
          : isComingSoon
          ? "bg-zinc-900/50 text-zinc-400 opacity-50 border-zinc-800/30 cursor-not-allowed"
          : "bg-white/[0.02] hover:bg-white/[0.06] border-transparent"
      }`}
    >
      <div className="flex-none w-24 sm:w-28 md:w-32 aspect-video rounded-lg overflow-hidden bg-zinc-800 relative">
        <CardImage
          src={ep.thumbnail}
          alt={ep.title}
          fill
          className="object-cover transition-transform group-hover:scale-105"
          sizes="128px"
          fallbackText={`Épisode ${ep.number}`}
        />
        {active && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-10 pointer-events-none">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-brand-primary flex items-center justify-center shadow-lg">
              <Snowflake className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-white fill-white ml-0.5" />
            </div>
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0 flex flex-col justify-center">
        <div className="flex items-center justify-between gap-1">
          <h4
            className={`text-[11px] sm:text-sm font-bold line-clamp-1 leading-snug ${
              active ? "text-brand-primary" : isComingSoon ? "text-zinc-400 opacity-50" : "text-white group-hover:text-zinc-200"
            }`}
          >
            {isComingSoon
              ? `${ep.number}. ${ep.title} — Bientôt disponible`
              : `${ep.number}. ${ep.title}`}
          </h4>

          {onDownload && !isComingSoon && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDownload();
              }}
              aria-label={`Download ${ep.title}`}
              className="p-1 rounded-[5px] text-zinc-500 hover:text-white hover:bg-white/10 transition-colors flex-none"
            >
              <DownloadSimple className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
          )}
        </div>

        <span className={isComingSoon
          ? "text-[10px] sm:text-[11px] text-zinc-400 opacity-50 mt-0.5"
          : "text-[10px] sm:text-[11px] text-zinc-400 mt-0.5"
        }>
          {isComingSoon ? "—" : ep.duration}
        </span>

        {ep.synopsis && (
          <p className={isComingSoon
            ? "text-[10px] sm:text-[11px] text-zinc-500 line-clamp-2 leading-tight mt-0.5 opacity-50"
            : "text-[10px] sm:text-[11px] text-zinc-500 line-clamp-2 leading-tight mt-0.5"
          }>
            {ep.synopsis}
          </p>
        )}
      </div>
    </div>
  );
}

export default WatchContent;
