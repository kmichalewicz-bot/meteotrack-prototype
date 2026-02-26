'use client';

import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { StockMovement } from '@/lib/mock-data/types';

const directionConfig = {
  in: { label: 'Przyjecie', prefix: '+', color: 'text-field-700', badge: 'success' as const },
  out: { label: 'Wydanie', prefix: '-', color: 'text-red-600', badge: 'error' as const },
};

const sourceLabels: Record<string, string> = {
  manual: 'Reczne',
  activity: 'Zabieg',
  ksef: 'KSeF',
  ocr: 'OCR',
  excel: 'Excel',
};

function formatDate(iso: string): string {
  const d = new Date(iso);
  const day = d.getDate().toString().padStart(2, '0');
  const month = (d.getMonth() + 1).toString().padStart(2, '0');
  return `${day}.${month}`;
}

interface RecentMovementsWidgetProps {
  movements: StockMovement[];
  limit?: number;
}

export function RecentMovementsWidget({ movements, limit = 6 }: RecentMovementsWidgetProps) {
  const items = movements.slice(0, limit);

  return (
    <Card className="animate-fade-in-up p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display text-base font-bold text-soil-900">Ostatnie operacje</h3>
        <button className="text-xs font-body text-field-700 hover:text-field-800 transition-colors">
          Pokaz wszystkie
        </button>
      </div>
      <div className="space-y-1">
        {items.map((mv) => {
          const dir = directionConfig[mv.direction];
          return (
            <div key={mv.id} className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-soil-50 transition-colors">
              {/* Direction indicator */}
              <div className={`font-mono text-sm font-semibold tabular-nums w-6 text-center ${dir.color}`}>
                {dir.prefix === '+' ? (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="inline-block">
                    <path d="M8 3V13M3 8H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="inline-block">
                    <path d="M3 8H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-body text-sm font-medium text-soil-900 truncate">{mv.product_name}</span>
                  <Badge variant={mv.direction === 'in' ? 'success' : 'neutral'} size="sm">
                    {sourceLabels[mv.source_type] ?? mv.source_type}
                  </Badge>
                </div>
                <p className="font-body text-xs text-soil-500 mt-0.5">
                  {mv.field_name ?? mv.notes ?? ''}
                  {mv.invoice_number ? ` \u00B7 ${mv.invoice_number}` : ''}
                </p>
              </div>

              <div className="text-right shrink-0">
                <span className={`font-mono text-sm font-semibold tabular-nums ${dir.color}`}>
                  {dir.prefix}{mv.quantity} {mv.unit}
                </span>
                <p className="font-body text-xs text-soil-400 mt-0.5">
                  {formatDate(mv.created_at)}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
