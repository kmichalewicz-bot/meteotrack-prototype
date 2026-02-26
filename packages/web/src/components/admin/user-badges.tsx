'use client';

// ---------------------------------------------------------------------------
// Reusable badge components for Admin user management
// ---------------------------------------------------------------------------

const STATUS_STYLES: Record<string, string> = {
  active: 'bg-field-100 text-field-700',
  suspended: 'bg-harvest-100 text-harvest-700',
  pending_deletion: 'bg-red-50 text-red-700',
  anonymized: 'bg-soil-100 text-soil-600',
  deleted: 'bg-soil-100 text-soil-400',
};

const STATUS_LABELS: Record<string, string> = {
  active: 'Aktywny',
  suspended: 'Zawieszony',
  pending_deletion: 'Do usuniecia',
  anonymized: 'Zanonimizowany',
  deleted: 'Usuniety',
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_STYLES[status] ?? 'bg-soil-100 text-soil-600'}`}>
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

const TYPE_STYLES: Record<string, string> = {
  farmer: 'bg-field-100 text-field-800',
  advisor: 'bg-blue-50 text-blue-700',
  company: 'bg-harvest-100 text-harvest-700',
  partner: 'bg-purple-50 text-purple-700',
  staff: 'bg-red-50 text-red-700',
  family: 'bg-soil-100 text-soil-700',
};

const TYPE_LABELS: Record<string, string> = {
  farmer: 'Rolnik',
  advisor: 'Doradca',
  company: 'Firma',
  partner: 'Partner',
  staff: 'Pracownik',
  family: 'Rodzina',
};

export function TypeBadge({ userType }: { userType: string }) {
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${TYPE_STYLES[userType] ?? 'bg-soil-100 text-soil-600'}`}>
      {TYPE_LABELS[userType] ?? userType}
    </span>
  );
}

const ROLE_STYLES: Record<string, string> = {
  admin: 'bg-red-50 text-red-700',
  sales: 'bg-harvest-100 text-harvest-700',
  support: 'bg-blue-50 text-blue-700',
  ops: 'bg-field-100 text-field-700',
  lab: 'bg-purple-50 text-purple-700',
  field_lead: 'bg-field-100 text-field-800',
  finance: 'bg-harvest-100 text-harvest-800',
};

const ROLE_LABELS: Record<string, string> = {
  admin: 'Admin',
  sales: 'Sprzedaz',
  support: 'Wsparcie',
  ops: 'Operacje',
  lab: 'Laboratorium',
  field_lead: 'Koordynator polowy',
  finance: 'Finanse',
};

export function RoleBadge({ role }: { role: string }) {
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${ROLE_STYLES[role] ?? 'bg-soil-100 text-soil-600'}`}>
      {ROLE_LABELS[role] ?? role}
    </span>
  );
}

const VERIFICATION_STYLES: Record<string, string> = {
  basic: 'bg-harvest-100 text-harvest-700',
  full: 'bg-field-100 text-field-700',
};

export function VerificationBadge({ level }: { level: string }) {
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${VERIFICATION_STYLES[level] ?? 'bg-soil-100 text-soil-600'}`}>
      {level === 'full' ? 'Pelna' : 'Podstawowa'}
    </span>
  );
}
