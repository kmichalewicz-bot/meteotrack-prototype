'use client';

import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { callCrmGetSalesAnalytics } from '@/lib/firebase-callable';
import { useCrmDashboard } from '@/hooks/use-crm';
import { QuoteKpiCards, type QuoteStats } from '@/components/crm/dashboard/QuoteKpiCards';
import { OfferTrendChart } from '@/components/crm/dashboard/OfferTrendChart';
import { ProductCategoryChart } from '@/components/crm/dashboard/ProductCategoryChart';
import { PipelineChart } from '@/components/crm/dashboard/PipelineChart';
import { TopConsultantsTable } from '@/components/crm/dashboard/TopConsultantsTable';

interface AnalyticsData {
  totalCalls: number;
  totalDurationSeconds: number;
  avgDurationSeconds: number;
  avgSentimentScore: number | null;
  sentimentDistribution: { positive: number; neutral: number; negative: number };
  recentCalls: Array<{
    id: string; contactId: string | null; subject: string;
    callDuration: number | null; callDirection: string | null;
    sentimentScore: number | null; sentimentLabel: string | null;
    createdAt: { seconds: number } | null;
  }>;
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function formatDate(ts: { seconds: number } | null | undefined): string {
  if (!ts) return '\u2014';
  return new Date(ts.seconds * 1000).toLocaleDateString('pl-PL');
}

const SENTIMENT_BADGE: Record<string, { variant: 'success' | 'warning' | 'error'; label: string }> = {
  positive: { variant: 'success', label: 'Pozytywny' },
  neutral: { variant: 'warning', label: 'Neutralny' },
  negative: { variant: 'error', label: 'Negatywny' },
};

export function AnalyticsClient() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    callCrmGetSalesAnalytics()
      .then((res) => setData(res.data as AnalyticsData))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="font-body text-soil-500 animate-pulse">Wczytywanie analityki...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-red-700 font-body">
        Nie udalo sie wczytac danych: {error ?? 'Brak danych'}
      </div>
    );
  }

  const total = data.sentimentDistribution.positive + data.sentimentDistribution.neutral + data.sentimentDistribution.negative;
  const pctPositive = total > 0 ? Math.round((data.sentimentDistribution.positive / total) * 100) : 0;
  const pctNeutral = total > 0 ? Math.round((data.sentimentDistribution.neutral / total) * 100) : 0;
  const pctNegative = total > 0 ? Math.round((data.sentimentDistribution.negative / total) * 100) : 0;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-soil-900">Analityka sprzedazy</h1>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Laczna liczba rozmow" value={String(data.totalCalls)} />
        <KpiCard label="Laczny czas rozmow" value={formatDuration(data.totalDurationSeconds)} />
        <KpiCard label="Sr. czas rozmowy" value={formatDuration(data.avgDurationSeconds)} />
        <KpiCard
          label="Sr. sentyment"
          value={data.avgSentimentScore != null ? String(data.avgSentimentScore) : '\u2014'}
          valueColor={
            data.avgSentimentScore != null
              ? data.avgSentimentScore >= 65 ? 'text-green-600' : data.avgSentimentScore <= 35 ? 'text-red-600' : 'text-yellow-600'
              : undefined
          }
        />
      </div>

      {/* Sentiment Distribution */}
      {total > 0 && (
        <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
          <h2 className="font-display text-lg font-semibold text-soil-800 mb-4">Rozklad sentymentu</h2>
          <div className="flex rounded-full overflow-hidden h-6 bg-soil-100">
            {pctPositive > 0 && (
              <div className="bg-green-400 h-full flex items-center justify-center text-xs text-white font-body font-medium" style={{ width: `${pctPositive}%` }}>
                {pctPositive}%
              </div>
            )}
            {pctNeutral > 0 && (
              <div className="bg-yellow-400 h-full flex items-center justify-center text-xs text-white font-body font-medium" style={{ width: `${pctNeutral}%` }}>
                {pctNeutral}%
              </div>
            )}
            {pctNegative > 0 && (
              <div className="bg-red-400 h-full flex items-center justify-center text-xs text-white font-body font-medium" style={{ width: `${pctNegative}%` }}>
                {pctNegative}%
              </div>
            )}
          </div>
          <div className="flex gap-6 mt-3 text-sm font-body">
            <span className="text-green-600">Pozytywny: {data.sentimentDistribution.positive}</span>
            <span className="text-yellow-600">Neutralny: {data.sentimentDistribution.neutral}</span>
            <span className="text-red-600">Negatywny: {data.sentimentDistribution.negative}</span>
          </div>
        </div>
      )}

      {/* Recent Calls Table */}
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
        <h2 className="font-display text-lg font-semibold text-soil-800 mb-4">Ostatnie rozmowy</h2>
        {data.recentCalls.length === 0 ? (
          <p className="text-sm text-soil-500 font-body">Brak rozmow</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm font-body">
              <thead>
                <tr className="text-left text-xs text-soil-500 uppercase tracking-wider border-b border-soil-200">
                  <th className="pb-2 pr-4">Temat</th>
                  <th className="pb-2 pr-4">Kierunek</th>
                  <th className="pb-2 pr-4">Czas</th>
                  <th className="pb-2 pr-4">Sentyment</th>
                  <th className="pb-2">Data</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-soil-100">
                {data.recentCalls.map((call) => {
                  const sb = call.sentimentLabel ? SENTIMENT_BADGE[call.sentimentLabel] : null;
                  return (
                    <tr key={call.id}>
                      <td className="py-2 pr-4 text-soil-800 truncate max-w-[200px]">{call.subject}</td>
                      <td className="py-2 pr-4">
                        <Badge variant="neutral" size="sm">
                          {call.callDirection === 'outbound' ? 'Wychodzaca' : 'Przychodzaca'}
                        </Badge>
                      </td>
                      <td className="py-2 pr-4 font-mono text-soil-600">
                        {call.callDuration != null ? formatDuration(call.callDuration) : '\u2014'}
                      </td>
                      <td className="py-2 pr-4">
                        {sb ? (
                          <Badge variant={sb.variant} size="sm">
                            {sb.label} ({call.sentimentScore})
                          </Badge>
                        ) : (
                          <span className="text-soil-400">{'\u2014'}</span>
                        )}
                      </td>
                      <td className="py-2 text-soil-500">{formatDate(call.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function KpiCard({ label, value, valueColor }: { label: string; value: string; valueColor?: string }) {
  return (
    <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-5">
      <p className="text-xs text-soil-500 font-body uppercase tracking-wider">{label}</p>
      <p className={`font-mono text-2xl font-bold mt-1 ${valueColor ?? 'text-soil-800'}`}>{value}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Offer Analytics Section
// ---------------------------------------------------------------------------

export function OfferAnalyticsSection() {
  const { data: dashboardData, loading } = useCrmDashboard();

  if (loading) {
    return (
      <div className="py-8 text-center">
        <p className="font-body text-soil-500 animate-pulse">Wczytywanie analityki ofert...</p>
      </div>
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const dashboard = dashboardData as any;
  const quoteStats = dashboard?.quoteStats;
  const topConsultants = dashboard?.topConsultants ?? [];
  const offerTrend = dashboard?.offerTrend ?? [];
  const productCategoryBreakdown = dashboard?.productCategoryBreakdown ?? [];
  const pipelineFunnel = dashboard?.pipelineFunnel ?? [];

  if (!quoteStats) return null;

  return (
    <div className="space-y-6 mt-10">
      <h2 className="font-display text-xl font-bold text-soil-900">Analityka ofert</h2>
      <QuoteKpiCards stats={quoteStats as QuoteStats} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <OfferTrendChart data={offerTrend} />
        <ProductCategoryChart data={productCategoryBreakdown} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <PipelineChart data={pipelineFunnel} />
        <TopConsultantsTable data={topConsultants} />
      </div>
    </div>
  );
}
