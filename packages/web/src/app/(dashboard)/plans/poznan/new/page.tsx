'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { useMockData } from '@/lib/mock-data-context';
import { calculateFullPlan } from '@meteotrack/ctx-precision-ag/src/domain/services/PoznanCalculationEngine';
import type { CalculationParams } from '@meteotrack/ctx-precision-ag/src/domain/services/PoznanCalculationEngine';
import { useLocalPoznanPlans } from '@/lib/use-local-poznan-plans';
import { useCalculatorSession } from '@/lib/use-calculator-session';
import { DoseSummaryCard } from '@/components/fertilization/DoseSummaryCard';
import { LimingCard } from '@/components/fertilization/LimingCard';
import { SampleResultsTable } from '@/components/fertilization/SampleResultsTable';
import { NutrientBreakdownTable } from '@/components/fertilization/NutrientBreakdownTable';
import { signInAnonymously } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import {
  callCreateFertilizationPlan,
  callAddSamplesToPlan,
  callUpdatePlanAssumptions,
  callCalculateFertilizationPlan,
} from '@/lib/firebase-callable';

const USE_EMULATORS = process.env.NEXT_PUBLIC_USE_EMULATORS === 'true';

type Step = 'assumptions' | 'samples' | 'fertilizers' | 'results';

interface CropOption { id: string; name: string }

interface NutrientCalcData {
  uptake: number; uptakeCorrected: number; naturalLosses: number; totalDemand: number;
  naturalInflow: number; fertilizerInflow: number; totalInflow: number;
  boundaryNumber: number; delta: number; soilCorrectionPercent: number;
  doseBeforeCorrection: number; doseFinal: number;
}

interface SampleRow { id: string; P: string; K: string; Mg: string; pH: string; soilCategory: string }

interface MineralRow { name: string; dose: string; N: string; P2O5: string; K2O: string; MgO: string }

const SOIL_CATEGORIES = ['bardzo_lekka', 'lekka', 'srednia', 'ciezka'] as const;
const SOIL_CATEGORY_LABELS: Record<string, string> = {
  bardzo_lekka: 'Bardzo lekka',
  lekka: 'Lekka',
  srednia: 'Średnia',
  ciezka: 'Ciężka',
};
const LAB_METHODS = [
  { value: 'egner', label: 'Egner-Riehm (mg/100g)' },
  { value: 'mehlich_m3', label: 'Mehlich M3 (mg/kg)' },
] as const;

// Fallback crop list matching the Poznań calculation engine reference data
const FALLBACK_CROPS: CropOption[] = [
  { id: 'pszenica_ozima', name: 'Pszenica ozima' },
  { id: 'pszenica_jara', name: 'Pszenica jara' },
  { id: 'jeczmien_ozimy', name: 'Jęczmień ozimy' },
  { id: 'jeczmien_jary', name: 'Jęczmień jary' },
  { id: 'rzepak_ozimy', name: 'Rzepak ozimy' },
  { id: 'kukurydza_ziarno', name: 'Kukurydza na ziarno' },
  { id: 'kukurydza_kiszonka', name: 'Kukurydza na kiszonkę' },
  { id: 'zyto', name: 'Żyto' },
  { id: 'owies', name: 'Owies' },
  { id: 'pszenzyto', name: 'Pszenżyto' },
  { id: 'burak_cukrowy', name: 'Burak cukrowy' },
  { id: 'ziemniak', name: 'Ziemniak' },
  { id: 'groch', name: 'Groch' },
  { id: 'bobik', name: 'Bobik' },
  { id: 'soja', name: 'Soja' },
  { id: 'slonecznik', name: 'Słonecznik' },
  { id: 'len', name: 'Len' },
  { id: 'lucerna', name: 'Lucerna' },
  { id: 'trawa_na_siano', name: 'Trawa na siano' },
  { id: 'gorczyca', name: 'Gorczyca' },
];

const emptySample = (): SampleRow => ({ id: '', P: '', K: '', Mg: '', pH: '', soilCategory: 'srednia' });
const emptyMineral = (): MineralRow => ({ name: '', dose: '', N: '0', P2O5: '0', K2O: '0', MgO: '0' });

