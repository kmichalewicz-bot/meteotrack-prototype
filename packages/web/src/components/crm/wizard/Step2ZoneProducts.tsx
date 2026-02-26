'use client';

import { useState } from 'react';
import { useOfferWizardStore } from '@/stores/offer-wizard-store';
import type { ZoneDraft, ZoneProductDraft } from '@/stores/offer-wizard-store';
import { computeProductLine, computeZoneSubtotals, fmtPLN } from '@/stores/offer-wizard-calculations';

interface Product {
  id: string;
  name: string;
  shortName: string;
  basePrice: number;
  priceUnit: string;
  vatRate: number;
  category: string;
  serviceType?: string | null;
  isPerHa?: boolean;
}

interface Step2ZoneProductsProps {
  products: Product[];
  onBack: () => void;
  onNext: () => void;
}

let _keyCounter = 0;
function nextKey() { return `zp-${++_keyCounter}`; }

export function Step2ZoneProducts({ products, onBack, onNext }: Step2ZoneProductsProps) {
  const { zones, addZone, removeZone, addProductToZone, updateProductInZone, removeProductFromZone } = useOfferWizardStore();
  const [newZoneName, setNewZoneName] = useState('');
  const [newZoneArea, setNewZoneArea] = useState(4);

  function handleAddZone() {
    if (!newZoneName.trim()) return;
    const zone: ZoneDraft = {
      zoneId: null,
      zoneName: newZoneName.trim(),
      zoneAreaHa: newZoneArea,
      products: [],
    };
    addZone(zone);
    setNewZoneName('');
    setNewZoneArea(4);
  }

  function handleAddProduct(zoneName: string, productId: string) {
    const product = products.find((p) => p.id === productId);
    if (!product) return;
    const draft: ZoneProductDraft = {
      key: nextKey(),
      productId: product.id,
      productName: product.name,
      serviceType: product.serviceType ?? null,
      isPerHa: product.isPerHa ?? false,
      quantity: 1,
      unit: product.priceUnit,
      unitPrice: product.basePrice,
      discountPercent: 0,
      vatRate: product.vatRate,
    };
    addProductToZone(zoneName, draft);
  }

  return (
    <div className="space-y-4">
      {/* Add zone form */}
      <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
        <h2 className="font-display text-lg font-semibold text-soil-900 mb-4">Strefy i produkty</h2>
        <div className="flex items-end gap-3">
          <div className="flex-1">
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Nazwa strefy</label>
            <input
              type="text"
              value={newZoneName}
              onChange={(e) => setNewZoneName(e.target.value)}
              placeholder="np. Pole A - pszenica"
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500"
            />
          </div>
          <div className="w-32">
            <label className="text-xs text-soil-500 font-body uppercase tracking-wider block mb-1">Pow. (ha)</label>
            <input
              type="number"
              min={0}
              step={0.1}
              value={newZoneArea}
              onChange={(e) => setNewZoneArea(parseFloat(e.target.value) || 0)}
              className="w-full px-3 py-2 border border-soil-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-field-500"
            />
          </div>
          <button
            onClick={handleAddZone}
            disabled={!newZoneName.trim()}
            className="px-4 py-2 bg-field-600 text-white rounded-lg text-sm font-body hover:bg-field-700 transition-colors disabled:opacity-50"
          >
            + Dodaj strefe
          </button>
        </div>
      </div>

      {/* Zone cards */}
      {zones.length === 0 ? (
        <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-8 text-center">
          <p className="text-soil-400 font-body">Dodaj pierwsza strefe, aby zaczac budowac oferte</p>
        </div>
      ) : (
        zones.map((zone) => (
          <ZoneCard
            key={zone.zoneName}
            zone={zone}
            products={products}
            onRemoveZone={() => removeZone(zone.zoneName)}
            onAddProduct={(productId) => handleAddProduct(zone.zoneName, productId)}
            onUpdateProduct={(productKey, updates) => updateProductInZone(zone.zoneName, productKey, updates)}
            onRemoveProduct={(productKey) => removeProductFromZone(zone.zoneName, productKey)}
          />
        ))
      )}

      {/* Navigation */}
      <div className="flex justify-between">
        <button
          onClick={onBack}
          className="px-4 py-2 bg-white border border-soil-200 text-soil-700 rounded-lg text-sm font-body hover:bg-soil-50 transition-colors"
        >
          Wstecz
        </button>
        <button
          onClick={onNext}
          disabled={zones.length === 0}
          className="px-4 py-2 bg-field-600 text-white rounded-lg text-sm font-body hover:bg-field-700 transition-colors disabled:opacity-50"
        >
          Dalej: Podsumowanie
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Zone card sub-component
// ---------------------------------------------------------------------------

interface ZoneCardProps {
  zone: ZoneDraft;
  products: Product[];
  onRemoveZone: () => void;
  onAddProduct: (productId: string) => void;
  onUpdateProduct: (productKey: string, updates: Partial<ZoneProductDraft>) => void;
  onRemoveProduct: (productKey: string) => void;
}

function ZoneCard({ zone, products, onRemoveZone, onAddProduct, onUpdateProduct, onRemoveProduct }: ZoneCardProps) {
  const subtotals = computeZoneSubtotals(zone);

  return (
    <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-base font-semibold text-soil-900">{zone.zoneName}</h3>
          <p className="text-xs text-soil-500 font-body">{zone.zoneAreaHa} ha</p>
        </div>
        <button
          onClick={onRemoveZone}
          className="text-xs text-harvest-600 hover:text-harvest-800 font-body"
        >
          Usun strefe
        </button>
      </div>

      {/* Product list */}
      {zone.products.length > 0 && (
        <div className="space-y-2">
          {zone.products.map((product) => {
            const line = computeProductLine(product, zone.zoneAreaHa);
            return (
              <div key={product.key} className="border border-soil-100 rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-body text-soil-800 font-medium">{product.productName}</span>
                  <button
                    onClick={() => onRemoveProduct(product.key)}
                    className="text-xs text-harvest-600 hover:text-harvest-800 font-body"
                  >
                    Usun
                  </button>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                  {product.isPerHa ? (
                    <div>
                      <label className="text-xs text-soil-500 font-body block mb-0.5">Pow. (ha)</label>
                      <input
                        type="number"
                        value={zone.zoneAreaHa}
                        disabled
                        className="w-full px-2 py-1 border border-soil-100 rounded text-sm font-mono bg-soil-50 text-soil-500"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="text-xs text-soil-500 font-body block mb-0.5">Ilosc</label>
                      <input
                        type="number"
                        min={0}
                        step={0.01}
                        value={product.quantity}
                        onChange={(e) => onUpdateProduct(product.key, { quantity: parseFloat(e.target.value) || 0 })}
                        className="w-full px-2 py-1 border border-soil-200 rounded text-sm font-mono focus:outline-none focus:ring-2 focus:ring-field-500"
                      />
                    </div>
                  )}
                  <div>
                    <label className="text-xs text-soil-500 font-body block mb-0.5">Cena netto</label>
                    <input
                      type="number"
                      min={0}
                      step={0.01}
                      value={product.unitPrice}
                      onChange={(e) => onUpdateProduct(product.key, { unitPrice: parseFloat(e.target.value) || 0 })}
                      className="w-full px-2 py-1 border border-soil-200 rounded text-sm font-mono focus:outline-none focus:ring-2 focus:ring-field-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-soil-500 font-body block mb-0.5">VAT %</label>
                    <select
                      value={product.vatRate}
                      onChange={(e) => onUpdateProduct(product.key, { vatRate: parseFloat(e.target.value) })}
                      className="w-full px-2 py-1 border border-soil-200 rounded text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500"
                    >
                      <option value={23}>23%</option>
                      <option value={8}>8%</option>
                      <option value={0}>0%</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-soil-500 font-body block mb-0.5">Rabat %</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      value={product.discountPercent}
                      onChange={(e) => onUpdateProduct(product.key, { discountPercent: parseFloat(e.target.value) || 0 })}
                      className="w-full px-2 py-1 border border-soil-200 rounded text-sm font-mono focus:outline-none focus:ring-2 focus:ring-field-500"
                    />
                  </div>
                  <div className="flex items-end">
                    <p className="text-sm font-mono text-soil-800 pb-1">{fmtPLN(line.lineNet)} PLN</p>
                  </div>
                </div>
                {product.isPerHa && (
                  <p className="text-xs text-field-600 font-body mt-1">Cena za hektar &times; {zone.zoneAreaHa} ha</p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add product selector */}
      <div>
        <select
          defaultValue=""
          onChange={(e) => {
            if (e.target.value) {
              onAddProduct(e.target.value);
              e.target.value = '';
            }
          }}
          className="w-full px-3 py-2 border border-dashed border-soil-300 rounded-lg text-sm font-body text-soil-500 focus:outline-none focus:ring-2 focus:ring-field-500"
        >
          <option value="">+ Dodaj produkt do strefy...</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({fmtPLN(p.basePrice)} PLN/{p.priceUnit})
            </option>
          ))}
        </select>
      </div>

      {/* Zone subtotals */}
      {zone.products.length > 0 && (
        <div className="border-t border-soil-100 pt-3">
          <div className="flex justify-between text-sm font-body">
            <span className="text-soil-500">Strefa netto</span>
            <span className="font-mono text-soil-700">{fmtPLN(subtotals.net)} PLN</span>
          </div>
          <div className="flex justify-between text-sm font-body">
            <span className="text-soil-500">VAT</span>
            <span className="font-mono text-soil-700">{fmtPLN(subtotals.vat)} PLN</span>
          </div>
          <div className="flex justify-between text-sm font-body font-semibold">
            <span className="text-soil-800">Strefa brutto</span>
            <span className="font-mono text-soil-900">{fmtPLN(subtotals.gross)} PLN</span>
          </div>
        </div>
      )}
    </div>
  );
}
