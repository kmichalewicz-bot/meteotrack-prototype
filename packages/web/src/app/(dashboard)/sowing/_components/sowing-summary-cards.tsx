'use client';

import { Card } from '@/components/ui/card';

interface SowingSummaryCardsProps {
  total: number;
  withEntry: number;
  withoutEntry: number;
  groupCount: number;
  totalAreaHa: number;
  areaWithPlanHa: number;
}

export function SowingSummaryCards({
  total,
  withEntry,
  withoutEntry,
  groupCount,
  totalAreaHa,
  areaWithPlanHa,
}: SowingSummaryCardsProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      <Card padding="sm">
        <span className="text-xs text-soil-400 font-body">Pol ogolnie</span>
        <p className="text-2xl font-mono font-bold text-soil-900 mt-1">{total}</p>
      </Card>
      <Card padding="sm">
        <span className="text-xs text-soil-400 font-body">Z planem</span>
        <p className="text-2xl font-mono font-bold text-field-700 mt-1">{withEntry}</p>
      </Card>
      <Card padding="sm">
        <span className="text-xs text-soil-400 font-body">Bez planu</span>
        <p className="text-2xl font-mono font-bold text-harvest-600 mt-1">{withoutEntry}</p>
      </Card>
      <Card padding="sm">
        <span className="text-xs text-soil-400 font-body">Grup upraw</span>
        <p className="text-2xl font-mono font-bold text-soil-900 mt-1">{groupCount}</p>
      </Card>
      <Card padding="sm">
        <span className="text-xs text-soil-400 font-body">Laczny areal</span>
        <p className="text-2xl font-mono font-bold text-soil-900 mt-1">{totalAreaHa.toFixed(1)}</p>
        <span className="text-xs text-soil-400 font-body">ha</span>
      </Card>
      <Card padding="sm">
        <span className="text-xs text-soil-400 font-body">Areal z planem</span>
        <p className="text-2xl font-mono font-bold text-field-700 mt-1">{areaWithPlanHa.toFixed(1)}</p>
        <span className="text-xs text-soil-400 font-body">ha</span>
      </Card>
    </div>
  );
}
