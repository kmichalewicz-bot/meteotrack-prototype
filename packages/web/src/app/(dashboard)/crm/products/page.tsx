'use client';

import { useState, useMemo } from 'react';
import { useCrmProducts } from '@/hooks/use-crm';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface CrmProduct {
  id: string;
  name: string;
  shortName: string;
  category: string;
  pricingModel: string;
  basePrice: number;
  priceUnit: string;
  vatRate: number;
  totalCostPerUnit: number | null;
  marginPercent: number | null;
  isActive: boolean;
}

// ---------------------------------------------------------------------------
// Label maps
// ---------------------------------------------------------------------------

const CATEGORY_LABELS: Record<string, string> = {
  monitoring: 'Monitoring',
  advisory: 'Doradztwo',
  input: 'Srodek',
  equipment: 'Sprzet',
  bundle: 'Pakiet',
  subscription: 'Subskrypcja',
  lab_service: 'Laboratorium',
};

const CATEGORY_VARIANT: Record<string, 'success' | 'warning' | 'error' | 'info' | 'neutral'> = {
  monitoring: 'info',
  advisory: 'success',
  input: 'warning',
  equipment: 'neutral',
  bundle: 'info',
  subscription: 'success',
  lab_service: 'neutral',
};

const PRICING_LABELS: Record<string, string> = {
  per_hectare: 'za ha',
  flat: 'ryczalt',
  per_unit: 'za szt.',
  tiered: 'progresywny',
  subscription: 'abonament',
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function marginColor(margin: number | null): string {
  if (margin == null) return 'text-soil-400';
  if (margin >= 30) return 'text-green-600';
  if (margin >= 15) return 'text-harvest-600';
  return 'text-red-600';
}

function formatPLN(value: number): string {
  return value.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// ---------------------------------------------------------------------------
// Skeleton rows
// ---------------------------------------------------------------------------

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 5 }).map((_, i) => (
        <tr key={i} className="border-b border-soil-100">
          <td className="px-4 py-3"><div className="h-4 w-36 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-4 py-3"><div className="h-4 w-24 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-4 py-3"><div className="h-4 w-20 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-4 py-3"><div className="h-4 w-20 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-4 py-3"><div className="h-4 w-12 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-4 py-3"><div className="h-4 w-20 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-4 py-3"><div className="h-4 w-16 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-4 py-3"><div className="h-4 w-20 bg-soil-100 rounded animate-pulse" /></td>
        </tr>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function ProductsPage() {
  const [search, setSearch] = useState('');
  const { data, loading, error } = useCrmProducts();

  const filtered = useMemo(() => {
    const products = (data.products ?? []) as CrmProduct[];
    if (!search.trim()) return products;
    const q = search.toLowerCase();
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.shortName.toLowerCase().includes(q),
    );
  }, [data.products, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-soil-900">Produkty CRM</h1>
        <p className="font-body text-sm text-soil-500 mt-1">
          Katalog produktow i uslug.
        </p>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between gap-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Szukaj produktow..."
          className="flex-1 max-w-md px-4 py-2 border border-soil-200 rounded-lg text-sm font-body text-soil-700 placeholder:text-soil-400 focus:outline-none focus:ring-2 focus:ring-field-500 focus:border-transparent"
        />
        <Link
          href="/crm/products/new"
          className="px-4 py-2 bg-field-600 text-white rounded-lg text-sm font-body hover:bg-field-700 transition-colors"
        >
          + Dodaj produkt
        </Link>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm font-body">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-soil-50 border-b border-soil-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">
                  Nazwa
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">
                  Kategoria
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">
                  Model cenowy
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">
                  Cena bazowa
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">
                  VAT %
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">
                  Koszt/j.
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">
                  Marza %
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-soil-100">
              {loading && <SkeletonRows />}

              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center py-12">
                    <div className="flex flex-col items-center gap-2">
                      <svg
                        className="w-10 h-10 text-soil-300"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={1.5}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z"
                        />
                      </svg>
                      <p className="text-soil-400 font-body text-sm">
                        {search ? 'Brak wynikow dla podanej frazy.' : 'Brak produktow w katalogu.'}
                      </p>
                    </div>
                  </td>
                </tr>
              )}

              {!loading &&
                filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-soil-50 transition-colors">
                    <td className="px-4 py-3">
                      <div>
                        <span className="text-sm font-body font-medium text-soil-900">
                          {p.name}
                        </span>
                        {p.shortName && p.shortName !== p.name && (
                          <span className="ml-1.5 text-xs font-body text-soil-400">
                            ({p.shortName})
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={CATEGORY_VARIANT[p.category] ?? 'neutral'} size="sm">
                        {CATEGORY_LABELS[p.category] ?? p.category}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-sm font-body text-soil-700">
                      {PRICING_LABELS[p.pricingModel] ?? p.pricingModel}
                    </td>
                    <td className="px-4 py-3 text-sm font-mono tabular-nums text-soil-700 text-right">
                      {formatPLN(p.basePrice)} PLN
                    </td>
                    <td className="px-4 py-3 text-sm font-mono tabular-nums text-soil-700 text-right">
                      {p.vatRate}%
                    </td>
                    <td className="px-4 py-3 text-sm font-mono tabular-nums text-soil-700 text-right">
                      {p.totalCostPerUnit != null ? `${formatPLN(p.totalCostPerUnit)} PLN` : '\u2014'}
                    </td>
                    <td className={`px-4 py-3 text-sm font-mono tabular-nums text-right font-medium ${marginColor(p.marginPercent)}`}>
                      {p.marginPercent != null ? `${p.marginPercent.toFixed(1)}%` : '\u2014'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={p.isActive ? 'success' : 'error'} size="sm">
                        {p.isActive ? 'Aktywny' : 'Nieaktywny'}
                      </Badge>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
