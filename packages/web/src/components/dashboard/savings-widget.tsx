'use client';

import { Card } from '@/components/ui/card';
import { useMockData } from '@/lib/mock-data-context';

export function SavingsWidget() {
  useMockData();

  const total = '68 400';
  const perHa = '380';
  const trend = '+12%';
  const season = '2025/2026';

  return (
    <Card className="animate-fade-in-up bg-gradient-to-br from-white to-field-50 p-6">
      <h3 className="font-display text-base font-bold text-soil-900 mb-4">Oszczednosci</h3>

      <div className="mb-1">
        <span className="font-mono text-3xl font-bold text-soil-900">{total}</span>
        <span className="font-mono text-lg font-bold text-soil-900 ml-1">PLN</span>
      </div>

      <p className="font-body text-sm text-soil-500 mb-4">
        Zaoszczedzone w sezonie {season}
      </p>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-sm font-semibold text-soil-700">{perHa} PLN/ha</span>
        </div>

        <div className="flex items-center gap-1">
          <svg
            className="h-4 w-4 text-field-600"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 19.5l15-15m0 0H8.25m11.25 0v11.25" />
          </svg>
          <span className="font-mono text-sm font-semibold text-field-600">{trend}</span>
          <span className="font-body text-xs text-soil-500 ml-1">vs ubiegly sezon</span>
        </div>
      </div>
    </Card>
  );
}
