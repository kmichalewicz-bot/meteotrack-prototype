'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { callCrmCreateCompany } from '@/lib/firebase-callable';

const LEGAL_ENTITY_OPTIONS = [
  { value: 'sole_proprietor', label: 'Jednoosobowa' },
  { value: 'sp_z_oo', label: 'Sp. z o.o.' },
  { value: 'spolka_cywilna', label: 'Spolka cywilna' },
  { value: 'spoldzielnia', label: 'Spoldzielnia' },
  { value: 'other', label: 'Inny' },
];

export default function NewCompanyPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [nip, setNip] = useState('');
  const [legalEntityType, setLegalEntityType] = useState('sole_proprietor');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [voivodeship, setVoivodeship] = useState('');
  const [powiat, setPowiat] = useState('');
  const [gmina, setGmina] = useState('');
  const [totalHectares, setTotalHectares] = useState('');
  const [mainCrops, setMainCrops] = useState('');
  const [farmCount, setFarmCount] = useState('1');
  const [website, setWebsite] = useState('');
  const [notes, setNotes] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !city) {
      setError('Nazwa firmy i miasto sa wymagane.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const result = await callCrmCreateCompany({
        name,
        nip: nip || null,
        legalEntityType,
        address: {
          street: street || null,
          city,
          postalCode: postalCode || null,
          voivodeship: voivodeship || null,
          powiat: powiat || null,
          gmina: gmina || null,
        },
        totalHectares: totalHectares ? parseFloat(totalHectares) : null,
        mainCrops: mainCrops ? mainCrops.split(',').map((s) => s.trim()).filter(Boolean) : [],
        farmCount: parseInt(farmCount) || 1,
        website: website || null,
        notes: notes || null,
      });
      router.push(`/crm/companies/${result.data.companyId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Blad tworzenia firmy');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Link href="/crm/companies" className="text-sm font-body text-field-700 hover:text-field-900">
          &larr; Firmy
        </Link>
        <h1 className="font-display text-2xl font-bold text-soil-900 mt-2">Nowa firma</h1>
      </div>

      {error && (
        <div className="bg-harvest-100 border border-harvest-200 rounded-lg p-3 text-sm text-harvest-700 font-body">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-soil-200 shadow-sm p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Nazwa firmy *</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} required
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500" />
          </div>
          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">NIP</label>
            <input type="text" value={nip} onChange={(e) => setNip(e.target.value)} placeholder="0000000000"
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-field-500" />
          </div>
          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Typ prawny</label>
            <select value={legalEntityType} onChange={(e) => setLegalEntityType(e.target.value)}
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500">
              {LEGAL_ENTITY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Ulica</label>
            <input type="text" value={street} onChange={(e) => setStreet(e.target.value)}
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500" />
          </div>
          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Miasto *</label>
            <input type="text" value={city} onChange={(e) => setCity(e.target.value)} required
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500" />
          </div>
          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Kod pocztowy</label>
            <input type="text" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} placeholder="00-000"
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500" />
          </div>
          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Wojewodztwo</label>
            <input type="text" value={voivodeship} onChange={(e) => setVoivodeship(e.target.value)}
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500" />
          </div>
          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Powiat</label>
            <input type="text" value={powiat} onChange={(e) => setPowiat(e.target.value)}
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500" />
          </div>
          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Gmina</label>
            <input type="text" value={gmina} onChange={(e) => setGmina(e.target.value)}
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500" />
          </div>
          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Hektary</label>
            <input type="number" value={totalHectares} onChange={(e) => setTotalHectares(e.target.value)} min={0} step={0.01}
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-field-500" />
          </div>
          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Glowne uprawy (oddzielone przecinkiem)</label>
            <input type="text" value={mainCrops} onChange={(e) => setMainCrops(e.target.value)} placeholder="pszenica, rzepak, kukurydza"
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500" />
          </div>
          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Liczba gospodarstw</label>
            <input type="number" value={farmCount} onChange={(e) => setFarmCount(e.target.value)} min={0}
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-field-500" />
          </div>
          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Strona www</label>
            <input type="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://"
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500" />
          </div>
          <div className="md:col-span-2">
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Notatki</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3}
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500" />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Link href="/crm/companies"
            className="px-4 py-2 bg-white border border-soil-200 text-soil-700 rounded-lg text-sm font-body hover:bg-soil-50 transition-colors">
            Anuluj
          </Link>
          <button type="submit" disabled={submitting}
            className="px-6 py-2 bg-field-600 text-white rounded-lg text-sm font-body hover:bg-field-700 transition-colors disabled:opacity-50">
            {submitting ? 'Tworzenie...' : 'Stworz firme'}
          </button>
        </div>
      </form>
    </div>
  );
}
