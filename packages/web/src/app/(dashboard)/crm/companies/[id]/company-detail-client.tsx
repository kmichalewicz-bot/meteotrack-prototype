'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import {
  useCrmCompany,
  useCrmContacts,
  useCrmDeals,
  useCrmActivities,
} from '@/hooks/use-crm';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Company {
  id: string; name: string; nip: string | null;
  legalEntityType: string;
  address: {
    street: string | null; city: string; postalCode: string | null;
    voivodeship: string | null; powiat: string | null; gmina: string | null;
  };
  totalHectares: number | null; mainCrops: string[];
  farmCount: number; website: string | null;
  notes: string | null; tags: string[];
  ownerId: string; status: string;
  createdAt: { seconds: number }; updatedAt: { seconds: number };
}

interface Contact {
  id: string; firstName: string; lastName: string;
  email: string; phone: string; contactRole: string;
}

interface Deal {
  id: string; name: string; value: number;
  status: string; companyId: string; stageName: string;
}

interface Activity {
  id: string; type: string; subject: string;
  body: string; createdAt: { seconds: number };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const LEGAL_ENTITY_MAP: Record<string, string> = {
  sole_proprietor: 'Jednoosobowa',
  sp_z_oo: 'Sp. z o.o.',
  spolka_cywilna: 'Spolka cywilna',
  spoldzielnia: 'Spoldzielnia',
  other: 'Inny',
};

const STATUS_BADGE: Record<string, { label: string; variant: 'success' | 'neutral' }> = {
  active: { label: 'Aktywny', variant: 'success' },
  archived: { label: 'Archiwalny', variant: 'neutral' },
};

const DEAL_STATUS_VARIANT: Record<string, 'success' | 'warning' | 'error' | 'info' | 'neutral'> = {
  open: 'info', won: 'success', lost: 'error', draft: 'neutral',
};

const ACTIVITY_EMOJI: Record<string, string> = {
  call: '\u{1F4DE}',
  email: '\u{1F4E7}',
  meeting: '\u{1F91D}',
  note: '\u{1F4DD}',
  task: '\u{2705}',
};

function formatDate(ts: { seconds: number }): string {
  return new Date(ts.seconds * 1000).toLocaleDateString('pl-PL');
}

function formatPLN(value: number): string {
  return value.toLocaleString('pl-PL');
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-soil-500 font-body uppercase tracking-wider">{label}</p>
      <div className="text-sm text-soil-700 font-body mt-0.5">{children || '\u2014'}</div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Client Component
// ---------------------------------------------------------------------------

export function CompanyDetailClient({ id }: { id: string }) {
  const { data: companyData, loading: companyLoading, error: companyError } = useCrmCompany(id);
  const { data: contactsData, loading: contactsLoading } = useCrmContacts({ companyId: id });
  const { data: dealsData, loading: dealsLoading } = useCrmDeals();
  const { data: activitiesData, loading: activitiesLoading } = useCrmActivities({ companyId: id });

  const company = companyData.company as Company | null;
  const contacts = (contactsData.contacts ?? []) as Contact[];
  const activities = (activitiesData.activities ?? []) as Activity[];

  const companyDeals = useMemo(() => {
    const allDeals = (dealsData.deals ?? []) as Deal[];
    return allDeals.filter((d) => d.companyId === id);
  }, [dealsData.deals, id]);

  // Loading state
  if (companyLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="font-body text-soil-500 animate-pulse">Ladowanie danych firmy...</p>
      </div>
    );
  }

  // Error state
  if (companyError || !company) {
    return (
      <div className="space-y-4">
        <Link href="/crm/companies" className="text-sm font-body text-field-700 hover:text-field-900">
          &larr; Firmy
        </Link>
        <div className="bg-red-50 rounded-xl border border-red-200 p-6 text-center">
          <p className="font-body text-red-700">{companyError ?? 'Nie znaleziono firmy'}</p>
        </div>
      </div>
    );
  }

  const statusInfo = STATUS_BADGE[company.status] ?? { label: company.status, variant: 'neutral' as const };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mb-2">
        <Link href="/crm/companies" className="text-sm font-body text-field-700 hover:text-field-900">
          &larr; Firmy
        </Link>
        <div className="flex items-center gap-3 mt-2">
          <h1 className="font-display text-2xl font-bold text-soil-900">{company.name}</h1>
          <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
        </div>
      </div>

      {/* 3-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ---- LEFT COLUMN: Informacje o firmie ---- */}
        <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
          <h2 className="font-display text-lg font-semibold text-soil-800 mb-4">Informacje o firmie</h2>
          <div className="space-y-3">
            <InfoRow label="Nazwa">{company.name}</InfoRow>
            <InfoRow label="NIP">
              {company.nip ? <span className="font-mono">{company.nip}</span> : null}
            </InfoRow>
            <InfoRow label="Typ prawny">
              {LEGAL_ENTITY_MAP[company.legalEntityType] ?? company.legalEntityType}
            </InfoRow>
            <InfoRow label="Adres">
              {[company.address.street, company.address.postalCode, company.address.city]
                .filter(Boolean).join(', ') || null}
            </InfoRow>
            <InfoRow label="Wojewodztwo">{company.address.voivodeship}</InfoRow>
            <InfoRow label="Powiat">{company.address.powiat}</InfoRow>
            <InfoRow label="Gmina">{company.address.gmina}</InfoRow>
            <InfoRow label="Hektary">
              {company.totalHectares != null ? `${formatPLN(company.totalHectares)} ha` : null}
            </InfoRow>
            <InfoRow label="Glowne uprawy">
              {company.mainCrops.length > 0 ? (
                <div className="flex flex-wrap gap-1 mt-1">
                  {company.mainCrops.map((crop) => (
                    <Badge key={crop} variant="info">{crop}</Badge>
                  ))}
                </div>
              ) : null}
            </InfoRow>
            <InfoRow label="Liczba gospodarstw">{company.farmCount}</InfoRow>
            <InfoRow label="Strona www">
              {company.website ? (
                <a
                  href={company.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-field-700 hover:text-field-900 underline break-all"
                >
                  {company.website}
                </a>
              ) : null}
            </InfoRow>
            <InfoRow label="Notatki">
              {company.notes ? (
                <p className="whitespace-pre-wrap">{company.notes}</p>
              ) : null}
            </InfoRow>
          </div>
        </div>

        {/* ---- CENTER COLUMN: Kontakty + Os czasu ---- */}
        <div className="space-y-6">
          {/* Kontakty */}
          <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
            <h2 className="font-display text-lg font-semibold text-soil-800 mb-4">Kontakty</h2>
            {contactsLoading ? (
              <p className="text-sm text-soil-500 font-body animate-pulse">Ladowanie...</p>
            ) : contacts.length === 0 ? (
              <p className="text-sm text-soil-500 font-body">Brak powiazanych kontaktow</p>
            ) : (
              <ul className="divide-y divide-soil-100">
                {contacts.map((c) => (
                  <li key={c.id} className="py-3 first:pt-0 last:pb-0">
                    <Link
                      href={`/crm/contacts/${c.id}`}
                      className="font-body text-sm font-medium text-field-700 hover:text-field-900"
                    >
                      {c.firstName} {c.lastName}
                    </Link>
                    {c.contactRole && (
                      <Badge variant="info" size="sm">{c.contactRole}</Badge>
                    )}
                    {c.email && (
                      <p className="text-xs text-soil-500 font-body mt-0.5">{c.email}</p>
                    )}
                    {c.phone && (
                      <p className="text-xs text-soil-500 font-body">{c.phone}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Os czasu */}
          <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
            <h2 className="font-display text-lg font-semibold text-soil-800 mb-4">Os czasu</h2>
            {activitiesLoading ? (
              <p className="text-sm text-soil-500 font-body animate-pulse">Ladowanie...</p>
            ) : activities.length === 0 ? (
              <p className="text-sm text-soil-500 font-body">Brak aktywnosci</p>
            ) : (
              <ul className="space-y-4">
                {activities.map((a) => (
                  <li key={a.id} className="flex gap-3">
                    <span className="text-lg flex-shrink-0" aria-hidden="true">
                      {ACTIVITY_EMOJI[a.type] ?? '\u{1F4CB}'}
                    </span>
                    <div className="min-w-0">
                      <p className="font-body text-sm font-medium text-soil-800">{a.subject}</p>
                      {a.body && (
                        <p className="font-body text-xs text-soil-500 mt-0.5 line-clamp-2">
                          {a.body}
                        </p>
                      )}
                      <p className="font-body text-xs text-soil-400 mt-1">
                        {formatDate(a.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* ---- RIGHT COLUMN: Transakcje i oferty ---- */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-semibold text-soil-800">Transakcje i oferty</h2>
              <Link
                href={`/crm/deals/new?companyId=${company.id}`}
                className="px-3 py-1.5 bg-field-600 text-white rounded-lg text-xs font-body hover:bg-field-700 transition-colors"
              >
                + Nowa transakcja
              </Link>
            </div>
            {dealsLoading ? (
              <p className="text-sm text-soil-500 font-body animate-pulse">Ladowanie...</p>
            ) : companyDeals.length === 0 ? (
              <p className="text-sm text-soil-500 font-body">Brak powiazanych transakcji</p>
            ) : (
              <ul className="space-y-3">
                {companyDeals.map((deal) => (
                  <li
                    key={deal.id}
                    className="border border-soil-100 rounded-lg p-3 hover:border-soil-300 transition-colors"
                  >
                    <Link
                      href={`/crm/deals/${deal.id}`}
                      className="font-body text-sm font-medium text-field-700 hover:text-field-900"
                    >
                      {deal.name}
                    </Link>
                    <p className="font-mono text-sm text-soil-800 mt-1">
                      {formatPLN(deal.value)} PLN
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant="info">{deal.stageName}</Badge>
                      <Badge variant={DEAL_STATUS_VARIANT[deal.status] ?? 'neutral'}>
                        {deal.status}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
