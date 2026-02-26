'use client';

import { useState, useCallback, useEffect } from 'react';
import Link from 'next/link';
import {
  callAdminGetRetentionDashboard,
  callAdminBulkPurge,
  callAdminTriggerRetentionScan,
} from '@/lib/firebase-callable';
import type { RetentionDashboardData, RetentionAccount } from '@/lib/firebase-callable';
import { StatusBadge, TypeBadge } from '@/components/admin/user-badges';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getSecs(ts: { seconds?: number; _seconds?: number } | null): number | null {
  if (!ts) return null;
  return ts.seconds ?? ts._seconds ?? null;
}

function formatDate(ts: { seconds?: number; _seconds?: number } | null): string {
  const secs = getSecs(ts);
  if (secs == null) return '—';
  return new Date(secs * 1000).toLocaleDateString('pl-PL');
}

function daysSince(ts: { seconds?: number; _seconds?: number } | null): number {
  const secs = getSecs(ts);
  if (secs == null) return 0;
  const diff = Date.now() - secs * 1000;
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

function retentionCountdown(ts: { seconds?: number; _seconds?: number } | null): string {
  const secs = getSecs(ts);
  if (secs == null) return '—';
  const target = new Date(secs * 1000);
  const now = new Date();
  if (target <= now) return 'Mozna usunac';
  const diffMs = target.getTime() - now.getTime();
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const years = Math.floor(days / 365);
  const remainingDays = days % 365;
  if (years > 0) return `${years}l ${remainingDays}d`;
  return `${days}d`;
}

function StatCard({ label, value, color, sub }: { label: string; value: number | string; color: string; sub?: string }) {
  return (
    <div className="bg-white rounded-xl border border-soil-200 p-5">
      <p className="text-sm text-soil-500 font-body">{label}</p>
      <p className={`text-2xl font-display font-bold mt-1 ${color}`}>{value}</p>
      {sub && <p className="text-xs text-soil-400 mt-0.5">{sub}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function AdminRetentionPage() {
  const [dashboard, setDashboard] = useState<RetentionDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [purging, setPurging] = useState(false);
  const [scanning, setScanning] = useState(false);

  const [confirm, setConfirm] = useState<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    variant: 'danger' | 'primary';
    action: () => Promise<void>;
  }>({ open: false, title: '', message: '', confirmLabel: '', variant: 'danger', action: async () => {} });

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await callAdminGetRetentionDashboard();
      setDashboard(res.data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Blad ladowania retencji');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleScan = useCallback(async () => {
    setScanning(true);
    try {
      const res = await callAdminTriggerRetentionScan();
      setToast({
        type: 'success',
        message: `Skan zakonczony: ${res.data.scanned} przeskanowanych, ${res.data.newly_eligible} nowo kwalifikujacych`,
      });
      await fetchDashboard();
    } catch (err: unknown) {
      setToast({ type: 'error', message: err instanceof Error ? err.message : 'Blad skanowania retencji' });
    } finally {
      setScanning(false);
    }
  }, [fetchDashboard]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const toggleSelect = useCallback((uid: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(uid)) next.delete(uid);
      else next.add(uid);
      return next;
    });
  }, []);

  const selectAllEligible = useCallback(() => {
    if (!dashboard) return;
    const eligible = dashboard.anonymized
      .filter((a) => a.retention_policy?.eligible_for_purge)
      .map((a) => a.uid);
    setSelected(new Set(eligible));
  }, [dashboard]);

  const handleBulkPurge = useCallback(() => {
    if (selected.size === 0) return;
    setConfirm({
      open: true,
      title: 'Bulk Purge',
      message: `Czy na pewno chcesz trwale usunac ${selected.size} kont? Tej operacji nie mozna cofnac.`,
      confirmLabel: `Usun ${selected.size} kont`,
      variant: 'danger',
      action: async () => {
        setPurging(true);
        try {
          const res = await callAdminBulkPurge({ uids: Array.from(selected) });
          setToast({
            type: 'success',
            message: `Purge: ${res.data.purged} usunieto, ${res.data.skipped} pominieto`,
          });
          setSelected(new Set());
          await fetchDashboard();
        } catch (err: unknown) {
          setToast({ type: 'error', message: err instanceof Error ? err.message : 'Blad purge' });
        } finally {
          setPurging(false);
        }
      },
    });
  }, [selected, fetchDashboard]);

  const executeConfirm = useCallback(async () => {
    try {
      await confirm.action();
    } finally {
      setConfirm((c) => ({ ...c, open: false }));
    }
  }, [confirm]);

  const renderAccountRow = (account: RetentionAccount, showRetention: boolean) => (
    <tr key={account.uid} className="border-b border-soil-50 hover:bg-soil-50/50">
      {showRetention && account.retention_policy?.eligible_for_purge && (
        <td className="px-5 py-3">
          <input
            type="checkbox"
            checked={selected.has(account.uid)}
            onChange={() => toggleSelect(account.uid)}
            className="rounded border-soil-300 text-field-600 focus:ring-field-500"
          />
        </td>
      )}
      {showRetention && !account.retention_policy?.eligible_for_purge && (
        <td className="px-5 py-3" />
      )}
      <td className="px-5 py-3 text-sm font-medium text-soil-900">
        <Link href={`/admin/users/${account.uid}`} className="hover:text-field-700 hover:underline">
          {account.display_name || '—'}
        </Link>
      </td>
      <td className="px-5 py-3 text-sm text-soil-600">{account.email}</td>
      <td className="px-5 py-3"><TypeBadge userType={account.user_type} /></td>
      <td className="px-5 py-3"><StatusBadge status={account.account_status} /></td>
      {!showRetention && (
        <td className="px-5 py-3 text-sm text-soil-500">
          {daysSince(account.deletion_requested_at)} dni temu
        </td>
      )}
      {showRetention && (
        <>
          <td className="px-5 py-3 text-sm text-soil-500">{formatDate(account.anonymized_at)}</td>
          <td className="px-5 py-3 text-xs text-soil-600">
            {account.retention_policy?.legal_basis ?? '—'}
          </td>
          <td className="px-5 py-3">
            {account.retention_policy?.eligible_for_purge ? (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-field-100 text-field-700">
                Mozna usunac
              </span>
            ) : (
              <span className="text-xs text-soil-500">
                {retentionCountdown(account.retention_policy?.min_retention_until ?? null)}
              </span>
            )}
          </td>
        </>
      )}
    </tr>
  );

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
        loading={purging}
      />

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-soil-900">Retencja danych</h1>
          <p className="font-body text-sm text-soil-500 mt-1">
            Zarzadzanie retencja danych zgodnie z wymogami prawnymi PL/EU.
          </p>
        </div>
        <button
          onClick={handleScan}
          disabled={scanning}
          className="px-4 py-2 rounded-lg bg-field-600 text-white text-sm font-medium hover:bg-field-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {scanning ? 'Skanowanie...' : 'Skanuj retencje'}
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
            <StatCard
              label="Oczekujace na kasowanie"
              value={dashboard.pending_deletion.length}
              color="text-amber-600"
            />
            <StatCard
              label="Zanonimizowane"
              value={dashboard.anonymized.length}
              color="text-soil-700"
            />
            <StatCard
              label="Gotowe do purge"
              value={dashboard.eligible_for_purge}
              color={dashboard.eligible_for_purge > 0 ? 'text-harvest-700' : 'text-field-700'}
            />
            <StatCard
              label="Ostatni skan"
              value={dashboard.last_scan_at ? formatDate(dashboard.last_scan_at) : 'Nigdy'}
              color="text-soil-600"
              sub="Automatyczny: pon. 02:00"
            />
          </div>

          {/* Pending deletion */}
          {dashboard.pending_deletion.length > 0 && (
            <div className="bg-white rounded-xl border border-soil-200 overflow-hidden">
              <div className="px-5 py-3 border-b border-soil-100">
                <h2 className="font-display text-lg font-semibold text-soil-900">
                  Oczekujace na kasowanie ({dashboard.pending_deletion.length})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-soil-100">
                      <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Nazwa</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Email</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Typ</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Status</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Czas oczekiwania</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.pending_deletion.map((a) => renderAccountRow(a, false))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Anonymized with retention */}
          {dashboard.anonymized.length > 0 && (
            <div className="bg-white rounded-xl border border-soil-200 overflow-hidden">
              <div className="px-5 py-3 border-b border-soil-100 flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-soil-900">
                  Zanonimizowane konta ({dashboard.anonymized.length})
                </h2>
                <div className="flex items-center gap-2">
                  {dashboard.eligible_for_purge > 0 && (
                    <>
                      <button
                        onClick={selectAllEligible}
                        className="text-xs text-field-600 hover:text-field-800 font-medium"
                      >
                        Zaznacz kwalifikujace
                      </button>
                      <button
                        onClick={handleBulkPurge}
                        disabled={selected.size === 0 || purging}
                        className="px-3 py-1.5 rounded-lg bg-harvest-600 text-white text-xs font-medium hover:bg-harvest-700 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {purging ? 'Usuwanie...' : `Purge (${selected.size})`}
                      </button>
                    </>
                  )}
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-soil-100">
                      <th className="px-5 py-3 w-10" />
                      <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Nazwa</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Email</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Typ</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Status</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Anonimizacja</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Podstawa prawna</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Retencja</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.anonymized.map((a) => renderAccountRow(a, true))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Legal basis reference */}
          <div className="bg-soil-50 rounded-xl border border-soil-200 p-5">
            <h3 className="font-display text-sm font-semibold text-soil-700 mb-3">Podstawy prawne retencji</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-soil-600">
              <div>
                <p className="font-medium text-soil-700">Pracownik (UoP)</p>
                <p>10 lat — Art. 94 pkt 9b Kodeks Pracy</p>
              </div>
              <div>
                <p className="font-medium text-soil-700">Kontrahent B2B</p>
                <p>5 lat — Art. 86+70 Ordynacja Podatkowa</p>
              </div>
              <div>
                <p className="font-medium text-soil-700">Rolnik / Klient</p>
                <p>6 lat — Art. 118 Kodeks Cywilny</p>
              </div>
            </div>
          </div>

          {dashboard.pending_deletion.length === 0 && dashboard.anonymized.length === 0 && (
            <div className="bg-field-50 border border-field-200 rounded-xl p-8 text-center">
              <p className="text-field-700 font-medium">Brak kont do przegladu</p>
              <p className="text-field-600 text-sm mt-1">Nie ma kont oczekujacych na kasowanie ani zanonimizowanych.</p>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
