'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { callCrmCreateProduct } from '@/lib/firebase-callable';

const CATEGORIES = [
  'proby_glebowe',
  'skanowanie',
  'mapy_vra',
  'ndvi',
  'doradztwo',
  'nawozy',
  'srodki_ochrony',
  'logistyka',
  'inne',
];

const PRICING_MODELS = [
  { value: 'per_hectare', label: 'Za hektar' },
  { value: 'per_zone', label: 'Za strefe' },
  { value: 'per_unit', label: 'Za jednostke' },
  { value: 'flat', label: 'Stala cena' },
  { value: 'tiered', label: 'Progowa' },
];

function fmtCategory(cat: string): string {
  const map: Record<string, string> = {
    proby_glebowe: 'Proby glebowe',
    skanowanie: 'Skanowanie',
    mapy_vra: 'Mapy VRA',
    ndvi: 'NDVI',
    doradztwo: 'Doradztwo',
    nawozy: 'Nawozy',
    srodki_ochrony: 'Srodki ochrony',
    logistyka: 'Logistyka',
    inne: 'Inne',
  };
  return map[cat] ?? cat;
}

export default function NewProductPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('proby_glebowe');
  const [pricingModel, setPricingModel] = useState('per_hectare');
  const [basePrice, setBasePrice] = useState('');
  const [priceUnit, setPriceUnit] = useState('ha');
  const [vatRate, setVatRate] = useState('0.23');
  const [seasonalAvailability, setSeasonalAvailability] = useState('');
  const [applicableCrops, setApplicableCrops] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !shortName || !basePrice) {
      setError('Nazwa, skrot i cena bazowa sa wymagane.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await callCrmCreateProduct({
        name,
        shortName,
        description,
        category,
        pricingModel,
        basePrice: parseFloat(basePrice),
        priceUnit,
        vatRate: parseFloat(vatRate),
        seasonalAvailability: seasonalAvailability ? seasonalAvailability.split(',').map((s) => s.trim()).filter(Boolean) : [],
        applicableCrops: applicableCrops ? applicableCrops.split(',').map((s) => s.trim()).filter(Boolean) : [],
      });
      router.push(`/crm/products`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Blad tworzenia produktu');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Link href="/crm/products" className="text-sm font-body text-field-700 hover:text-field-900">
          &larr; Produkty
        </Link>
        <h1 className="font-display text-2xl font-bold text-soil-900 mt-2">Nowy produkt</h1>
      </div>

      {error && (
        <div className="bg-harvest-100 border border-harvest-200 rounded-lg p-3 text-sm text-harvest-700 font-body">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-soil-200 shadow-sm p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Nazwa produktu *</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} required
              placeholder="np. Analiza gleby podstawowa"
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500" />
          </div>
          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Skrot *</label>
            <input type="text" value={shortName} onChange={(e) => setShortName(e.target.value)} required
              placeholder="np. AG-PODST"
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500" />
          </div>
          <div className="md:col-span-2">
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Opis</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3}
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500" />
          </div>
          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Kategoria</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500">
              {CATEGORIES.map((c) => <option key={c} value={c}>{fmtCategory(c)}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Model cenowy</label>
            <select value={pricingModel} onChange={(e) => setPricingModel(e.target.value)}
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500">
              {PRICING_MODELS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Cena bazowa (PLN) *</label>
            <input type="number" value={basePrice} onChange={(e) => setBasePrice(e.target.value)} min={0} step={0.01} required
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-field-500" />
          </div>
          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Jednostka cenowa</label>
            <input type="text" value={priceUnit} onChange={(e) => setPriceUnit(e.target.value)}
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500" />
          </div>
          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Stawka VAT</label>
            <select value={vatRate} onChange={(e) => setVatRate(e.target.value)}
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500">
              <option value="0.23">23%</option>
              <option value="0.08">8%</option>
              <option value="0">0%</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Dostepnosc sezonowa (oddzielone przecinkiem)</label>
            <input type="text" value={seasonalAvailability} onChange={(e) => setSeasonalAvailability(e.target.value)}
              placeholder="wiosna, jesien"
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500" />
          </div>
          <div>
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Uprawy (oddzielone przecinkiem)</label>
            <input type="text" value={applicableCrops} onChange={(e) => setApplicableCrops(e.target.value)}
              placeholder="pszenica, rzepak, kukurydza"
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500" />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Link href="/crm/products"
            className="px-4 py-2 bg-white border border-soil-200 text-soil-700 rounded-lg text-sm font-body hover:bg-soil-50 transition-colors">
            Anuluj
          </Link>
          <button type="submit" disabled={submitting}
            className="px-6 py-2 bg-field-600 text-white rounded-lg text-sm font-body hover:bg-field-700 transition-colors disabled:opacity-50">
            {submitting ? 'Tworzenie...' : 'Stworz produkt'}
          </button>
        </div>
      </form>
    </div>
  );
}
