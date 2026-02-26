'use client';

import { useState, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Gauge } from '@/components/ui/gauge';
import { ProgressBar } from '@/components/ui/progress-bar';
import { useMockData } from '@/lib/mock-data-context';
import { callGetFieldDetail, callDeleteField, type FieldDetailResult } from '@/lib/firebase-callable';
import { ProfilGlebyTab } from '@/components/soil-intelligence/ProfilGlebyTab';
import type { SoilClass, PhClass, PlanStrategy, OperatingMode, Parcel, CropRotationEntry, CropRotationStatus, SoilAnalysisData } from '@/lib/mock-data/types';
import { getCurrentSeason, deriveCurrentCrop, derivePreviousCrop, derivePlannedCrop, getFieldRotationHistory } from '@/lib/mock-data/crop-rotation-utils';
import type { FieldFeature } from '@/components/map/FieldMap';

// ---------------------------------------------------------------------------
// Dynamic map import (heavy Mapbox dependency)
// ---------------------------------------------------------------------------

const FieldMap = dynamic(
  () => import('@/components/map/FieldMap').then((mod) => mod.FieldMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[250px] rounded-card bg-soil-100 animate-pulse flex items-center justify-center">
        <span className="text-sm text-soil-400 font-body">Ladowanie mapy...</span>
      </div>
    ),
  },
);

// ---------------------------------------------------------------------------
// Constants & lookup tables
// ---------------------------------------------------------------------------

type TabId = 'rotation' | 'profil-gleby' | 'soil' | 'plan' | 'yield' | 'history';

const TABS: { id: TabId; label: string; badge?: string }[] = [
  { id: 'rotation', label: 'Zmianowanie' },
  { id: 'profil-gleby', label: 'Profil Gleby', badge: 'NOWE' },
  { id: 'soil', label: 'Badania gleby' },
  { id: 'plan', label: 'Plan nawozowy' },
  { id: 'yield', label: 'Plonowanie' },
  { id: 'history', label: 'Historia' },
];

const rotationStatusLabels: Record<CropRotationStatus, string> = {
  planned: 'Planowany',
  sown: 'Zasiany',
  growing: 'Rośnie',
  harvested: 'Zebrany',
  failed: 'Nieudany',
};

const rotationStatusVariant: Record<CropRotationStatus, 'neutral' | 'info' | 'success' | 'warning' | 'error'> = {
  planned: 'neutral',
  sown: 'info',
  growing: 'success',
  harvested: 'success',
  failed: 'error',
};

const cropGroupLabels: Record<string, string> = {
  cereals: 'Zboza',
  oilseeds: 'Oleiste',
  root_crops: 'Okopowe',
  legumes: 'Straczkowe',
  grasses: 'Trawy',
  other: 'Inne',
};

const classLabels: Record<SoilClass, string> = {
  bardzo_niska: 'Bardzo niska',
  niska: 'Niska',
  srednia: 'Srednia',
  wysoka: 'Wysoka',
  bardzo_wysoka: 'Bardzo wysoka',
};

const classBadge: Record<SoilClass, 'error' | 'warning' | 'success'> = {
  bardzo_niska: 'error',
  niska: 'error',
  srednia: 'warning',
  wysoka: 'success',
  bardzo_wysoka: 'success',
};

const classBarColor: Record<SoilClass, 'red' | 'harvest' | 'field'> = {
  bardzo_niska: 'red',
  niska: 'red',
  srednia: 'harvest',
  wysoka: 'field',
  bardzo_wysoka: 'field',
};

const phLabels: Record<PhClass, string> = {
  bardzo_kwasny: 'Bardzo kwasny',
  kwasny: 'Kwasny',
  lekko_kwasny: 'Lekko kwasny',
  obojetny: 'Obojetny',
  zasadowy: 'Zasadowy',
};

const strategyLabels: Record<PlanStrategy, string> = {
  yield_max: 'Maks. plon',
  cost_efficiency: 'Optymalizacja kosztow',
  drought_resilience: 'Odpornosc na susze',
  regenerative: 'Regeneracja gleby',
};

const strategyBadgeVariant: Record<PlanStrategy, 'success' | 'info' | 'warning' | 'neutral'> = {
  yield_max: 'success',
  cost_efficiency: 'info',
  drought_resilience: 'warning',
  regenerative: 'neutral',
};

const planStatusLabels: Record<string, string> = {
  active: 'Aktywny',
  draft: 'Szkic',
  completed: 'Wykonany',
};

const planStatusVariant: Record<string, 'success' | 'warning' | 'neutral'> = {
  active: 'success',
  draft: 'warning',
  completed: 'neutral',
};

// ---------------------------------------------------------------------------
// Mock timeline data for History tab
// ---------------------------------------------------------------------------

interface TimelineEvent {
  id: string;
  date: string;
  title: string;
  description: string;
  icon: 'field' | 'soil' | 'plan' | 'import' | 'edit';
}

function buildTimeline(fieldId: string, fieldName: string): TimelineEvent[] {
  const base: TimelineEvent[] = [
    {
      id: 'tl-1',
      date: '2024-09-15',
      title: 'Utworzono pole',
      description: `Pole "${fieldName}" zostalo dodane do systemu.`,
      icon: 'field',
    },
    {
      id: 'tl-2',
      date: '2024-10-01',
      title: 'Import GML',
      description: 'Zaimportowano granice pola z pliku GML (ARiMR).',
      icon: 'import',
    },
    {
      id: 'tl-3',
      date: '2025-09-28',
      title: 'Badanie gleby',
      description: 'Pobrano probki gleby i wyslano do laboratorium IUNG Pulawy.',
      icon: 'soil',
    },
    {
      id: 'tl-4',
      date: '2025-10-15',
      title: 'Wyniki badan gleby',
      description: 'Otrzymano wyniki badan - pH, makroelementy, materia organiczna.',
      icon: 'soil',
    },
    {
      id: 'tl-5',
      date: '2025-11-01',
      title: 'Plan nawozowy',
      description: 'Wygenerowano plan nawozowy na sezon 2025/2026.',
      icon: 'plan',
    },
    {
      id: 'tl-6',
      date: '2026-01-10',
      title: 'Edycja pola',
      description: 'Zaktualizowano dane uprawy i odmiany.',
      icon: 'edit',
    },
  ];
  return base.sort((a, b) => b.date.localeCompare(a.date));
}

