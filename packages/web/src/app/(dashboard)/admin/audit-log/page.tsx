'use client';

import { useState, useCallback, useEffect } from 'react';
import { callAdminGetAuditLogs } from '@/lib/firebase-callable';
import type { AuditLogEntry } from '@/lib/firebase-callable';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDateTime(ts: { seconds?: number; _seconds?: number } | null): string {
  if (!ts) return '—';
  const secs = ts.seconds ?? ts._seconds;
  if (secs == null) return '—';
  return new Date(secs * 1000).toLocaleString('pl-PL', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit',
  });
}

const EVENT_LABELS: Record<string, string> = {
  admin_user_detail_viewed: 'Podglad profilu',
  user_suspended_by_admin: 'Zawieszenie konta',
  user_reactivated_by_admin: 'Przywrocenie konta',
  profile_updated: 'Edycja profilu',
  staff_role_changed: 'Zmiana roli',
  staff_offboarding_initiated: 'Offboarding staff',
  account_deleted: 'Kasowanie konta',
  sessions_revoked_by_admin: 'Wylogowanie',
  workos_sync_scan_triggered: 'Skan WorkOS',
  sync_orphan_fixed: 'Naprawa sieroty',
  bulk_purge_executed: 'Bulk purge',
};

function EventBadge({ eventType }: { eventType: string }) {
  const dangerEvents = ['user_suspended_by_admin', 'account_deleted', 'bulk_purge_executed', 'staff_offboarding_initiated'];
  const isDanger = dangerEvents.includes(eventType);
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
      isDanger ? 'bg-red-100 text-red-700' : 'bg-soil-100 text-soil-600'
    }`}>
      {EVENT_LABELS[eventType] ?? eventType}
    </span>
  );
}

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 8 }).map((_, i) => (
        <tr key={i} className="border-b border-soil-50">
          <td className="px-5 py-3"><div className="h-4 w-28 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-5 py-3"><div className="h-4 w-24 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-5 py-3"><div className="h-4 w-20 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-5 py-3"><div className="h-4 w-20 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-5 py-3"><div className="h-4 w-32 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-5 py-3"><div className="h-4 w-16 bg-soil-100 rounded animate-pulse" /></td>
        </tr>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function AdminAuditLogPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  // Filters
  const [eventType, setEventType] = useState('');
  const [targetUid, setTargetUid] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  const fetchLogs = useCallback(async (cursor?: string) => {
    try {
      if (!cursor) setLoading(true);
      else setLoadingMore(true);
      setError(null);

      const res = await callAdminGetAuditLogs({
        event_type: eventType || undefined,
        target_uid: targetUid || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        limit: 50,
        cursor,
      });

      if (cursor) {
        setLogs((prev) => [...prev, ...res.data.logs]);
      } else {
        setLogs(res.data.logs);
      }
      setNextCursor(res.data.next_cursor);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Blad ladowania logow');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [eventType, targetUid, dateFrom, dateTo]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-bold text-soil-900">Dziennik audytu</h1>
        <p className="font-body text-sm text-soil-500 mt-1">
          Historia operacji administracyjnych.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={eventType}
          onChange={(e) => setEventType(e.target.value)}
          className="px-3 py-2 rounded-lg border border-soil-200 text-sm text-soil-700 bg-white focus:outline-none focus:ring-2 focus:ring-field-500"
        >
          <option value="">Wszystkie zdarzenia</option>
          {Object.entries(EVENT_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <input
          type="text"
          placeholder="UID uzytkownika..."
          value={targetUid}
          onChange={(e) => setTargetUid(e.target.value)}
          className="px-3 py-2 rounded-lg border border-soil-200 text-sm text-soil-700 bg-white focus:outline-none focus:ring-2 focus:ring-field-500 w-48"
        />
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="px-3 py-2 rounded-lg border border-soil-200 text-sm text-soil-700 bg-white focus:outline-none focus:ring-2 focus:ring-field-500"
        />
        <span className="text-sm text-soil-400">do</span>
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className="px-3 py-2 rounded-lg border border-soil-200 text-sm text-soil-700 bg-white focus:outline-none focus:ring-2 focus:ring-field-500"
        />
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border border-soil-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-soil-100">
                <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Data</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Zdarzenie</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Admin</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Cel</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">IP</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Szczegoly</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <SkeletonRows />
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-sm text-soil-500">
                    Brak zdarzen spelniajacych kryteria.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="border-b border-soil-50 hover:bg-soil-50/50">
                    <td className="px-5 py-3 text-xs text-soil-500 whitespace-nowrap">
                      {formatDateTime(log.created_at)}
                    </td>
                    <td className="px-5 py-3">
                      <EventBadge eventType={log.event_type} />
                    </td>
                    <td className="px-5 py-3 text-xs text-soil-600 font-mono">
                      {log.uid.slice(0, 12)}...
                    </td>
                    <td className="px-5 py-3 text-xs text-soil-600 font-mono">
                      {log.target_uid ? `${log.target_uid.slice(0, 12)}...` : '—'}
                    </td>
                    <td className="px-5 py-3 text-xs text-soil-500">{log.ip_address}</td>
                    <td className="px-5 py-3">
                      {log.metadata ? (
                        <button
                          onClick={() => setExpandedRow(expandedRow === log.id ? null : log.id)}
                          className="text-xs text-field-600 hover:text-field-800 font-medium"
                        >
                          {expandedRow === log.id ? 'Schowaj' : 'Pokaz'}
                        </button>
                      ) : (
                        <span className="text-xs text-soil-400">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Expanded metadata rows */}
        {expandedRow && logs.find((l) => l.id === expandedRow)?.metadata && (
          <div className="px-5 py-3 bg-soil-50 border-t border-soil-100">
            <pre className="text-xs text-soil-600 font-mono whitespace-pre-wrap">
              {JSON.stringify(logs.find((l) => l.id === expandedRow)!.metadata, null, 2)}
            </pre>
          </div>
        )}

        {/* Load more */}
        {nextCursor && (
          <div className="px-5 py-3 border-t border-soil-100 text-center">
            <button
              onClick={() => fetchLogs(nextCursor)}
              disabled={loadingMore}
              className="text-sm text-field-600 hover:text-field-800 font-medium disabled:opacity-50"
            >
              {loadingMore ? 'Ladowanie...' : 'Zaladuj wiecej'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
