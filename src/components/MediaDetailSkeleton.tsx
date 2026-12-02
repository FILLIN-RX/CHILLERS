import React from "react";

export default function MediaDetailSkeleton({
  backButton,
}: {
  backButton?: React.ReactNode;
}) {
  return (
    <div className="flex-1 flex flex-col bg-[#1F1F1F] text-white pb-20 select-none">
      {backButton}

      {/* 1. HERO SKELETON */}
      <div className="relative w-full min-h-[60vh] sm:h-[70vh] lg:h-[78vh] max-h-[750px] overflow-hidden bg-zinc-900 animate-pulse">
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/60 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 px-4 sm:px-8 md:px-12 lg:px-16 pb-8 sm:pb-12 flex flex-col md:flex-row md:items-end gap-6 sm:gap-8">
          <div className="relative w-[180px] sm:w-[210px] lg:w-[240px] aspect-[2/3] rounded-2xl bg-zinc-800 border border-white/10 shrink-0" />
          <div className="flex-1 space-y-4">
            <div className="flex gap-2">
              <div className="h-6 w-24 rounded-full bg-zinc-800" />
              <div className="h-6 w-16 rounded-full bg-zinc-800" />
              <div className="h-6 w-12 rounded-full bg-zinc-800" />
            </div>
            <div className="h-10 sm:h-12 w-3/4 rounded-xl bg-zinc-800" />
            <div className="h-4 w-1/3 rounded-lg bg-zinc-800" />
            <div className="flex gap-3 pt-2">
              <div className="h-11 w-36 rounded-full bg-zinc-800" />
              <div className="h-11 w-32 rounded-full bg-zinc-800" />
              <div className="h-11 w-11 rounded-full bg-zinc-800" />
            </div>
          </div>
        </div>
      </div>

      {/* 2. POST-HERO SKELETON (2 Colonnes) */}
      <div className="w-full px-4 sm:px-8 md:px-12 lg:px-16 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-6 sm:p-8 space-y-4 animate-pulse">
              <div className="h-6 w-32 bg-zinc-800 rounded-lg" />
              <div className="space-y-2">
                <div className="h-4 bg-zinc-800 rounded w-full" />
                <div className="h-4 bg-zinc-800 rounded w-5/6" />
                <div className="h-4 bg-zinc-800 rounded w-4/6" />
              </div>
            </div>

            <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-6 sm:p-8 space-y-4 animate-pulse">
              <div className="h-6 w-44 bg-zinc-800 rounded-lg" />
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-zinc-800 shrink-0" />
                    <div className="space-y-1.5 flex-1">
                      <div className="h-3.5 bg-zinc-800 rounded w-3/4" />
                      <div className="h-2.5 bg-zinc-800 rounded w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-6 sm:p-8 space-y-5 animate-pulse">
              <div className="h-6 w-40 bg-zinc-800 rounded-lg" />
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex justify-between py-2 border-b border-zinc-800/50">
                    <div className="h-4 w-20 bg-zinc-800 rounded" />
                    <div className="h-4 w-28 bg-zinc-800 rounded" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-14 space-y-6 animate-pulse">
          <div className="h-7 w-48 bg-zinc-800 rounded-lg" />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7 gap-4">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="aspect-[2/3] rounded-2xl bg-zinc-800 border border-zinc-800/80" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
