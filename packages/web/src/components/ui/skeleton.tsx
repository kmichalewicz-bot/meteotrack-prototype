'use client';

interface SkeletonProps { width?: string; height?: string; rounded?: boolean; className?: string; }

export function Skeleton({ width = '100%', height = '20px', rounded = false, className = '' }: SkeletonProps) {
  return (
    <div className={`animate-pulse bg-gradient-to-r from-soil-100 via-soil-200 to-soil-100 bg-[length:200%_100%] ${rounded ? 'rounded-full' : 'rounded-card'} ${className}`} style={{ width, height }} />
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-white rounded-card shadow-card p-5 space-y-3">
      <Skeleton height="14px" width="40%" />
      <Skeleton height="28px" width="60%" />
      <Skeleton height="12px" width="80%" />
    </div>
  );
}
