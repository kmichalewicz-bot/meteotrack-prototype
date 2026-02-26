'use client';

import { useState, useEffect, useCallback } from 'react';
import { callListFarms, callCreateFarm, callUpdateFarm } from '@/lib/firebase-callable';
import { FarmBillingForm } from './farm-billing-form';

interface FarmData {
  farmId: string;
  name: string;
  producerCode: string | null;
  billingProfile: {
    type: 'company' | 'individual';
    nip?: string;
    companyName?: string;
    companyAddress?: string;
    firstName?: string;
    lastName?: string;
    address?: { street: string; postalCode: string; city: string };
    producerCode?: string | null;
  } | null;
  totalAreaHectares: number;
  fieldCount: number;
}

// ---------------------------------------------------------------------------
// Inline Add Farm Form
// ---------------------------------------------------------------------------

function AddFarmForm({ onCreated, onCancel }: { onCreated: () => void; onCancel: () => void }) {
  const [name, setName] = useState('');
  const [producerCode, setProducerCode] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    if (producerCode && !/^\d{9}$/.test(producerCode)) {
      setError('Kod producenta musi miec 9 cyfr');
      return;
    }

    setIsSaving(true);
    setError('');
    try {
      await callCreateFarm({
        name: trimmed,
        ...(producerCode ? { producerCode } : {}),
      });
      onCreated();
    } catch {
      setError('Nie udalo sie dodac gospodarstwa');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-card shadow-card p-5 space-y-4">
      <h3 className="font-display text-base text-soil-900">Nowe gospodarstwo</h3>

      <div>
        <label className="block text-xs text-soil-600 font-body mb-1">Nazwa *</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="np. Gospodarstwo Rolne Kowalski"
          className="w-full border border-soil-200 rounded-lg px-3 py-2 text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500/40"
          autoFocus
        />
      </div>

      <div>
        <label className="block text-xs text-soil-600 font-body mb-1">Kod producenta ARiMR (opcjonalny)</label>
        <input
          type="text"
          value={producerCode}
          onChange={(e) => setProducerCode(e.target.value.replace(/\D/g, '').slice(0, 9))}
          placeholder="9 cyfr"
          className="w-full border border-soil-200 rounded-lg px-3 py-2 text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500/40"
          inputMode="numeric"
          maxLength={9}
        />
      </div>

      {error && <p className="text-red-600 text-xs font-body">{error}</p>}

      <div className="flex gap-2 justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-sm font-body text-soil-600 hover:text-soil-800 transition-colors"
          disabled={isSaving}
        >
          Anuluj
        </button>
        <button
          type="submit"
          disabled={!name.trim() || isSaving}
          className="px-4 py-2 text-sm font-body font-medium bg-field-600 text-white rounded-lg hover:bg-field-700 disabled:opacity-50 transition-colors"
        >
          {isSaving ? 'Dodawanie...' : 'Dodaj'}
        </button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Inline Edit Farm Header
// ---------------------------------------------------------------------------

function EditFarmHeader({
  farm,
  onSaved,
  onCancel,
}: {
  farm: FarmData;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(farm.name);
  const [producerCode, setProducerCode] = useState(farm.producerCode ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;

    if (producerCode && !/^\d{9}$/.test(producerCode)) {
      setError('Kod producenta musi miec 9 cyfr');
      return;
    }

    setIsSaving(true);
    setError('');
    try {
      await callUpdateFarm({
        farm_id: farm.farmId,
        name: trimmed,
        producer_code: producerCode || null,
      });
      onSaved();
    } catch {
      setError('Nie udalo sie zapisac zmian');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-5 space-y-3">
      <div className="flex gap-3">
        <div className="flex-1">
          <label className="block text-xs text-soil-600 font-body mb-1">Nazwa</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full border border-soil-200 rounded-lg px-3 py-2 text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500/40"
            autoFocus
          />
        </div>
        <div className="w-36">
          <label className="block text-xs text-soil-600 font-body mb-1">Kod producenta</label>
          <input
            type="text"
            value={producerCode}
            onChange={(e) => setProducerCode(e.target.value.replace(/\D/g, '').slice(0, 9))}
            placeholder="9 cyfr"
            className="w-full border border-soil-200 rounded-lg px-3 py-2 text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-500/40"
            inputMode="numeric"
            maxLength={9}
          />
        </div>
      </div>

      {error && <p className="text-red-600 text-xs font-body">{error}</p>}

      <div className="flex gap-2 justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1.5 text-xs font-body text-soil-600 hover:text-soil-800 transition-colors"
          disabled={isSaving}
        >
          Anuluj
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={!name.trim() || isSaving}
          className="px-3 py-1.5 text-xs font-body font-medium bg-field-600 text-white rounded-md hover:bg-field-700 disabled:opacity-50 transition-colors"
        >
          {isSaving ? 'Zapisywanie...' : 'Zapisz'}
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Farms Tab
// ---------------------------------------------------------------------------

export function FarmsTab() {
  const [farms, setFarms] = useState<FarmData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedFarmId, setExpandedFarmId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingFarmId, setEditingFarmId] = useState<string | null>(null);

  const loadFarms = useCallback(async () => {
    try {
      setIsLoading(true);
      const result = await callListFarms();
      // Map 'id' from API to 'farmId' used in this component
      const mapped = result.data.farms.map((f) => ({
        farmId: f.id,
        name: f.name,
        producerCode: f.producerCode,
        billingProfile: null, // Not returned by listFarms API
        totalAreaHectares: f.totalAreaHectares,
        fieldCount: f.fieldCount,
      }));
      setFarms(mapped);
      setError('');
    } catch {
      setError('Nie udalo sie zaladowac gospodarstw.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFarms();
  }, [loadFarms]);

  const toggleFarm = (farmId: string) => {
    setExpandedFarmId((prev) => (prev === farmId ? null : farmId));
  };

  const handleFarmCreated = () => {
    setShowAddForm(false);
    loadFarms();
  };

  const handleFarmUpdated = () => {
    setEditingFarmId(null);
    loadFarms();
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4 animate-fade-in-up">
        {[1, 2].map((i) => (
          <div key={i} className="bg-white rounded-card shadow-card p-5 animate-pulse">
            <div className="h-5 bg-soil-100 rounded w-1/3 mb-2" />
            <div className="h-3 bg-soil-100 rounded w-1/4" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-card shadow-card p-5">
        <p className="text-red-600 text-sm font-body">{error}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 animate-fade-in-up">
      {/* Add farm button or form */}
      {showAddForm ? (
        <AddFarmForm onCreated={handleFarmCreated} onCancel={() => setShowAddForm(false)} />
      ) : (
        <button
          onClick={() => setShowAddForm(true)}
          className="w-full flex items-center justify-center gap-2 py-3 border-2 border-dashed border-soil-200 rounded-card text-sm font-body text-soil-500 hover:border-field-400 hover:text-field-700 transition-colors"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M8 3v10M3 8h10" />
          </svg>
          Dodaj gospodarstwo
        </button>
      )}

      {/* Description */}
      {farms.length > 0 && (
        <p className="text-soil-500 text-sm font-body">
          Zarzadzaj swoimi gospodarstwami i ich danymi rozliczeniowymi.
        </p>
      )}

      {farms.length === 0 && !showAddForm && (
        <div className="bg-white rounded-card shadow-card p-8 text-center">
          <p className="text-soil-500 text-sm font-body">Nie masz jeszcze zadnego gospodarstwa. Dodaj pierwsze powyzej.</p>
        </div>
      )}

      {/* Farm list */}
      {farms.map((farm) => {
        const isExpanded = expandedFarmId === farm.farmId;
        const isEditing = editingFarmId === farm.farmId;
        const hasBilling = !!farm.billingProfile;

        return (
          <div key={farm.farmId} className="bg-white rounded-card shadow-card overflow-hidden">
            {isEditing ? (
              <EditFarmHeader
                farm={farm}
                onSaved={handleFarmUpdated}
                onCancel={() => setEditingFarmId(null)}
              />
            ) : (
              <div className="flex items-center">
                <button
                  onClick={() => toggleFarm(farm.farmId)}
                  className="flex-1 flex items-center justify-between p-5 text-left hover:bg-soil-50 transition-colors"
                >
                  <div>
                    <h3 className="font-display text-base text-soil-900">{farm.name}</h3>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      {farm.producerCode && (
                        <>
                          <span className="text-[11px] text-soil-500 font-mono">{farm.producerCode}</span>
                          <span className="text-soil-300">&middot;</span>
                        </>
                      )}
                      <span className="text-[11px] text-soil-500 font-body">{farm.fieldCount} pol</span>
                      <span className="text-soil-300">&middot;</span>
                      <span className="text-[11px] text-soil-500 font-mono">{farm.totalAreaHectares.toFixed(2)} ha</span>
                      {hasBilling && (
                        <>
                          <span className="text-soil-300">&middot;</span>
                          <span className="text-[10px] font-medium bg-field-100 text-field-800 px-1.5 py-0.5 rounded-full font-body">
                            {farm.billingProfile!.type === 'company' ? 'Firma' : 'Osoba fizyczna'}
                          </span>
                        </>
                      )}
                      {!hasBilling && (
                        <>
                          <span className="text-soil-300">&middot;</span>
                          <span className="text-[10px] font-medium bg-harvest-100 text-harvest-700 px-1.5 py-0.5 rounded-full font-body">
                            Brak danych
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={`text-soil-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                  >
                    <path d="M4 6l4 4 4-4" />
                  </svg>
                </button>

                {/* Edit button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingFarmId(farm.farmId);
                  }}
                  className="p-3 mr-2 text-soil-400 hover:text-field-600 transition-colors"
                  title="Edytuj gospodarstwo"
                >
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M10 1.5l2.5 2.5L4.5 12H2v-2.5L10 1.5z" />
                  </svg>
                </button>
              </div>
            )}

            {isExpanded && !isEditing && (
              <div className="px-5 pb-5 border-t border-soil-100">
                <FarmBillingForm farmId={farm.farmId} initialData={farm.billingProfile} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
