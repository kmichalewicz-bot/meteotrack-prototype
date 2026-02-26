'use client';

import { useState, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { callAdminListAllUsers, callAdminSuspendUser, callAdminDeleteUser, callAdminForceAnonymize, callAdminPurgeUser } from '@/lib/firebase-callable';
import type { AdminUserSummary } from '@/lib/firebase-callable';
import { StatusBadge, TypeBadge, RoleBadge } from '@/components/admin/user-badges';
import { AdminUserFilters, type AdminFilters } from '@/components/admin/admin-user-filters';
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

function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 8 }).map((_, i) => (
        <tr key={i} className="border-b border-soil-50">
          <td className="px-5 py-3.5"><div className="h-4 w-32 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-5 py-3.5"><div className="h-4 w-44 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-5 py-3.5"><div className="h-4 w-16 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-5 py-3.5"><div className="h-4 w-16 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-5 py-3.5"><div className="h-4 w-20 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-5 py-3.5"><div className="h-4 w-8 bg-soil-100 rounded animate-pulse" /></td>
          <td className="px-5 py-3.5"><div className="h-4 w-16 bg-soil-100 rounded animate-pulse" /></td>
        </tr>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  const [filters, setFilters] = useState<AdminFilters>({
    user_type: '',
    account_status: '',
    staff_role: '',
    search: '',
  });
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [confirm, setConfirm] = useState<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    variant: 'danger' | 'primary';
    action: () => Promise<void>;
  }>({ open: false, title: '', message: '', confirmLabel: '', variant: 'primary', action: async () => {} });

  const fetchUsers = useCallback(
    async (cursor?: string) => {
      try {
        if (cursor) {
          setLoadingMore(true);
        } else {
          setLoading(true);
          setError(null);
        }

        const res = await callAdminListAllUsers({
          user_type: filters.user_type || undefined,
          account_status: filters.account_status || undefined,
          staff_role: filters.staff_role || undefined,
          search: filters.search || undefined,
          limit: 25,
          cursor: cursor || undefined,
        });

        const data = res.data;
        if (cursor) {
          setUsers((prev) => [...prev, ...data.users]);
        } else {
          setUsers(data.users);
        }
        setNextCursor(data.next_cursor);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Blad ladowania uzytkownikow';
        setError(message);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [filters],
  );

  // Refetch on filter change (debounce search)
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers();
    }, filters.search ? 400 : 0);
    return () => clearTimeout(timer);
  }, [fetchUsers, filters.search]);

  // Auto-hide toast
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const executeConfirm = useCallback(async () => {
    setActionLoading(true);
    try {
      await confirm.action();
      setToast({ type: 'success', message: 'Operacja zakonczona pomyslnie' });
      await fetchUsers();
    } catch (err: unknown) {
      setToast({ type: 'error', message: err instanceof Error ? err.message : 'Blad operacji' });
    } finally {
      setActionLoading(false);
      setConfirm((c) => ({ ...c, open: false }));
    }
  }, [confirm, fetchUsers]);

  const handleSuspend = useCallback((user: AdminUserSummary) => {
    const isSuspended = user.account_status === 'suspended';
    setConfirm({
      open: true,
      title: isSuspended ? 'Przywroc konto' : 'Zawies konto',
      message: isSuspended
        ? `Przywrocic konto ${user.display_name || user.email}?`
        : `Zawiesic konto ${user.display_name || user.email}? Uzytkownik straci dostep.`,
      confirmLabel: isSuspended ? 'Przywroc' : 'Zawies',
      variant: isSuspended ? 'primary' : 'danger',
      action: async () => {
        await callAdminSuspendUser({ uid: user.uid, action: isSuspended ? 'reactivate' : 'suspend' });
      },
    });
  }, []);

  const handleDelete = useCallback((user: AdminUserSummary) => {
    setConfirm({
      open: true,
      title: 'Usun konto',
      message: `Czy na pewno chcesz usunac konto ${user.display_name || user.email}? Konto zostanie oznaczone do usuniecia.`,
      confirmLabel: 'Usun',
      variant: 'danger',
      action: async () => {
        await callAdminDeleteUser({ uid: user.uid });
      },
    });
  }, []);

  const handleAnonymize = useCallback((user: AdminUserSummary) => {
    setConfirm({
      open: true,
      title: 'Wymus anonimizacje',
      message: `UWAGA: Nieodwracalne! Dane osobowe ${user.display_name || user.email} zostana trwale zanonimizowane. Konto Auth + WorkOS zostanie usuniete.`,
      confirmLabel: 'Anonimizuj',
      variant: 'danger',
      action: async () => {
        await callAdminForceAnonymize({ uid: user.uid });
      },
    });
  }, []);

  const handlePurge = useCallback((user: AdminUserSummary) => {
    setConfirm({
      open: true,
      title: 'HARD DELETE — Purge',
      message: `UWAGA: Calkowite i nieodwracalne usuniecie ${user.display_name || user.email} z Firestore, Firebase Auth i WorkOS. Dokument zostanie skasowany. Uzyj tylko dla kont testowych!`,
      confirmLabel: 'Purge',
      variant: 'danger',
      action: async () => {
        await callAdminPurgeUser({ uid: user.uid });
      },
    });
  }, []);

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

      {/* Confirm dialog */}
      <ConfirmDialog
        open={confirm.open}
        title={confirm.title}
        message={confirm.message}
        confirmLabel={confirm.confirmLabel}
        confirmVariant={confirm.variant}
        onConfirm={executeConfirm}
        onCancel={() => setConfirm((c) => ({ ...c, open: false }))}
        loading={actionLoading}
      />

      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-bold text-soil-900">
          Zarzadzanie uzytkownikami
        </h1>
        <p className="font-body text-sm text-soil-500 mt-1">
          Wszyscy uzytkownicy platformy — rolnicy, doradcy, firmy, partnerzy i pracownicy.
        </p>
      </div>

      {/* Filters */}
      <AdminUserFilters filters={filters} onChange={setFilters} />

      {/* Error */}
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
                <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">
                  Nazwa
                </th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">
                  Typ
                </th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">
                  Ostatnie logowanie
                </th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">
                  Farmy
                </th>
                <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">
                  Akcje
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <SkeletonRows />
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-sm text-soil-500">
                    Brak uzytkownikow spelniajacych kryteria.
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr
                    key={user.uid}
                    className="border-b border-soil-50 hover:bg-soil-50/50"
                  >
                    <td className="px-5 py-3.5 text-sm font-medium text-soil-900">
                      <Link
                        href={`/admin/users/${user.uid}`}
                        className="hover:text-field-700 hover:underline"
                      >
                        {user.display_name || '—'}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-soil-600">
                      {user.email}
                    </td>
                    <td className="px-5 py-3.5">
                      <TypeBadge userType={user.user_type} />
                      {user.staff_role && (
                        <span className="ml-1">
                          <RoleBadge role={user.staff_role} />
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={user.account_status} />
                    </td>
                    <td className="px-5 py-3.5 text-sm text-soil-500">
                      {formatDate(user.last_login_at)}
                    </td>
                    <td className="px-5 py-3.5 text-sm text-soil-500">
                      {user.farm_memberships.length}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/admin/users/${user.uid}`}
                          className="text-xs text-field-600 hover:text-field-800 font-medium"
                        >
                          Szczegoly
                        </Link>
                        {(user.account_status === 'active' || user.account_status === 'suspended') && (
                          <button
                            onClick={() => handleSuspend(user)}
                            disabled={actionLoading}
                            className={`text-xs font-medium px-2 py-0.5 rounded disabled:opacity-50 ${
                              user.account_status === 'suspended'
                                ? 'text-field-600 hover:text-field-800'
                                : 'text-harvest-600 hover:text-harvest-800'
                            }`}
                          >
                            {user.account_status === 'suspended' ? 'Przywroc' : 'Zawies'}
                          </button>
                        )}
                        {(user.account_status === 'active' || user.account_status === 'suspended') && (
                          <button
                            onClick={() => handleDelete(user)}
                            disabled={actionLoading}
                            className="text-xs font-medium text-red-600 hover:text-red-800 px-2 py-0.5 rounded disabled:opacity-50"
                          >
                            Usun
                          </button>
                        )}
                        {user.account_status !== 'anonymized' && user.account_status !== 'deleted' && (
                          <button
                            onClick={() => handleAnonymize(user)}
                            disabled={actionLoading}
                            className="text-xs font-medium bg-red-600 text-white hover:bg-red-700 px-2 py-0.5 rounded disabled:opacity-50"
                          >
                            Anonimizuj
                          </button>
                        )}
                        <button
                          onClick={() => handlePurge(user)}
                          disabled={actionLoading}
                          className="text-xs font-medium bg-black text-white hover:bg-gray-800 px-2 py-0.5 rounded disabled:opacity-50"
                        >
                          Purge
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Load more */}
        {nextCursor && !loading && (
          <div className="px-5 py-4 border-t border-soil-100 text-center">
            <button
              onClick={() => fetchUsers(nextCursor)}
              disabled={loadingMore}
              className="px-4 py-2 rounded-lg border border-soil-200 text-sm font-medium text-soil-700 hover:bg-soil-50 disabled:opacity-50"
            >
              {loadingMore ? 'Ladowanie...' : 'Zaladuj wiecej'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
