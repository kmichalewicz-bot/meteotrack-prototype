'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, usePathname } from 'next/navigation';
import Link from 'next/link';
import {
  callAdminGetUserDetail,
  callAdminSuspendUser,
  callAdminUpdateUser,
  callAdminChangeStaffRole,
  callAdminDeleteUser,
  callAdminForceAnonymize,
  callAdminRevokeUserSessions,
  callAdminPurgeUser,
} from '@/lib/firebase-callable';
import type { AdminUserDetail } from '@/lib/firebase-callable';
import { StatusBadge, TypeBadge, RoleBadge, VerificationBadge } from '@/components/admin/user-badges';
import { ConfirmDialog } from '@/components/admin/confirm-dialog';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDate(ts: { seconds?: number; _seconds?: number } | null): string {
  if (!ts) return '—';
  const secs = ts.seconds ?? ts._seconds;
  if (secs == null) return '—';
  return new Date(secs * 1000).toLocaleDateString('pl-PL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-soil-500 font-body uppercase tracking-wider">{label}</p>
      <div className="text-sm text-soil-700 font-body mt-0.5">{children || '—'}</div>
    </div>
  );
}

type TabId = 'profil' | 'farmy' | 'sync' | 'retencja';

const TABS: { id: TabId; label: string }[] = [
  { id: 'profil', label: 'Profil' },
  { id: 'farmy', label: 'Farmy' },
  { id: 'sync', label: 'Synchronizacja' },
  { id: 'retencja', label: 'Retencja' },
];

const SYNC_STATUS_STYLES: Record<string, string> = {
  synced: 'bg-field-100 text-field-700',
  workos_orphan: 'bg-red-50 text-red-700',
  firebase_orphan: 'bg-harvest-100 text-harvest-700',
  mismatch: 'bg-harvest-100 text-harvest-700',
  unknown: 'bg-soil-100 text-soil-600',
};

const SYNC_STATUS_LABELS: Record<string, string> = {
  synced: 'Zsynchronizowany',
  workos_orphan: 'Sierota WorkOS',
  firebase_orphan: 'Sierota Firebase',
  mismatch: 'Niezgodnosc',
  unknown: 'Nieznany',
};

const STAFF_ROLES = [
  { value: 'support', label: 'Wsparcie' },
  { value: 'sales', label: 'Sprzedaz' },
  { value: 'ops', label: 'Operacje' },
  { value: 'lab', label: 'Laboratorium' },
  { value: 'field_lead', label: 'Koordynator polowy' },
  { value: 'finance', label: 'Finanse' },
  { value: 'admin', label: 'Admin' },
];

// ---------------------------------------------------------------------------
// Main Client Component
// ---------------------------------------------------------------------------

