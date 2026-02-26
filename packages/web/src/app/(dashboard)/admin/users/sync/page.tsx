'use client';

import { useState, useCallback, useEffect } from 'react';
import {
  callAdminGetSyncDashboard,
  callAdminTriggerSyncScan,
  callAdminFixSyncOrphan,
} from '@/lib/firebase-callable';
import type { SyncDashboardData, SyncOrphan } from '@/lib/firebase-callable';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDate(ts: { seconds?: number; _seconds?: number } | null): string {
  if (!ts) return '—';
  const secs = ts.seconds ?? ts._seconds;
  if (secs == null) return '—';
  return new Date(secs * 1000).toLocaleString('pl-PL');
}

function OrphanTypeBadge({ type }: { type: string }) {
  const styles: Record<string, string> = {
    workos_orphan: 'bg-harvest-100 text-harvest-700',
    firebase_orphan: 'bg-sky-100 text-sky-700',
    mismatch: 'bg-amber-100 text-amber-700',
  };
  const labels: Record<string, string> = {
    workos_orphan: 'Sierota WorkOS',
    firebase_orphan: 'Sierota Firebase',
    mismatch: 'Niezgodnosc',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${styles[type] ?? 'bg-soil-100 text-soil-600'}`}>
      {labels[type] ?? type}
    </span>
  );
}

function StatCard({ label, value, color }: { label: string; value: number | string; color: string }) {
  return (
    <div className="bg-white rounded-xl border border-soil-200 p-5">
      <p className="text-sm text-soil-500 font-body">{label}</p>
      <p className={`text-2xl font-display font-bold mt-1 ${color}`}>{value}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function AdminSyncPage() {
  const [dashboard, setDashboard] = useState<SyncDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const [confirm, setConfirm] = useState<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    variant: 'danger' | 'primary';
    action: () => Promise<void>;
  }>({ open: false, title: '', message: '', confirmLabel: '', variant: 'primary', action: async () => {} });

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await callAdminGetSyncDashboard();
      setDashboard(res.data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Blad ladowania synchronizacji');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleScan = useCallback(async () => {
    setScanning(true);
    try {
      const res = await callAdminTriggerSyncScan();
      setToast({
        type: 'success',
        message: `Skan zakonczony: ${res.data.synced} zsynchronizowanych, ${res.data.orphans_found} sierot`,
      });
      await fetchDashboard();
    } catch (err: unknown) {
      setToast({ type: 'error', message: err instanceof Error ? err.message : 'Blad skanowania' });
    } finally {
      setScanning(false);
    }
  }, [fetchDashboard]);

  const handleFixOrphan = useCallback((orphan: SyncOrphan, action: 'create_in_firebase' | 'create_in_workos' | 'delete_orphan') => {
    const actionLabels = {
      create_in_firebase: 'Utworz w Firebase',
      create_in_workos: 'Wyczysc referencje WorkOS',
      delete_orphan: 'Usun sierote',
    };
    setConfirm({
      open: true,
      title: actionLabels[action],
      message: `Czy na pewno chcesz wykonac akcje "${actionLabels[action]}" dla ${orphan.email || orphan.uid}?`,
      confirmLabel: actionLabels[action],
      variant: action === 'delete_orphan' ? 'danger' : 'primary',
      action: async () => {
        setActionLoading(orphan.uid);
        try {
          const res = await callAdminFixSyncOrphan({ sync_doc_id: orphan.uid, action });
          setToast({ type: 'success', message: res.data.action_taken });
          await fetchDashboard();
        } catch (err: unknown) {
          setToast({ type: 'error', message: err instanceof Error ? err.message : 'Blad naprawy' });
        } finally {
          setActionLoading(null);
        }
      },
    });
  }, [fetchDashboard]);

  const executeConfirm = useCallback(async () => {
    try {
      await confirm.action();
    } finally {
      setConfirm((c) => ({ ...c, open: false }));
    }
  }, [confirm]);

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-sm font-medium ${
          toast.type === 'success'
            ? 'bg-field-100 text-field-800 border border-field-200'
            : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          {toast.message}
        </div>
      )}

      <ConfirmDialog
        open={confirm.open}
        title={confirm.title}
        message={confirm.message}
        confirmLabel={confirm.confirmLabel}
        confirmVariant={confirm.variant}
        onConfirm={executeConfirm}
        onCancel={() => setConfirm((c) => ({ ...c, open: false }))}
        loading={actionLoading !== null}
      />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-soil-900">Synchronizacja WorkOS</h1>
          <p className="font-body text-sm text-soil-500 mt-1">
            Status synchronizacji miedzy WorkOS, Firebase Auth i Firestore.
          </p>
        </div>
        <button
          onClick={handleScan}
          disabled={scanning}
          className="px-4 py-2 rounded-lg bg-field-600 text-white text-sm font-medium hover:bg-field-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {scanning ? 'Skanowanie...' : 'Skanuj teraz'}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-soil-200 p-5">
              <div className="h-4 w-24 bg-soil-100 rounded animate-pulse" />
              <div className="h-8 w-16 bg-soil-100 rounded animate-pulse mt-2" />
            </div>
          ))}
        </div>
      ) : dashboard ? (
        <>
          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <StatCard label="Firebase users" value={dashboard.firebase_count} color="text-sky-700" />
            <StatCard label="WorkOS users" value={dashboard.workos_count} color="text-purple-700" />
            <StatCard label="Zsynchronizowane" value={dashboard.synced} color="text-field-700" />
            <StatCard label="Sieroty / Niezgodnosci" value={dashboard.orphans.length} color={dashboard.orphans.length > 0 ? 'text-harvest-700' : 'text-field-700'} />
          </div>

          {/* Last scan info */}
          <div className="text-sm text-soil-500">
            Ostatni skan: {dashboard.last_scan_at ? formatDate(dashboard.last_scan_at) : 'Nigdy'}
          </div>

          {/* Orphans table */}
          {dashboard.orphans.length > 0 && (
            <div className="bg-white rounded-xl border border-soil-200 overflow-hidden">
              <div className="px-5 py-3 border-b border-soil-100">
                <h2 className="font-display text-lg font-semibold text-soil-900">
                  Sieroty i niezgodnosci ({dashboard.orphans.length})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-soil-100">
                      <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">ID</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Email</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Typ</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">WorkOS ID</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Szczegoly</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Ostatni skan</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Akcje</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.orphans.map((orphan) => (
                      <tr key={orphan.uid} className="border-b border-soil-50 hover:bg-soil-50/50">
                        <td className="px-5 py-3 text-xs text-soil-600 font-mono">{orphan.uid.slice(0, 12)}...</td>
                        <td className="px-5 py-3 text-sm text-soil-700">{orphan.email || '—'}</td>
                        <td className="px-5 py-3"><OrphanTypeBadge type={orphan.type} /></td>
                        <td className="px-5 py-3 text-xs text-soil-500 font-mono">
                          {orphan.workos_user_id ? `${orphan.workos_user_id.slice(0, 16)}...` : '—'}
                        </td>
                        <td className="px-5 py-3 text-xs text-soil-500">
                          {orphan.mismatch_details.length > 0 ? orphan.mismatch_details.join(', ') : '—'}
                        </td>
                        <td className="px-5 py-3 text-xs text-soil-500">{formatDate(orphan.last_checked_at)}</td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            {orphan.type === 'workos_orphan' && (
                              <button
                                onClick={() => handleFixOrphan(orphan, 'create_in_firebase')}
                                disabled={actionLoading === orphan.uid}
                                className="text-xs font-medium text-field-600 hover:text-field-800 disabled:opacity-50"
                              >
                                Utworz w Firebase
                              </button>
                            )}
                            {orphan.type === 'firebase_orphan' && (
                              <button
                                onClick={() => handleFixOrphan(orphan, 'create_in_workos')}
                                disabled={actionLoading === orphan.uid}
                                className="text-xs font-medium text-field-600 hover:text-field-800 disabled:opacity-50"
                              >
                                Wyczysc ref.
                              </button>
                            )}
                            <button
                              onClick={() => handleFixOrphan(orphan, 'delete_orphan')}
                              disabled={actionLoading === orphan.uid}
                              className="text-xs font-medium text-harvest-600 hover:text-harvest-800 disabled:opacity-50"
                            >
                              Usun
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {dashboard.orphans.length === 0 && (
            <div className="bg-field-50 border border-field-200 rounded-xl p-8 text-center">
              <p className="text-field-700 font-medium">Wszystko zsynchronizowane</p>
              <p className="text-field-600 text-sm mt-1">Nie wykryto sierot ani niezgodnosci.</p>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
