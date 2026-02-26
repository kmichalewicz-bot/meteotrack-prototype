'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useConversations } from '@/hooks/use-communication';
import { Badge } from '@/components/ui/badge';

const CHANNEL_ICON: Record<string, string> = {
  whatsapp: 'WA',
  sms: 'SMS',
  email: 'EM',
};

const CHANNEL_COLOR: Record<string, string> = {
  whatsapp: 'bg-green-100 text-green-700',
  sms: 'bg-blue-100 text-blue-700',
  email: 'bg-purple-100 text-purple-700',
};

const STATUS_BADGE: Record<string, { label: string; variant: 'success' | 'warning' | 'info' }> = {
  active: { label: 'Aktywna', variant: 'success' },
  archived: { label: 'Zarchiwizowana', variant: 'info' },
  closed: { label: 'Zamknieta', variant: 'warning' },
};

function fmtDate(ts: { seconds: number } | null | undefined): string {
  if (!ts) return '\u2014';
  return new Date((ts as { seconds: number }).seconds * 1000).toLocaleString('pl-PL');
}

export default function OpsCommunicationPage() {
  const [channelFilter, setChannelFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { data, loading, error, refetch } = useConversations({
    channel: channelFilter || undefined,
    status: statusFilter || undefined,
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-soil-900">Komunikacja</h1>
          <p className="font-body text-sm text-soil-500 mt-1">
            Konwersacje z klientami — WhatsApp, SMS, email
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/communication/templates"
            className="px-4 py-2 bg-white border border-soil-200 text-soil-700 rounded-lg text-sm font-body hover:bg-soil-50">
            Szablony
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3">
        <select value={channelFilter} onChange={(e) => setChannelFilter(e.target.value)}
          className="border border-soil-200 rounded-lg px-3 py-2 text-sm font-body">
          <option value="">Wszystkie kanaly</option>
          <option value="whatsapp">WhatsApp</option>
          <option value="sms">SMS</option>
          <option value="email">Email</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-soil-200 rounded-lg px-3 py-2 text-sm font-body">
          <option value="">Wszystkie statusy</option>
          <option value="active">Aktywne</option>
          <option value="archived">Zarchiwizowane</option>
          <option value="closed">Zamkniete</option>
        </select>
      </div>

      {/* Error */}
      {error && (
        <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm font-body">
          {error}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="text-center py-12 text-soil-400 font-body">Ladowanie konwersacji...</div>
      )}

      {/* Empty state */}
      {!loading && data.conversations.length === 0 && (
        <div className="bg-white rounded-xl border border-soil-200 p-12 text-center">
          <p className="text-soil-600 font-body text-lg mb-2">Brak konwersacji</p>
          <p className="text-sm text-soil-400 font-body">
            Konwersacje pojawia sie automatycznie po wyslaniu wiadomosci do kontaktu.
          </p>
        </div>
      )}

      {/* Conversation list */}
      {!loading && data.conversations.length > 0 && (
        <div className="bg-white rounded-xl border border-soil-200 shadow-sm divide-y divide-soil-100">
          {data.conversations.map((conv) => {
            const st = STATUS_BADGE[conv.status] ?? { label: conv.status, variant: 'info' as const };
            return (
              <Link key={conv.id} href={`/communication/${conv.id}`}
                className="flex items-center gap-4 p-4 hover:bg-soil-50 transition-colors">
                {/* Channel badge */}
                <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold ${CHANNEL_COLOR[conv.channel] ?? 'bg-soil-100 text-soil-600'}`}>
                  {CHANNEL_ICON[conv.channel] ?? conv.channel.slice(0, 2).toUpperCase()}
                </div>

                {/* Contact info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-body font-medium text-soil-800 truncate">{conv.contactName}</span>
                    {conv.unreadCount > 0 && (
                      <span className="flex-shrink-0 bg-field-600 text-white text-xs rounded-full px-2 py-0.5 font-mono">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                  <p className="font-body text-sm text-soil-500 truncate">
                    {conv.lastMessagePreview ?? 'Brak wiadomosci'}
                  </p>
                </div>

                {/* Meta */}
                <div className="flex-shrink-0 text-right">
                  <Badge variant={st.variant} size="sm">{st.label}</Badge>
                  <p className="font-mono text-xs text-soil-400 mt-1">
                    {fmtDate(conv.lastMessageAt as { seconds: number } | null)}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Total count */}
      {!loading && data.total > 0 && (
        <p className="text-xs text-soil-400 font-body text-right">
          Razem: {data.total} konwersacji
        </p>
      )}
    </div>
  );
}
