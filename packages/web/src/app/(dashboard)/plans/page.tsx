'use client';

import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useMockData } from '@/lib/mock-data-context';

interface Product {
  name: string;
  dose_kg_ha: number;
  cost_pln_ha: number;
}

interface Plan {
  id: string;
  field_name: string;
  field_id: string;
  status: 'active' | 'draft' | 'completed';
  strategy: string;
  products: Product[];
  total_cost_pln: number;
  cost_per_ha: number;
  estimated_roi_pct: number;
  application_window: string;
}

const defaultPlans: Plan[] = [
  {
    id: 'plan-1',
    field_name: 'Pole Polnocne',
    field_id: 'pole-polnocne',
    status: 'active',
    strategy: 'Precyzyjne nawozenie NPK',
    products: [
      { name: 'Polifoska 6-20-30', dose_kg_ha: 300, cost_pln_ha: 540 },
      { name: 'Saletrzak 27%', dose_kg_ha: 400, cost_pln_ha: 480 },
      { name: 'Siarczan magnezu', dose_kg_ha: 150, cost_pln_ha: 220 },
    ],
    total_cost_pln: 52080,
    cost_per_ha: 1240,
    estimated_roi_pct: 18,
    application_window: 'Marzec - Kwiecien 2026',
  },
  {
    id: 'plan-2',
    field_name: 'Pole Zachodnie',
    field_id: 'pole-zachodnie',
    status: 'active',
    strategy: 'Dolistne dokarmianie mikroelementami',
    products: [
      { name: 'Polifoska 5-15-30', dose_kg_ha: 250, cost_pln_ha: 425 },
      { name: 'Mocznik 46%', dose_kg_ha: 200, cost_pln_ha: 280 },
      { name: 'YaraVita Gramitrel', dose_kg_ha: 3, cost_pln_ha: 155 },
    ],
    total_cost_pln: 24080,
    cost_per_ha: 860,
    estimated_roi_pct: 12,
    application_window: 'Marzec - Maj 2026',
  },
  {
    id: 'plan-3',
    field_name: 'Pole Dolne',
    field_id: 'pole-dolne',
    status: 'draft',
    strategy: 'Wapnowanie + nawozenie startowe',
    products: [
      { name: 'Wapno magnezowe CaMg', dose_kg_ha: 2000, cost_pln_ha: 600 },
      { name: 'Polifoska 8-24-24', dose_kg_ha: 350, cost_pln_ha: 630 },
      { name: 'RSM 32%', dose_kg_ha: 250, cost_pln_ha: 350 },
    ],
    total_cost_pln: 55300,
    cost_per_ha: 1580,
    estimated_roi_pct: 22,
    application_window: 'Luty - Marzec 2026',
  },
];

const statusConfig: Record<string, { label: string; variant: 'success' | 'warning' | 'neutral' }> = {
  active: { label: 'Aktywny', variant: 'success' },
  draft: { label: 'Szkic', variant: 'warning' },
  completed: { label: 'Wykonany', variant: 'neutral' },
};

