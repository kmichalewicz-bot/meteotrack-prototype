'use client';

import { Card } from '@/components/ui/card';
import { ProgressBar } from '@/components/ui/progress-bar';
import { useMockData } from '@/lib/mock-data-context';

export function ComplianceWidget() {
  useMockData();

  const nitrogen = { used: 122, limit: 170, unit: 'kg N/ha' };
  const ekoschema = { completed: 3, total: 5 };
  const deadline = { label: 'Wniosek ekoschema ARiMR', days: 40 };

  const nitrogenPercent = Math.round((nitrogen.used / nitrogen.limit) * 100);

  return (
    <Card className="animate-fade-in-up p-6">
      <h3 className="font-display text-base font-bold text-soil-900 mb-4">Zgodnosc</h3>

      {/* Nitrogen balance */}
      <div className="mb-5">
        <div className="flex items-center justify-between mb-2">
          <span className="font-body text-sm text-soil-600">Bilans azotu</span>
          <span className="font-mono text-sm font-semibold text-soil-900">
            {nitrogen.used}/{nitrogen.limit} {nitrogen.unit}
          </span>
        </div>
        <ProgressBar
          value={nitrogenPercent}
          color={nitrogenPercent > 90 ? 'red' : nitrogenPercent > 70 ? 'harvest' : 'field'}
        />
      </div>

      {/* Ekoschema status */}
      <div className="mb-5">
        <div className="flex items-center justify-between mb-2">
          <span className="font-body text-sm text-soil-600">Ekoschema</span>
          <span className="font-mono text-sm font-semibold text-soil-900">
            {ekoschema.completed}/{ekoschema.total}
          </span>
        </div>
        <div className="flex gap-2">
          {Array.from({ length: ekoschema.total }).map((_, i) => (
            <span
              key={i}
              className={`h-3 w-3 rounded-full ${
                i < ekoschema.completed ? 'bg-field-500' : 'bg-soil-200'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Next deadline */}
      <div className="rounded-lg bg-amber-50 border border-amber-100 px-4 py-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-body text-xs text-amber-700 mb-0.5">Najblizszy termin</p>
            <p className="font-display text-sm font-semibold text-amber-900">{deadline.label}</p>
          </div>
          <div className="text-right">
            <p className="font-mono text-lg font-bold text-amber-700">{deadline.days}</p>
            <p className="font-body text-xs text-amber-600">dni</p>
          </div>
        </div>
      </div>
    </Card>
  );
}
