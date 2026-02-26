'use client';

import { useCallback } from 'react';

// ---------------------------------------------------------------------------
// Admin user list filters
// ---------------------------------------------------------------------------

export interface AdminFilters {
  user_type: string;
  account_status: string;
  staff_role: string;
  search: string;
}

interface AdminUserFiltersProps {
  filters: AdminFilters;
  onChange: (filters: AdminFilters) => void;
}

const USER_TYPES = [
  { value: '', label: 'Wszystkie typy' },
  { value: 'farmer', label: 'Rolnik' },
  { value: 'advisor', label: 'Doradca' },
  { value: 'company', label: 'Firma' },
  { value: 'partner', label: 'Partner' },
  { value: 'staff', label: 'Pracownik' },
  { value: 'family', label: 'Rodzina' },
];

const ACCOUNT_STATUSES = [
  { value: '', label: 'Wszystkie statusy' },
  { value: 'active', label: 'Aktywny' },
  { value: 'suspended', label: 'Zawieszony' },
  { value: 'pending_deletion', label: 'Do usuniecia' },
  { value: 'anonymized', label: 'Zanonimizowany' },
];

const STAFF_ROLES = [
  { value: '', label: 'Wszystkie role' },
  { value: 'admin', label: 'Admin' },
  { value: 'sales', label: 'Sprzedaz' },
  { value: 'support', label: 'Wsparcie' },
  { value: 'ops', label: 'Operacje' },
  { value: 'lab', label: 'Laboratorium' },
  { value: 'field_lead', label: 'Koordynator polowy' },
  { value: 'finance', label: 'Finanse' },
];

export function AdminUserFilters({ filters, onChange }: AdminUserFiltersProps) {
  const update = useCallback(
    (key: keyof AdminFilters, value: string) => {
      onChange({ ...filters, [key]: value });
    },
    [filters, onChange],
  );

  const selectClass =
    'px-3 py-2 rounded-lg border border-soil-200 text-sm text-soil-700 bg-white focus:outline-none focus:ring-2 focus:ring-field-500 focus:border-field-500';

  return (
    <div className="flex flex-wrap items-center gap-3">
      <input
        type="text"
        placeholder="Szukaj po nazwie lub email..."
        value={filters.search}
        onChange={(e) => update('search', e.target.value)}
        className="px-3 py-2 rounded-lg border border-soil-200 text-sm text-soil-700 bg-white focus:outline-none focus:ring-2 focus:ring-field-500 focus:border-field-500 w-64"
      />

      <select
        value={filters.user_type}
        onChange={(e) => update('user_type', e.target.value)}
        className={selectClass}
      >
        {USER_TYPES.map((t) => (
          <option key={t.value} value={t.value}>{t.label}</option>
        ))}
      </select>

      <select
        value={filters.account_status}
        onChange={(e) => update('account_status', e.target.value)}
        className={selectClass}
      >
        {ACCOUNT_STATUSES.map((s) => (
          <option key={s.value} value={s.value}>{s.label}</option>
        ))}
      </select>

      {filters.user_type === 'staff' && (
        <select
          value={filters.staff_role}
          onChange={(e) => update('staff_role', e.target.value)}
          className={selectClass}
        >
          {STAFF_ROLES.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>
      )}
    </div>
  );
}
