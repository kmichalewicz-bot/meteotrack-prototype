'use client';

import { Card } from '@/components/ui/card';
import { useMockData } from '@/lib/mock-data-context';
import Link from 'next/link';

interface Alert {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  type: string;
  emoji: string;
  title: string;
  description: string;
  action_href: string;
}

const defaultAlerts: Alert[] = [
  {
    id: '1',
    severity: 'critical',
    type: 'frost',
    emoji: '❄️',
    title: 'Przymrozki nocne -5°C',
    description: 'Zabezpiecz plantacje rzepaku. Prognoza na najblizsze 3 noce.',
    action_href: '/weather',
  },
  {
    id: '2',
    severity: 'warning',
    type: 'soil',
    emoji: '⚠️',
    title: 'Niskie pH na Pole Dolne',
    description: 'pH 5.2 — ponizej optymalnego. Zalecane wapnowanie przed siewem.',
    action_href: '/fields/pole-dolne',
  },
  {
    id: '3',
    severity: 'info',
    type: 'deadline',
    emoji: '📅',
    title: 'Termin ekoschema ARiMR',
    description: 'Pozostalo 40 dni na zlozenie wniosku. Sprawdz wymagania.',
    action_href: '/plans',
  },
];

const severityColors: Record<string, string> = {
  critical: 'bg-red-500',
  warning: 'bg-amber-400',
  info: 'bg-blue-400',
};

export function AlertWidget() {
  useMockData();

  const items: Alert[] = defaultAlerts;
  const count = items.length;

  return (
    <Card className="animate-fade-in-up p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display text-base font-bold text-soil-900">Alerty</h3>
        <span className="inline-flex items-center justify-center rounded-full bg-red-100 text-red-700 text-xs font-mono font-bold h-6 w-6">
          {count}
        </span>
      </div>

      <div className="space-y-3">
        {items.slice(0, 3).map((alert) => (
          <div key={alert.id} className="flex gap-3 group">
            {/* Severity bar */}
            <div className={`w-1 rounded-full shrink-0 ${severityColors[alert.severity] ?? 'bg-soil-300'}`} />

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-sm">{alert.emoji}</span>
                <span className="font-display text-sm font-semibold text-soil-900 truncate">
                  {alert.title}
                </span>
              </div>
              <p className="font-body text-xs text-soil-500 line-clamp-2 mb-1">
                {alert.description}
              </p>
              <Link
                href={alert.action_href}
                className="text-xs font-body text-field-600 hover:text-field-700 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                Szczegoly &rarr;
              </Link>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