export default function PlansPage() {
  useMockData(); // ensure context is available

  const items: Plan[] = defaultPlans;
  const totalCost = items.reduce((sum, p) => sum + p.total_cost_pln, 0);

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-soil-900">Plany nawozenia</h1>
          <p className="font-body text-sm text-soil-500 mt-1">
            {items.length} planow &middot; Calkowity koszt:{' '}
            <span className="font-mono font-semibold">{totalCost.toLocaleString('pl-PL')} PLN</span>
          </p>
        </div>
        <button className="inline-flex items-center gap-2 rounded-lg bg-field-600 px-4 py-2.5 text-sm font-display font-semibold text-white hover:bg-field-700 transition-colors">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Nowy plan
        </button>
      </div>

      {/* Module links */}
      <div className="space-y-3">
        {/* Inteligentny Plan Nawożenia */}
        <Link href="/plans/smart" className="block">
          <Card className="p-4 border-field-200 hover:border-field-400 hover:shadow-md transition-all group">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                  <svg className="w-5 h-5 text-green-700" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 0 0 6 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0 1 18 16.5h-2.25m-7.5 0h7.5m-7.5 0-1 3m8.5-3 1 3m0 0 .5 1.5m-.5-1.5h-9.5m0 0-.5 1.5m.75-9 3-3 2.148 2.148A12.061 12.061 0 0 1 16.5 7.605" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-display font-semibold text-soil-900 group-hover:text-green-700 transition-colors">
                    Inteligentny Plan Nawozenia
                  </h3>
                  <p className="font-body text-sm text-soil-500">
                    NPK + Mg + S + CaO &middot; Auto-load stref &middot; Koszty i oplacalnosc
                  </p>
                </div>
              </div>
              <svg className="w-5 h-5 text-soil-400 group-hover:text-green-600 transition-colors" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </div>
          </Card>
        </Link>

        {/* Szkoła Poznańska link */}
        <Link href="/plans/poznan" className="block">
          <Card className="p-4 border-field-200 hover:border-field-400 hover:shadow-md transition-all group">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-field-100 flex items-center justify-center">
                  <svg className="w-5 h-5 text-field-700" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 0 1-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 0 1 4.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0 1 12 15a9.065 9.065 0 0 0-6.23.693L5 14.5m14.8.8 1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0 1 12 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-display font-semibold text-soil-900 group-hover:text-field-700 transition-colors">
                    Plany nawozenia — Szkola Poznanska
                  </h3>
                  <p className="font-body text-sm text-soil-500">
                    Kalkulator nawozowy wg metody Egner-Riehm / Mehlich M3
                  </p>
                </div>
              </div>
              <svg className="w-5 h-5 text-soil-400 group-hover:text-field-600 transition-colors" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </div>
          </Card>
        </Link>
      </div>

      {/* Plans list */}
      <div className="space-y-4">
        {items.map((plan, index) => {
          const status = statusConfig[plan.status] ?? statusConfig.draft;
          return (
            <Card
              key={plan.id}
              className="animate-fade-in-up p-6"
              style={{ animationDelay: `${index * 80}ms` } as React.CSSProperties}
            >
              {/* Plan header */}
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-lg font-bold text-soil-900">{plan.field_name}</h3>
                    <Badge variant={status.variant}>{status.label}</Badge>
                  </div>
                  <p className="font-body text-sm text-soil-500 mt-0.5">{plan.strategy}</p>
                </div>
                <div className="text-right">
                  <p className="font-body text-xs text-soil-400">Okno aplikacji</p>
                  <p className="font-body text-sm font-medium text-soil-700">{plan.application_window}</p>
                </div>
              </div>

              {/* Products table */}
              <div className="rounded-lg border border-soil-100 overflow-hidden mb-4">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-soil-50">
                      <th className="text-left px-4 py-2 font-body font-medium text-soil-500">Produkt</th>
                      <th className="text-right px-4 py-2 font-body font-medium text-soil-500">Dawka</th>
                      <th className="text-right px-4 py-2 font-body font-medium text-soil-500">Koszt/ha</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plan.products.map((product) => (
                      <tr key={product.name} className="border-t border-soil-50">
                        <td className="px-4 py-2.5 font-body text-soil-700">{product.name}</td>
                        <td className="px-4 py-2.5 text-right font-mono text-soil-600">
                          {product.dose_kg_ha} kg/ha
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-medium text-soil-800">
                          {product.cost_pln_ha} PLN
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Summary row */}
              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-6">
                  <div>
                    <p className="font-body text-xs text-soil-400">Koszt/ha</p>
                    <p className="font-mono text-sm font-bold text-soil-900">{plan.cost_per_ha} PLN</p>
                  </div>
                  <div>
                    <p className="font-body text-xs text-soil-400">Calkowity koszt</p>
                    <p className="font-mono text-sm font-bold text-soil-900">
                      {plan.total_cost_pln.toLocaleString('pl-PL')} PLN
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-body text-xs text-soil-400">Szacowany ROI</p>
                  <p className="font-mono text-lg font-bold text-field-600">+{plan.estimated_roi_pct}%</p>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
