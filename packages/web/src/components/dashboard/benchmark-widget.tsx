'use client';

import { Card } from '@/components/ui/card';
import { useMockData } from '@/lib/mock-data-context';

interface BenchmarkItem {
  label: string;
  percentile: number;
  regional_avg: number;
  value: number;
  unit: string;
}

const defaultBenchmarks: BenchmarkItem[] = [
  { label: 'Plon pszenicy', percentile: 82, regional_avg: 65, value: 7.2, unit: 't/ha' },
  { label: 'Koszt nawozenia', percentile: 76, regional_avg: 55, value: 1140, unit: 'PLN/ha' },
  { label: 'Efektywnosc N', percentile: 78, regional_avg: 60, value: 42, unit: 'kg/dt' },
];

export function BenchmarkWidget() {
  useMockData();

  const items: BenchmarkItem[] = defaultBenchmarks;

  return (
    <Card className="animate-fade-in-up p-6">
      <h3 className="font-display text-base font-bold text-soil-900 mb-4">Porownanie regionalne</h3>

      <div className="space-y-5">
        {items.map((item) => (
          <div key={item.label}>
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-body text-sm text-soil-600">{item.label}</span>
              <span className="font-mono text-sm font-semibold text-soil-900">
                Top {100 - item.percentile}%
              </span>
            </div>

            {/* Bar */}
            <div className="relative h-3 rounded-full bg-soil-100 overflow-hidden">
              {/* User value */}
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-field-400 transition-all duration-500"
                style={{ width: `${item.percentile}%` }}
              />
              {/* Regional avg marker */}
              <div
                className="absolute top-0 h-full w-0.5 bg-soil-400"
                style={{ left: `${item.regional_avg}%` }}
                title={`Srednia regionalna: ${item.regional_avg}%`}
              />
            </div>

            <div className="flex items-center justify-between mt-1">
              <span className="font-mono text-xs text-soil-400">
                {item.value} {item.unit}
              </span>
              <span className="font-body text-xs text-soil-400">
                Srednia regionalna
              </span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
