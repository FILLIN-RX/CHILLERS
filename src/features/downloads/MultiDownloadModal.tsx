"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { X, DownloadSimple, FilmSlate, Warning, Check, User } from "@phosphor-icons/react";
import { acquireModalScrollLock, releaseModalScrollLock } from "@/lib/modalScrollLock";
import { useDownloadsBatch } from "@/hooks/useDownloadsBatch";
import { isIOS } from "@/services/streamSaver";
import { useLanguage } from "@/i18n/LanguageContext";
import { downloadTaskId } from "@/lib/format";
import type { DownloadTask } from "@/types/download";
import type { Episode } from "@/types/media";
import DownloadProgressBar from "./DownloadProgressBar";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  seriesTitle: string;
  tmdbId: string;
  episodes: Episode[];
  language?: "fr" | "vostfr";
}

const epKey = (ep: Episode) => `S${ep.season ?? 1}E${ep.number}`;

export default function MultiDownloadModal({
  isOpen,
  onClose,
  seriesTitle,
  tmdbId,
  episodes,
  language = "fr",
}: Props) {
  const { translate: _ } = useLanguage();
  // Étape 1 = récupération de tous les liens, étape 2 = lancement des fichiers.
  const [started, setStarted] = useState(false);
  const ios = isIOS();

  const batch = useDownloadsBatch({
    tmdbId,
    seriesTitle,
    type: "series",
    episodes: episodes,
    language,
    gated: !started,
  });

  // Scroll lock + ESC.
  useEffect(() => {
    if (!isOpen) return;
    acquireModalScrollLock();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      releaseModalScrollLock();
      window.removeEventListener("keydown", handleKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const { totals, tasks } = batch;
  const taskByKey = new Map(
    tasks.map((t) => [
      downloadTaskId({ tmdbId: t.tmdbId, season: t.season, episodeNumber: t.episodeNumber }),
      t,
    ]),
  );

  const launchEpisode = (task: DownloadTask) => batch.launchReady(task.id);

  // Safari iOS impose un geste par fichier : la file d'attente est donc l'ordre
  // des épisodes restants, et le pied du modal pointe toujours le suivant.
  const iosQueue = episodes
    .map((ep) =>
      taskByKey.get(
        downloadTaskId({ tmdbId, season: ep.season, episodeNumber: ep.number })
      )
    )
    .filter((t): t is DownloadTask => !!t && t.status === "ready");
  const iosPending = iosQueue.filter((t) => !t.launchedAt);
  const nextTask = iosPending[0];
  const epLabelOf = (task: DownloadTask) =>
    `S${task.season ?? 1}E${String(task.episodeNumber ?? 1).padStart(2, "0")}`;

  const retryFailed = () => {
    tasks
      .filter((t) => t.status === "error")
      .forEach((t) => batch.retryOne(t.id));
  };

  const overallPercent =
    totals.total > 0
      ? Math.min(
          100,
          Math.round(
            (tasks.reduce((sum, t) => {
              if (t.status === "done") return sum + 1;
              if (t.status === "downloading" && t.totalBytes && t.totalBytes > 0) {
                return sum + Math.min(0.99, t.bytesDownloaded / t.totalBytes);
              }
              return sum;
            }, 0) /
              totals.total) *
              100,
          ),
        )
      : 0;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-lg mx-4 bg-[#141414] rounded-md sm:rounded-lg shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex-none px-5 pt-5 pb-4 border-b border-white/8">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-widest text-brand-primary mb-0.5">
                Téléchargement · {episodes.length} épisode{episodes.length > 1 ? "s" : ""}
              </p>
              <h2 className="text-lg font-black text-white truncate">{seriesTitle}</h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                {!started ? (
                  <span>
                    {totals.queued > 0 ? (
                      <>
                        Récupération des liens… {totals.ready + totals.failed}/{totals.total}
                      </>
                    ) : totals.ready > 0 ? (
                      <>
                        <span className="text-emerald-400">
                          {totals.ready} lien{totals.ready > 1 ? "s" : ""} prêt{totals.ready > 1 ? "s" : ""}
                        </span>
                        {totals.failed > 0 && (
                          <span className="text-rose-400"> · {totals.failed} indisponible{totals.failed > 1 ? "s" : ""}</span>
                        )}
                      </>
                    ) : (
                      <span className="text-rose-400">Aucun lien disponible pour cette version</span>
                    )}
                  </span>
                ) : ios ? (
                  <span>
                    {iosPending.length > 0 ? (
                      <>
                        <span className="text-brand-primary">
                          {iosQueue.length - iosPending.length}/{iosQueue.length} lancés
                        </span>{" "}
                        · Safari exige un geste par épisode
                      </>
                    ) : (
                      <span className="text-emerald-400">
                        {iosQueue.length} épisode{iosQueue.length > 1 ? "s" : ""} remis à Safari
                      </span>
                    )}
                  </span>
                ) : totals.running > 0 || totals.queued > 0 ? (
                  <span>
                    {totals.running > 0 && (
                      <span className="text-brand-primary">{totals.running} en cours</span>
                    )}
                    {totals.running > 0 && totals.queued > 0 && " · "}
                    {totals.queued > 0 && <span>{totals.queued} en attente</span>}
                  </span>
                ) : (
                  <span>
                    <span className="text-emerald-400">{totals.done} terminé{totals.done > 1 ? "s" : ""}</span>
                    {totals.failed > 0 && (
                      <span className="text-rose-400 ml-1.5">· {totals.failed} en erreur</span>
                    )}
                  </span>
                )}
              </p>
            </div>
            <button
              onClick={onClose}
              className="flex-none w-8 h-8 flex items-center justify-center rounded-full bg-white/8 hover:bg-white/15 transition-colors"
              aria-label="Fermer"
            >
              <X className="h-4 w-4 text-white" />
            </button>
          </div>

          {started && !ios && totals.total > 0 && (
            <div className="mt-3 space-y-1">
              <div className="flex items-center justify-between text-[10px] font-semibold text-zinc-400">
                <span>File d’attente ({totals.done}/{totals.total})</span>
                <span className="tabular-nums">{overallPercent}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-brand-primary transition-all duration-300"
                  style={{ width: `${overallPercent}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* List */}
        <div className="max-h-[55vh] overflow-y-auto overscroll-contain p-3 space-y-1.5">
          {episodes.map((ep) => {
            const id = downloadTaskId({
              tmdbId,
              season: ep.season,
              episodeNumber: ep.number,
            });
            const task = taskByKey.get(id);
            const status = task?.status ?? "queued";

            return (
              <div
                key={epKey(ep)}
                className={`rounded-xl border p-3 transition-all ${
                  status === "done"
                    ? "bg-emerald-500/8 border-emerald-500/25"
                    : status === "error"
                    ? "bg-red-500/5 border-red-500/15"
                    : "bg-white/3 border-white/6"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="flex-none w-16 aspect-video rounded-lg overflow-hidden bg-zinc-800/80 relative">
                    {ep.thumbnail ? (
                      <Image
                        src={ep.thumbnail}
                        alt={ep.title}
                        fill
                        className="object-cover"
                        sizes="64px"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <FilmSlate className="h-4 w-4 text-zinc-600" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="text-[10px] text-zinc-500 font-bold">
                        {epKey(ep)}
                      </span>
                      {status === "done" && (
                        <span className="text-[10px] text-emerald-400 font-bold">Terminé</span>
                      )}
                      {status === "downloading" && (
                        <span className="text-[10px] text-brand-primary font-bold">En cours</span>
                      )}
                      {status === "error" && (
                        <span className="text-[10px] text-red-400 font-bold">Indisponible</span>
                      )}
                      {status === "canceled" && (
                        <span className="text-[10px] text-zinc-500 font-bold">Annulé</span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-white truncate">
                      {ep.title}
                    </p>
                    <p className="text-[10px] text-zinc-500 mt-0.5">{ep.duration}</p>
                  </div>

                  <div className="flex-none flex items-center gap-1">
                    {(status === "queued" || status === "resolving") && (
                      <span className="flex items-center gap-1.5 text-xs text-zinc-400">
                        <svg
                          className="animate-spin h-3.5 w-3.5"
                          viewBox="0 0 24 24"
                          fill="none"
                        >
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                      </span>
                    )}
                    {status === "ready" &&
                      (started && ios && task ? (
                        <button
                          onClick={() => launchEpisode(task)}
                          className={`flex items-center gap-1.5 text-xs font-bold rounded-full px-3 py-1 transition-colors cursor-pointer ${
                            task.launchedAt
                              ? "text-emerald-400 bg-emerald-500/10 border border-emerald-500/25"
                              : "bg-white text-black hover:bg-zinc-200"
                          }`}
                        >
                          {task.launchedAt ? (
                            <>
                              <Check className="h-3 w-3" />Relancer
                            </>
                          ) : (
                            <>
                              <DownloadSimple className="h-3 w-3" />Télécharger
                            </>
                          )}
                        </button>
                      ) : (
                        <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 rounded-full px-3 py-1">
                          <Check className="h-3 w-3" />Prêt
                        </span>
                      ))}
                    {status === "done" && (
                      <div className="flex items-center gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 bg-emerald-500/15 rounded-full px-2.5 py-1">
                          <Check className="h-3 w-3" />Terminé
                        </span>
                        <button
                          onClick={() => batch.retryOne(id)}
                          className="text-[11px] font-bold text-zinc-400 hover:text-white underline cursor-pointer"
                        >
                          Re-télécharger
                        </button>
                      </div>
                    )}
                    {status === "canceled" && (
                      <button
                        onClick={() => batch.retryOne(id)}
                        className="flex items-center gap-1 text-xs font-bold text-zinc-300 bg-white/10 hover:bg-white/20 rounded-full px-3 py-1 transition-colors cursor-pointer"
                      >
                        <DownloadSimple className="h-3 w-3" />Relancer
                      </button>
                    )}
                    {status === "error" && (
                      <button
                        onClick={() => batch.retryOne(id)}
                        className="flex items-center gap-1.5 text-xs font-bold text-rose-400 bg-rose-500/10 rounded-full px-3 py-1 hover:bg-rose-500/15 cursor-pointer"
                      >
                        <Warning className="h-3 w-3" />Réessayer
                      </button>
                    )}
                    {(status === "downloading" || status === "queued" || status === "resolving") && (
                      <button
                        onClick={() => batch.cancelOne(id)}
                        className="text-[10px] text-zinc-400 hover:text-white underline cursor-pointer"
                      >
                        Stop
                      </button>
                    )}
                  </div>
                </div>

                {(status === "downloading" || (status === "done" && task)) && (
                  <div className="mt-2">
                    <DownloadProgressBar
                      bytesDownloaded={task?.bytesDownloaded ?? 0}
                      totalBytes={task?.totalBytes ?? null}
                      status={status}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex-none border-t border-white/8 px-5 py-4 flex items-center gap-2">
          {!started ? (
            <div className="flex-1 flex items-center gap-2">
              <button
                onClick={() => setStarted(true)}
                disabled={totals.ready === 0}
                className="flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-[5px] font-bold text-sm bg-white text-black hover:bg-zinc-200 transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-lg cursor-pointer"
              >
                <DownloadSimple className="h-4 w-4" />
                {totals.ready > 0
                  ? `Télécharger ${totals.ready} épisode${totals.ready > 1 ? "s" : ""}`
                  : totals.queued > 0
                  ? "Récupération des liens…"
                  : "Aucun lien disponible"}
              </button>
              {(totals.done > 0 || totals.canceled > 0) && (
                <button
                  onClick={batch.relaunchAll}
                  className="px-4 py-3 rounded-[5px] font-bold text-xs bg-white/10 text-white hover:bg-white/20 transition-all cursor-pointer"
                >
                  Tout relancer
                </button>
              )}
            </div>
          ) : ios ? (
            <>
              {nextTask ? (
                <>
                  <button
                    onClick={() => launchEpisode(nextTask)}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-[5px] font-bold text-sm bg-white text-black hover:bg-zinc-200 transition-all shadow-lg cursor-pointer"
                  >
                    <DownloadSimple className="h-4 w-4" />
                    Télécharger {epLabelOf(nextTask)}
                    <span className="text-black/45 font-semibold tabular-nums">
                      {iosQueue.length - iosPending.length + 1}/{iosQueue.length}
                    </span>
                  </button>
                  <button
                    onClick={onClose}
                    className="px-4 py-3 rounded-[5px] font-bold text-xs bg-white/10 text-white hover:bg-white/20 transition-all cursor-pointer"
                  >
                    Fermer
                  </button>
                </>
              ) : (
                <button
                  onClick={onClose}
                  className="flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-[5px] font-bold text-sm bg-white text-black hover:bg-zinc-200 transition-all shadow-lg cursor-pointer"
                >
                  <Check className="h-4 w-4" />
                  Fermer
                </button>
              )}
            </>
          ) : (
            <>
              {totals.running > 0 && (
                <button
                  onClick={batch.cancelAll}
                  className="flex-1 px-4 py-3 rounded-[5px] font-bold text-sm bg-zinc-800 text-white hover:bg-zinc-700 transition-all cursor-pointer"
                >
                  Tout arrêter
                </button>
              )}
              {totals.running === 0 && totals.queued === 0 && totals.failed > 0 && (
                <button
                  onClick={retryFailed}
                  className="flex-1 px-4 py-3 rounded-[5px] font-bold text-sm bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 transition-all cursor-pointer"
                >
                  Réessayer ({totals.failed})
                </button>
              )}
              {totals.running === 0 && (totals.done > 0 || totals.canceled > 0) && (
                <button
                  onClick={batch.relaunchAll}
                  className="flex-1 px-4 py-3 rounded-[5px] font-bold text-sm bg-white/10 text-white hover:bg-white/20 transition-all cursor-pointer"
                >
                  Tout re-télécharger
                </button>
              )}
              <button
                onClick={onClose}
                className="flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-[5px] font-bold text-sm bg-white text-black hover:bg-zinc-200 transition-all shadow-lg cursor-pointer"
              >
                <Check className="h-4 w-4" />
                {totals.done === totals.total && totals.total > 0
                  ? "Terminé"
                  : totals.running > 0
                  ? `Téléchargement (${totals.done}/${totals.total})`
                  : "Fermer"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
