'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { InventoryItem, InventoryCategory } from '@/lib/mock-data/types';

const categoryLabels: Record<InventoryCategory, string> = {
  seed: 'Nasiona',
  fertilizer: 'Nawoz',
  pesticide: 'SOR',
  fuel: 'Paliwo',
  spare_parts: 'Czesci',
  other: 'Inne',
};

const categoryBadgeVariant: Record<InventoryCategory, 'success' | 'info' | 'warning' | 'neutral' | 'error'> = {
  seed: 'warning',
  fertilizer: 'success',
  pesticide: 'info',
  fuel: 'neutral',
  spare_parts: 'neutral',
  other: 'neutral',
};

type FilterCategory = InventoryCategory | 'all';

function isLowStock(item: InventoryItem): boolean {
  if (!item.low_stock_threshold) return false;
  return item.quantity <= item.low_stock_threshold;
}

function formatExpiry(date?: string): { text: string; warning: boolean } | null {
  if (!date) return null;
  const d = new Date(date);
  const now = new Date();
  const diffDays = Math.ceil((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  const formatted = `${d.getDate().toString().padStart(2, '0')}.${(d.getMonth() + 1).toString().padStart(2, '0')}.${d.getFullYear()}`;
  return { text: formatted, warning: diffDays < 90 };
}

interface InventoryItemsTableProps {
  items: InventoryItem[];
}

export function InventoryItemsTable({ items }: InventoryItemsTableProps) {
  const [filter, setFilter] = useState<FilterCategory>('all');

  const filtered = filter === 'all' ? items : items.filter((i) => i.category === filter);

  const categories: { value: FilterCategory; label: string }[] = [
    { value: 'all', label: 'Wszystkie' },
    { value: 'fertilizer', label: 'Nawozy' },
    { value: 'pesticide', label: 'SOR' },
    { value: 'seed', label: 'Nasiona' },
    { value: 'fuel', label: 'Paliwo' },
    { value: 'other', label: 'Inne' },
  ];

  return (
    <Card className="animate-fade-in-up" padding="none">
      <div className="p-5 pb-3 flex items-center justify-between">
        <h3 className="font-display text-base font-bold text-soil-900">Produkty w magazynie</h3>
        <div className="flex items-center gap-1">
          {categories.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setFilter(cat.value)}
              className={`px-3 py-1.5 text-xs font-body font-medium rounded-full transition-colors ${
                filter === cat.value
                  ? 'bg-soil-900 text-white'
                  : 'text-soil-500 hover:bg-soil-100'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-soil-100">
              <th className="text-left px-5 py-2.5 font-body font-medium text-soil-400 text-xs">Produkt</th>
              <th className="text-left px-3 py-2.5 font-body font-medium text-soil-400 text-xs">Kat.</th>
              <th className="text-right px-3 py-2.5 font-body font-medium text-soil-400 text-xs">Stan</th>
              <th className="text-right px-3 py-2.5 font-body font-medium text-soil-400 text-xs">Wartosc</th>
              <th className="text-right px-3 py-2.5 font-body font-medium text-soil-400 text-xs">Cena/j.</th>
              <th className="text-left px-3 py-2.5 font-body font-medium text-soil-400 text-xs">Waznosc</th>
              <th className="text-left px-5 py-2.5 font-body font-medium text-soil-400 text-xs">Magazyn</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => {
              const low = isLowStock(item);
              const expiry = formatExpiry(item.expiry_date);
              return (
                <tr
                  key={item.id}
                  className="border-b border-soil-50 hover:bg-soil-50 transition-colors cursor-pointer"
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-body text-sm font-medium text-soil-900">{item.product_name}</span>
                      {low && <Badge variant="error" size="sm">Niski</Badge>}
                    </div>
                    {item.supplier_name && (
                      <span className="font-body text-xs text-soil-400">{item.supplier_name}</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <Badge variant={categoryBadgeVariant[item.category]} size="sm">
                      {categoryLabels[item.category]}
                    </Badge>
                  </td>
                  <td className={`px-3 py-3 text-right font-mono text-sm tabular-nums ${low ? 'text-red-600 font-semibold' : 'text-soil-900'}`}>
                    {item.quantity} {item.unit}
                  </td>
                  <td className="px-3 py-3 text-right font-mono text-sm text-soil-900 tabular-nums">
                    {item.total_value.toLocaleString('pl-PL')} zl
                  </td>
                  <td className="px-3 py-3 text-right font-mono text-xs text-soil-500 tabular-nums">
                    {item.unit_cost.toLocaleString('pl-PL')} zl/{item.unit}
                  </td>
                  <td className="px-3 py-3">
                    {expiry ? (
                      <span className={`font-body text-xs ${expiry.warning ? 'text-harvest-600 font-medium' : 'text-soil-400'}`}>
                        {expiry.text}
                      </span>
                    ) : (
                      <span className="text-soil-300">—</span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <span className="font-body text-xs text-soil-500">{item.storage_location_name ?? '—'}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
