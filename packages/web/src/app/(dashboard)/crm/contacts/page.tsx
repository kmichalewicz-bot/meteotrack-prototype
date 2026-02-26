'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useCrmContacts } from '@/hooks/use-crm';
import { Badge } from '@/components/ui/badge';

const roleLabels: Record<string, string> = {
  decision_maker: 'Decydent',
  technical: 'Techniczny',
  billing: 'Rozliczenia',
  other: 'Inny',
};

export default function ContactsPage() {
  const [search, setSearch] = useState('');
  const { data, loading, error } = useCrmContacts({ search: search || undefined });

  const contacts = (data.contacts ?? []) as Array<{
    id: string; firstName: string; lastName: string; email: string | null;
    phone: string | null; contactRole: string; companyName?: string;
    status: string; ownerId: string;
  }>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-soil-900">Kontakty</h1>
        <p className="font-body text-sm text-soil-500 mt-1">Zarządzanie kontaktami CRM.</p>
      </div>

      {error && (
        <div className="bg-harvest-100 border border-harvest-200 rounded-lg p-3 text-sm text-harvest-700 font-body">
          Nie udało się pobrać kontaktów. {error}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between gap-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Szukaj kontaktów..."
          className="flex-1 max-w-md px-4 py-2 border border-soil-200 rounded-lg text-sm font-body text-soil-700 placeholder:text-soil-400 focus:outline-none focus:ring-2 focus:ring-field-500 focus:border-transparent"
        />
        <button className="px-4 py-2 bg-field-600 text-white rounded-lg text-sm font-body hover:bg-field-700 transition-colors">
          + Dodaj kontakt
        </button>
      </div>

      {/* Contacts Table */}
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-soil-50 border-b border-soil-200">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Imię i nazwisko</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Firma</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Rola</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Email</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Telefon</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-soil-600 font-body uppercase tracking-wider">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-soil-100">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="animate-pulse">
                  {Array.from({ length: 6 }).map((_, j) => (
                    <td key={j} className="px-4 py-3"><div className="h-4 bg-soil-100 rounded w-3/4" /></td>
                  ))}
                </tr>
              ))
            ) : contacts.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-12 text-soil-400 font-body">
                  {search ? 'Brak wyników dla wyszukiwania' : 'Brak kontaktów — dodaj pierwszy kontakt'}
                </td>
              </tr>
            ) : (
              contacts.map((c) => (
                <tr key={c.id} className="hover:bg-soil-50 transition-colors">
                  <td className="px-4 py-3">
                    <Link href={`/crm/contacts/${c.id}`} className="text-sm font-medium text-soil-900 hover:text-field-600">
                      {c.firstName} {c.lastName}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-sm text-soil-600 font-body">{c.companyName ?? '—'}</td>
                  <td className="px-4 py-3">
                    <Badge variant="neutral" size="sm">{roleLabels[c.contactRole] ?? c.contactRole}</Badge>
                  </td>
                  <td className="px-4 py-3 text-sm text-soil-600 font-body">{c.email ?? '—'}</td>
                  <td className="px-4 py-3 text-sm text-soil-600 font-mono tabular-nums">{c.phone ?? '—'}</td>
                  <td className="px-4 py-3">
                    <Badge variant={c.status === 'active' ? 'success' : 'neutral'} size="sm">
                      {c.status === 'active' ? 'Aktywny' : 'Archiwalny'}
                    </Badge>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
