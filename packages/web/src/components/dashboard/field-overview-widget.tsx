'use client';

import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useMockData } from '@/lib/mock-data-context';
import Link from 'next/link';

interface Field {
  id: string;
  name: string;
  crop: string;
  area_ha: number;
  color: string;
  plan_status: 'gotowy' | 'w_przygotowaniu' | 'brak';
}

const defaultFields: Field[] = [
  { id: 'pole-polnocne', name: 'Pole Polnocne', crop: 'Pszenica ozima', area_ha: 42, color: 'bg-amber-400', plan_status: 'gotowy' },
  { id: 'pole-dolne', name: 'Pole Dolne', crop: 'Rzepak ozimy', area_ha: 35, color: 'bg-yellow-400', plan_status: 'w_przygotowaniu' },
  { id: 'pole-zachodnie', name: 'Pole Zachodnie', crop: 'Pszenica ozima', area_ha: 28, color: 'bg-amber-500', plan_status: 'gotowy' },
  { id: 'laka-gorna', name: 'Laka Gorna', crop: 'Trawa', area_ha: 22, color: 'bg-green-400', plan_status: 'brak' },
  { id: 'pole-lesne', name: 'Pole Lesne', crop: 'Jeczmien ozimy', area_ha: 30, color: 'bg-lime-400', plan_status: 'gotowy' },
  { id: 'pole-wschodnie', name: 'Pole Wschodnie', crop: 'Kukurydza', area_ha: 23, color: 'bg-emerald-400', plan_status: 'w_przygotowaniu' },
];

const statusBadge: Record<string, { label: string; variant: 'success' | 'warning' | 'error' | 'info' | 'neutral' }> = {
  gotowy: { label: 'Plan gotowy', variant: 'success' },
  w_przygotowaniu: { label: 'W przygotowaniu', variant: 'warning' },
  brak: { label: 'Brak planu', variant: 'neutral' },
};

export function FieldOverviewWidget() {
  useMockData();

  const items: Field[] = defaultFields;
  const totalHa = items.reduce((sum, f) => sum + f.area_ha, 0);

  return (
    <Card className="animate-fade-in-up p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display text-base font-bold text-soil-900">Pola</h3>
        <span className="font-mono text-sm text-soil-500">{totalHa.toFixed(2)} ha</span>
      </div>

      <div className="space-y-2">
        {items.map((field) => {
          const status = statusBadge[field.plan_status] ?? statusBadge.brak;
          return (
            <Link
              key={field.id}
              href={`/fields/${field.id}`}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-soil-50 transition-colors group"
            >
              {/* Color swatch */}
              <span className={`h-8 w-2 rounded-full shrink-0 ${field.color}`} />

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-display text-sm font-semibold text-soil-900 truncate">
                    {field.name}
                  </span>
                  <Badge variant={status.variant}>{status.label}</Badge>
                </div>
                <p className="font-body text-xs text-soil-500">
                  {field.crop} &middot; {field.area_ha.toFixed(2)} ha
                </p>
              </div>

              <svg
                className="h-4 w-4 text-soil-300 group-hover:text-soil-500 transition-colors shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </Link>
          );
        })}
      </div>
    </Card>
  );
}
