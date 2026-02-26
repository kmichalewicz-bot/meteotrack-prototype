'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useCallSessions } from '@/hooks/use-communication-calls';
import { Badge } from '@/components/ui/badge';

const STATUS_BADGE: Record<string, { label: string; variant: 'success' | 'warning' | 'info' }> = {
  ringing: { label: 'Dzwoni', variant: 'info' },
  in_progress: { label: 'W trakcie', variant: 'warning' },
  completed: { label: 'Zakonczone', variant: 'success' },
  failed: { label: 'Nieudane', variant: 'warning' },
  missed: { label: 'Nieodebrane', variant: 'info' },
};

const SENTIMENT_COLOR: Record<string, string> = {
  positive: 'bg-green-100 text-green-700',
  neutral: 'bg-yellow-100 text-yellow-700',
  negative: 'bg-red-100 text-red-700',
};

function fmtDate(ts: { seconds: number } | null | undefined): string {
  if (!ts) return '\u2014';
  return new Date((ts as { seconds: number }).seconds * 1000).toLocaleString('pl-PL');
}

function fmtDuration(seconds: number | null): string {
  if (seconds == null) return '\u2014';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function CallsPage() {
  const [directionFilter, setDirectionFilter] = useState('');
  const { data, loading, error } = useCallSessions();

  const filteredSessions = directionFilter
    ? data.sessions.filter((s) => s.direction === directionFilter)
    : data.sessions;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/communication" className="text-soil-400 hover:text-soil-600">&larr;</Link>
          <div>
            <h1 className="font-display text-2xl font-bold text-soil-900">Polaczenia</h1>
            <p className="font-body text-sm text-soil-500 mt-1">Historia polaczen glosowych</p>
          </div>
        </div>
        <Link href="/communication/agent-panel"
          className="px-4 py-2 bg-field-600 text-white rounded-lg text-sm font-body font-medium hover:bg-field-700">
          Panel agenta
        </Link>
      </div>

      {/* Filter */}
      <div className="flex gap-3">
        <select value={directionFilter} onChange={(e) => setDirectionFilter(e.target.value)}
          className="border border-soil-200 rounded-lg px-3 py-2 text-sm font-body">
          <option value="">Wszystkie kierunki</option>
          <option value="outbound">Wychodzace</option>
          <option value="inbound">Przychodzace</option>
        </select>
      </div>

      {error && (
        <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm font-body">{error}</div>
      )}

      {loading && (
        <div className="text-center py-12 text-soil-400 font-body">Ladowanie polaczen...</div>
      )}

      {!loading && filteredSessions.length === 0 && (
        <div className="bg-white rounded-xl border border-soil-200 p-12 text-center">
          <p className="text-soil-600 font-body text-lg mb-2">Brak polaczen</p>
          <p className="text-sm text-soil-400 font-body">
            Polaczenia pojawia sie po rozpoczeciu rozmow z kontaktami.
          </p>
        </div>
      )}

      {!loading && filteredSessions.length > 0 && (
        <div className="bg-white rounded-xl border border-soil-200 shadow-sm divide-y divide-soil-100">
          {filteredSessions.map((call) => {
            const st = STATUS_BADGE[call.status] ?? { label: call.status, variant: 'info' as const };
            return (
              <Link key={call.id} href={`/communication/calls/${call.id}`}
                className="flex items-center gap-4 p-4 hover:bg-soil-50 transition-colors">
                {/* Direction icon */}
                <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${
                  call.direction === 'outbound' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'
                }`}>
                  {call.direction === 'outbound' ? '\u2197' : '\u2199'}
                </div>

                {/* Contact */}
                <div className="flex-1 min-w-0">
                  <span className="font-body font-medium text-soil-800">{call.contactName}</span>
                  <p className="font-mono text-xs text-soil-400">{call.contactPhone}</p>
                </div>

                {/* Duration */}
                <div className="text-center">
                  <p className="font-mono text-sm text-soil-700">{fmtDuration(call.durationSeconds)}</p>
                </div>

                {/* Sentiment */}
                {call.sentimentLabel && (
                  <span className={`px-2 py-0.5 text-xs font-body rounded-full ${SENTIMENT_COLOR[call.sentimentLabel] ?? ''}`}>
                    {call.sentimentLabel}
                  </span>
                )}

                {/* Status + date */}
                <div className="flex-shrink-0 text-right">
                  <Badge variant={st.variant} size="sm">{st.label}</Badge>
                  <p className="font-mono text-xs text-soil-400 mt-1">
                    {fmtDate(call.createdAt as { seconds: number } | null)}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {!loading && data.total > 0 && (
        <p className="text-xs text-soil-400 font-body text-right">
          Razem: {data.total} polaczen
        </p>
      )}
    </div>
  );
}
