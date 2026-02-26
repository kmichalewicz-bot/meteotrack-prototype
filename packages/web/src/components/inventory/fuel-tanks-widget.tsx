'use client';

import { Card } from '@/components/ui/card';
import type { FuelTank } from '@/lib/mock-data/types';

function getLevelColor(pct: number, threshold: number): string {
  if (pct <= threshold) return 'bg-red-500';
  if (pct <= threshold + 15) return 'bg-harvest-500';
  return 'bg-field-600';
}

function getStatusLabel(pct: number, threshold: number): { text: string; className: string } {
  if (pct <= threshold) return { text: 'Niski!', className: 'text-red-600' };
  if (pct <= threshold + 15) return { text: 'Uwaga', className: 'text-harvest-600' };
  return { text: 'OK', className: 'text-field-700' };
}

const fuelTypeLabels: Record<string, string> = {
  diesel: 'ON',
  adblue: 'AdBlue',
  gasoline: 'Benzyna',
  lpg: 'LPG',
};

interface FuelTanksWidgetProps {
  tanks: FuelTank[];
}

export function FuelTanksWidget({ tanks }: FuelTanksWidgetProps) {
  return (
    <Card className="animate-fade-in-up p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display text-base font-bold text-soil-900">Zbiorniki paliwa</h3>
        <button className="text-xs font-body text-field-700 hover:text-field-800 transition-colors">
          Tankowanie
        </button>
      </div>
      <div className="space-y-4">
        {tanks.map((tank) => {
          const color = getLevelColor(tank.current_level_pct, tank.low_level_threshold_pct);
          const status = getStatusLabel(tank.current_level_pct, tank.low_level_threshold_pct);
          return (
            <div key={tank.id} className="rounded-lg border border-soil-100 p-3">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <span className="font-display text-sm font-semibold text-soil-900">{tank.name}</span>
                  <span className="font-body text-xs text-soil-400 ml-2">{fuelTypeLabels[tank.fuel_type]}</span>
                </div>
                <span className={`font-body text-xs font-medium ${status.className}`}>{status.text}</span>
              </div>

              {/* Tank level bar */}
              <div className="w-full rounded-full bg-soil-100 h-3 mb-2">
                <div
                  className={`${color} rounded-full h-3 transition-all duration-500`}
                  style={{ width: `${tank.current_level_pct}%` }}
                />
              </div>

              <div className="flex items-center justify-between">
                <span className="font-mono text-sm font-semibold text-soil-900 tabular-nums">
                  {tank.current_level_liters.toLocaleString('pl-PL')} l
                </span>
                <span className="font-body text-xs text-soil-400">
                  / {tank.capacity_liters.toLocaleString('pl-PL')} l
                  <span className="ml-2 font-mono">{tank.current_level_pct}%</span>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