const timelineIconMap: Record<string, { bg: string; svg: string }> = {
  field: {
    bg: 'bg-field-100 text-field-700',
    svg: 'M3 3h18v18H3V3zm2 2v14h14V5H5z',
  },
  soil: {
    bg: 'bg-harvest-100 text-harvest-700',
    svg: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93z',
  },
  plan: {
    bg: 'bg-field-100 text-field-700',
    svg: 'M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10H7v-2h10v2z',
  },
  import: {
    bg: 'bg-blue-50 text-blue-600',
    svg: 'M9 16h6v-6h4l-7-7-7 7h4v6zm-4 2h14v2H5v-2z',
  },
  edit: {
    bg: 'bg-soil-100 text-soil-600',
    svg: 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
  },
};

// ---------------------------------------------------------------------------
// Helper: soil summary message
// ---------------------------------------------------------------------------

function soilSummaryMessage(phKcl: number): { text: string; variant: 'error' | 'warning' | 'success' } {
  if (phKcl < 5.5) {
    return { text: 'Gleba wymaga wapnowania. Niskie pH ogranicza dostepnosc skladnikow.', variant: 'error' };
  }
  if (phKcl < 6.0) {
    return { text: 'pH gleby w dolnej granicy normy. Rozważ wapnowanie korekcyjne.', variant: 'warning' };
  }
  return { text: 'Gleba w dobrej kondycji. Odczyn optymalny dla wiekszosci upraw.', variant: 'success' };
}

// ---------------------------------------------------------------------------
// Helper: format date
// ---------------------------------------------------------------------------

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString('pl-PL', { day: 'numeric', month: 'short', year: 'numeric' });
}

// ---------------------------------------------------------------------------
// Helper: copilot suggestion
// ---------------------------------------------------------------------------

function copilotSuggestion(phKcl: number | undefined, fieldName: string): string {
  if (phKcl !== undefined && phKcl < 5.5) {
    return `Copilot sugeruje: Rozwaz wapnowanie pola "${fieldName}" - obecne pH ${phKcl} jest ponizej optymalnego zakresu.`;
  }
  if (phKcl !== undefined && phKcl < 6.0) {
    return `Copilot sugeruje: Monitoruj pH na polu "${fieldName}" - wartosc ${phKcl} zbliza sie do dolnej granicy.`;
  }
  return `Copilot sugeruje: Pole "${fieldName}" jest w dobrej kondycji. Sprawdz plan nawozowy przed sezonem.`;
}

// ---------------------------------------------------------------------------
// Helper: application window bar
// ---------------------------------------------------------------------------

