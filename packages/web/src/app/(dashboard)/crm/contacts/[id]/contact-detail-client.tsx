'use client';

import { useMemo, useState, useCallback } from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { useCrmContact, useCrmActivities, useCrmDeals } from '@/hooks/use-crm';
import { callCommInitiateCall } from '@/lib/firebase-callable';

interface Contact {
  id: string; firstName: string; lastName: string;
  email: string | null; phone: string | null;
  position: string | null; contactRole: string;
  preferredContactMethod: string;
  companyId: string | null; companyName: string | null;
  notes: string | null; tags: string[];
  ownerId: string; status: string;
  totalCallsCount: number;
  totalCallDurationSeconds: number;
  averageSentimentScore: number | null;
  lastInteractionAt: { seconds: number } | null;
  lastInteractionType: string | null;
  createdAt: { seconds: number }; updatedAt: { seconds: number };
}

interface Activity {
  id: string; type: string; subject: string; body: string;
  createdAt: { seconds: number }; createdBy: string;
  sentimentScore: number | null;
  sentimentLabel: string | null;
  aiCoachingNotes: string | null;
  recordingUrl: string | null;
  transcriptUrl: string | null;
  callDuration: number | null;
  callDirection: string | null;
  conversationId: string | null;
}

interface Deal {
  id: string; name: string; value: number; status: string;
  contactId: string; companyName: string; stageName: string;
}

const ROLE_LABELS: Record<string, string> = {
  decision_maker: 'Decydent', technical: 'Techniczny',
  billing: 'Rozliczenia', other: 'Inny',
};

const CONTACT_METHOD_LABELS: Record<string, string> = {
  phone: 'Telefon', email: 'E-mail', sms: 'SMS', whatsapp: 'WhatsApp',
};

const ACTIVITY_EMOJI: Record<string, string> = {
  call: '\u{1F4DE}', voice_call: '\u{1F4DE}', ai_call: '\u{1F916}',
  whatsapp: '\u{1F4AC}', sms_conversation: '\u{1F4E1}',
  email: '\u{2709}\u{FE0F}', meeting: '\u{1F91D}',
  visit: '\u{1F3E0}', note: '\u{1F4DD}', task: '\u{2705}', system: '\u{2699}\u{FE0F}',
};

const SENTIMENT_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
  positive: { color: 'text-green-700', bg: 'bg-green-50 border-green-200', label: 'Pozytywny' },
  neutral: { color: 'text-yellow-700', bg: 'bg-yellow-50 border-yellow-200', label: 'Neutralny' },
  negative: { color: 'text-red-700', bg: 'bg-red-50 border-red-200', label: 'Negatywny' },
};

const DEAL_STATUS_VARIANT: Record<string, 'success' | 'warning' | 'error' | 'info' | 'neutral'> = {
  open: 'info', won: 'success', lost: 'error', negotiation: 'warning',
};

function formatDate(ts: { seconds: number } | undefined | null): string {
  if (!ts) return '\u2014';
  return new Date(ts.seconds * 1000).toLocaleDateString('pl-PL');
}

