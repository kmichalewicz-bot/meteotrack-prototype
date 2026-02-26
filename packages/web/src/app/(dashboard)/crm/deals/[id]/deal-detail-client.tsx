'use client';

import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useCrmDeal, useCrmActivities, useCrmQuotes } from '@/hooks/use-crm';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface LineItem {
  id: string; productName: string; farmName: string | null;
  quantity: number; quantityUnit: string; unitPrice: number;
  unitCost: number | null; discountPercent: number;
  totalNet: number; totalCost: number | null; marginNet: number | null;
}

interface Deal {
  id: string; name: string; companyName: string; contactName: string;
  companyId: string; contactId: string; pipelineId: string;
  stageId: string; stageName: string; stageProbability: number;
  value: number; currency: string; season: string;
  expectedCloseDate: { seconds: number } | null;
  stageEnteredAt: { seconds: number }; lineItems: LineItem[];
  ownerId: string; lostReason: string | null;
  notes: string | null; tags: string[];
  status: 'open' | 'won' | 'lost' | 'seasonal_hold';
}

interface Quote {
  id: string; quoteNumber: string; title: string; status: string;
  totalGross: number; validUntil: { seconds: number }; sentAt: { seconds: number } | null;
}

interface Activity {
  id: string; type: string; subject: string; body: string;
  createdAt: { seconds: number }; createdBy: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const STATUS_CFG: Record<Deal['status'], { label: string; variant: 'info' | 'success' | 'error' | 'warning' }> = {
  open: { label: 'Otwarta', variant: 'info' },
  won: { label: 'Wygrana', variant: 'success' },
  lost: { label: 'Przegrana', variant: 'error' },
  seasonal_hold: { label: 'Wstrzymana', variant: 'warning' },
};

const ACT_ICON: Record<string, string> = {
  call: '\u{1F4DE}', email: '\u{2709}\u{FE0F}', meeting: '\u{1F91D}',
  visit: '\u{1F3E0}', note: '\u{1F4DD}', task: '\u{2705}',
};

const Q_VARIANT: Record<string, 'neutral' | 'info' | 'success' | 'warning' | 'error'> = {
  draft: 'neutral', sent: 'info', accepted: 'success', rejected: 'error', expired: 'warning',
};

function fmtPLN(v: number) {
  return v.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtDate(ts: { seconds: number } | null) {
  return ts ? new Date(ts.seconds * 1000).toLocaleDateString('pl-PL') : '\u2014';
}

function fmtPct(v: number) { return `${v.toLocaleString('pl-PL')}%`; }

function InfoCell({ label, children, mono }: { label: string; children: React.ReactNode; mono?: boolean }) {
  return (
    <div>
      <p className="text-xs text-soil-500 font-body uppercase tracking-wider">{label}</p>
      <p className={`text-sm text-soil-700 mt-0.5 ${mono ? 'font-mono' : 'font-body'}`}>{children}</p>
    </div>
  );
}

const TH = ({ children, right }: { children: React.ReactNode; right?: boolean }) => (
  <th className={`px-4 py-3 text-xs font-semibold text-soil-600 font-body uppercase tracking-wider ${right ? 'text-right' : 'text-left'}`}>
    {children}
  </th>
);

// ---------------------------------------------------------------------------
// Skeletons
// ---------------------------------------------------------------------------

function LoadingSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton height="14px" width="140px" />
      <div className="flex items-center gap-3">
        <Skeleton height="28px" width="250px" />
        <Skeleton height="22px" width="80px" rounded />
      </div>
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton height="12px" width="50%" />
              <Skeleton height="18px" width="70%" />
            </div>
          ))}
        </div>
      </div>
      {[1, 2].map((k) => (
        <div key={k} className="bg-white rounded-xl border border-soil-200 shadow-sm p-6 space-y-3">
          <Skeleton height="16px" width="30%" />
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} height="40px" />)}
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Client Component
// ---------------------------------------------------------------------------

