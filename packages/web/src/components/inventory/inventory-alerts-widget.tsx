'use client';

import { Card } from '@/components/ui/card';
import type { InventoryAlert } from '@/lib/mock-data/types';

const severityStyles: Record<string, { dot: string; bg: string }> = {
  critical: { dot: 'bg-red-500', bg: 'hover:bg-red-50' },
  warning: { dot: 'bg-harvest-500', bg: 'hover:bg-harvest-50' },
  info: { dot: 'bg-blue-400', bg: 'hover:bg-blue-50' },
};

const typeIcons: Record<string, string> = {
  fuel_low: '\u26FD',
  low_stock: '\u26A0\uFE0F',
  expiring: '\u23F0',
  withdrawn: '\uD83D\uDEAB',
  anomaly: '\uD83D\uDD0D',
};

interface InventoryAlertsWidgetProps {
  alerts: InventoryAlert[];
}

export function InventoryAlertsWidget({ alerts }: InventoryAlertsWidgetProps) {
  return (
    <Card className="animate-fade-in-up">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display text-base font-bold text-soil-900">Alerty magazynowe</h3>
        <span className="font-mono text-xs text-soil-400">{alerts.length}</span>
      </div>
      <div className="space-y-1">
        {alerts.map((alert) => {
          const style = severityStyles[alert.severity] ?? severityStyles.info;
          return (
            <div
              key={alert.id}
              className={`flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors ${style.bg}`}
            >
              <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${style.dot}`} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm" aria-hidden="true">{typeIcons[alert.type] ?? ''}</span>
                  <span className="font-body text-sm font-medium text-soil-900 truncate">{alert.title}</span>
                </div>
                <p className="font-body text-xs text-soil-500 mt-0.5">{alert.description}</p>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
