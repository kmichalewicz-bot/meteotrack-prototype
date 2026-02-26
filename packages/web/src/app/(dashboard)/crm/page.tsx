'use client';

import { useCrmDashboard, useCrmDeals, useCrmQuotes } from '@/hooks/use-crm';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';

const DEAL_STATUS: Record<string, { label: string; variant: 'info' | 'success' | 'error' | 'warning' }> = {
  open: { label: 'Otwarta', variant: 'info' },
  won: { label: 'Wygrana', variant: 'success' },
  lost: { label: 'Przegrana', variant: 'error' },
  seasonal_hold: { label: 'Wstrzymana', variant: 'warning' },
};

const Q_STATUS: Record<string, { label: string; variant: 'neutral' | 'info' | 'success' | 'error' | 'warning' }> = {
  draft: { label: 'Szkic', variant: 'neutral' },
  sent: { label: 'Wyslana', variant: 'info' },
  viewed: { label: 'Obejrzana', variant: 'info' },
  accepted: { label: 'Zaakceptowana', variant: 'success' },
  rejected: { label: 'Odrzucona', variant: 'error' },
  expired: { label: 'Wygasla', variant: 'warning' },
};

function fmtPLN(v: number) {
  return v.toLocaleString('pl-PL', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function fmtDate(ts: { seconds: number } | null | undefined): string {
  if (!ts) return '\u2014';
  return new Date(ts.seconds * 1000).toLocaleDateString('pl-PL');
}

export default function CrmDashboardPage() {
  const { data, loading } = useCrmDashboard();
  const { data: dealsData, loading: dealsLoading } = useCrmDeals();
  const { data: quotesData, loading: quotesLoading } = useCrmQuotes();

  type DealRow = { id: string; name: string; companyName: string; value: number; status: string; stageName: string; updatedAt?: { seconds: number } };
  type QuoteRow = { id: string; quoteNumber: string; title: string; status: string; totalGross: number; validUntil: { seconds: number } };

  const recentDeals = ((dealsData.deals ?? []) as DealRow[]).slice(0, 5);
  const recentQuotes = ((quotesData.quotes ?? []) as QuoteRow[]).slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div>
          <h1 className="font-display text-2xl font-bold text-soil-900">CRM Dashboard</h1>
          <p className="font-body text-sm text-soil-500 mt-1">
            Przeglad pipeline&apos;u i statystyki sprzedazy.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/crm/deals" className="px-4 py-2 bg-white border border-soil-200 text-soil-700 rounded-lg text-sm font-body hover:bg-soil-50 transition-colors">
            Kanban
          </Link>
          <Link href="/crm/deals/list" className="px-4 py-2 bg-white border border-soil-200 text-soil-700 rounded-lg text-sm font-body hover:bg-soil-50 transition-colors">
            Lista transakcji
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Otwarte transakcje', value: data.openDeals, desc: 'Aktywne w pipeline', format: 'number', href: '/crm/deals' },
          { label: 'Wartosc pipeline', value: data.pipelineValue, desc: 'Laczna wartosc otwartych', format: 'pln', href: '/crm/deals' },
          { label: 'Wygrane (miesiac)', value: data.wonThisMonth, desc: 'Zamkniete sukcesem', format: 'number', href: '/crm/deals/list' },
          { label: 'Przegrane (miesiac)', value: data.lostThisMonth, desc: 'Utracone szanse', format: 'number', href: '/crm/deals/list' },
        ].map((stat) => (
          <Link key={stat.label} href={stat.href} className={`bg-white rounded-xl border border-soil-200 shadow-sm p-5 hover:shadow-card-hover transition-shadow ${loading ? 'animate-pulse' : ''}`}>
            <p className="text-xs text-soil-500 font-body uppercase tracking-wider">{stat.label}</p>
            <p className="font-display text-2xl font-bold text-soil-900 mt-1">
              {loading ? '\u2014' : stat.format === 'pln'
                ? `${fmtPLN(stat.value)} PLN`
                : stat.value}
            </p>
            <p className="text-xs text-soil-400 font-body mt-1">{stat.desc}</p>
          </Link>
        ))}
      </div>

      {/* Pipeline by Stage breakdown */}
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-semibold text-soil-800">Pipeline &mdash; rozklad po etapach</h2>
          <Link href="/crm/deals" className="text-sm text-field-600 hover:text-field-700 font-body">
            Zobacz Kanban &rarr;
          </Link>
        </div>
        {data.dealsByStage.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {(data.dealsByStage as Array<{ stageId: string; stageName: string; count: number; value: number }>).map((stage) => (
              <div key={stage.stageId} className="bg-soil-50 rounded-lg p-3">
                <p className="text-xs text-soil-600 font-body font-medium">{stage.stageName}</p>
                <p className="font-mono text-lg font-bold text-soil-900 tabular-nums mt-1">{stage.count}</p>
                <p className="font-mono text-xs text-soil-500 tabular-nums">{fmtPLN(stage.value)} PLN</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-soil-400 font-body">Brak danych &mdash; dodaj transakcje aby zobaczyc statystyki.</p>
        )}
      </div>

      {/* Two-column: Recent deals + Recent quotes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Deals */}
        <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-soil-800">Ostatnie transakcje</h2>
            <Link href="/crm/deals/list" className="text-sm text-field-600 hover:text-field-700 font-body">
              Wszystkie &rarr;
            </Link>
          </div>
          {dealsLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-12 bg-soil-50 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : recentDeals.length === 0 ? (
            <p className="text-sm text-soil-400 font-body">Brak transakcji</p>
          ) : (
            <div className="divide-y divide-soil-100">
              {recentDeals.map((deal) => {
                const st = DEAL_STATUS[deal.status] ?? { label: deal.status, variant: 'neutral' as const };
                return (
                  <Link
                    key={deal.id}
                    href={`/crm/deals/${deal.id}`}
                    className="flex items-center justify-between py-3 hover:bg-soil-50 -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-soil-800 font-body truncate">{deal.name}</p>
                      <p className="text-xs text-soil-500 font-body mt-0.5">{deal.companyName} &middot; {deal.stageName}</p>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0 ml-4">
                      <span className="text-sm font-mono text-soil-700 tabular-nums">{fmtPLN(deal.value)} PLN</span>
                      <Badge variant={st.variant} size="sm">{st.label}</Badge>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Quotes */}
        <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold text-soil-800">Ostatnie oferty</h2>
          </div>
          {quotesLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-12 bg-soil-50 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : recentQuotes.length === 0 ? (
            <p className="text-sm text-soil-400 font-body">Brak ofert</p>
          ) : (
            <div className="divide-y divide-soil-100">
              {recentQuotes.map((q) => {
                const qs = Q_STATUS[q.status] ?? { label: q.status, variant: 'neutral' as const };
                return (
                  <Link
                    key={q.id}
                    href={`/crm/quotes/${q.id}`}
                    className="flex items-center justify-between py-3 hover:bg-soil-50 -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-soil-800 font-body truncate">
                        <span className="font-mono text-soil-500">{q.quoteNumber}</span> {q.title}
                      </p>
                      <p className="text-xs text-soil-500 font-body mt-0.5">Wazna do: {fmtDate(q.validUntil)}</p>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0 ml-4">
                      <span className="text-sm font-mono text-soil-700 tabular-nums">{fmtPLN(q.totalGross)} PLN</span>
                      <Badge variant={qs.variant} size="sm">{qs.label}</Badge>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Quick navigation cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Link href="/crm/contacts" className="bg-white rounded-xl border border-soil-200 shadow-sm p-5 hover:shadow-card-hover hover:border-field-300 transition-all group">
          <div className="text-2xl mb-2">&#x1F464;</div>
          <h3 className="font-display text-base font-semibold text-soil-800 group-hover:text-field-700">Kontakty</h3>
          <p className="text-xs text-soil-500 font-body mt-1">Baza kontaktow</p>
        </Link>
        <Link href="/crm/companies" className="bg-white rounded-xl border border-soil-200 shadow-sm p-5 hover:shadow-card-hover hover:border-field-300 transition-all group">
          <div className="text-2xl mb-2">&#x1F3E2;</div>
          <h3 className="font-display text-base font-semibold text-soil-800 group-hover:text-field-700">Firmy</h3>
          <p className="text-xs text-soil-500 font-body mt-1">Klienci i partnerzy</p>
        </Link>
        <Link href="/crm/products" className="bg-white rounded-xl border border-soil-200 shadow-sm p-5 hover:shadow-card-hover hover:border-field-300 transition-all group">
          <div className="text-2xl mb-2">&#x1F4E6;</div>
          <h3 className="font-display text-base font-semibold text-soil-800 group-hover:text-field-700">Produkty</h3>
          <p className="text-xs text-soil-500 font-body mt-1">Katalog uslug</p>
        </Link>
        <Link href="/crm/settings" className="bg-white rounded-xl border border-soil-200 shadow-sm p-5 hover:shadow-card-hover hover:border-field-300 transition-all group">
          <div className="text-2xl mb-2">&#x2699;&#xFE0F;</div>
          <h3 className="font-display text-base font-semibold text-soil-800 group-hover:text-field-700">Ustawienia</h3>
          <p className="text-xs text-soil-500 font-body mt-1">Pipeline i etapy</p>
        </Link>
      </div>
    </div>
  );
}
