'use client';

import { useMemo } from 'react';
import { useOfferWizardStore } from '@/stores/offer-wizard-store';

interface Company { id: string; name: string; nip: string | null }
interface Contact { id: string; firstName: string; lastName: string; companyId: string | null }
interface Deal { id: string; name: string; companyId: string; contactId: string; season: string }

interface Step1ClientProps {
  companies: Company[];
  contacts: Contact[];
  deals: Deal[];
  companiesLoading: boolean;
  onNext: () => void;
}

export function Step1Client({ companies, contacts, deals, companiesLoading, onNext }: Step1ClientProps) {
  const {
    dealId, companyId, contactId, title, season, validUntil, paymentTerms, notes,
    setDealId, setCompanyId, setContactId, setTitle, setSeason, setValidUntil, setPaymentTerms, setNotes,
  } = useOfferWizardStore();

  const selectedDeal = deals.find((d) => d.id === dealId);
  const effectiveCompanyId = selectedDeal?.companyId ?? companyId;
  const effectiveContactId = selectedDeal?.contactId ?? contactId;

  const filteredContacts = useMemo(() => {
    if (!effectiveCompanyId) return contacts;
    return contacts.filter((c) => c.companyId === effectiveCompanyId);
  }, [contacts, effectiveCompanyId]);

  function handleDealChange(id: string) {
    setDealId(id || null);
    const deal = deals.find((d) => d.id === id);
    if (deal) {
      setCompanyId(deal.companyId);
      setContactId(deal.contactId);
      setSeason(deal.season);
    }
  }

  return (
    <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6 space-y-4">
      <h2 className="font-display text-lg font-semibold text-soil-900">Klient i transakcja</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Transakcja (opcjonalnie)</label>
          <select
            value={dealId ?? ''}
            onChange={(e) => handleDealChange(e.target.value)}
            className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500"
          >
            <option value="">-- Bez transakcji --</option>
            {deals.map((d) => (
              <option key={d.id} value={d.id}>{d.name} ({d.season})</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Firma *</label>
          <select
            value={effectiveCompanyId}
            onChange={(e) => setCompanyId(e.target.value)}
            disabled={!!selectedDeal}
            className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500 disabled:bg-soil-50"
          >
            <option value="">{companiesLoading ? 'Ladowanie...' : '-- Wybierz firme --'}</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Kontakt *</label>
          <select
            value={effectiveContactId}
            onChange={(e) => setContactId(e.target.value)}
            disabled={!!selectedDeal}
            className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500 disabled:bg-soil-50"
          >
            <option value="">-- Wybierz kontakt --</option>
            {filteredContacts.map((c) => (
              <option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Tytul oferty *</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="np. Kompleksowa obsluga 2025/2026"
            className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500"
          />
        </div>

        <div>
          <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Sezon</label>
          <input
            type="text"
            value={season}
            onChange={(e) => setSeason(e.target.value)}
            className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500"
          />
        </div>

        <div>
          <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Wazna do *</label>
          <input
            type="date"
            value={validUntil}
            onChange={(e) => setValidUntil(e.target.value)}
            className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500"
          />
        </div>

        <div>
          <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Warunki platnosci</label>
          <input
            type="text"
            value={paymentTerms}
            onChange={(e) => setPaymentTerms(e.target.value)}
            className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500"
          />
        </div>

        <div className="md:col-span-2">
          <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Uwagi</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          onClick={onNext}
          className="px-4 py-2 bg-field-600 text-white rounded-lg text-sm font-body hover:bg-field-700 transition-colors"
        >
          Dalej: Strefy i produkty
        </button>
      </div>
    </div>
  );
}
