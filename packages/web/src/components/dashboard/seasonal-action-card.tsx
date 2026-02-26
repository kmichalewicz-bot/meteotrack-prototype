'use client';

import { Card } from '@/components/ui/card';
import { useMockData } from '@/lib/mock-data-context';

export function SeasonalActionCard() {
  useMockData();

  return (
    <Card className="animate-fade-in-up overflow-hidden">
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-soil-200">
        {/* Teraz - Luty */}
        <div className="p-6">
          <div className="flex items-center gap-2 mb-3">
            <span className="inline-flex items-center rounded-full bg-field-100 px-3 py-1 text-xs font-display font-semibold text-field-800">
              Teraz
            </span>
            <span className="text-sm font-body text-soil-500">Luty 2026</span>
          </div>
          <h3 className="font-display text-lg font-bold text-soil-900 mb-2">
            Planowanie nawozenia wiosennego
          </h3>
          <p className="font-body text-sm text-soil-600 mb-4">
            Przygotuj plany nawozenia na podstawie wynikow badan gleby i zaplanuj zakupy nawozow.
          </p>
          <ul className="space-y-2">
            {[
              'Sprawdz wyniki badan gleby',
              'Przygotuj plany nawozenia',
              'Zamow nawozy w przedsprzedazy',
            ].map((task: string, i: number) => (
              <li key={i} className="flex items-center gap-2 text-sm font-body text-soil-700">
                <span className="h-1.5 w-1.5 rounded-full bg-field-500 shrink-0" />
                {task}
              </li>
            ))}
          </ul>
        </div>

        {/* Nastepne - Marzec */}
        <div className="p-6 bg-soil-50/50">
          <div className="flex items-center gap-2 mb-3">
            <span className="inline-flex items-center rounded-full bg-harvest-100 px-3 py-1 text-xs font-display font-semibold text-harvest-800">
              Nastepne
            </span>
            <span className="text-sm font-body text-soil-500">Marzec 2026</span>
          </div>
          <h3 className="font-display text-lg font-bold text-soil-900 mb-2">
            Pierwsze aplikacje nawozow
          </h3>
          <p className="font-body text-sm text-soil-600 mb-4">
            Rozpocznij aplikacje nawozow azotowych na zboza ozime po ruszeniu wegetacji.
          </p>
          <ul className="space-y-2">
            {[
              'Pierwsza dawka azotu na pszenice ozima',
              'Wapnowanie pol o niskim pH',
              'Kontrola plantacji rzepaku',
            ].map((task: string, i: number) => (
              <li key={i} className="flex items-center gap-2 text-sm font-body text-soil-700">
                <span className="h-1.5 w-1.5 rounded-full bg-harvest-500 shrink-0" />
                {task}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}
