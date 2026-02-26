'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useMockData } from '@/lib/mock-data-context';
import { useLocalSmartPlans, type LocalSmartPlan } from '@/lib/use-local-smart-plans';

import {
  calculateSmartPlan,
  getSmartCropById,
  getCropPrice,
  matchCropByName,
  ORGANIC_FERTILIZERS,
  type SmartSoilSampleInput,
  type SmartFullResult,
  type AgronomicSoilCategory,
} from '@meteotrack/ctx-precision-ag-smart';

import { SmartFieldSelector } from '@/components/fertilization/smart/SmartFieldSelector';
import { SmartFieldConfigCard } from '@/components/fertilization/smart/SmartFieldConfigCard';
import { SmartZoneTable } from '@/components/fertilization/smart/SmartZoneTable';
import { SmartStrawSection } from '@/components/fertilization/smart/SmartStrawSection';
import { SmartOrganicSection } from '@/components/fertilization/smart/SmartOrganicSection';
import { SmartSoilCorrectionSlider } from '@/components/fertilization/smart/SmartSoilCorrectionSlider';
import { SmartMineralCostSection } from '@/components/fertilization/smart/SmartMineralCostSection';

// ---------------------------------------------------------------------------
function cecToSoilCategory(cec: number): AgronomicSoilCategory {
  if (cec < 5) return 'vl';
  if (cec < 10) return 'l';
  if (cec < 15) return 'm';
  return 'h';
}

// ---------------------------------------------------------------------------
// Per-field config state
// ---------------------------------------------------------------------------
interface FieldConfig {
  cropId: string;
  yield_: number;
  season: string;
  strawType: string;
  strawAmount: number;
  organicFertId: string | null;
  organicDose: number;
  organicYear: 1 | 2 | 3;
  correctionPct: number;
  mineralSelections: Record<string, string>;
  customPrices: Record<string, number>;
  cropPrice: number | null;
}

