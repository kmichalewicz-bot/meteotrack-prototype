'use client';

import { useState, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useCrmCompanies, useCrmContacts, useCrmPipelines } from '@/hooks/use-crm';
import { callCrmCreateDeal } from '@/lib/firebase-callable';

interface Company { id: string; name: string }
interface Contact { id: string; firstName: string; lastName: string; companyId: string | null }
interface Pipeline { id: string; name: string; stages: Array<{ id: string; name: string }> }

export default function NewDealPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedCompanyId = searchParams.get('companyId') ?? '';

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: companiesData, loading: cLoading } = useCrmCompanies();
  const { data: contactsData } = useCrmContacts();
  const { data: pipelinesData } = useCrmPipelines();

  const companies = (companiesData.companies ?? []) as Company[];
  const allContacts = (contactsData.contacts ?? []) as Contact[];
  const pipelines = (pipelinesData.pipelines ?? []) as Pipeline[];

  const [name, setName] = useState('');
  const [companyId, setCompanyId] = useState(preselectedCompanyId);
  const [contactId, setContactId] = useState('');
  const [pipelineId, setPipelineId] = useState('');
  const [stageId, setStageId] = useState('');
  const [season, setSeason] = useState('2025/2026');
  const [expectedCloseDate, setExpectedCloseDate] = useState('');
  const [notes, setNotes] = useState('');

  const filteredContacts = useMemo(() => {
    if (!companyId) return allContacts;
    return allContacts.filter((c) => c.companyId === companyId);
  }, [allContacts, companyId]);

  const selectedPipeline = pipelines.find((p) => p.id === pipelineId);
  const stages = selectedPipeline?.stages ?? [];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !companyId || !contactId || !pipelineId || !stageId) {
      setError('Wypelnij wszystkie wymagane pola.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const result = await callCrmCreateDeal({
        name,
        companyId,
        contactId,
        pipelineId,
        stageId,
        season,
        expectedCloseDate: expectedCloseDate || null,
        notes: notes || null,
      });
      router.push(`/crm/deals/${result.data.dealId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Blad tworzenia transakcji');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Link href="/crm/deals" className="text-sm font-body text-field-700 hover:text-field-900">
          &larr; Transakcje
        </Link>
        <h1 className="font-display text-2xl font-bold text-soil-900 mt-2">Nowa transakcja</h1>
      </div>

      {error && (
        <div className="bg-harvest-100 border border-harvest-200 rounded-lg p-3 text-sm text-harvest-700 font-body">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-soil-200 shadow-sm p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Nazwa transakcji *</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} required
              placeholder="np. Obsluga gospodarstwa Kowalski 2025/2026"
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500" />
          </div>

          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Firma *</label>
            <select value={companyId} onChange={(e) => { setCompanyId(e.target.value); setContactId(''); }} required
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500">
              <option value="">{cLoading ? 'Ladowanie...' : '-- Wybierz firme --'}</option>
              {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Kontakt *</label>
            <select value={contactId} onChange={(e) => setContactId(e.target.value)} required
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500">
              <option value="">-- Wybierz kontakt --</option>
              {filteredContacts.map((c) => <option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>)}
            </select>
          </div>

          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Pipeline *</label>
            <select value={pipelineId} onChange={(e) => { setPipelineId(e.target.value); setStageId(''); }} required
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500">
              <option value="">-- Wybierz pipeline --</option>
              {pipelines.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>

          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Etap *</label>
            <select value={stageId} onChange={(e) => setStageId(e.target.value)} required
              disabled={!pipelineId}
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500 disabled:bg-soil-50">
              <option value="">-- Wybierz etap --</option>
              {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>

          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Sezon</label>
            <input type="text" value={season} onChange={(e) => setSeason(e.target.value)}
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500" />
          </div>

          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Oczekiwana data zamkniecia</label>
            <input type="date" value={expectedCloseDate} onChange={(e) => setExpectedCloseDate(e.target.value)}
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500" />
          </div>

          <div className="md:col-span-2">
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Notatki</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3}
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500" />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Link href="/crm/deals"
            className="px-4 py-2 bg-white border border-soil-200 text-soil-700 rounded-lg text-sm font-body hover:bg-soil-50 transition-colors">
            Anuluj
          </Link>
          <button type="submit" disabled={submitting}
            className="px-6 py-2 bg-field-600 text-white rounded-lg text-sm font-body hover:bg-field-700 transition-colors disabled:opacity-50">
            {submitting ? 'Tworzenie...' : 'Stworz transakcje'}
          </button>
        </div>
      </form>
    </div>
  );
}
