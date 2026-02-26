'use client';

import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { InvoiceImport } from '@/lib/mock-data/types';

const statusConfig: Record<string, { label: string; variant: 'warning' | 'success' | 'error' | 'info' }> = {
  pending_review: { label: 'Do zatwierdzenia', variant: 'warning' },
  approved: { label: 'Zatwierdzona', variant: 'success' },
  rejected: { label: 'Odrzucona', variant: 'error' },
  partially_approved: { label: 'Czesciowo', variant: 'info' },
};

const sourceLabels: Record<string, string> = {
  ksef: 'KSeF',
  ocr: 'OCR',
  manual: 'Reczna',
};

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  const day = d.getDate().toString().padStart(2, '0');
  const month = (d.getMonth() + 1).toString().padStart(2, '0');
  const year = d.getFullYear();
  return `${day}.${month}.${year}`;
}

interface KsefQueueWidgetProps {
  invoices: InvoiceImport[];
}

export function KsefQueueWidget({ invoices }: KsefQueueWidgetProps) {
  const pendingCount = invoices.filter((i) => i.status === 'pending_review').length;

  return (
    <Card className="animate-fade-in-up p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h3 className="font-display text-base font-bold text-soil-900">Faktury</h3>
          {pendingCount > 0 && (
            <span className="inline-flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-harvest-500 rounded-full">
              {pendingCount}
            </span>
          )}
        </div>
        <button className="text-xs font-body text-field-700 hover:text-field-800 transition-colors">
          Pokaz wszystkie
        </button>
      </div>

      <div className="space-y-2">
        {invoices.map((inv) => {
          const status = statusConfig[inv.status] ?? statusConfig.pending_review;
          return (
            <div
              key={inv.id}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-soil-50 transition-colors cursor-pointer group"
            >
              {/* Source icon */}
              <div className="w-8 h-8 rounded-lg bg-soil-50 flex items-center justify-center text-soil-500 shrink-0 group-hover:bg-white">
                {inv.source === 'ksef' ? (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <rect x="2" y="1" width="12" height="14" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
                    <path d="M5 5H11M5 8H11M5 11H8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <rect x="2" y="2" width="12" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
                    <circle cx="8" cy="8" r="2.5" stroke="currentColor" strokeWidth="1.2" />
                    <path d="M12 4L14 2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                  </svg>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-body text-sm font-medium text-soil-900 truncate">{inv.invoice_number}</span>
                  <Badge variant={status.variant} size="sm">{status.label}</Badge>
                  <Badge variant="neutral" size="sm">{sourceLabels[inv.source]}</Badge>
                </div>
                <p className="font-body text-xs text-soil-500 mt-0.5">
                  {inv.supplier_name} &middot; {formatDate(inv.invoice_date)} &middot; {inv.items.length} pozycji
                </p>
              </div>

              <div className="text-right shrink-0">
                <span className="font-mono text-sm font-semibold text-soil-900 tabular-nums">
                  {inv.total_gross.toLocaleString('pl-PL')}
                </span>
                <span className="text-xs text-soil-500 ml-0.5">PLN</span>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