function defaultFieldConfig(): FieldConfig {
  return {
    cropId: '',
    yield_: 6,
    season: '2025/26',
    strawType: 'none',
    strawAmount: 0,
    organicFertId: null,
    organicDose: 0,
    organicYear: 1,
    correctionPct: 100,
    mineralSelections: { N: 'urea', P: 'sp40', K: 'kcl', Mg: 'kiz', S: 'as' },
    customPrices: {},
    cropPrice: null,
  };
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------
export default function SmartNewPlanPage() {
  const { allFields, soilAnalyses } = useMockData();
  const { savePlan, getPlan } = useLocalSmartPlans();
  const searchParams = useSearchParams();
  const editPlanId = searchParams.get('edit');

  // --- Multi-field state ---
  const [selectedFieldIds, setSelectedFieldIds] = useState<string[]>([]);
  const [activeFieldId, setActiveFieldId] = useState('');
  const [fieldConfigs, setFieldConfigs] = useState<Record<string, FieldConfig>>({});
  const [savedFields, setSavedFields] = useState<Set<string>>(new Set());

  // --- Build field info for selector ---
  const fieldInfos = useMemo(() =>
    allFields.map(f => ({
      id: f.id,
      name: f.name,
      area_ha: f.area_ha,
      crop: f.crop,
      previous_crop: f.previous_crop || '',
      hasSoilData: soilAnalyses.some(a => a.field_id === f.id && a.sample_points?.length > 0),
    })),
    [allFields, soilAnalyses],
  );

  // --- Load edit plan ---
  useEffect(() => {
    if (!editPlanId) return;
    const plan = getPlan(editPlanId);
    if (!plan) return;

    setSelectedFieldIds([plan.fieldId]);
    setActiveFieldId(plan.fieldId);
    setFieldConfigs({
      [plan.fieldId]: {
        cropId: plan.cropId,
        yield_: plan.plannedYield,
        season: plan.season,
        strawType: plan.straw?.type ?? 'none',
        strawAmount: plan.straw?.amount ?? 0,
        organicFertId: plan.organic?.fertilizerId ?? null,
        organicDose: plan.organic?.dose ?? 0,
        organicYear: plan.organic?.year ?? 1,
        correctionPct: plan.correctionPct ?? 100,
        mineralSelections: plan.mineralSelections ?? { N: 'urea', P: 'sp40', K: 'kcl', Mg: 'kiz', S: 'as' },
        customPrices: plan.customPrices ?? {},
        cropPrice: plan.cropPrice ?? null,
      },
    });
  }, [editPlanId, getPlan]);

  // --- Toggle field selection ---
  const handleToggleField = useCallback((fieldId: string) => {
    setSelectedFieldIds(prev => {
      if (prev.includes(fieldId)) {
        const next = prev.filter(id => id !== fieldId);
        if (activeFieldId === fieldId) {
          setActiveFieldId(next[0] ?? '');
        }
        return next;
      } else {
        // Auto-load crop from field
        const field = allFields.find(f => f.id === fieldId);
        if (field && !fieldConfigs[fieldId]) {
          const matched = matchCropByName(field.crop);
          const cfg = defaultFieldConfig();
          if (matched) {
            cfg.cropId = matched.id;
            cfg.yield_ = matched.dy;
            cfg.cropPrice = null;
          }
          setFieldConfigs(prev => ({ ...prev, [fieldId]: cfg }));
        }
        if (!activeFieldId) setActiveFieldId(fieldId);
        return [...prev, fieldId];
      }
    });
  }, [activeFieldId, allFields, fieldConfigs]);

  // --- Active field data ---
  const activeField = useMemo(() => allFields.find(f => f.id === activeFieldId), [allFields, activeFieldId]);
  const cfg = fieldConfigs[activeFieldId] ?? defaultFieldConfig();

  const updateCfg = useCallback((patch: Partial<FieldConfig>) => {
    setFieldConfigs(prev => ({
      ...prev,
      [activeFieldId]: { ...(prev[activeFieldId] ?? defaultFieldConfig()), ...patch },
    }));
    setSavedFields(prev => { const n = new Set(prev); n.delete(activeFieldId); return n; });
  }, [activeFieldId]);

  // --- Auto-load samples ---
  const autoSamples: SmartSoilSampleInput[] = useMemo(() => {
    if (!activeFieldId) return [];
    const analysis = soilAnalyses.find(a => a.field_id === activeFieldId);
    if (!analysis?.sample_points?.length) return [];
    return analysis.sample_points.map(sp => ({
      id: sp.id,
      P: sp.phosphorus_mg,
      K: sp.potassium_mg,
      Mg: sp.magnesium_mg,
      pH: sp.ph_kcl,
      soilCategory: cecToSoilCategory(sp.cec_me_per_100g),
    }));
  }, [activeFieldId, soilAnalyses]);

  // --- Calculation ---
  const calcResult: SmartFullResult | null = useMemo(() => {
    if (!cfg.cropId || !autoSamples.length) return null;
    try {
      const organicFert = cfg.organicFertId
        ? ORGANIC_FERTILIZERS.find(f => f.id === cfg.organicFertId)
        : undefined;
      return calculateSmartPlan({
        cropId: cfg.cropId,
        plannedYield: cfg.yield_,
        samples: autoSamples,
        straw: cfg.strawType !== 'none' && cfg.strawAmount > 0
          ? { type: cfg.strawType, amount: cfg.strawAmount }
          : undefined,
        organic: organicFert && cfg.organicDose > 0
          ? { fertilizer: organicFert, dose: cfg.organicDose, year: cfg.organicYear }
          : undefined,
      });
    } catch {
      return null;
    }
  }, [cfg, autoSamples]);

  // --- Corrected summary for cost engine ---
  const correctedDemands = useMemo(() => {
    if (!calcResult) return null;
    const pct = cfg.correctionPct / 100;
    const n = calcResult.sampleResults.length;
    if (n === 0) return null;
    const results = calcResult.sampleResults;
    return {
      N: Math.round(results.reduce((s, r) => s + r.plantReq.N, 0) / n),
      P: Math.round(results.reduce((s, r) => s + r.plantReq.P + r.soilCorrection.P * pct, 0) / n),
      K: Math.round(results.reduce((s, r) => s + r.plantReq.K + r.soilCorrection.K * pct, 0) / n),
      Mg: Math.round(results.reduce((s, r) => s + r.plantReq.Mg + r.soilCorrection.Mg * pct, 0) / n),
      S: Math.round(results.reduce((s, r) => s + r.plantReq.S, 0) / n),
    };
  }, [calcResult, cfg.correctionPct]);

  // --- Save ---
  const handleSave = useCallback(() => {
    if (!calcResult || !cfg.cropId || !activeField) return;
    const plan: LocalSmartPlan = {
      planId: editPlanId && selectedFieldIds.length === 1 ? editPlanId : `smart-${activeFieldId}-${Date.now()}`,
      cropId: cfg.cropId,
      cropName: calcResult.crop.name,
      season: cfg.season,
      plannedYield: cfg.yield_,
      fieldId: activeFieldId,
      fieldName: activeField.name,
      fieldArea: activeField.area_ha,
      status: 'calculated',
      fieldSummary: calcResult.fieldSummary,
      sampleResults: calcResult.sampleResults,
      sampleCount: calcResult.sampleResults.length,
      straw: cfg.strawType !== 'none' ? { type: cfg.strawType, amount: cfg.strawAmount } : undefined,
      organic: cfg.organicFertId ? { fertilizerId: cfg.organicFertId, dose: cfg.organicDose, year: cfg.organicYear } : undefined,
      correctionPct: cfg.correctionPct,
      mineralSelections: cfg.mineralSelections,
      customPrices: cfg.customPrices,
      cropPrice: cfg.cropPrice ?? undefined,
      createdAt: new Date().toISOString().split('T')[0],
    };
    savePlan(plan);
    setSavedFields(prev => new Set(prev).add(activeFieldId));
  }, [calcResult, cfg, activeFieldId, activeField, editPlanId, selectedFieldIds, savePlan]);

  return (
    <div className="space-y-6 animate-fade-in-up max-w-5xl">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-bold text-soil-900">
          {editPlanId ? 'Edycja planu nawozenia' : 'Nowy Inteligentny Plan Nawozenia'}
        </h1>
        <p className="font-body text-sm text-soil-500 mt-1">
          NPK + Mg + S + CaO &middot; Wybierz pola &middot; Automatyczny auto-load uprawy i probek
        </p>
      </div>

      {/* 1. Field selector */}
      <SmartFieldSelector
        fields={fieldInfos}
        selectedIds={selectedFieldIds}
        onToggle={handleToggleField}
      />

      {/* 2. Tab bar */}
      {selectedFieldIds.length > 0 && (
        <div className="flex gap-1 overflow-x-auto pb-1">
          {selectedFieldIds.map(fId => {
            const f = allFields.find(ff => ff.id === fId);
            const isActive = fId === activeFieldId;
            const isSaved = savedFields.has(fId);
            return (
              <button
                key={fId}
                onClick={() => setActiveFieldId(fId)}
                className={`px-4 py-2 rounded-t-lg text-xs font-semibold whitespace-nowrap border border-b-0 transition-colors ${
                  isActive
                    ? 'bg-white text-soil-900 border-soil-200'
                    : 'bg-soil-100 text-soil-500 border-soil-100 hover:bg-soil-50'
                }`}
              >
                {f?.name ?? fId}
                {isSaved && <span className="ml-1 text-field-600">✓</span>}
              </button>
            );
          })}
        </div>
      )}

      {/* 3. Active field card */}
      {activeField && (
        <>
          {/* 3a. Config */}
          <SmartFieldConfigCard
            fieldName={activeField.name}
            fieldArea={activeField.area_ha}
            fieldCropName={activeField.crop}
            selectedCropId={cfg.cropId}
            onCropChange={(id) => {
              const c = getSmartCropById(id);
              updateCfg({ cropId: id, yield_: c?.dy ?? cfg.yield_, cropPrice: null });
            }}
            plannedYield={cfg.yield_}
            onYieldChange={(v) => updateCfg({ yield_: v })}
            season={cfg.season}
            onSeasonChange={(s) => updateCfg({ season: s })}
          />

          {/* Auto-load status */}
          {autoSamples.length === 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700">
              Brak analiz glebowych dla tego pola. Wybierz pole z danymi z soil-intelligence.
            </div>
          )}
          {autoSamples.length > 0 && (
            <div className="rounded-xl border border-field-200 bg-field-50 p-3 text-xs text-field-700">
              Zaladowano <span className="font-bold">{autoSamples.length}</span> probek z modulu Profil Gleby
            </div>
          )}

          {/* 3b. Straw + Organic (BEFORE table) */}
          {cfg.cropId && (
            <>
              <SmartStrawSection
                cropId={cfg.cropId}
                strawType={cfg.strawType}
                onStrawTypeChange={(t) => updateCfg({ strawType: t })}
                strawAmount={cfg.strawAmount}
                onStrawAmountChange={(a) => updateCfg({ strawAmount: a })}
              />
              <SmartOrganicSection
                selectedFertId={cfg.organicFertId}
                onFertChange={(id) => updateCfg({ organicFertId: id })}
                dose={cfg.organicDose}
                onDoseChange={(d) => updateCfg({ organicDose: d })}
                year={cfg.organicYear}
                onYearChange={(y) => updateCfg({ organicYear: y })}
              />
            </>
          )}

          {/* 3c. Soil correction slider */}
          {calcResult && (
            <SmartSoilCorrectionSlider
              value={cfg.correctionPct}
              onChange={(pct) => updateCfg({ correctionPct: pct })}
            />
          )}

          {/* 3d. Zone table (merged with summary + liming + fertilizer conversion) */}
          {calcResult && (
            <SmartZoneTable
              results={calcResult.sampleResults}
              fieldSummary={calcResult.fieldSummary}
              correctionPct={cfg.correctionPct}
              mineralSelections={cfg.mineralSelections}
            />
          )}

          {/* 3e. Mineral + Cost (merged) */}
          {calcResult && correctedDemands && (
            <SmartMineralCostSection
              demands={correctedDemands}
              selections={cfg.mineralSelections}
              onSelectionChange={(nut, fId) =>
                updateCfg({ mineralSelections: { ...cfg.mineralSelections, [nut]: fId } })
              }
              customPrices={cfg.customPrices}
              onCustomPriceChange={(fId, price) =>
                updateCfg({ customPrices: { ...cfg.customPrices, [fId]: price } })
              }
              cropId={cfg.cropId}
              plannedYield={cfg.yield_}
              cropPrice={cfg.cropPrice}
              onCropPriceChange={(p) => updateCfg({ cropPrice: p })}
              fieldArea={activeField.area_ha}
            />
          )}

          {/* 3f. Save */}
          {calcResult && (
            <div className="flex items-center gap-3 pt-2 pb-8">
              <button
                onClick={handleSave}
                className="inline-flex items-center gap-2 rounded-lg bg-field-600 px-6 py-3 text-sm font-display font-semibold text-white hover:bg-field-700 transition-colors"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                </svg>
                {editPlanId ? 'Zapisz zmiany' : 'Zapisz plan'}
              </button>
              {savedFields.has(activeFieldId) && (
                <span className="text-sm text-field-600 font-semibold animate-fade-in-up">
                  Zapisano!
                </span>
              )}
            </div>
          )}
        </>
      )}

      {/* Footer */}
      <div className="text-center text-[10px] text-soil-400 pb-4">
        Metodyka: prof. W. Grzebisz, dr J. Szczepaniak — UP Poznan &middot; Wersja Smart v2
      </div>
    </div>
  );
}
