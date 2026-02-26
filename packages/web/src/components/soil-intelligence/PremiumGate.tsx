'use client';

import { type ReactNode } from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';

interface PremiumGateProps {
  children: ReactNode;
  tier: 'free' | 'basic' | 'professional';
  requiredTier: 'basic' | 'professional';
  featureLabel?: string;
}

const TIER_RANK: Record<string, number> = {
  free: 0,
  basic: 1,
  professional: 2,
};

const TIER_LABELS: Record<string, string> = {
  basic: 'Podstawowym',
  professional: 'Profesjonalnym',
};

export function PremiumGate({ children, tier, requiredTier, featureLabel }: PremiumGateProps) {
  const hasAccess = TIER_RANK[tier] >= TIER_RANK[requiredTier];

  if (hasAccess) {
    return <>{children}</>;
  }

  return (
    <div className="relative rounded-card overflow-hidden animate-fade-in-up">
      {/* Blurred content -- "Peek Behind the Curtain" */}
      <div aria-hidden="true" className="pointer-events-none select-none blur-sm">
        {children}
      </div>

      {/* Gate overlay */}
      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/70 backdrop-blur-[2px] rounded-card">
        <div className="flex flex-col items-center gap-3 max-w-xs text-center px-4">
          {/* Lock icon */}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-10 w-10 text-soil-400"
          >
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>

          {featureLabel && (
            <Badge variant="neutral" size="md">{featureLabel}</Badge>
          )}

          <p className="font-display text-lg text-soil-800 leading-snug">
            Odblokuj w planie {TIER_LABELS[requiredTier]}
          </p>

          <Link
            href="/plan-selection"
            className="mt-1 inline-flex items-center justify-center px-5 py-2.5 bg-field-600 hover:bg-field-700 text-white font-body font-medium text-sm rounded-button transition-colors duration-150"
          >
            Przejdz do planow
          </Link>

          <p className="font-body text-xs text-soil-500">
            Lub wyprobuj przez 14 dni za darmo
          </p>
        </div>
      </div>
    </div>
  );
}
