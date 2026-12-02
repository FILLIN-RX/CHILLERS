import React from "react";

export default function TvDetailSkeleton() {
  return (
    <div className="min-h-screen bg-[#1F1F1F] text-white select-none pb-24">
      {/* 1. HERO SKELETON */}
      <div className="relative w-full h-[65vh] sm:h-[75vh] lg:h-[80vh] max-h-[800px] overflow-hidden bg-zinc-900 animate-pulse">
        <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/60 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 px-4 sm:px-8 md:px-12 lg:px-16 pb-10 sm:pb-16 flex flex-col md:flex-row md:items-end gap-6 sm:gap-8">
          <div className="w-[170px] sm:w-[210px] lg:w-[240px] aspect-[2/3] rounded-2xl bg-zinc-800 border border-white/10 shrink-0" />
          <div className="flex-1 space-y-4">
            <div className="flex gap-2">
              <div className="h-6 w-24 rounded-full bg-zinc-800" />
              <div className="h-6 w-16 rounded-full bg-zinc-800" />
            </div>
            <div className="h-10 sm:h-12 w-3/4 rounded-xl bg-zinc-800" />
            <div className="h-4 w-1/3 rounded-lg bg-zinc-800" />
            <div className="flex gap-3 pt-2">
              <div className="h-12 w-44 rounded-full bg-zinc-800" />
              <div className="h-12 w-32 rounded-full bg-zinc-800" />
            </div>
          </div>
        </div>
      </div>

      {/* 2. SEASONS GRID SKELETON */}
      <div className="w-full px-4 sm:px-8 md:px-12 lg:px-16 py-10 space-y-6">
        <div className="h-8 w-44 bg-zinc-800 rounded-lg animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 animate-pulse">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="aspect-[2/3] rounded-2xl bg-zinc-800/60" />
          ))}
        </div>
      </div>
    </div>
  );
}