const BackLink = () => (
  <Link href="/crm/deals" className="font-body text-sm text-field-700 hover:text-field-900">&larr; Wr&oacute;c do transakcji</Link>
);

export function DealDetailClient({ id }: { id: string }) {
  const { data: dealData, loading: dealLoading, error: dealError } = useCrmDeal(id);
  const { data: activitiesData, loading: activitiesLoading } = useCrmActivities({ dealId: id });
  const { data: quotesData, loading: quotesLoading } = useCrmQuotes({ dealId: id });

  const deal = dealData.deal as Deal | null;
  const activities = (activitiesData.activities as Activity[]) ?? [];
  const quotes = (quotesData.quotes as Quote[]) ?? [];
  const sorted = [...activities].sort((a, b) => b.createdAt.seconds - a.createdAt.seconds);

  if (dealError) {
    return (
      <div className="space-y-6">
        <BackLink />
        <div className="bg-harvest-50 border border-harvest-300 rounded-xl p-6 text-harvest-800 font-body">
          <p className="font-semibold">Blad wczytywania transakcji</p>
          <p className="text-sm mt-1">{dealError}</p>
        </div>
      </div>
    );
  }

  if (dealLoading) return <LoadingSkeleton />;

  if (!deal) {
    return (
      <div className="space-y-6">
        <BackLink />
        <div className="bg-soil-50 border border-soil-200 rounded-xl p-6 text-soil-600 font-body text-center">
          Nie znaleziono transakcji.
        </div>
      </div>
    );
  }

  const st = STATUS_CFG[deal.status];
  const items = deal.lineItems ?? [];
  const totalNet = items.reduce((s, li) => s + li.totalNet, 0);
  const totalMargin = items.reduce((s, li) => s + (li.marginNet ?? 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <BackLink />
        <div className="flex items-center gap-3 mt-2">
          <h1 className="font-display text-2xl font-bold text-soil-900">{deal.name}</h1>
          <Badge variant={st.variant} size="md">{st.label}</Badge>
        </div>
        {deal.lostReason && <p className="font-body text-sm text-red-600 mt-1">Pow&oacute;d utraty: {deal.lostReason}</p>}
      </div>

      {/* Info grid */}
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <InfoCell label="Firma"><Link href={`/crm/companies/${deal.companyId}`} className="text-field-600 hover:text-field-800 hover:underline">{deal.companyName}</Link></InfoCell>
          <InfoCell label="Kontakt"><Link href={`/crm/contacts/${deal.contactId}`} className="text-field-600 hover:text-field-800 hover:underline">{deal.contactName}</Link></InfoCell>
          <InfoCell label="Etap">{deal.stageName}</InfoCell>
          <InfoCell label="Wartosc" mono>{fmtPLN(deal.value)} PLN</InfoCell>
          <InfoCell label="Sezon">{deal.season}</InfoCell>
          <InfoCell label="Opiekun">{deal.ownerId}</InfoCell>
          <InfoCell label="Prawdopodobienstwo" mono>{fmtPct(deal.stageProbability)}</InfoCell>
          <InfoCell label="Data zamkniecia">{fmtDate(deal.expectedCloseDate)}</InfoCell>
        </div>
      </div>

      {/* Line items table */}
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
        <h2 className="font-display text-lg font-semibold text-soil-800 mb-4">Pozycje</h2>
        {items.length === 0 ? (
          <p className="text-sm text-soil-500 font-body">Brak pozycji</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-soil-50">
                <tr>
                  <TH>Produkt</TH><TH>Gospodarstwo</TH>
                  <TH right>Ilosc</TH><TH right>Cena jedn.</TH>
                  <TH right>Rabat %</TH><TH right>Wartosc netto</TH><TH right>Marza</TH>
                </tr>
              </thead>
              <tbody className="divide-y divide-soil-100">
                {items.map((li) => (
                  <tr key={li.id}>
                    <td className="px-4 py-3 text-sm text-soil-800 font-body">{li.productName}</td>
                    <td className="px-4 py-3 text-sm text-soil-600 font-body">{li.farmName ?? '\u2014'}</td>
                    <td className="px-4 py-3 text-sm text-soil-700 font-mono text-right">{li.quantity.toLocaleString('pl-PL')} {li.quantityUnit}</td>
                    <td className="px-4 py-3 text-sm text-soil-700 font-mono text-right">{fmtPLN(li.unitPrice)}</td>
                    <td className="px-4 py-3 text-sm text-soil-700 font-mono text-right">{fmtPct(li.discountPercent)}</td>
                    <td className="px-4 py-3 text-sm text-soil-800 font-mono text-right font-medium">{fmtPLN(li.totalNet)}</td>
                    <td className="px-4 py-3 text-sm font-mono text-right">
                      {li.marginNet != null
                        ? <span className={li.marginNet >= 0 ? 'text-field-700' : 'text-red-600'}>{fmtPLN(li.marginNet)}</span>
                        : '\u2014'}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-soil-50 border-t border-soil-200">
                <tr>
                  <td colSpan={5} className="px-4 py-3 text-sm font-semibold text-soil-800 font-body text-right">Razem</td>
                  <td className="px-4 py-3 text-sm font-bold text-soil-900 font-mono text-right">{fmtPLN(totalNet)}</td>
                  <td className="px-4 py-3 text-sm font-bold font-mono text-right">
                    <span className={totalMargin >= 0 ? 'text-field-700' : 'text-red-600'}>{fmtPLN(totalMargin)}</span>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* Quotes */}
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-semibold text-soil-800">Oferty</h2>
          {deal.status === 'open' && (
            <Link
              href={`/crm/quotes/new?dealId=${deal.id}`}
              className="px-3 py-1.5 bg-field-600 text-white rounded-lg text-xs font-body hover:bg-field-700 transition-colors"
            >
              + Utworz oferte
            </Link>
          )}
        </div>
        {quotesLoading ? (
          <div className="space-y-3">{Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} height="48px" />)}</div>
        ) : quotes.length === 0 ? (
          <p className="text-sm text-soil-500 font-body">Brak powiazanych ofert</p>
        ) : (
          <div className="divide-y divide-soil-100">
            {quotes.map((q) => (
              <Link key={q.id} href={`/crm/quotes/${q.id}`} className="flex items-center justify-between py-3 hover:bg-soil-50 -mx-2 px-2 rounded-lg transition-colors">
                <div>
                  <p className="text-sm font-medium text-soil-800 font-body">
                    <span className="font-mono text-soil-500">{q.quoteNumber}</span> {q.title}
                  </p>
                  <p className="text-xs text-soil-500 font-body mt-0.5">Wazna do: {fmtDate(q.validUntil)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-mono text-soil-700">{fmtPLN(q.totalGross)} PLN</span>
                  <Badge variant={Q_VARIANT[q.status] ?? 'neutral'} size="sm">{q.status}</Badge>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Activity timeline */}
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
        <h2 className="font-display text-lg font-semibold text-soil-800 mb-4">Os czasu</h2>
        {activitiesLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex gap-3">
                <Skeleton height="32px" width="32px" rounded />
                <div className="flex-1 space-y-1.5"><Skeleton height="14px" width="60%" /><Skeleton height="12px" width="90%" /></div>
              </div>
            ))}
          </div>
        ) : sorted.length === 0 ? (
          <p className="text-sm text-soil-500 font-body">Brak aktywnosci</p>
        ) : (
          <div className="space-y-4">
            {sorted.map((a) => (
              <div key={a.id} className="flex gap-3">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-soil-100 flex items-center justify-center text-base">
                  {ACT_ICON[a.type] ?? '\u{1F4CB}'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-medium text-soil-800 font-body truncate">{a.subject}</p>
                    <time className="text-xs text-soil-400 font-body flex-shrink-0">{fmtDate(a.createdAt)}</time>
                  </div>
                  {a.body && <p className="text-xs text-soil-500 font-body mt-0.5 line-clamp-2">{a.body}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