function ApplicationWindowBar({ start, end }: { start: string; end: string }) {
  const startDate = new Date(start);
  const endDate = new Date(end);
  const now = new Date();
  const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
  const elapsed = Math.ceil((now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
  const pct = Math.max(0, Math.min(100, (elapsed / totalDays) * 100));
  const isActive = now >= startDate && now <= endDate;
  const isPast = now > endDate;

  return (
    <div className="mt-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-body text-soil-600">Okno aplikacji</span>
        <Badge variant={isActive ? 'success' : isPast ? 'neutral' : 'info'} size="sm">
          {isActive ? 'Teraz' : isPast ? 'Zakonczone' : 'Nadchodzace'}
        </Badge>
      </div>
      <div className="relative">
        <div className="h-3 w-full rounded-full bg-soil-100 overflow-hidden">
          <div
            className={`h-3 rounded-full transition-all duration-700 ${
              isActive ? 'bg-field-500' : isPast ? 'bg-soil-300' : 'bg-blue-300'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex justify-between mt-1">
          <span className="text-xs font-mono text-soil-400">{formatDate(start)}</span>
          <span className="text-xs font-mono text-soil-400">{formatDate(end)}</span>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sub-components for each tab (keep file manageable)
// ---------------------------------------------------------------------------

function SoilTab({
  soil,
  mode,
}: {
  soil: {
    sampled_at: string;
    lab_name: string;
    ph_kcl: number;
    ph_class: PhClass;
    phosphorus_mg: number;
    p_class: SoilClass;
    potassium_mg: number;
    k_class: SoilClass;
    magnesium_mg: number;
    mg_class: SoilClass;
    cec_cmol: number;
    organic_matter_pct: number;
  };
  mode: OperatingMode;
}) {
  const summary = soilSummaryMessage(soil.ph_kcl);
  const nutrients = [
    { label: 'Fosfor (P2O5)', value: soil.phosphorus_mg, cls: soil.p_class, max: 30, unit: 'mg/100g' },
    { label: 'Potas (K2O)', value: soil.potassium_mg, cls: soil.k_class, max: 30, unit: 'mg/100g' },
    { label: 'Magnez (Mg)', value: soil.magnesium_mg, cls: soil.mg_class, max: 15, unit: 'mg/100g' },
  ];

  return (
    <div className="space-y-4 animate-fade-in-up">
      {/* Summary line */}
      <div
        className={`flex items-center gap-2 px-4 py-3 rounded-input text-sm font-body ${
          summary.variant === 'error'
            ? 'bg-red-50 text-red-700 border border-red-200'
            : summary.variant === 'warning'
              ? 'bg-harvest-100 text-harvest-700 border border-harvest-200'
              : 'bg-field-50 text-field-800 border border-field-200'
        }`}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="shrink-0">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
        </svg>
        <span>{summary.text}</span>
      </div>

      <Card>
        {/* Header with date & lab */}
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-body font-semibold text-soil-800">Wyniki badan gleby</h3>
          <div className="flex items-center gap-2">
            <Badge variant="neutral" size="sm">{soil.lab_name}</Badge>
            <Badge variant="info" size="sm">{formatDate(soil.sampled_at)}</Badge>
          </div>
        </div>

        {/* Auto-pilot: summary cards only */}
        {mode === 'auto-pilot' ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="text-center p-3 bg-soil-50 rounded-input">
              <span className="text-xs text-soil-500 font-body block mb-1">pH KCl</span>
              <span className="text-2xl font-mono font-semibold text-soil-900">{soil.ph_kcl}</span>
              <Badge
                variant={soil.ph_kcl < 5.5 ? 'error' : soil.ph_kcl < 6.0 ? 'warning' : 'success'}
                size="sm"
              >
                {phLabels[soil.ph_class]}
              </Badge>
            </div>
            <div className="text-center p-3 bg-soil-50 rounded-input">
              <span className="text-xs text-soil-500 font-body block mb-1">Fosfor</span>
              <span className="text-lg font-mono font-semibold text-soil-900">{soil.phosphorus_mg}</span>
              <span className="text-xs text-soil-400 ml-0.5">mg</span>
              <div className="mt-1">
                <Badge variant={classBadge[soil.p_class]} size="sm">{classLabels[soil.p_class]}</Badge>
              </div>
            </div>
            <div className="text-center p-3 bg-soil-50 rounded-input">
              <span className="text-xs text-soil-500 font-body block mb-1">Potas</span>
              <span className="text-lg font-mono font-semibold text-soil-900">{soil.potassium_mg}</span>
              <span className="text-xs text-soil-400 ml-0.5">mg</span>
              <div className="mt-1">
                <Badge variant={classBadge[soil.k_class]} size="sm">{classLabels[soil.k_class]}</Badge>
              </div>
            </div>
            <div className="text-center p-3 bg-soil-50 rounded-input">
              <span className="text-xs text-soil-500 font-body block mb-1">Magnez</span>
              <span className="text-lg font-mono font-semibold text-soil-900">{soil.magnesium_mg}</span>
              <span className="text-xs text-soil-400 ml-0.5">mg</span>
              <div className="mt-1">
                <Badge variant={classBadge[soil.mg_class]} size="sm">{classLabels[soil.mg_class]}</Badge>
              </div>
            </div>
          </div>
        ) : (
          /* Agronom & Copilot: full detail */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* pH Gauge */}
            <div className="flex flex-col items-center">
              <Gauge
                value={soil.ph_kcl}
                min={4}
                max={8}
                label="pH KCl"
                size={140}
                thresholds={[
                  { value: 37, color: '#DC2626' },
                  { value: 50, color: '#D97706' },
                  { value: 100, color: '#3D7A3D' },
                ]}
              />
              <Badge
                variant={soil.ph_kcl < 5.5 ? 'error' : soil.ph_kcl < 6.0 ? 'warning' : 'success'}
                size="md"
              >
                {phLabels[soil.ph_class]}
              </Badge>
            </div>

            {/* Nutrients */}
            <div className="space-y-4 sm:col-span-1 lg:col-span-3">
              {nutrients.map((n) => (
                <div key={n.label}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-soil-600 font-body">{n.label}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-mono text-soil-800">
                        {n.value} {n.unit}
                      </span>
                      <Badge variant={classBadge[n.cls]} size="sm">
                        {classLabels[n.cls]}
                      </Badge>
                    </div>
                  </div>
                  <ProgressBar value={n.value} max={n.max} color={classBarColor[n.cls]} />
                </div>
              ))}

              {/* CEC & organic matter */}
              <div className="grid grid-cols-2 gap-4 pt-3 border-t border-soil-100">
                <div>
                  <span className="text-xs text-soil-400 font-body">CEC (pojemnosc sorpcyjna)</span>
                  <p className="text-sm font-mono font-semibold text-soil-800">
                    {soil.cec_cmol} cmol/kg
                  </p>
                </div>
                <div>
                  <span className="text-xs text-soil-400 font-body">Materia organiczna</span>
                  <p className="text-sm font-mono font-semibold text-soil-800">
                    {soil.organic_matter_pct}%
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

function PlanTab({
  plan,
  mode,
}: {
  plan: {
    status: string;
    strategy: PlanStrategy;
    crop: string;
    products: { name: string; dose_kg_ha: number; cost_pln_ha: number }[];
    total_cost_pln: number;
    total_cost_per_ha: number;
    estimated_roi_pct: number;
    application_window: { start: string; end: string };
  };
  mode: OperatingMode;
}) {
  return (
    <div className="space-y-4 animate-fade-in-up">
      {/* Strategy & status badges */}
      <div className="flex items-center gap-2 flex-wrap">
        <Badge variant={planStatusVariant[plan.status] ?? 'neutral'} size="md">
          {planStatusLabels[plan.status] ?? plan.status}
        </Badge>
        <Badge variant={strategyBadgeVariant[plan.strategy]} size="md">
          {strategyLabels[plan.strategy]}
        </Badge>
        <span className="text-sm text-soil-500 font-body ml-auto">{plan.crop}</span>
      </div>

      {/* ROI highlight (always visible) */}
      <Card className="bg-gradient-to-r from-field-50 to-harvest-100 border border-field-200">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-sm text-soil-600 font-body">Szacowany zwrot z inwestycji (ROI)</span>
            <p className="text-3xl font-mono font-bold text-field-800 mt-1">
              +{plan.estimated_roi_pct}%
            </p>
          </div>
          <div className="text-right">
            <span className="text-sm text-soil-600 font-body">Koszt na hektar</span>
            <p className="text-xl font-mono font-semibold text-soil-900 mt-1">
              {plan.total_cost_per_ha.toLocaleString('pl-PL')} PLN/ha
            </p>
          </div>
        </div>
      </Card>

      {/* Products table */}
      {mode !== 'auto-pilot' && (
        <Card>
          <h4 className="font-body font-semibold text-soil-800 mb-3">Produkty nawozowe</h4>
          <div className="space-y-0">
            {plan.products.map((p, i) => (
              <div
                key={p.name}
                className={`flex items-center justify-between py-3 ${
                  i < plan.products.length - 1 ? 'border-b border-soil-50' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-field-500" />
                  <span className="text-sm text-soil-700 font-body">{p.name}</span>
                </div>
                <div className="flex items-center gap-6">
                  <span className="text-sm font-mono text-soil-500">{p.dose_kg_ha} kg/ha</span>
                  <span className="text-sm font-mono text-soil-800 font-medium w-24 text-right">
                    {p.cost_pln_ha} PLN/ha
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Total */}
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-soil-200">
            <span className="text-sm font-body font-semibold text-soil-700">Koszt calkowity</span>
            <span className="font-mono font-bold text-soil-900">
              {plan.total_cost_pln.toLocaleString('pl-PL')} PLN
            </span>
          </div>

          {/* Application window */}
          <ApplicationWindowBar start={plan.application_window.start} end={plan.application_window.end} />
        </Card>
      )}

      {/* Auto-pilot: simplified view */}
      {mode === 'auto-pilot' && (
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs text-soil-400 font-body">Koszt calkowity</span>
              <p className="font-mono font-bold text-soil-900 text-lg">
                {plan.total_cost_pln.toLocaleString('pl-PL')} PLN
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs text-soil-400 font-body">Produktow</span>
              <p className="font-mono font-bold text-soil-900 text-lg">{plan.products.length}</p>
            </div>
          </div>
          <ApplicationWindowBar start={plan.application_window.start} end={plan.application_window.end} />
        </Card>
      )}
    </div>
  );
}

function YieldTab({ entries, fieldId }: { entries: CropRotationEntry[]; fieldId: string }) {
  const history = getFieldRotationHistory(entries, fieldId);
  const harvested = history.filter((e) => e.status === 'harvested' && e.yield_dt_ha != null);

  if (harvested.length === 0) {
    return (
      <div className="animate-fade-in-up">
        <Card>
          <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-harvest-100 flex items-center justify-center">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" className="text-harvest-600">
                <path d="M3 13h2v8H3v-8zm4-3h2v11H7V10zm4-3h2v14h-2V7zm4 5h2v9h-2v-9zm4-7h2v16h-2V5z" fill="currentColor" />
              </svg>
            </div>
            <h3 className="font-display text-lg text-soil-800 mb-2">Dane o plonowaniu</h3>
            <p className="text-sm text-soil-500 font-body max-w-sm mx-auto">
              Dane o plonowaniu pojawia sie po zbiorach. System automatycznie obliczy plon na podstawie
              danych z wagi lub recznego wprowadzenia.
            </p>
          </div>
        </Card>
      </div>
    );
  }

  // For root crops (beets) yields are much higher, so we normalize the bar chart
  const maxYield = Math.max(...harvested.map((e) => e.yield_dt_ha!));

  return (
    <div className="animate-fade-in-up space-y-4">
      <Card>
        <h4 className="font-body font-semibold text-soil-800 mb-4">Plonowanie</h4>

        {/* Bar chart from real data */}
        <div className="flex items-end justify-center gap-3 h-40">
          {history.map((entry) => {
            const hasYield = entry.status === 'harvested' && entry.yield_dt_ha != null;
            const barPct = hasYield ? Math.max((entry.yield_dt_ha! / maxYield) * 100, 8) : 0;
            return (
              <div key={entry.id} className="flex flex-col items-center gap-1 w-16">
                {hasYield && (
                  <span className="text-[10px] font-mono text-soil-600 font-medium">
                    {entry.yield_dt_ha} dt
                  </span>
                )}
                <div
                  className={`w-10 rounded-t transition-all duration-500 ${
                    hasYield
                      ? 'bg-harvest-400'
                      : 'bg-soil-100 border-2 border-dashed border-soil-300 min-h-[24px]'
                  }`}
                  style={hasYield ? { height: `${barPct}%` } : { height: 24 }}
                />
                <span className="text-[10px] font-mono text-soil-400">{entry.season}</span>
                <span className="text-[9px] font-body text-soil-400 truncate max-w-full text-center leading-tight">
                  {entry.crop.split(' ')[0]}
                </span>
              </div>
            );
          })}
        </div>

        {/* Average yield (excluding root crops which have different scale) */}
        {(() => {
          const cerealYields = harvested.filter((e) => e.cropGroup !== 'root_crops');
          if (cerealYields.length > 0) {
            const avg = cerealYields.reduce((s, e) => s + e.yield_dt_ha!, 0) / cerealYields.length;
            return (
              <div className="mt-4 pt-3 border-t border-soil-100 flex items-center justify-between text-sm font-body">
                <span className="text-soil-500">Sredni plon (bez okopowych)</span>
                <span className="font-mono font-semibold text-soil-800">
                  {avg.toFixed(1)} dt/ha
                </span>
              </div>
            );
          }
          return null;
        })()}
      </Card>
    </div>
  );
}

function RotationTab({ entries, fieldId }: { entries: CropRotationEntry[]; fieldId: string }) {
  const history = getFieldRotationHistory(entries, fieldId);
  const currentSeason = getCurrentSeason();
  const planned = derivePlannedCrop(entries, fieldId);

  if (history.length === 0) {
    return (
      <div className="animate-fade-in-up">
        <Card>
          <div className="text-center py-10">
            <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-soil-100 flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="text-soil-400">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
              </svg>
            </div>
            <p className="text-soil-500 font-body text-sm">
              Brak danych o rotacji upraw dla tego pola.
            </p>
          </div>
        </Card>
      </div>
    );
  }

  // Check for consecutive cereals warning
  let consecutiveCereals = 0;
  for (const entry of history) {
    if (entry.cropGroup === 'cereals') consecutiveCereals++;
    else consecutiveCereals = 0;
  }
  const cerealWarning = consecutiveCereals >= 2;

  return (
    <div className="animate-fade-in-up space-y-4">
      <Card>
        <h4 className="font-body font-semibold text-soil-800 mb-4">Rotacja upraw</h4>

        {/* Horizontal timeline */}
        <div className="overflow-x-auto -mx-4 px-4 pb-2">
          <div className="flex gap-3 min-w-max">
            {history.map((entry) => {
              const isCurrent = entry.season === currentSeason;
              return (
                <div
                  key={entry.id}
                  className={`flex flex-col w-[140px] shrink-0 rounded-lg p-3 border-2 transition-all ${
                    isCurrent
                      ? 'border-field-500 bg-field-50 shadow-sm'
                      : entry.status === 'planned'
                        ? 'border-dashed border-soil-300 bg-soil-50'
                        : 'border-soil-200 bg-white'
                  }`}
                >
                  {/* Season */}
                  <span className={`text-xs font-mono font-semibold mb-2 ${isCurrent ? 'text-field-700' : 'text-soil-500'}`}>
                    {entry.season}
                  </span>

                  {/* Crop name */}
                  <span className="text-sm font-body font-semibold text-soil-900 leading-tight">
                    {entry.crop}
                  </span>
                  {entry.variety && (
                    <span className="text-xs font-body text-soil-500 mt-0.5">{entry.variety}</span>
                  )}

                  {/* Crop group badge */}
                  <span className="text-[10px] font-body text-soil-400 mt-1">
                    {cropGroupLabels[entry.cropGroup] ?? entry.cropGroup}
                  </span>

                  {/* Status + yield */}
                  <div className="mt-auto pt-2 flex flex-col gap-1">
                    <Badge
                      variant={rotationStatusVariant[entry.status]}
                      size="sm"
                    >
                      {rotationStatusLabels[entry.status]}
                    </Badge>
                    {entry.yield_dt_ha != null && (
                      <span className="text-xs font-mono text-soil-700 font-medium">
                        {entry.yield_dt_ha} dt/ha
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Planned next season */}
        {planned && !history.some((e) => e.id === planned.id) && (
          <div className="mt-3 pt-3 border-t border-soil-100 flex items-center gap-2 text-sm font-body text-soil-600">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-soil-400">
              <path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z" />
            </svg>
            <span>
              Nastepna: <strong className="text-soil-800">{planned.crop}</strong>{' '}
              ({planned.season}, {rotationStatusLabels[planned.status].toLowerCase()})
            </span>
          </div>
        )}
      </Card>

      {/* Rotation warnings */}
      {cerealWarning && (
        <Card className="border border-harvest-300 bg-harvest-50">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-harvest-200 flex items-center justify-center shrink-0">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="text-harvest-700">
                <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-body font-semibold text-soil-800">
                Zboza po zbozach ({consecutiveCereals} sezony z rzedu)
              </p>
              <p className="text-xs font-body text-soil-600 mt-0.5">
                Rozwaz przerwanie rotacji roslina okopowa, straczkowa lub oleista dla poprawy struktury gleby i ograniczenia chorob.
              </p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

function HistoryTab({ fieldId, fieldName }: { fieldId: string; fieldName: string }) {
  const events = buildTimeline(fieldId, fieldName);

  return (
    <div className="animate-fade-in-up">
      <Card>
        <h3 className="font-body font-semibold text-soil-800 mb-5">Historia zmian</h3>
        <div className="relative">
          {/* Vertical line */}
          <div className="absolute left-[19px] top-0 bottom-0 w-px bg-soil-200" />

          <div className="space-y-6">
            {events.map((event, i) => {
              const iconCfg = timelineIconMap[event.icon] ?? timelineIconMap.field;
              return (
                <div
                  key={event.id}
                  className="relative flex gap-4 animate-fade-in-up"
                  style={{ animationDelay: `${i * 80}ms` }}
                >
                  {/* Icon circle */}
                  <div
                    className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${iconCfg.bg}`}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                      <path d={iconCfg.svg} />
                    </svg>
                  </div>
                  {/* Content */}
                  <div className="pt-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-body font-semibold text-soil-800">
                        {event.title}
                      </span>
                      <span className="text-xs font-mono text-soil-400">
                        {formatDate(event.date)}
                      </span>
                    </div>
                    <p className="text-sm text-soil-500 font-body mt-0.5">{event.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function FieldDetailClient({ id }: { id: string }) {
  const router = useRouter();
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { farm, soilResults, plans, alerts, operatingMode, cropRotations, soilAnalyses } = useMockData();
  const [activeTab, setActiveTab] = useState<TabId>('rotation');
  const [parcelsExpanded, setParcelsExpanded] = useState(false);
  const [fieldDetail, setFieldDetail] = useState<FieldDetailResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Mock data lookups
  const soilAnalysis = soilAnalyses.find((sa: SoilAnalysisData) => sa.field_id === id);
  const soil = soilResults.find((s) => s.field_id === id);
  const plan = plans.find((p) => p.field_id === id);
  const fieldAlerts = alerts.filter((a) => a.field_id === id);
  const needsAttention = fieldAlerts.some((a) => a.severity === 'critical' || a.severity === 'warning');

  // Fetch field detail from Firestore
  useEffect(() => {
    async function loadFieldDetail() {
      try {
        setIsLoading(true);
        setError(null);
        const result = await callGetFieldDetail({ fieldId: id });
        setFieldDetail(result.data.field);
        setIsLoading(false);
      } catch (err) {
        console.error('Error loading field detail:', err);
        setError('Nie znaleziono pola');
        setIsLoading(false);
      }
    }

    loadFieldDetail();
  }, [id]);

  // Memoize map center to prevent unnecessary re-renders
  const mapCenter = useMemo(() => {
    if (fieldDetail?.centroid) {
      return [fieldDetail.centroid.longitude, fieldDetail.centroid.latitude] as [number, number];
    }
    return undefined;
  }, [fieldDetail?.centroid]);

  // Handle field deletion
  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await callDeleteField({ fieldId: id });
      router.push('/fields');
    } catch (err) {
      console.error('Error deleting field:', err);
      alert('Nie udało się usunąć pola. Spróbuj ponownie.');
      setIsDeleting(false);
      setShowDeleteDialog(false);
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 border-4 border-field-200 border-t-field-600 rounded-full animate-spin"></div>
          <p className="text-sm text-soil-500 font-body">Ładowanie szczegółów pola...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !fieldDetail) {
    return (
      <div className="text-center py-20 animate-fade-in-up">
        <h2 className="font-display text-2xl text-soil-900 mb-2">Pole nie znalezione</h2>
        <p className="text-sm text-soil-500 font-body mb-4">
          {error || 'Nie znaleziono pola o podanym identyfikatorze.'}
        </p>
        <Link
          href="/fields"
          className="text-field-700 font-body underline hover:text-field-800 transition-colors"
        >
          Wrocz do listy pol
        </Link>
      </div>
    );
  }

  // Map fieldDetail to format compatible with rest of component
  const field = {
    id: fieldDetail.id,
    name: fieldDetail.name,
    area_ha: fieldDetail.areaHectares,
    crop: fieldDetail.currentCropName || '',
    crop_variety: fieldDetail.currentCropVariety || '',
    previous_crop: fieldDetail.previousCropName || '',
    planned_crop: '', // Would need to be derived from crop rotations
    soil_type: fieldDetail.soilCategory || '',
    color: fieldDetail.displayColor,
    farm_id: fieldDetail.farmId,
    parcels: fieldDetail.cadastralParcels.map(p => ({
      number: p.fullNumber,
      obreb: '', // Not available in API yet
      gmina: '', // Not available in API yet
      powiat: '', // Not available in API yet
      teryt: '', // Not available in API yet
      area_ha: p.areaHectares || 0,
    })),
    boundary: fieldDetail.boundary,
  };

  // Build a single-field feature for the mini map
  const mapField: FieldFeature | null = {
    id: field.id,
    name: field.name,
    cropName: field.crop,
    displayColor: field.color,
    areaHectares: field.area_ha,
    boundary: field.boundary,
    centroid: fieldDetail.centroid,
  };

  const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* ----------------------------------------------------------------- */}
      {/* 1. Back navigation                                                 */}
      {/* ----------------------------------------------------------------- */}
      <Link
        href="/fields"
        className="inline-flex items-center gap-1.5 text-sm font-body text-soil-500 hover:text-field-700 transition-colors group"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="transition-transform group-hover:-translate-x-0.5"
        >
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
        Wrocz do listy pol
      </Link>

      {/* ----------------------------------------------------------------- */}
      {/* 2. Copilot banner (copilot mode only)                              */}
      {/* ----------------------------------------------------------------- */}
      {operatingMode === 'copilot' && (
        <div
          className="flex items-start gap-3 px-4 py-3 rounded-card bg-gradient-to-r from-blue-50 to-field-50 border border-blue-200 animate-fade-in-up"
          style={{ animationDelay: '100ms' }}
        >
          <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0 mt-0.5">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="text-blue-600">
              <path d="M12 2a2 2 0 012 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 017 7h1a1 1 0 011 1v3a1 1 0 01-1 1h-1.07A7.001 7.001 0 0113 23h-2a7.001 7.001 0 01-6.93-6H3a1 1 0 01-1-1v-3a1 1 0 011-1h1a7 7 0 017-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 012-2zm-2 10a2 2 0 100 4 2 2 0 000-4zm4 0a2 2 0 100 4 2 2 0 000-4z" />
            </svg>
          </div>
          <div>
            <span className="text-xs font-body font-semibold text-blue-700 uppercase tracking-wide">
              AI Copilot
            </span>
            <p className="text-sm font-body text-soil-700 mt-0.5">
              {copilotSuggestion(soil?.ph_kcl, field.name)}
            </p>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* 3. Header section                                                  */}
      {/* ----------------------------------------------------------------- */}
      <div
        className="flex flex-col sm:flex-row sm:items-start gap-4 animate-fade-in-up"
        style={{ animationDelay: '80ms' }}
      >
        {/* Color bar + info */}
        <div className="flex items-start gap-4 flex-1 min-w-0">
          <div className="w-3 h-16 rounded-full shrink-0" style={{ backgroundColor: field.color }} />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-display text-2xl text-soil-900 truncate">{field.name}</h1>
              {needsAttention && (
                <Badge variant="warning" size="sm">
                  Wymaga uwagi
                </Badge>
              )}
            </div>
            {(() => {
              const derived = deriveCurrentCrop(cropRotations, field);
              const prevCrop = derivePreviousCrop(cropRotations, field.id);
              return (
                <>
                  <div className="flex items-center gap-2 flex-wrap text-sm text-soil-500 font-body mt-1">
                    <span>
                      {derived.crop} ({derived.variety})
                    </span>
                    <Badge variant={rotationStatusVariant[derived.status]} size="sm">
                      {rotationStatusLabels[derived.status]}
                    </Badge>
                    <span className="text-soil-300">·</span>
                    <span className="font-mono font-medium text-soil-700">{field.area_ha.toFixed(2)} ha</span>
                    <span className="text-soil-300">·</span>
                    <span>{field.soil_type}</span>
                  </div>
                  {prevCrop && (
                    <p className="text-xs text-soil-400 font-body mt-1">
                      Przedplon: {prevCrop}
                    </p>
                  )}
                </>
              );
            })()}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            href={`/fields/${id}/edit`}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-soil-200 text-soil-700 rounded-button text-sm font-body font-medium hover:bg-soil-50 hover:border-soil-300 transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-soil-500">
              <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
            </svg>
            Edytuj pole
          </Link>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-field-700 text-white rounded-button text-sm font-body font-medium hover:bg-field-800 transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10h-4v4h-2v-4H7v-2h4V7h2v4h4v2z" />
            </svg>
            Zamow badanie
          </button>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-soil-200 text-soil-700 rounded-button text-sm font-body font-medium hover:bg-soil-50 hover:border-soil-300 transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-soil-500">
              <path d="M13 3a9 9 0 00-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0013 21a9 9 0 000-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z" />
            </svg>
            Historia
          </button>
          <button
            type="button"
            onClick={() => setShowDeleteDialog(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-red-200 text-red-600 rounded-button text-sm font-body font-medium hover:bg-red-50 hover:border-red-300 transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
            </svg>
            Usun pole
          </button>
        </div>
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* 4. Mini map                                                        */}
      {/* ----------------------------------------------------------------- */}
      {mapboxToken && mapField && (
        <div
          className="rounded-card overflow-hidden shadow-card animate-fade-in-up"
          style={{ height: 250, animationDelay: '160ms' }}
        >
          <FieldMap
            accessToken={mapboxToken}
            fields={[mapField]}
            center={mapCenter}
            zoom={14}
            className="w-full h-full"
          />
        </div>
      )}

      {/* ----------------------------------------------------------------- */}
      {/* 4b. Cadastral data (Dane ewidencyjne)                              */}
      {/* ----------------------------------------------------------------- */}
      {field.parcels && field.parcels.length > 0 && (() => {
        const grouped = new Map<string, Parcel[]>();
        for (const p of field.parcels) {
          const key = p.teryt;
          if (!grouped.has(key)) grouped.set(key, []);
          grouped.get(key)!.push(p);
        }
        const units = Array.from(grouped.entries()).map(([teryt, parcels]) => ({
          teryt,
          gmina: parcels[0].gmina,
          powiat: parcels[0].powiat,
          parcels,
          totalArea: parcels.reduce((s, p) => s + p.area_ha, 0),
        }));
        const multiGmina = new Set(field.parcels.map(p => p.gmina)).size > 1;
        const VISIBLE_LIMIT = 5;

        return (
          <Card className="animate-fade-in-up" style={{ animationDelay: '180ms' }}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-body font-semibold text-soil-800">Dane ewidencyjne</h3>
              <div className="flex items-center gap-1.5">
                <Badge variant="neutral" size="sm">
                  {field.parcels.length} {field.parcels.length === 1 ? 'dzialka' : field.parcels.length < 5 ? 'dzialki' : 'dzialek'}
                </Badge>
                {multiGmina && (
                  <Badge variant="warning" size="sm">
                    {units.length} {units.length < 5 ? 'gminy' : 'gmin'}
                  </Badge>
                )}
              </div>
            </div>
            <div className="space-y-3">
              {units.map((unit, idx) => (
                <div key={unit.teryt} className={idx > 0 ? 'pt-3 border-t border-soil-100' : ''}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-body text-soil-500">
                      Gm. <strong className="text-soil-700">{unit.gmina}</strong>
                    </span>
                    <span className="text-soil-300">·</span>
                    <span className="text-xs font-body text-soil-500">
                      Pow. <strong className="text-soil-700">{unit.powiat}</strong>
                    </span>
                    <span className="text-soil-300">·</span>
                    <span className="text-xs font-mono text-soil-400">{unit.teryt}</span>
                    <span className="ml-auto text-xs font-mono text-soil-500">{unit.totalArea.toFixed(2)} ha</span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {unit.parcels.slice(0, parcelsExpanded ? undefined : VISIBLE_LIMIT).map((p) => (
                      <div
                        key={p.number}
                        className="inline-flex items-center gap-1.5 px-2 py-1 bg-soil-50 border border-soil-200 rounded-button text-xs font-mono cursor-default"
                        title={`${p.obreb} · ${p.area_ha.toFixed(2)} ha`}
                      >
                        <span className="text-soil-700 font-semibold">{p.number}</span>
                        <span className="text-soil-300">·</span>
                        <span className="text-soil-500 font-body">{p.obreb}</span>
                        <span className="text-soil-400 text-[10px]">{p.area_ha.toFixed(2)} ha</span>
                      </div>
                    ))}
                    {!parcelsExpanded && unit.parcels.length > VISIBLE_LIMIT && (
                      <button
                        type="button"
                        onClick={() => setParcelsExpanded(true)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-xs font-body text-field-700 hover:text-field-800 transition-colors"
                      >
                        +{unit.parcels.length - VISIBLE_LIMIT} wiecej
                        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6l4 4 4-4" /></svg>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {parcelsExpanded && (
              <button
                type="button"
                onClick={() => setParcelsExpanded(false)}
                className="mt-3 text-xs font-body text-soil-500 hover:text-soil-700 transition-colors flex items-center gap-1"
              >
                Zwin
                <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 10l4-4 4 4" /></svg>
              </button>
            )}
          </Card>
        );
      })()}

      {/* ----------------------------------------------------------------- */}
      {/* 5. Tab navigation                                                  */}
      {/* ----------------------------------------------------------------- */}
      <div
        className="flex items-center gap-1.5 p-1 bg-soil-100 rounded-card w-fit animate-fade-in-up"
        style={{ animationDelay: '240ms' }}
      >
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`relative px-4 py-2 rounded-button text-sm font-body font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-field-700 text-white shadow-sm'
                : 'text-soil-600 hover:text-soil-800 hover:bg-soil-200'
            }`}
          >
            {tab.label}
            {'badge' in tab && tab.badge && (
              <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 bg-field-500 text-white text-[9px] font-mono font-bold rounded-full leading-none">
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* 6. Tab content                                                     */}
      {/* ----------------------------------------------------------------- */}
      <div style={{ animationDelay: '320ms' }}>
        {activeTab === 'rotation' && (
          <RotationTab entries={cropRotations} fieldId={id} />
        )}

        {activeTab === 'profil-gleby' && (
          <>
            {soilAnalysis ? (
              <ProfilGlebyTab
                analysis={soilAnalysis}
                tier="basic"
                fieldAreaHa={field.area_ha}
              />
            ) : (
              <Card>
                <div className="text-center py-10">
                  <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-soil-100 flex items-center justify-center">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="text-soil-400">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93z" />
                    </svg>
                  </div>
                  <p className="text-soil-500 font-body text-sm">
                    Brak danych z analizy CEC/kompleksu sorpcyjnego dla tego pola.
                  </p>
                  <p className="text-xs text-soil-400 font-body mt-2">
                    Zamow badanie kompleksu sorpcyjnego w laboratorium partnerskim.
                  </p>
                  <button
                    type="button"
                    className="mt-4 px-4 py-2 bg-field-700 hover:bg-field-800 text-white rounded-button font-body text-sm transition-colors"
                  >
                    Zamow badanie CEC
                  </button>
                </div>
              </Card>
            )}
          </>
        )}

        {activeTab === 'soil' && (
          <>
            {soil ? (
              <SoilTab soil={soil} mode={operatingMode} />
            ) : (
              <Card>
                <div className="text-center py-10">
                  <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-soil-100 flex items-center justify-center">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="text-soil-400">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
                    </svg>
                  </div>
                  <p className="text-soil-500 font-body text-sm">
                    Brak wynikow badan gleby dla tego pola.
                  </p>
                  <button
                    type="button"
                    className="mt-4 px-4 py-2 bg-field-700 hover:bg-field-800 text-white rounded-button font-body text-sm transition-colors"
                  >
                    Zamow badanie
                  </button>
                </div>
              </Card>
            )}
          </>
        )}

        {activeTab === 'plan' && (
          <>
            {plan ? (
              <PlanTab plan={plan} mode={operatingMode} />
            ) : (
              <Card>
                <div className="text-center py-10">
                  <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-soil-100 flex items-center justify-center">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="text-soil-400">
                      <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10H7v-2h10v2z" />
                    </svg>
                  </div>
                  <p className="text-soil-500 font-body text-sm">
                    Brak planu nawozowego dla tego pola.
                  </p>
                  <button
                    type="button"
                    className="mt-4 px-4 py-2 bg-field-700 hover:bg-field-800 text-white rounded-button font-body text-sm transition-colors"
                  >
                    Wygeneruj plan
                  </button>
                </div>
              </Card>
            )}
          </>
        )}

        {activeTab === 'yield' && <YieldTab entries={cropRotations} fieldId={id} />}

        {activeTab === 'history' && <HistoryTab fieldId={id} fieldName={field.name} />}
      </div>

      {/* ----------------------------------------------------------------- */}
      {/* 7. Field alerts (if any)                                           */}
      {/* ----------------------------------------------------------------- */}
      {fieldAlerts.length > 0 && (
        <div className="space-y-2 animate-fade-in-up" style={{ animationDelay: '400ms' }}>
          <h3 className="text-sm font-body font-semibold text-soil-600">Alerty dla tego pola</h3>
          {fieldAlerts.map((alert) => (
            <Card
              key={alert.id}
              className={`border-l-4 ${
                alert.severity === 'critical'
                  ? 'border-l-red-500'
                  : alert.severity === 'warning'
                    ? 'border-l-harvest-500'
                    : 'border-l-blue-400'
              }`}
              padding="sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        alert.severity === 'critical'
                          ? 'error'
                          : alert.severity === 'warning'
                            ? 'warning'
                            : 'info'
                      }
                      size="sm"
                    >
                      {alert.severity === 'critical'
                        ? 'Krytyczny'
                        : alert.severity === 'warning'
                          ? 'Ostrzezenie'
                          : 'Informacja'}
                    </Badge>
                    <span className="text-sm font-body font-semibold text-soil-800 truncate">
                      {alert.title}
                    </span>
                  </div>
                  <p className="text-sm text-soil-500 font-body mt-1">{alert.description}</p>
                </div>
                {alert.action_label && alert.action_url && (
                  <Link
                    href={alert.action_url}
                    className="text-xs font-body font-medium text-field-700 hover:text-field-800 whitespace-nowrap transition-colors"
                  >
                    {alert.action_label}
                  </Link>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Delete confirmation dialog */}
      {showDeleteDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-card max-w-md w-full p-6 shadow-xl animate-fade-in-up">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" className="text-red-600">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-lg font-display font-bold text-soil-900 mb-2">
                  Usunac pole?
                </h3>
                <p className="text-sm text-soil-600 font-body mb-4">
                  Czy na pewno chcesz usunac pole <span className="font-semibold">{field.name}</span>?
                  Ta operacja jest nieodwracalna i spowoduje usuniecie wszystkich powiazanych danych,
                  w tym historii zmianowania, badan gleby i planow nawozowych.
                </p>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setShowDeleteDialog(false)}
                    disabled={isDeleting}
                    className="flex-1 px-4 py-2.5 bg-white border border-soil-300 text-soil-700 rounded-button text-sm font-body font-medium hover:bg-soil-50 hover:border-soil-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Anuluj
                  </button>
                  <button
                    onClick={handleDelete}
                    disabled={isDeleting}
                    className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-button text-sm font-body font-medium hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {isDeleting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Usuwanie...
                      </>
                    ) : (
                      'Usun pole'
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
