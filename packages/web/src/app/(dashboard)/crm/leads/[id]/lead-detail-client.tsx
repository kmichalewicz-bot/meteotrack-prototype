'use client';

import Link from 'next/link';
import { useCrmLead } from '@/hooks/use-crm';
import { Badge } from '@/components/ui/badge';

const STATUS_LABELS: Record<string, string> = {
  new: 'Nowy',
  contacted: 'Skontaktowany',
  interested: 'Zainteresowany',
  qualified: 'Zakwalifikowany',
  rejected: 'Odrzucony',
  converted: 'Skonwertowany',
};

const STATUS_VARIANT: Record<string, 'success' | 'warning' | 'error' | 'neutral'> = {
  new: 'neutral',
  contacted: 'warning',
  interested: 'warning',
  qualified: 'success',
  rejected: 'error',
  converted: 'success',
};

const SOURCE_LABELS: Record<string, string> = {
  manual: 'Reczny',
  import: 'Import',
  referral: 'Polecenie',
  inbound: 'Przychodzacy',
  campaign: 'Kampania',
};

function fmtDate(ts: { seconds: number } | null | undefined): string {
  if (!ts) return '—';
  return new Date(ts.seconds * 1000).toLocaleDateString('pl-PL', {
    year: 'numeric', month: 'long', day: 'numeric',
  });
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-soil-500 font-body uppercase tracking-wider">{label}</p>
      <div className="text-sm text-soil-700 font-body mt-0.5">{children}</div>
    </div>
  );
}

export function LeadDetailClient({ id }: { id: string }) {
  const { data, loading, error } = useCrmLead(id);

  const lead = data.lead as {
    id: string; phoneNumber: string;
    firstName: string | null; lastName: string | null;
    regionId: string; estimatedHectares: number | null;
    estimatedCropTypes: string[];
    source: string; pipelineStatus: string;
    assignedTo: string | null; campaignId: string | null;
    notes: string; tags: string[];
    lastContactedAt: { seconds: number } | null;
    nextFollowUpAt: { seconds: number } | null;
    rejectionReason: string | null;
    createdAt: { seconds: number };
    updatedAt: { seconds: number };
  } | null;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-soil-400 font-body animate-pulse">Ladowanie leada...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-harvest-100 border border-harvest-200 rounded-lg p-4 text-sm text-harvest-700 font-body">
        Blad: {error}
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="bg-soil-50 rounded-xl p-8 text-center">
        <p className="text-soil-500 font-body">Lead nie znaleziony</p>
        <Link href="/crm/leads" className="text-field-600 hover:text-field-700 text-sm mt-2 inline-block">
          Powrot do listy leadow
        </Link>
      </div>
    );
  }

  const fullName = [lead.firstName, lead.lastName].filter(Boolean).join(' ') || 'Brak imienia';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Link href="/crm/leads" className="text-sm text-soil-500 hover:text-field-600 font-body mb-1 inline-block">
            &larr; Leady
          </Link>
          <h1 className="font-display text-2xl font-bold text-soil-900">{fullName}</h1>
          <p className="font-body text-sm text-soil-500 mt-1">{lead.phoneNumber}</p>
        </div>
        <Badge variant={STATUS_VARIANT[lead.pipelineStatus] ?? 'neutral'} size="sm">
          {STATUS_LABELS[lead.pipelineStatus] ?? lead.pipelineStatus}
        </Badge>
      </div>

      {/* Info Grid */}
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
        <h2 className="font-display text-lg font-semibold text-soil-900 mb-4">Dane leada</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
          <Field label="Telefon">{lead.phoneNumber}</Field>
          <Field label="Region">{lead.regionId}</Field>
          <Field label="Szacowane hektary">
            {lead.estimatedHectares != null ? `${lead.estimatedHectares} ha` : '—'}
          </Field>
          <Field label="Uprawy">
            {lead.estimatedCropTypes.length > 0 ? lead.estimatedCropTypes.join(', ') : '—'}
          </Field>
          <Field label="Zrodlo">
            {SOURCE_LABELS[lead.source] ?? lead.source}
          </Field>
          <Field label="Przypisany do">{lead.assignedTo ?? '—'}</Field>
          <Field label="Ostatni kontakt">{fmtDate(lead.lastContactedAt)}</Field>
          <Field label="Nastepny follow-up">{fmtDate(lead.nextFollowUpAt)}</Field>
          <Field label="Utworzony">{fmtDate(lead.createdAt)}</Field>
        </div>

        {lead.tags.length > 0 && (
          <div className="mt-4 flex gap-2">
            {lead.tags.map((tag) => (
              <Badge key={tag} variant="neutral" size="sm">{tag}</Badge>
            ))}
          </div>
        )}
      </div>

      {/* Notes */}
      {lead.notes && (
        <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
          <h2 className="font-display text-lg font-semibold text-soil-900 mb-2">Notatki</h2>
          <p className="text-sm text-soil-600 font-body whitespace-pre-wrap">{lead.notes}</p>
        </div>
      )}

      {/* Rejection Reason */}
      {lead.rejectionReason && (
        <div className="bg-harvest-50 rounded-xl border border-harvest-200 p-6">
          <h2 className="font-display text-lg font-semibold text-harvest-800 mb-2">Powod odrzucenia</h2>
          <p className="text-sm text-harvest-700 font-body">{lead.rejectionReason}</p>
        </div>
      )}
    </div>
  );
}
