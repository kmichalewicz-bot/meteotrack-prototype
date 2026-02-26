'use client';

import { useState, useCallback, useEffect } from 'react';
import Link from 'next/link';
import {
  callAdminListAllUsers,
  callAdminChangeStaffRole,
  callAdminSuspendUser,
  callAdminRevokeUserSessions,
} from '@/lib/firebase-callable';
import type { AdminUserSummary } from '@/lib/firebase-callable';
import { StatusBadge } from '@/components/admin/user-badges';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDate(ts: { seconds?: number; _seconds?: number } | null): string {
  if (!ts) return '—';
  const secs = ts.seconds ?? ts._seconds;
  if (secs == null) return '—';
  return new Date(secs * 1000).toLocaleDateString('pl-PL');
}

const STAFF_ROLES = [
  { value: '', label: 'Wszystkie role' },
  { value: 'admin', label: 'Admin' },
  { value: 'sales', label: 'Sprzedaz' },
  { value: 'support', label: 'Wsparcie' },
  { value: 'ops', label: 'Operacje' },
  { value: 'lab', label: 'Laboratorium' },
  { value: 'field_lead', label: 'Koordynator polowy' },
  { value: 'finance', label: 'Finanse' },
];

const ROLE_OPTIONS = STAFF_ROLES.filter((r) => r.value !== '');

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 5 }).map((_, i) => (
        <tr key={i} className="border-b border-soil-50">
          <td className="px-5 py-3.5"><div className="h-4 w-32 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-5 py-3.5"><div className="h-4 w-44 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-5 py-3.5"><div className="h-4 w-20 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-5 py-3.5"><div className="h-4 w-16 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-5 py-3.5"><div className="h-4 w-20 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-5 py-3.5"><div className="h-4 w-24 bg-soil-100 rounded animate-pulse" /></td>
        </tr>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function AdminStaffPage() {
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [roleFilter, setRoleFilter] = useState('');
  const [search, setSearch] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [confirm, setConfirm] = useState<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    variant: 'danger' | 'primary';
    action: () => Promise<void>;
  }>({ open: false, title: '', message: '', confirmLabel: '', variant: 'primary', action: async () => {} });

  const fetchStaff = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await callAdminListAllUsers({
        user_type: 'staff',
        staff_role: roleFilter || undefined,
        search: search || undefined,
        limit: 100,
      });
      setUsers(res.data.users);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Blad ladowania pracownikow');
    } finally {
      setLoading(false);
    }
  }, [roleFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => fetchStaff(), search ? 400 : 0);
    return () => clearTimeout(timer);
  }, [fetchStaff, search]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleRoleChange = useCallback(async (uid: string, newRole: string) => {
    setActionLoading(uid);
    try {
      await callAdminChangeStaffRole({ uid, new_role: newRole });
      setToast({ type: 'success', message: `Rola zmieniona na: ${newRole}` });
      await fetchStaff();
    } catch (err: unknown) {
      setToast({ type: 'error', message: err instanceof Error ? err.message : 'Blad zmiany roli' });
    } finally {
      setActionLoading(null);
    }
  }, [fetchStaff]);

  const handleSuspend = useCallback((user: AdminUserSummary) => {
    const isSuspended = user.account_status === 'suspended';
    setConfirm({
      open: true,
      title: isSuspended ? 'Przywroc konto' : 'Zawies konto',
      message: `Czy na pewno chcesz ${isSuspended ? 'przywrocic' : 'zawiesic'} konto ${user.display_name}?`,
      confirmLabel: isSuspended ? 'Przywroc' : 'Zawies',
      variant: isSuspended ? 'primary' : 'danger',
      action: async () => {
        await callAdminSuspendUser({ uid: user.uid, action: isSuspended ? 'reactivate' : 'suspend' });
        setToast({ type: 'success', message: isSuspended ? 'Konto przywrocone' : 'Konto zawieszone' });
        await fetchStaff();
      },
    });
  }, [fetchStaff]);

  const handleRevoke = useCallback((user: AdminUserSummary) => {
    setConfirm({
      open: true,
      title: 'Wyloguj pracownika',
      message: `Czy na pewno chcesz wymusic wylogowanie ${user.display_name}?`,
      confirmLabel: 'Wyloguj',
      variant: 'primary',
      action: async () => {
        await callAdminRevokeUserSessions({ uid: user.uid });
        setToast({ type: 'success', message: 'Sesje uniewaznione' });
        await fetchStaff();
      },
    });
  }, [fetchStaff]);

  const executeConfirm = useCallback(async () => {
    setActionLoading('confirm');
    try {
      await confirm.action();
    } catch (err: unknown) {
      setToast({ type: 'error', message: err instanceof Error ? err.message : 'Blad operacji' });
    } finally {
      setActionLoading(null);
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
        loading={actionLoading === 'confirm'}
      />

      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-bold text-soil-900">Pracownicy</h1>
        <p className="font-body text-sm text-soil-500 mt-1">
          Zarzadzanie kontami pracownikow i ich rolami wewnetrznymi.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="text"
          placeholder="Szukaj po nazwie lub email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="px-3 py-2 rounded-lg border border-soil-200 text-sm text-soil-700 bg-white focus:outline-none focus:ring-2 focus:ring-field-500 w-64"
        />
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-soil-200 text-sm text-soil-700 bg-white focus:outline-none focus:ring-2 focus:ring-field-500"
        >
          {STAFF_ROLES.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>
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
                <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Nazwa</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Email</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Rola</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Status</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Ostatnie logowanie</th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Akcje</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <SkeletonRows />
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-sm text-soil-500">
                    Brak pracownikow spelniajacych kryteria.
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user.uid} className="border-b border-soil-50 hover:bg-soil-50/50">
                    <td className="px-5 py-3.5 text-sm font-medium text-soil-900">
                      <Link href={`/admin/users/${user.uid}`} className="hover:text-field-700 hover:underline">
                        {user.display_name || '—'}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-soil-600">{user.email}</td>
                    <td className="px-5 py-3.5">
                      <select
                        value={user.staff_role ?? ''}
                        onChange={(e) => handleRoleChange(user.uid, e.target.value)}
                        disabled={actionLoading === user.uid}
                        className="px-2 py-1 rounded border border-soil-200 text-xs text-soil-700 bg-white focus:outline-none focus:ring-1 focus:ring-field-500 disabled:opacity-50"
                      >
                        {ROLE_OPTIONS.map((r) => (
                          <option key={r.value} value={r.value}>{r.label}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-3.5"><StatusBadge status={user.account_status} /></td>
                    <td className="px-5 py-3.5 text-sm text-soil-500">{formatDate(user.last_login_at)}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleSuspend(user)}
                          className={`text-xs font-medium ${
                            user.account_status === 'suspended'
                              ? 'text-field-600 hover:text-field-800'
                              : 'text-harvest-600 hover:text-harvest-800'
                          }`}
                        >
                          {user.account_status === 'suspended' ? 'Przywroc' : 'Zawies'}
                        </button>
                        <button
                          onClick={() => handleRevoke(user)}
                          className="text-xs font-medium text-soil-500 hover:text-soil-700"
                        >
                          Wyloguj
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
