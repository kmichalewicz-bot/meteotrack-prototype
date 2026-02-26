'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAgentStatuses } from '@/hooks/use-communication-calls';
import { callCommUpdateAgentStatus } from '@/lib/firebase-callable';
import { Badge } from '@/components/ui/badge';

const STATUS_OPTIONS: Array<{ value: 'available' | 'away' | 'offline'; label: string; color: string }> = [
  { value: 'available', label: 'Dostepny', color: 'bg-green-500' },
  { value: 'away', label: 'Zaraz wracam', color: 'bg-yellow-500' },
  { value: 'offline', label: 'Offline', color: 'bg-soil-400' },
];

const AGENT_STATUS_BADGE: Record<string, { label: string; variant: 'success' | 'warning' | 'info' }> = {
  available: { label: 'Dostepny', variant: 'success' },
  busy: { label: 'Rozmawia', variant: 'warning' },
  away: { label: 'Zaraz wracam', variant: 'info' },
  offline: { label: 'Offline', variant: 'info' },
};

function fmtDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export default function AgentPanelPage() {
  const { data, loading, error, refetch } = useAgentStatuses();
  const [updating, setUpdating] = useState(false);
  const [currentStatus, setCurrentStatus] = useState<string>('offline');

  async function handleStatusChange(status: 'available' | 'away' | 'offline') {
    setUpdating(true);
    try {
      await callCommUpdateAgentStatus({ status });
      setCurrentStatus(status);
      refetch();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Blad aktualizacji statusu');
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/communication" className="text-soil-400 hover:text-soil-600">&larr;</Link>
          <div>
            <h1 className="font-display text-2xl font-bold text-soil-900">Panel agenta</h1>
            <p className="font-body text-sm text-soil-500 mt-1">Zarzadzaj statusem i monitoruj aktywnosc</p>
          </div>
        </div>
        <Link href="/communication/calls"
          className="px-4 py-2 bg-white border border-soil-200 text-soil-700 rounded-lg text-sm font-body hover:bg-soil-50">
          Historia polaczen
        </Link>
      </div>

      {/* Status toggle */}
      <div className="bg-white rounded-xl border border-soil-200 p-6 shadow-sm">
        <h2 className="font-display text-lg font-semibold text-soil-800 mb-4">Twoj status</h2>
        <div className="flex gap-3">
          {STATUS_OPTIONS.map((opt) => (
            <button key={opt.value} onClick={() => handleStatusChange(opt.value)}
              disabled={updating}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-body font-medium transition-colors ${
                currentStatus === opt.value
                  ? 'bg-field-600 text-white'
                  : 'bg-white border border-soil-200 text-soil-700 hover:bg-soil-50'
              } disabled:opacity-50`}>
              <span className={`w-2.5 h-2.5 rounded-full ${opt.color}`} />
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm font-body">{error}</div>
      )}

      {loading && (
        <div className="text-center py-8 text-soil-400 font-body">Ladowanie statusow agentow...</div>
      )}

      {/* Active agents */}
      {!loading && (
        <div className="bg-white rounded-xl border border-soil-200 shadow-sm">
          <div className="p-4 border-b border-soil-100">
            <h2 className="font-display text-lg font-semibold text-soil-800">
              Aktywni agenci ({data.agents.length})
            </h2>
          </div>

          {data.agents.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-soil-400 font-body">Brak aktywnych agentow</p>
            </div>
          ) : (
            <div className="divide-y divide-soil-100">
              {data.agents.map((agent) => {
                const st = AGENT_STATUS_BADGE[agent.status] ?? { label: agent.status, variant: 'info' as const };
                return (
                  <div key={agent.userId} className="flex items-center gap-4 p-4">
                    <div className="w-10 h-10 rounded-full bg-field-100 flex items-center justify-center">
                      <span className="text-sm font-medium text-field-800 font-body">
                        {agent.userId.charAt(0).toUpperCase()}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <span className="font-body font-medium text-soil-800">{agent.userId}</span>
                      {agent.currentCallSessionId && (
                        <p className="font-mono text-xs text-soil-400">
                          Rozmowa: {agent.currentCallSessionId}
                        </p>
                      )}
                    </div>

                    <Badge variant={st.variant} size="sm">{st.label}</Badge>

                    <div className="text-right">
                      <p className="font-mono text-sm text-soil-700">{agent.dailyCallCount} polaczen</p>
                      <p className="font-mono text-xs text-soil-400">{fmtDuration(agent.dailyTalkTimeSeconds)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