export function UserDetailClient() {
  const params = useParams();
  const pathname = usePathname();
  // Extract uid from URL path (reliable in static export, unlike useParams during hydration)
  const uid = pathname.split('/admin/users/')[1]?.split('/')[0] || (params.uid as string);
  const [user, setUser] = useState<AdminUserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('profil');
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Confirm dialog state
  const [confirm, setConfirm] = useState<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    variant: 'danger' | 'primary';
    action: () => Promise<void>;
  }>({ open: false, title: '', message: '', confirmLabel: '', variant: 'primary', action: async () => {} });

  const loadUser = useCallback(async () => {
    if (!uid || uid === 'placeholder') return;
    try {
      setLoading(true);
      const res = await callAdminGetUserDetail({ uid });
      setUser(res.data.user);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Blad ladowania danych uzytkownika');
    } finally {
      setLoading(false);
    }
  }, [uid]);

  useEffect(() => { loadUser(); }, [loadUser]);

  // Auto-hide toast
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const showConfirm = useCallback(
    (title: string, message: string, confirmLabel: string, variant: 'danger' | 'primary', action: () => Promise<void>) => {
      setConfirm({ open: true, title, message, confirmLabel, variant, action });
    },
    [],
  );

  const executeConfirm = useCallback(async () => {
    setActionLoading(true);
    try {
      await confirm.action();
      setToast({ type: 'success', message: 'Operacja zakonczona pomyslnie' });
      await loadUser();
    } catch (err: unknown) {
      setToast({ type: 'error', message: err instanceof Error ? err.message : 'Blad operacji' });
    } finally {
      setActionLoading(false);
      setConfirm((c) => ({ ...c, open: false }));
    }
  }, [confirm, loadUser]);

  // ---------------------------------------------------------------------------
  // Action handlers
  // ---------------------------------------------------------------------------

  const handleSuspend = useCallback(() => {
    if (!user) return;
    const isSuspended = user.account_status === 'suspended';
    showConfirm(
      isSuspended ? 'Przywroc konto' : 'Zawies konto',
      isSuspended
        ? `Czy na pewno chcesz przywrocic konto ${user.display_name}? Uzytkownik bedzie mogl sie ponownie zalogowac.`
        : `Czy na pewno chcesz zawiesic konto ${user.display_name}? Uzytkownik nie bedzie mogl sie zalogowac.`,
      isSuspended ? 'Przywroc' : 'Zawies',
      isSuspended ? 'primary' : 'danger',
      async () => {
        await callAdminSuspendUser({ uid, action: isSuspended ? 'reactivate' : 'suspend' });
      },
    );
  }, [user, uid, showConfirm]);

  const handleDelete = useCallback(() => {
    if (!user) return;
    showConfirm(
      'Usun konto',
      `Czy na pewno chcesz zainicjowac usuniecie konta ${user.display_name}? Konto zostanie oznaczone jako "do usuniecia" i uzytkownik straci dostep.`,
      'Usun',
      'danger',
      async () => { await callAdminDeleteUser({ uid }); },
    );
  }, [user, uid, showConfirm]);

  const handleForceAnonymize = useCallback(() => {
    if (!user) return;
    showConfirm(
      'Wymus anonimizacje',
      `UWAGA: Ta operacja jest nieodwracalna! Wszystkie dane osobowe uzytkownika ${user.display_name} zostana trwale zanonimizowane. Konto Firebase Auth zostanie usuniete.`,
      'Anonimizuj',
      'danger',
      async () => { await callAdminForceAnonymize({ uid }); },
    );
  }, [user, uid, showConfirm]);

  const handleRevokeSessions = useCallback(() => {
    if (!user) return;
    showConfirm(
      'Wyloguj uzytkownika',
      `Czy na pewno chcesz wymusic wylogowanie ${user.display_name}? Wszystkie aktywne sesje zostana uniewaznione.`,
      'Wyloguj',
      'primary',
      async () => { await callAdminRevokeUserSessions({ uid }); },
    );
  }, [user, uid, showConfirm]);

  const handlePurge = useCallback(() => {
    if (!user) return;
    showConfirm(
      'HARD DELETE — Purge',
      `UWAGA: Calkowite i nieodwracalne usuniecie ${user.display_name} z Firestore, Firebase Auth i WorkOS. Dokument zostanie skasowany. Uzyj tylko dla kont testowych!`,
      'Purge',
      'danger',
      async () => { await callAdminPurgeUser({ uid }); },
    );
  }, [user, uid, showConfirm]);

  const handleRoleChange = useCallback(async (newRole: string) => {
    if (!user) return;
    setActionLoading(true);
    try {
      await callAdminChangeStaffRole({ uid, new_role: newRole });
      setToast({ type: 'success', message: `Rola zmieniona na: ${newRole}` });
      await loadUser();
    } catch (err: unknown) {
      setToast({ type: 'error', message: err instanceof Error ? err.message : 'Blad zmiany roli' });
    } finally {
      setActionLoading(false);
    }
  }, [user, uid, loadUser]);

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-64 bg-soil-100 rounded animate-pulse" />
        <div className="bg-white rounded-xl border border-soil-200 p-6">
          <div className="space-y-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-5 w-48 bg-soil-100 rounded animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="space-y-6">
        <Link href="/admin/users" className="text-sm text-field-600 hover:text-field-800">
          &larr; Powrot do listy
        </Link>
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error ?? 'Uzytkownik nie znaleziony'}
        </div>
      </div>
    );
  }

  const isActive = user.account_status === 'active';
  const isSuspended = user.account_status === 'suspended';
  const canDelete = isActive || isSuspended;
  const canAnonymize = user.account_status !== 'anonymized' && user.account_status !== 'deleted';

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

      {/* Breadcrumb */}
      <Link href="/admin/users" className="text-sm text-field-600 hover:text-field-800">
        &larr; Powrot do listy
      </Link>

      {/* Header + Actions */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-soil-900">
            {user.display_name || '—'}
          </h1>
          <p className="font-body text-sm text-soil-500 mt-1">{user.email}</p>
          <div className="flex items-center gap-2 mt-2">
            <TypeBadge userType={user.user_type} />
            <StatusBadge status={user.account_status} />
            {user.staff_role && <RoleBadge role={user.staff_role} />}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {(isActive || isSuspended) && (
            <button
              onClick={handleSuspend}
              disabled={actionLoading}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border disabled:opacity-50 ${
                isSuspended
                  ? 'border-field-200 text-field-700 hover:bg-field-50'
                  : 'border-harvest-200 text-harvest-700 hover:bg-harvest-50'
              }`}
            >
              {isSuspended ? 'Przywroc' : 'Zawies'}
            </button>
          )}
          <button
            onClick={handleRevokeSessions}
            disabled={actionLoading}
            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-soil-200 text-soil-700 hover:bg-soil-50 disabled:opacity-50"
          >
            Wyloguj
          </button>
          {canDelete && (
            <button
              onClick={handleDelete}
              disabled={actionLoading}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-red-200 text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              Usun
            </button>
          )}
          {canAnonymize && (
            <button
              onClick={handleForceAnonymize}
              disabled={actionLoading}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
            >
              Anonimizuj
            </button>
          )}
          <button
            onClick={handlePurge}
            disabled={actionLoading}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-black text-white hover:bg-gray-800 disabled:opacity-50"
          >
            Purge
          </button>
        </div>
      </div>

      {/* Staff role changer */}
      {user.user_type === 'staff' && user.staff_role && (
        <div className="bg-white rounded-xl border border-soil-200 p-4 flex items-center gap-4">
          <span className="text-sm font-medium text-soil-700">Rola staff:</span>
          <select
            value={user.staff_role}
            onChange={(e) => handleRoleChange(e.target.value)}
            disabled={actionLoading}
            className="px-3 py-1.5 rounded-lg border border-soil-200 text-sm text-soil-700 bg-white focus:outline-none focus:ring-2 focus:ring-field-500 disabled:opacity-50"
          >
            {STAFF_ROLES.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-soil-200">
        <div className="flex gap-0">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-field-600 text-field-700'
                  : 'border-transparent text-soil-500 hover:text-soil-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      {activeTab === 'profil' && <ProfileTab user={user} onUpdate={loadUser} />}
      {activeTab === 'farmy' && <FarmsTab user={user} />}
      {activeTab === 'sync' && <SyncTab user={user} />}
      {activeTab === 'retencja' && <RetentionTab user={user} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab: Profil
// ---------------------------------------------------------------------------

function ProfileTab({ user, onUpdate }: { user: AdminUserDetail; onUpdate: () => void }) {
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(user.display_name);
  const [saving, setSaving] = useState(false);

  const [saveError, setSaveError] = useState<string | null>(null);

  const handleSave = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      await callAdminUpdateUser({ uid: user.uid, display_name: displayName });
      setEditing(false);
      onUpdate();
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : 'Blad zapisu');
    }
    setSaving(false);
  };

  return (
    <div className="bg-white rounded-xl border border-soil-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display text-lg font-semibold text-soil-900">
          Dane uzytkownika
        </h2>
        {!editing && (
          <button
            onClick={() => setEditing(true)}
            className="text-xs font-medium text-field-600 hover:text-field-800"
          >
            Edytuj
          </button>
        )}
      </div>

      {editing ? (
        <div className="space-y-4">
          {saveError && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">{saveError}</div>
          )}
          <div>
            <label className="text-xs text-soil-500 uppercase tracking-wider">Nazwa wyswietlana</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-lg border border-soil-200 text-sm focus:outline-none focus:ring-2 focus:ring-field-500"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-field-600 text-white text-sm font-medium hover:bg-field-700 disabled:opacity-50"
            >
              {saving ? 'Zapisywanie...' : 'Zapisz'}
            </button>
            <button
              onClick={() => { setEditing(false); setDisplayName(user.display_name); }}
              className="px-4 py-2 rounded-lg border border-soil-200 text-sm font-medium text-soil-700 hover:bg-soil-50"
            >
              Anuluj
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
          <InfoRow label="UID">{user.uid}</InfoRow>
          <InfoRow label="Email">{user.email}</InfoRow>
          <InfoRow label="Nazwa wyswietlana">{user.display_name}</InfoRow>
          <InfoRow label="Telefon">{user.phone ?? '—'}</InfoRow>
          <InfoRow label="Telefon zweryfikowany">{user.phone_verified ? 'Tak' : 'Nie'}</InfoRow>
          <InfoRow label="Typ konta"><TypeBadge userType={user.user_type} /></InfoRow>
          <InfoRow label="Status"><StatusBadge status={user.account_status} /></InfoRow>
          <InfoRow label="Weryfikacja"><VerificationBadge level={user.verification_level} /></InfoRow>
          <InfoRow label="Metoda uwierzytelnienia">{user.auth_method}</InfoRow>
          <InfoRow label="MFA">{user.mfa_enabled ? 'Wlaczone' : 'Wylaczone'}</InfoRow>
          {user.staff_role && (
            <InfoRow label="Rola staff"><RoleBadge role={user.staff_role} /></InfoRow>
          )}
          {user.partner_type && (
            <InfoRow label="Typ partnera">{user.partner_type}</InfoRow>
          )}
          <InfoRow label="Utworzono">{formatDate(user.created_at)}</InfoRow>
          <InfoRow label="Ostatnia aktualizacja">{formatDate(user.updated_at)}</InfoRow>
          <InfoRow label="Ostatnie logowanie">{formatDate(user.last_login_at)}</InfoRow>
          {user.workos_user_id && (
            <InfoRow label="WorkOS User ID">{user.workos_user_id}</InfoRow>
          )}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab: Farmy
// ---------------------------------------------------------------------------

function FarmsTab({ user }: { user: AdminUserDetail }) {
  if (user.farm_memberships.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-soil-200 p-12 text-center">
        <p className="text-soil-500 font-body">Uzytkownik nie nalezy do zadnej farmy.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-soil-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-soil-100">
        <h2 className="font-display text-lg font-semibold text-soil-900">
          Czlonkostwa w farmach ({user.farm_memberships.length})
        </h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-soil-100">
              <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Farma</th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Rola</th>
              <th className="px-5 py-3 text-left text-xs font-semibold text-soil-500 uppercase tracking-wider">Farm ID</th>
            </tr>
          </thead>
          <tbody>
            {user.farm_memberships.map((m) => (
              <tr key={m.farm_id} className="border-b border-soil-50 hover:bg-soil-50/50">
                <td className="px-5 py-3.5 text-sm font-medium text-soil-900">{m.farm_name || '—'}</td>
                <td className="px-5 py-3.5"><RoleBadge role={m.role} /></td>
                <td className="px-5 py-3.5 text-sm text-soil-400 font-mono">{m.farm_id}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab: Synchronizacja
// ---------------------------------------------------------------------------

function SyncTab({ user }: { user: AdminUserDetail }) {
  const sync = user.sync_status;

  if (!sync) {
    return (
      <div className="bg-white rounded-xl border border-soil-200 p-12 text-center">
        <p className="text-soil-500 font-body">
          Brak danych synchronizacji. Uruchom skan synchronizacji, aby sprawdzic status.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-soil-200 p-6">
      <h2 className="font-display text-lg font-semibold text-soil-900 mb-4">
        Status synchronizacji WorkOS ↔ Firebase
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
        <InfoRow label="Status">
          <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${SYNC_STATUS_STYLES[sync.sync_status] ?? SYNC_STATUS_STYLES.unknown}`}>
            {SYNC_STATUS_LABELS[sync.sync_status] ?? sync.sync_status}
          </span>
        </InfoRow>
        <InfoRow label="WorkOS User ID">{sync.workos_user_id ?? '—'}</InfoRow>
        <InfoRow label="Firebase Auth">{sync.firebase_auth_exists ? 'Istnieje' : 'Brak'}</InfoRow>
        <InfoRow label="Firestore">{sync.firestore_exists ? 'Istnieje' : 'Brak'}</InfoRow>
        <InfoRow label="WorkOS">{sync.workos_exists ? 'Istnieje' : 'Brak'}</InfoRow>
        <InfoRow label="Ostatnie sprawdzenie">{formatDate(sync.last_checked_at)}</InfoRow>
        {sync.mismatch_details.length > 0 && (
          <div className="col-span-2">
            <InfoRow label="Niezgodnosci">
              <ul className="list-disc list-inside text-sm text-red-600">
                {sync.mismatch_details.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            </InfoRow>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tab: Retencja
// ---------------------------------------------------------------------------

function RetentionTab({ user }: { user: AdminUserDetail }) {
  const ret = user.retention_policy;
  const emp = user.employment_info;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-soil-200 p-6">
        <h2 className="font-display text-lg font-semibold text-soil-900 mb-4">Status kasowania</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
          <InfoRow label="Status konta"><StatusBadge status={user.account_status} /></InfoRow>
          <InfoRow label="Zlecono usuniecie">{formatDate(user.deletion_requested_at)}</InfoRow>
          <InfoRow label="Zlecil">{user.deletion_requested_by ?? '—'}</InfoRow>
          <InfoRow label="Zanonimizowano">{formatDate(user.anonymized_at)}</InfoRow>
        </div>
      </div>

      {ret && (
        <div className="bg-white rounded-xl border border-soil-200 p-6">
          <h2 className="font-display text-lg font-semibold text-soil-900 mb-4">Polityka retencji</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
            <InfoRow label="Typ konta w momencie kasowania"><TypeBadge userType={ret.user_type_at_deletion} /></InfoRow>
            <InfoRow label="Minimalna retencja do">{formatDate(ret.min_retention_until)}</InfoRow>
            <InfoRow label="Podstawa prawna">{ret.legal_basis}</InfoRow>
            <InfoRow label="Gotowy do purge">
              <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                ret.eligible_for_purge ? 'bg-field-100 text-field-700' : 'bg-harvest-100 text-harvest-700'
              }`}>
                {ret.eligible_for_purge ? 'Tak' : 'Nie'}
              </span>
            </InfoRow>
          </div>
        </div>
      )}

      {emp && (
        <div className="bg-white rounded-xl border border-soil-200 p-6">
          <h2 className="font-display text-lg font-semibold text-soil-900 mb-4">Informacje o zatrudnieniu</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
            <InfoRow label="Typ umowy">{emp.contract_type === 'employment' ? 'Umowa o prace' : 'B2B'}</InfoRow>
            <InfoRow label="Data zatrudnienia">{formatDate(emp.hire_date)}</InfoRow>
            <InfoRow label="Data zakonczenia">{formatDate(emp.termination_date)}</InfoRow>
          </div>
        </div>
      )}

      {!ret && user.account_status === 'active' && (
        <div className="bg-white rounded-xl border border-soil-200 p-12 text-center">
          <p className="text-soil-500 font-body">
            Konto aktywne — brak danych retencji. Dane retencji pojawia sie po inicjacji kasowania.
          </p>
        </div>
      )}
    </div>
  );
}