function formatDuration(seconds: number | null): string {
  if (!seconds) return '\u2014';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function formatTotalDuration(seconds: number): string {
  if (seconds === 0) return '0m';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function formatPLN(value: number): string {
  return value.toLocaleString('pl-PL');
}

function sentimentColor(score: number | null): string {
  if (score === null) return 'text-soil-400';
  if (score >= 65) return 'text-green-600';
  if (score <= 35) return 'text-red-600';
  return 'text-yellow-600';
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-soil-500 font-body uppercase tracking-wider">{label}</p>
      <div className="text-sm text-soil-700 font-body mt-0.5">{children}</div>
    </div>
  );
}

function VoiceCallCard({ activity }: { activity: Activity }) {
  const [showTranscript, setShowTranscript] = useState(false);
  const sentiment = activity.sentimentLabel ? SENTIMENT_CONFIG[activity.sentimentLabel] : null;

  return (
    <div className="bg-soil-50 rounded-lg border border-soil-200 p-3 space-y-2">
      <div className="flex items-start gap-3">
        <span className="text-lg shrink-0 mt-0.5" aria-hidden>
          {ACTIVITY_EMOJI[activity.type] ?? '\u{1F4DE}'}
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-body text-sm font-semibold text-soil-800 truncate">
            {activity.subject}
          </p>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <span className="font-body text-xs text-soil-500">
              {formatDate(activity.createdAt)}
            </span>
            {activity.callDuration != null && (
              <span className="font-mono text-xs text-soil-600">
                {formatDuration(activity.callDuration)}
              </span>
            )}
            {activity.callDirection && (
              <Badge variant="neutral" size="sm">
                {activity.callDirection === 'outbound' ? 'Wychodzaca' : 'Przychodzaca'}
              </Badge>
            )}
            {sentiment && (
              <span className={`text-xs font-body font-medium ${sentiment.color}`}>
                {sentiment.label} ({activity.sentimentScore})
              </span>
            )}
          </div>
        </div>
      </div>

      {activity.aiCoachingNotes && (
        <div className={`rounded-md border p-2 text-xs font-body ${sentiment?.bg ?? 'bg-soil-50 border-soil-200'}`}>
          <p className="font-semibold text-soil-700 mb-0.5">AI Coaching</p>
          <p className="text-soil-600">{activity.aiCoachingNotes}</p>
        </div>
      )}

      <div className="flex items-center gap-2">
        {activity.transcriptUrl && (
          <button
            onClick={() => setShowTranscript(!showTranscript)}
            className="text-xs font-body text-field-600 hover:text-field-800 underline"
          >
            {showTranscript ? 'Ukryj transkrypcje' : 'Pokaz transkrypcje'}
          </button>
        )}
        {activity.recordingUrl && (
          <a
            href={activity.recordingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-body text-field-600 hover:text-field-800 underline"
          >
            Nagranie
          </a>
        )}
      </div>

      {showTranscript && activity.transcriptUrl && (
        <div className="bg-white rounded border border-soil-200 p-2 text-xs font-body text-soil-600 whitespace-pre-wrap max-h-48 overflow-y-auto">
          {activity.transcriptUrl}
        </div>
      )}
    </div>
  );
}

export function ContactDetailClient({ id }: { id: string }) {
  const { data: contactData, loading: contactLoading, error: contactError } = useCrmContact(id);
  const { data: activitiesData, loading: activitiesLoading } = useCrmActivities({ contactId: id });
  const { data: dealsData, loading: dealsLoading } = useCrmDeals();

  const contact = contactData.contact as Contact | null;
  const [callState, setCallState] = useState<'idle' | 'calling' | 'error'>('idle');

  const handleCall = useCallback(async () => {
    if (!contact?.phone) return;
    setCallState('calling');
    try {
      await callCommInitiateCall({
        contactId: contact.id,
        contactName: `${contact.firstName} ${contact.lastName}`,
        contactPhone: contact.phone,
      });
      setCallState('idle');
    } catch {
      setCallState('error');
      setTimeout(() => setCallState('idle'), 3000);
    }
  }, [contact]);

  const activities = useMemo(() => {
    const list = (activitiesData.activities ?? []) as Activity[];
    return [...list].sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
  }, [activitiesData.activities]);

  const contactDeals = useMemo(() => {
    const list = (dealsData.deals ?? []) as Deal[];
    return list.filter((d) => d.contactId === id);
  }, [dealsData.deals, id]);

  if (contactLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <p className="font-body text-soil-500 animate-pulse">Wczytywanie kontaktu...</p>
      </div>
    );
  }

  if (contactError) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-red-700 font-body">
        Nie udalo sie wczytac kontaktu: {contactError}
      </div>
    );
  }

  if (!contact) {
    return (
      <div className="bg-soil-50 border border-soil-200 rounded-xl p-6 text-soil-600 font-body">
        Kontakt nie zostal znaleziony.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mb-2">
        <Link href="/crm/contacts" className="text-sm text-field-600 hover:text-field-800 font-body inline-flex items-center gap-1">
          <span aria-hidden>&larr;</span> Kontakty
        </Link>
        <h1 className="font-display text-2xl font-bold text-soil-900 mt-2">
          {contact.firstName} {contact.lastName}
        </h1>
        <p className="font-body text-sm text-soil-500 mt-1">
          Dodano {formatDate(contact.createdAt)} &middot; Zaktualizowano {formatDate(contact.updatedAt)}
        </p>
      </div>

      {/* 3-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT - Informacje + Statystyki */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
            <h2 className="font-display text-lg font-semibold text-soil-800 mb-4">Informacje</h2>
            <div className="space-y-3">
              <Field label="Imie i nazwisko">
                {contact.firstName} {contact.lastName}
              </Field>
              <Field label="Email">
                {contact.email ? (
                  <a href={`mailto:${contact.email}`} className="text-field-600 hover:underline">
                    {contact.email}
                  </a>
                ) : '\u2014'}
              </Field>
              <Field label="Telefon">
                {contact.phone ? (
                  <div className="flex items-center gap-2">
                    <a href={`tel:${contact.phone}`} className="font-mono text-field-600 hover:underline">
                      {contact.phone}
                    </a>
                    <button
                      onClick={handleCall}
                      disabled={callState === 'calling'}
                      className="px-2 py-0.5 bg-field-600 text-white rounded text-xs font-body hover:bg-field-700 disabled:opacity-50 transition-colors"
                    >
                      {callState === 'calling' ? 'Dzwonie...' : callState === 'error' ? 'Blad' : 'Zadzwon'}
                    </button>
                  </div>
                ) : '\u2014'}
              </Field>
              <Field label="Stanowisko">{contact.position ?? '\u2014'}</Field>
              <Field label="Firma">
                {contact.companyId && contact.companyName ? (
                  <Link href={`/crm/companies/${contact.companyId}`} className="text-field-600 hover:underline">
                    {contact.companyName}
                  </Link>
                ) : (contact.companyName ?? '\u2014')}
              </Field>
              <Field label="Rola">
                <Badge variant="info">{ROLE_LABELS[contact.contactRole] ?? contact.contactRole}</Badge>
              </Field>
              <Field label="Preferowany kontakt">
                {CONTACT_METHOD_LABELS[contact.preferredContactMethod] ?? contact.preferredContactMethod}
              </Field>
              {contact.notes && (
                <Field label="Notatki">
                  <p className="whitespace-pre-wrap">{contact.notes}</p>
                </Field>
              )}
              {contact.tags.length > 0 && (
                <Field label="Tagi">
                  <div className="flex flex-wrap gap-1 mt-1">
                    {contact.tags.map((tag) => (
                      <Badge key={tag} variant="neutral" size="sm">{tag}</Badge>
                    ))}
                  </div>
                </Field>
              )}
              <Field label="Status">
                <Badge variant={contact.status === 'active' ? 'success' : 'neutral'}>
                  {contact.status === 'active' ? 'Aktywny' : 'Archiwalny'}
                </Badge>
              </Field>
            </div>
          </div>

          {/* Communication Stats Card */}
          {contact.totalCallsCount > 0 && (
            <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
              <h2 className="font-display text-lg font-semibold text-soil-800 mb-4">Statystyki komunikacji</h2>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-soil-50 rounded-lg p-3 text-center">
                  <p className="font-mono text-xl font-bold text-soil-800">{contact.totalCallsCount}</p>
                  <p className="text-xs text-soil-500 font-body mt-0.5">Rozmowy</p>
                </div>
                <div className="bg-soil-50 rounded-lg p-3 text-center">
                  <p className="font-mono text-xl font-bold text-soil-800">
                    {formatTotalDuration(contact.totalCallDurationSeconds)}
                  </p>
                  <p className="text-xs text-soil-500 font-body mt-0.5">Laczny czas</p>
                </div>
                <div className="bg-soil-50 rounded-lg p-3 text-center">
                  <p className={`font-mono text-xl font-bold ${sentimentColor(contact.averageSentimentScore)}`}>
                    {contact.averageSentimentScore ?? '\u2014'}
                  </p>
                  <p className="text-xs text-soil-500 font-body mt-0.5">Sr. sentyment</p>
                </div>
                <div className="bg-soil-50 rounded-lg p-3 text-center">
                  <p className="font-body text-sm font-semibold text-soil-800 truncate">
                    {contact.lastInteractionType ?? '\u2014'}
                  </p>
                  <p className="text-xs text-soil-500 font-body mt-0.5">
                    {formatDate(contact.lastInteractionAt)}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* CENTER - Os czasu */}
        <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
          <h2 className="font-display text-lg font-semibold text-soil-800 mb-4">Os czasu</h2>
          {activitiesLoading ? (
            <p className="text-sm text-soil-400 font-body animate-pulse">Wczytywanie...</p>
          ) : activities.length === 0 ? (
            <p className="text-sm text-soil-500 font-body">Brak aktywnosci</p>
          ) : (
            <div className="space-y-4">
              {activities.map((activity) =>
                activity.type === 'voice_call' || activity.type === 'ai_call' ? (
                  <VoiceCallCard key={activity.id} activity={activity} />
                ) : (
                  <div key={activity.id} className="flex gap-3">
                    <span className="text-lg shrink-0 mt-0.5" aria-hidden>
                      {ACTIVITY_EMOJI[activity.type] ?? '\u{1F4CB}'}
                    </span>
                    <div className="min-w-0">
                      <p className="font-body text-sm font-semibold text-soil-800 truncate">
                        {activity.subject}
                      </p>
                      {activity.body && (
                        <p className="font-body text-sm text-soil-600 line-clamp-2 mt-0.5">
                          {activity.body}
                        </p>
                      )}
                      <p className="font-body text-xs text-soil-400 mt-1">
                        {formatDate(activity.createdAt)}
                      </p>
                    </div>
                  </div>
                ),
              )}
            </div>
          )}
        </div>

        {/* RIGHT - Powiazane */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-semibold text-soil-800">Transakcje</h2>
              {contact.companyId && (
                <Link
                  href={`/crm/deals/new?companyId=${contact.companyId}&contactId=${contact.id}`}
                  className="px-3 py-1.5 bg-field-600 text-white rounded-lg text-xs font-body hover:bg-field-700 transition-colors"
                >
                  + Nowa transakcja
                </Link>
              )}
            </div>
            {dealsLoading ? (
              <p className="text-sm text-soil-400 font-body animate-pulse">Wczytywanie...</p>
            ) : contactDeals.length === 0 ? (
              <p className="text-sm text-soil-500 font-body">Brak powiazanych transakcji</p>
            ) : (
              <div className="space-y-3">
                {contactDeals.map((deal) => (
                  <Link
                    key={deal.id}
                    href={`/crm/deals/${deal.id}`}
                    className="block bg-soil-50 rounded-lg border border-soil-200 p-3 hover:border-field-300 transition-colors"
                  >
                    <p className="font-body text-sm font-semibold text-soil-800 truncate">
                      {deal.name}
                    </p>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="font-mono text-sm text-soil-700">
                        {formatPLN(deal.value)} PLN
                      </span>
                      <Badge variant={DEAL_STATUS_VARIANT[deal.status] ?? 'neutral'} size="sm">
                        {deal.stageName ?? deal.status}
                      </Badge>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
