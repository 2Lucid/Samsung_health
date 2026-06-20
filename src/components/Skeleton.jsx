import React from 'react';

// Skeleton shimmer pendant le parsing.
export function Skeleton({ className = '' }) {
  return (
    <div className={`relative overflow-hidden rounded-xl bg-white/[0.04] ${className}`}>
      <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/[0.06] to-transparent" />
    </div>
  );
}

export function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="glass p-5">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="mt-4 h-10 w-32" />
          <Skeleton className="mt-3 h-3 w-24" />
        </div>
      ))}
      <div className="glass p-5 sm:col-span-2 lg:col-span-4">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="mt-4 h-40 w-full" />
      </div>
    </div>
  );
}
