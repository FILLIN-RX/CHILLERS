import React from "react";

export default function PersonDetailSkeleton() {
  return (
    <div className="min-h-screen bg-[#1F1F1F] text-white select-none pb-24">
      <div className="w-full h-[55vh] bg-gradient-to-b from-zinc-800 to-[#09090B] animate-pulse" />
      <div className="w-full px-4 sm:px-8 md:px-12 lg:px-16 py-10 space-y-6">
        <div className="h-10 w-64 rounded-xl skeleton-loading" />
        <div className="h-4 w-96 max-w-full rounded-lg skeleton-loading" />
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="aspect-[2/3] rounded-2xl skeleton-loading" />
          ))}
        </div>
      </div>
    </div>
  );
}
