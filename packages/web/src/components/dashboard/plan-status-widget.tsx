'use client';

import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useMockData } from '@/lib/mock-data-context';
import Link from 'next/link';

interface Plan {
  id: string;
  field_name: string;
  status: 'aktywny' | 'szkic' | 'zakoncony';
  strategy: string;
  cost_per_ha: number;
  roi: string;
}

const defaultPlans: Plan[] = [
  {
    id: 'plan-1',
    field_name: 'Pole Polnocne',
    status: 'aktywny',
    strategy: 'Precyzyjne nawozenie NPK',
    cost_per_ha: 1240,
    roi: '+18%',
  },
  {
    id: 'plan-2',
    field_name: 'Pole Zachodnie',
    status: 'aktywny',
    strategy: 'Dolistne dokarmianie mikroelementami',
    cost_per_ha: 860,
    roi: '+12%',
  },
  {
    id: 'plan-3',
    field_name: 'Pole Dolne',
    status: 'szkic',
    strategy: 'Wapnowanie + nawozenie startowe',
    cost_per_ha: 1580,
    roi: '+22%',
  },
];

const statusConfig: Record<string, { label: string; variant: 'success' | 'warning' | 'error' | 'info' | 'neutral' }> = {
  aktywny: { label: 'Aktywny', variant: 'success' },
  szkic: { label: 'Szkic', variant: 'warning' },
  zakoncony: { label: 'Zakoncony', variant: 'neutral' },
};

export function PlanStatusWidget() {
  useMockData(); // ensure context is available

  const items: Plan[] = defaultPlans;

  return (
    <Card className="animate-fade-in-up p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display text-base font-bold text-soil-900">Plany nawozenia</h3>
        <Link href="/plans" className="text-xs font-body text-field-600 hover:text-field-700">
          Wszystkie &rarr;
        </Link>
      </div>

      <div className="space-y-3">
        {items.slice(0, 3).map((plan) => {
          const status = statusConfig[plan.status] ?? statusConfig.szkic;
          return (
            <div key={plan.id} className="rounded-lg border border-soil-100 p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="font-display text-sm font-semibold text-soil-900">
                  {plan.field_name}
                </span>
                <Badge variant={status.variant}>{status.label}</Badge>
              </div>
              <p className="font-body text-xs text-soil-500 mb-2">{plan.strategy}</p>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-soil-600">
                  {plan.cost_per_ha} PLN/ha
                </span>
                <span className="font-mono text-xs font-semibold text-field-600">
                  ROI {plan.roi}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