export default function NewPoznanPlanPage() {
  const { farms, allFields } = useMockData();
  const { savePlan, getPlan } = useLocalPoznanPlans();
  const { session, loaded: sessionLoaded, save: saveSession, clear: clearSession } = useCalculatorSession();
  const searchParams = useSearchParams();
  const editPlanId = searchParams.get('edit');
  const [step, setStep] = useState<Step>('assumptions');
  const [crops] = useState<CropOption[]>(FALLBACK_CROPS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionRestored, setSessionRestored] = useState(false);

  // Step 1
  const [crop, setCrop] = useState(FALLBACK_CROPS[0].id);
  const [plannedYield, setPlannedYield] = useState('');
  const [labMethod, setLabMethod] = useState('egner');
  const [soilCategory, setSoilCategory] = useState('srednia');
  const [selectedFarmId, setSelectedFarmId] = useState('');
  const [selectedFieldId, setSelectedFieldId] = useState('');
  const [season, setSeason] = useState('2025/26');

  // Step 2
  const [samples, setSamples] = useState<SampleRow[]>([emptySample()]);

  // Step 3
  const [yieldCorrections, setYieldCorrections] = useState({ P: '0', K: '0', Mg: '0' });
  const [minerals, setMinerals] = useState<MineralRow[]>([]);

  // Step 4 - results
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [results, setResults] = useState<any>(null);

  // --- Restore from saved plan (edit mode) ---
  useEffect(() => {
    if (!editPlanId) return;
    const plan = getPlan(editPlanId);
    if (!plan) return;
    setCrop(plan.crop);
    setPlannedYield(String(plan.plannedYield));
    setLabMethod(plan.labMethod);
    setSoilCategory(plan.soilCategory);
    setSelectedFieldId(plan.fieldId);
    if (plan.farmId) setSelectedFarmId(plan.farmId);
    setSeason(plan.season);
    if (plan.rawSamples?.length) setSamples(plan.rawSamples);
    if (plan.rawYieldCorrections) setYieldCorrections(plan.rawYieldCorrections);
    if (plan.rawMinerals?.length) setMinerals(plan.rawMinerals);
    setSessionRestored(true);
    // Save as session so work-in-progress is preserved
    saveSession({
      editPlanId,
      step: 'assumptions',
      crop: plan.crop,
      plannedYield: String(plan.plannedYield),
      labMethod: plan.labMethod,
      soilCategory: plan.soilCategory,
      selectedFarmId: plan.farmId ?? '',
      selectedFieldId: plan.fieldId,
      season: plan.season,
      samples: plan.rawSamples,
      yieldCorrections: plan.rawYieldCorrections,
      minerals: plan.rawMinerals,
    });
  }, [editPlanId, getPlan, saveSession]);

  // --- Restore from session (auto-saved draft) ---
  useEffect(() => {
    if (!sessionLoaded || editPlanId || sessionRestored) return;
    if (!session || session.step === 'results') return;
    setCrop(session.crop || FALLBACK_CROPS[0].id);
    setPlannedYield(session.plannedYield || '');
    setLabMethod(session.labMethod || 'egner');
    setSoilCategory(session.soilCategory || 'srednia');
    if (session.selectedFarmId) setSelectedFarmId(session.selectedFarmId);
    if (session.selectedFieldId) setSelectedFieldId(session.selectedFieldId);
    setSeason(session.season || '2025/26');
    if (session.samples?.length > 0) setSamples(session.samples);
    if (session.yieldCorrections) setYieldCorrections(session.yieldCorrections);
    if (session.minerals?.length > 0) setMinerals(session.minerals);
    setStep(session.step);
    setSessionRestored(true);
  }, [sessionLoaded, session, editPlanId, sessionRestored]);

  // --- Auto-save session on form changes ---
  useEffect(() => {
    if (!sessionRestored && !sessionLoaded) return;
    // Don't save if still on results (session complete)
    if (step === 'results') return;
    saveSession({
      step,
      crop,
      plannedYield,
      labMethod,
      soilCategory,
      selectedFarmId,
      selectedFieldId,
      season,
      samples,
      yieldCorrections,
      minerals,
      editPlanId: editPlanId ?? undefined,
    });
  }, [step, crop, plannedYield, labMethod, soilCategory, selectedFarmId, selectedFieldId, season, samples, yieldCorrections, minerals, editPlanId, saveSession, sessionRestored, sessionLoaded]);

  // Auto-select first farm
  useEffect(() => {
    if (farms.length > 0 && !selectedFarmId) {
      setSelectedFarmId(farms[0].id);
    }
  }, [farms, selectedFarmId]);

  // Fields filtered by selected farm
  const fieldsForFarm = allFields.filter(
    (f) => !selectedFarmId || f.farm_id === selectedFarmId
  );

  // Auto-select first field when farm changes
  useEffect(() => {
    if (fieldsForFarm.length > 0 && !fieldsForFarm.find((f) => f.id === selectedFieldId)) {
      setSelectedFieldId(fieldsForFarm[0].id);
    }
  }, [fieldsForFarm, selectedFieldId]);

  const handleCalculate = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const parsedSamples = samples
        .filter((s) => s.P && s.K && s.Mg && s.pH)
        .map((s, i) => ({
          id: s.id || String(i + 1),
          P: parseFloat(s.P),
          K: parseFloat(s.K),
          Mg: parseFloat(s.Mg),
          pH: parseFloat(s.pH),
          soilCategory: s.soilCategory as CalculationParams['soilCategory'],
        }));

      if (parsedSamples.length === 0) {
        setError('Dodaj przynajmniej jedną próbkę z wypełnionymi danymi.');
        setBusy(false);
        return;
      }

      const parsedMinerals = minerals
        .filter((m) => m.name && m.dose)
        .map((m) => ({
          name: m.name,
          dose: parseFloat(m.dose),
          N: parseFloat(m.N),
          P2O5: parseFloat(m.P2O5),
          K2O: parseFloat(m.K2O),
          MgO: parseFloat(m.MgO),
        }));

      // Client-side calculation (always run — instant)
      const result = calculateFullPlan({
        crop,
        plannedYield: parseFloat(plannedYield),
        labMethod: labMethod as CalculationParams['labMethod'],
        soilCategory: soilCategory as CalculationParams['soilCategory'],
        yieldCorrections: {
          P: parseFloat(yieldCorrections.P),
          K: parseFloat(yieldCorrections.K),
          Mg: parseFloat(yieldCorrections.Mg),
        },
        mineralFertilizers: parsedMinerals,
        organicFertilizers: [],
        samples: parsedSamples,
      });

      setResults(result);

      // Save to localStorage for immediate list page display
      const selectedField = fieldsForFarm.find((f) => f.id === selectedFieldId);
      const selectedCrop = crops.find((c) => c.id === crop);
      savePlan({
        planId: editPlanId ?? `local-${Date.now()}`,
        crop,
        cropName: selectedCrop?.name ?? crop,
        season,
        plannedYield: parseFloat(plannedYield),
        labMethod,
        soilCategory,
        fieldId: selectedFieldId,
        fieldName: selectedField?.name ?? '',
        status: 'calculated',
        fieldSummary: result.fieldSummary,
        sampleCalculations: result.sampleCalculations,
        limingRequirement: result.limingRequirement,
        sampleCount: result.sampleCalculations.length,
        createdAt: new Date().toISOString(),
        rawSamples: samples.filter((s) => s.P && s.K && s.Mg && s.pH),
        rawYieldCorrections: yieldCorrections,
        rawMinerals: minerals.filter((m) => m.name && m.dose),
        farmId: selectedFarmId,
      });

      // Also persist to Firestore via Cloud Functions (emulator or production)
      if (USE_EMULATORS) {
        try {
          // Ensure we have Firebase Auth (anonymous for emulator)
          if (!auth.currentUser) {
            await signInAnonymously(auth);
          }

          // 1. Create plan
          const createRes = await callCreateFertilizationPlan({
            fieldId: selectedFieldId || 'test-field',
            farmId: selectedFarmId || 'test-farm',
            season,
            crop,
            plannedYield: parseFloat(plannedYield),
            labMethod,
            soilCategory,
          });
          const planId = createRes.data.planId;

          // 2. Add samples
          await callAddSamplesToPlan({
            planId,
            samples: parsedSamples.map((s) => ({ ...s, soilCategory: s.soilCategory as string })),
          });

          // 3. Update assumptions (yield corrections + fertilizers)
          await callUpdatePlanAssumptions({
            planId,
            yieldCorrections: {
              P: parseFloat(yieldCorrections.P),
              K: parseFloat(yieldCorrections.K),
              Mg: parseFloat(yieldCorrections.Mg),
            },
            mineralFertilizers: parsedMinerals,
          });

          // 4. Calculate on server
          await callCalculateFertilizationPlan({ planId });

          console.log(`[Emulator] Plan saved to Firestore: ${planId}`);
        } catch (cloudErr) {
          // Cloud Function save is best-effort — results are already shown
          console.warn('[Emulator] Cloud Function save failed (results still shown from local calc):', cloudErr);
        }
      }

      clearSession();
      setStep('results');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Błąd obliczania');
    } finally {
      setBusy(false);
    }
  }, [crop, labMethod, minerals, plannedYield, samples, soilCategory, yieldCorrections, selectedFieldId, selectedFarmId, season, fieldsForFarm, crops, savePlan, editPlanId, clearSession]);

  const STEPS: { key: Step; label: string }[] = [
    { key: 'assumptions', label: '1. Założenia' },
    { key: 'samples', label: '2. Próbki' },
    { key: 'fertilizers', label: '3. Nawozy' },
    { key: 'results', label: '4. Wyniki' },
  ];

  return (
    <div className="space-y-6 animate-fade-in-up max-w-4xl">
      <h1 className="font-display text-2xl font-bold text-soil-900">
        {editPlanId ? 'Edycja planu nawożenia' : 'Nowy plan nawożenia'}
      </h1>

      {/* Session restore banner */}
      {sessionRestored && !editPlanId && step !== 'results' && (
        <div className="flex items-center justify-between rounded-lg border border-field-200 bg-field-50 px-4 py-3 text-sm text-field-700">
          <span>Przywrócono poprzednią sesję kalkulatora.</span>
          <button
            onClick={() => {
              clearSession();
              setCrop(FALLBACK_CROPS[0].id);
              setPlannedYield('');
              setLabMethod('egner');
              setSoilCategory('srednia');
              setSelectedFarmId('');
              setSelectedFieldId('');
              setSeason('2025/26');
              setSamples([emptySample()]);
              setYieldCorrections({ P: '0', K: '0', Mg: '0' });
              setMinerals([]);
              setStep('assumptions');
              setSessionRestored(false);
            }}
            className="text-xs font-semibold text-field-600 hover:text-field-800 underline"
          >
            Zacznij od nowa
          </button>
        </div>
      )}

      {/* Step indicator */}
      <div className="flex gap-2">
        {STEPS.map((s) => (
          <div
            key={s.key}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
              step === s.key ? 'bg-field-600 text-white' : 'bg-soil-100 text-soil-500'
            }`}
          >
            {s.label}
          </div>
        ))}
      </div>

      {error && <div className="rounded-lg bg-red-50 text-red-700 px-4 py-3 text-sm">{error}</div>}

      {/* Step 1: Assumptions */}
      {step === 'assumptions' && (
        <Card className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-soil-600 mb-1">Gospodarstwo</label>
              <select
                value={selectedFarmId}
                onChange={(e) => { setSelectedFarmId(e.target.value); setSelectedFieldId(''); }}
                className="w-full rounded-lg border border-soil-200 px-3 py-2 text-sm"
              >
                {farms.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-soil-600 mb-1">Pole</label>
              <select
                value={selectedFieldId}
                onChange={(e) => setSelectedFieldId(e.target.value)}
                className="w-full rounded-lg border border-soil-200 px-3 py-2 text-sm"
              >
                {fieldsForFarm.length === 0 && <option value="">Brak pól</option>}
                {fieldsForFarm.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} {f.area_ha ? `(${f.area_ha} ha)` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-soil-600 mb-1">Uprawa</label>
              <select value={crop} onChange={(e) => setCrop(e.target.value)} className="w-full rounded-lg border border-soil-200 px-3 py-2 text-sm">
                {crops.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-soil-600 mb-1">Planowany plon [t/ha]</label>
              <input type="number" value={plannedYield} onChange={(e) => setPlannedYield(e.target.value)} className="w-full rounded-lg border border-soil-200 px-3 py-2 text-sm" placeholder="8" />
            </div>
            <div>
              <label className="block text-xs font-medium text-soil-600 mb-1">Metoda laboratoryjna</label>
              <select value={labMethod} onChange={(e) => setLabMethod(e.target.value)} className="w-full rounded-lg border border-soil-200 px-3 py-2 text-sm">
                {LAB_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-soil-600 mb-1">Kategoria gleby</label>
              <select value={soilCategory} onChange={(e) => setSoilCategory(e.target.value)} className="w-full rounded-lg border border-soil-200 px-3 py-2 text-sm">
                {SOIL_CATEGORIES.map((c) => <option key={c} value={c}>{SOIL_CATEGORY_LABELS[c]}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-soil-600 mb-1">Sezon</label>
              <input value={season} onChange={(e) => setSeason(e.target.value)} className="w-full rounded-lg border border-soil-200 px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="flex justify-end">
            <button onClick={() => setStep('samples')} disabled={!crop || !plannedYield} className="rounded-lg bg-field-600 px-4 py-2 text-sm font-semibold text-white hover:bg-field-700 disabled:opacity-50 transition-colors">
              Dalej
            </button>
          </div>
        </Card>
      )}

      {/* Step 2: Samples */}
      {step === 'samples' && (
        <Card className="p-6 space-y-4">
          <h2 className="text-sm font-semibold text-soil-700">Próbki glebowe</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-soil-500 text-left">
                  <th className="px-2 py-1">Nr</th>
                  <th className="px-2 py-1">P</th>
                  <th className="px-2 py-1">K</th>
                  <th className="px-2 py-1">Mg</th>
                  <th className="px-2 py-1">pH</th>
                  <th className="px-2 py-1">Gleba</th>
                  <th className="px-2 py-1"></th>
                </tr>
              </thead>
              <tbody>
                {samples.map((s, i) => (
                  <tr key={i}>
                    <td className="px-2 py-1"><input value={s.id} onChange={(e) => { const n = [...samples]; n[i].id = e.target.value; setSamples(n); }} className="w-16 rounded border border-soil-200 px-2 py-1 text-sm" placeholder={`${i + 1}`} /></td>
                    <td className="px-2 py-1"><input type="number" value={s.P} onChange={(e) => { const n = [...samples]; n[i].P = e.target.value; setSamples(n); }} className="w-20 rounded border border-soil-200 px-2 py-1 text-sm" /></td>
                    <td className="px-2 py-1"><input type="number" value={s.K} onChange={(e) => { const n = [...samples]; n[i].K = e.target.value; setSamples(n); }} className="w-20 rounded border border-soil-200 px-2 py-1 text-sm" /></td>
                    <td className="px-2 py-1"><input type="number" value={s.Mg} onChange={(e) => { const n = [...samples]; n[i].Mg = e.target.value; setSamples(n); }} className="w-20 rounded border border-soil-200 px-2 py-1 text-sm" /></td>
                    <td className="px-2 py-1"><input type="number" step="0.1" value={s.pH} onChange={(e) => { const n = [...samples]; n[i].pH = e.target.value; setSamples(n); }} className="w-20 rounded border border-soil-200 px-2 py-1 text-sm" /></td>
                    <td className="px-2 py-1">
                      <select value={s.soilCategory} onChange={(e) => { const n = [...samples]; n[i].soilCategory = e.target.value; setSamples(n); }} className="rounded border border-soil-200 px-2 py-1 text-sm">
                        {SOIL_CATEGORIES.map((c) => <option key={c} value={c}>{SOIL_CATEGORY_LABELS[c]}</option>)}
                      </select>
                    </td>
                    <td className="px-2 py-1">
                      {samples.length > 1 && (
                        <button onClick={() => setSamples(samples.filter((_, j) => j !== i))} className="text-red-400 hover:text-red-600 text-xs">✕</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button onClick={() => setSamples([...samples, emptySample()])} className="text-sm text-field-600 hover:underline">
            + Dodaj próbkę
          </button>
          <div className="flex justify-between">
            <button onClick={() => setStep('assumptions')} className="rounded-lg border border-soil-200 px-4 py-2 text-sm font-medium text-soil-600 hover:bg-soil-50 transition-colors">
              Wstecz
            </button>
            <button onClick={() => setStep('fertilizers')} className="rounded-lg bg-field-600 px-4 py-2 text-sm font-semibold text-white hover:bg-field-700 transition-colors">
              Dalej
            </button>
          </div>
        </Card>
      )}

      {/* Step 3: Fertilizers */}
      {step === 'fertilizers' && (
        <Card className="p-6 space-y-4">
          <h2 className="text-sm font-semibold text-soil-700">Korekty plonowania [%]</h2>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-soil-500 mb-1">P</label>
              <input type="number" value={yieldCorrections.P} onChange={(e) => setYieldCorrections({ ...yieldCorrections, P: e.target.value })} className="w-full rounded-lg border border-soil-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-soil-500 mb-1">K</label>
              <input type="number" value={yieldCorrections.K} onChange={(e) => setYieldCorrections({ ...yieldCorrections, K: e.target.value })} className="w-full rounded-lg border border-soil-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs text-soil-500 mb-1">Mg</label>
              <input type="number" value={yieldCorrections.Mg} onChange={(e) => setYieldCorrections({ ...yieldCorrections, Mg: e.target.value })} className="w-full rounded-lg border border-soil-200 px-3 py-2 text-sm" />
            </div>
          </div>

          <h2 className="text-sm font-semibold text-soil-700 pt-4">Nawozy mineralne</h2>
          {minerals.map((m, i) => (
            <div key={i} className="grid grid-cols-6 gap-2 items-end">
              <div><label className="block text-xs text-soil-500 mb-1">Nazwa</label><input value={m.name} onChange={(e) => { const n = [...minerals]; n[i].name = e.target.value; setMinerals(n); }} className="w-full rounded border border-soil-200 px-2 py-1 text-sm" /></div>
              <div><label className="block text-xs text-soil-500 mb-1">Dawka [kg/ha]</label><input type="number" value={m.dose} onChange={(e) => { const n = [...minerals]; n[i].dose = e.target.value; setMinerals(n); }} className="w-full rounded border border-soil-200 px-2 py-1 text-sm" /></div>
              <div><label className="block text-xs text-soil-500 mb-1">P₂O₅ [%]</label><input type="number" value={m.P2O5} onChange={(e) => { const n = [...minerals]; n[i].P2O5 = e.target.value; setMinerals(n); }} className="w-full rounded border border-soil-200 px-2 py-1 text-sm" /></div>
              <div><label className="block text-xs text-soil-500 mb-1">K₂O [%]</label><input type="number" value={m.K2O} onChange={(e) => { const n = [...minerals]; n[i].K2O = e.target.value; setMinerals(n); }} className="w-full rounded border border-soil-200 px-2 py-1 text-sm" /></div>
              <div><label className="block text-xs text-soil-500 mb-1">MgO [%]</label><input type="number" value={m.MgO} onChange={(e) => { const n = [...minerals]; n[i].MgO = e.target.value; setMinerals(n); }} className="w-full rounded border border-soil-200 px-2 py-1 text-sm" /></div>
              <button onClick={() => setMinerals(minerals.filter((_, j) => j !== i))} className="text-red-400 hover:text-red-600 text-xs pb-1">✕</button>
            </div>
          ))}
          <button onClick={() => setMinerals([...minerals, emptyMineral()])} className="text-sm text-field-600 hover:underline">
            + Dodaj nawóz
          </button>

          <div className="flex justify-between pt-4">
            <button onClick={() => setStep('samples')} className="rounded-lg border border-soil-200 px-4 py-2 text-sm font-medium text-soil-600 hover:bg-soil-50 transition-colors">
              Wstecz
            </button>
            <button onClick={handleCalculate} disabled={busy} className="rounded-lg bg-field-600 px-4 py-2 text-sm font-semibold text-white hover:bg-field-700 disabled:opacity-50 transition-colors">
              {busy ? 'Obliczanie...' : 'Oblicz dawki'}
            </button>
          </div>
        </Card>
      )}

      {/* Step 4: Results */}
      {step === 'results' && results && (
        <div className="space-y-4">
          <DoseSummaryCard summary={results.fieldSummary} />

          {results.limingRequirement && (
            <LimingCard liming={results.limingRequirement} />
          )}

          {results.sampleCalculations?.length > 0 && (
            <>
              <SampleResultsTable calculations={results.sampleCalculations} />
              {results.sampleCalculations.map((calc: { sampleId: string; P2O5: NutrientCalcData; K2O: NutrientCalcData; MgO: NutrientCalcData }) => (
                <NutrientBreakdownTable key={calc.sampleId} sampleId={calc.sampleId} P2O5={calc.P2O5} K2O={calc.K2O} MgO={calc.MgO} />
              ))}
            </>
          )}

          <div className="flex justify-end gap-3">
            <button onClick={() => { clearSession(); setStep('assumptions'); setResults(null); setSessionRestored(false); }} className="rounded-lg border border-soil-200 px-4 py-2 text-sm font-medium text-soil-600 hover:bg-soil-50 transition-colors">
              Nowe obliczenie
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
