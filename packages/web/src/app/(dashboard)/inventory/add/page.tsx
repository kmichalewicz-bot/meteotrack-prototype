'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { InventoryNav } from '@/components/inventory/inventory-nav';
import { DataSourceBadge } from '@/components/inventory/data-source-badge';
import { useStorageLocations, useAddStock } from '@/lib/use-inventory-api';

const categories = [
  { value: 'seed', label: 'Nasiona' },
  { value: 'fertilizer', label: 'Nawozy' },
  { value: 'pesticide', label: 'Srodki ochrony roslin' },
  { value: 'fuel', label: 'Paliwo' },
  { value: 'spare_parts', label: 'Czesci zamienne' },
  { value: 'other', label: 'Inne' },
];

const units = ['kg', 'l', 'szt', 't', 'op'];

export default function AddStockPage() {
  const { locations, source } = useStorageLocations();
  const { execute: addStock, submitting } = useAddStock();

  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState('fertilizer');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('kg');
  const [unitCost, setUnitCost] = useState('');
  const [locationId, setLocationId] = useState('');
  const [batchNumber, setBatchNumber] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [supplier, setSupplier] = useState('');
  const [notes, setNotes] = useState('');
  const [success, setSuccess] = useState(false);

  async function handleSubmit() {
    if (!productName || !quantity || !unitCost) return;
    setSuccess(false);
    const result = await addStock({
      product_name: productName,
      category,
      quantity: Number(quantity),
      unit,
      unit_cost: Number(unitCost),
      storage_location_id: locationId || undefined,
      batch_number: batchNumber || undefined,
      expiry_date: expiryDate || undefined,
      supplier_name: supplier || undefined,
      notes: notes || undefined,
    });
    if (result.success) {
      setSuccess(true);
      setProductName('');
      setQuantity('');
      setUnitCost('');
      setBatchNumber('');
      setExpiryDate('');
      setSupplier('');
      setNotes('');
    }
  }

  const totalValue = Number(quantity || 0) * Number(unitCost || 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <h1 className="font-display text-2xl font-bold text-soil-900">Dodaj do magazynu</h1>
        <DataSourceBadge source={source} loading={false} />
      </div>

      {/* Section Navigation */}
      <InventoryNav />

      {/* Success message */}
      {success && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-field-50 border border-field-200 animate-fade-in-up">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-field-600">
            <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.3" />
            <path d="M5 8L7 10L11 6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="font-body text-sm text-field-800 font-medium">Produkt dodany do magazynu</span>
        </div>
      )}

      {/* Form */}
      <Card className="animate-fade-in-up">
        <h3 className="font-display text-base font-bold text-soil-900 mb-6">Przyjecie towaru</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
          {/* Product name */}
          <div className="md:col-span-2">
            <label className="text-sm font-medium text-soil-700 font-body mb-1.5 block">Nazwa produktu *</label>
            <input
              type="text"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="np. Polifoska 6-20-30"
              className="w-full px-3 py-2.5 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors"
            />
          </div>

          {/* Category */}
          <div>
            <label className="text-sm font-medium text-soil-700 font-body mb-1.5 block">Kategoria</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors"
            >
              {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>

          {/* Storage location */}
          <div>
            <label className="text-sm font-medium text-soil-700 font-body mb-1.5 block">Lokalizacja</label>
            <select
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors"
            >
              <option value="">Wybierz lokalizacje...</option>
              {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>

          {/* Quantity + Unit */}
          <div>
            <label className="text-sm font-medium text-soil-700 font-body mb-1.5 block">Ilosc *</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="np. 3200"
                className="flex-1 px-3 py-2.5 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors"
              />
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-20 px-2 py-2.5 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors"
              >
                {units.map((u) => <option key={u}>{u}</option>)}
              </select>
            </div>
          </div>

          {/* Unit cost */}
          <div>
            <label className="text-sm font-medium text-soil-700 font-body mb-1.5 block">Cena jedn. (PLN) *</label>
            <input
              type="number"
              value={unitCost}
              onChange={(e) => setUnitCost(e.target.value)}
              placeholder="np. 3.10"
              step="0.01"
              className="w-full px-3 py-2.5 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors"
            />
          </div>

          {/* Batch number */}
          <div>
            <label className="text-sm font-medium text-soil-700 font-body mb-1.5 block">Nr partii</label>
            <input
              type="text"
              value={batchNumber}
              onChange={(e) => setBatchNumber(e.target.value)}
              placeholder="np. LOT-2025-001"
              className="w-full px-3 py-2.5 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors"
            />
          </div>

          {/* Expiry date */}
          <div>
            <label className="text-sm font-medium text-soil-700 font-body mb-1.5 block">Termin waznosci</label>
            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors"
            />
          </div>

          {/* Supplier */}
          <div>
            <label className="text-sm font-medium text-soil-700 font-body mb-1.5 block">Dostawca</label>
            <input
              type="text"
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
              placeholder="np. Grupa Azoty"
              className="w-full px-3 py-2.5 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="text-sm font-medium text-soil-700 font-body mb-1.5 block">Notatki</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="opcjonalnie"
              className="w-full px-3 py-2.5 rounded-lg border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors"
            />
          </div>
        </div>

        {/* Summary + Submit */}
        <div className="flex items-center justify-between mt-6 pt-4 border-t border-soil-100">
          <div>
            {totalValue > 0 && (
              <p className="font-body text-sm text-soil-500">
                Wartosc: <span className="font-mono font-semibold text-soil-900">{totalValue.toLocaleString('pl-PL')} PLN</span>
              </p>
            )}
          </div>
          <button
            onClick={handleSubmit}
            disabled={submitting || !productName || !quantity || !unitCost}
            className="px-6 py-2.5 bg-field-700 text-white rounded-lg text-sm font-body font-medium hover:bg-field-800 transition-colors disabled:opacity-50"
          >
            {submitting ? 'Dodawanie...' : 'Dodaj do magazynu'}
          </button>
        </div>
      </Card>
    </div>
  );
}
