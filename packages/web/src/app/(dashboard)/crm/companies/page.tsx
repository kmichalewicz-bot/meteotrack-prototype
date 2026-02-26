'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { useCrmCompanies } from '@/hooks/use-crm';
import { Badge } from '@/components/ui/badge';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface CrmCompany {
  id: string;
  name: string;
  nip: string | null;
  address: { city: string; voivodeship: string | null };
  totalHectares: number | null;
  mainCrops: string[];
  status: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const STATUS_VARIANT: Record<string, 'success' | 'warning' | 'error' | 'info' | 'neutral'> = {
  active: 'success',
  lead: 'info',
  inactive: 'error',
  prospect: 'warning',
};

function statusLabel(status: string): string {
  const map: Record<string, string> = {
    active: 'Aktywny',
    lead: 'Lead',
    inactive: 'Nieaktywny',
    prospect: 'Prospekt',
  };
  return map[status] ?? status;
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
          <td className="px-4 py-3"><div className="h-4 w-24 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-4 py-3"><div className="h-4 w-28 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-4 py-3"><div className="h-4 w-16 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-4 py-3"><div className="h-4 w-28 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-4 py-3"><div className="h-4 w-20 bg-soil-100 rounded animate-pulse" /></td>
        </tr>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function CompaniesPage() {
  const [search, setSearch] = useState('');
  const { data, loading, error } = useCrmCompanies();

  const filtered = useMemo(() => {
    const companies = (data.companies ?? []) as CrmCompany[];
    if (!search.trim()) return companies;
    const q = search.toLowerCase();
    return companies.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.nip && c.nip.includes(q)) ||
        c.address.city.toLowerCase().includes(q),
    );
  }, [data.companies, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-soil-900">Firmy</h1>
        <p className="font-body text-sm text-soil-500 mt-1">
          Zarzadzanie firmami i klientami.
        </p>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between gap-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Szukaj firm..."
          className="flex-1 max-w-md px-4 py-2 border border-soil-200 rounded-lg text-sm font-body text-soil-700 placeholder:text-soil-400 focus:outline-none focus:ring-2 focus:ring-field-500 focus:border-transparent"
        />
        <Link
          href="/crm/companies/new"
          className="px-4 py-2 bg-field-600 text-white rounded-lg text-sm font-body hover:bg-field-700 transition-colors"
        >
          + Dodaj firme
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
        <table className="w-full">
          <thead className="bg-soil-50 border-b border-soil-200">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">
                Nazwa
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">
                NIP
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">
                Miasto
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">
                Wojewodztwo
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">
                Hektary
              </th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">
                Uprawy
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
                <td colSpan={7} className="text-center py-12">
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
                        d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m5.231 13.481L15 17.25m-4.5-15H5.625c-.621 0-1.125.504-1.125 1.125v16.5c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9zm3.75 11.625a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z"
                      />
                    </svg>
                    <p className="text-soil-400 font-body text-sm">
                      {search ? 'Brak wynikow dla podanej frazy.' : 'Brak firm w systemie.'}
                    </p>
                  </div>
                </td>
              </tr>
            )}

            {!loading &&
              filtered.map((c) => (
                <tr key={c.id} className="hover:bg-soil-50 transition-colors">
                  <td className="px-4 py-3">
                    <Link
                      href={`/crm/companies/${c.id}`}
                      className="text-sm font-body font-medium text-field-700 hover:text-field-900 hover:underline"
                    >
                      {c.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-sm font-mono tabular-nums text-soil-700">
                    {c.nip ?? '\u2014'}
                  </td>
                  <td className="px-4 py-3 text-sm font-body text-soil-700">
                    {c.address.city}
                  </td>
                  <td className="px-4 py-3 text-sm font-body text-soil-700">
                    {c.address.voivodeship ?? '\u2014'}
                  </td>
                  <td className="px-4 py-3 text-sm font-mono tabular-nums text-soil-700">
                    {c.totalHectares != null ? c.totalHectares.toLocaleString('pl-PL') : '\u2014'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {c.mainCrops.length > 0
                        ? c.mainCrops.map((crop) => (
                            <Badge key={crop} variant="info" size="sm">
                              {crop}
                            </Badge>
                          ))
                        : <span className="text-sm text-soil-400">{'\u2014'}</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={STATUS_VARIANT[c.status] ?? 'neutral'} size="sm">
                      {statusLabel(c.status)}
                    </Badge>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
