'use client';

import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Gauge } from '@/components/ui/gauge';
import { ProgressBar } from '@/components/ui/progress-bar';
import { PremiumGate } from '@/components/soil-intelligence/PremiumGate';
import { SOIL_GRADE_CONFIG, CEC_CLASS_CONFIG } from '@/lib/mock-data/soil-intelligence';
import type { SoilAnalysisData, CationDeviation, DegradationWarningData, OptimizationScenarioData, RecoveryPlanData } from '@/lib/mock-data/types';

const CecZoneMap = dynamic(() => import('./CecZoneMap').then((m) => m.CecZoneMap), { ssr: false });

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ProfilGlebyTabProps {
  analysis: SoilAnalysisData;
  tier: 'free' | 'basic' | 'professional';
  fieldAreaHa: number;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const fmt = (n: number) => n.toLocaleString('pl-PL');
const fmtDec = (n: number, d = 1) => n.toLocaleString('pl-PL', { minimumFractionDigits: d, maximumFractionDigits: d });

const SEVERITY_STYLE: Record<string, string> = {
  optimal: 'text-field-700 bg-field-50',
  minor: 'text-harvest-600 bg-harvest-50',
  moderate: 'text-harvest-700 bg-harvest-100',
  severe: 'text-red-700 bg-red-50',
};

const WARNING_STYLE: Record<string, string> = {
  info: 'border-l-4 border-l-blue-400 bg-blue-50',
  warning: 'border-l-4 border-l-harvest-500 bg-harvest-50',
  critical: 'border-l-4 border-l-red-500 bg-red-50',
};

const WARNING_ORDER: Record<string, number> = { critical: 0, warning: 1, info: 2 };

const IDEAL_RANGES: Record<string, [number, number]> = {
  Ca: [60, 70], Mg: [10, 20], K: [2, 5], Na: [0.5, 3],
};

const CATION_COLORS: Record<string, string> = {
  Ca: '#D97706', Mg: '#3D7A3D', K: '#7C3AED', Na: '#6B7280',
};

function progressColor(grade: string): 'field' | 'harvest' | 'red' | 'soil' {
  if (grade === 'A' || grade === 'B') return 'field';
  if (grade === 'C') return 'harvest';
  if (grade === 'D' || grade === 'E') return 'red';
  return 'soil';
}

// ---------------------------------------------------------------------------
// Section A: Hero Card
// ---------------------------------------------------------------------------

function HeroCard({ analysis }: { analysis: SoilAnalysisData }) {
  const { soil_health_score: score, field_name, narrative } = analysis;
  const gradeConf = SOIL_GRADE_CONFIG[score.grade];
  const trendIcon = score.trend_score > 55 ? '\u2191' : score.trend_score < 45 ? '\u2193' : '\u2192';
  const trendLabel = score.trend_score > 55 ? 'W gore' : score.trend_score < 45 ? 'W dol' : 'Stabilny';

  return (
    <Card className="animate-fade-in-up">
      <div className="flex items-start gap-4 mb-4">
        {/* Grade circle */}
        <div
          className="flex-shrink-0 flex items-center justify-center rounded-full font-display font-bold text-2xl text-white"
          style={{ width: 64, height: 64, backgroundColor: gradeConf?.color ?? '#6B7280' }}
        >
          {score.grade}
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="font-display text-lg text-soil-900 truncate">
            {field_name} &mdash; Ocena Gleby
          </h2>
          <p className="font-body text-sm text-soil-600">
            <span className="font-semibold" style={{ color: gradeConf?.color }}>{gradeConf?.label}</span>
            {' '}({score.numeric_score}/100)
          </p>
        </div>
      </div>

      <ProgressBar value={score.numeric_score} color={progressColor(score.grade)} />

      <p className="mt-4 font-body text-sm text-soil-700 leading-relaxed">
        {narrative.headline}
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        {score.regional_percentile != null && (
          <Badge variant="info" size="sm">
            Lepsze niz {score.regional_percentile}% pol w regionie
          </Badge>
        )}
        <Badge variant="neutral" size="sm">
          {trendIcon} {trendLabel}
        </Badge>
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Section B: CEC Dashboard
// ---------------------------------------------------------------------------

function CecDashboard({ analysis }: { analysis: SoilAnalysisData }) {
  const cecValues = analysis.sample_points.map((sp) => sp.cec_me_per_100g);
  const min = cecValues.length > 0 ? Math.min(...cecValues) : analysis.cec_me_per_100g;
  const max = cecValues.length > 0 ? Math.max(...cecValues) : analysis.cec_me_per_100g;
  const avg = cecValues.length > 0 ? cecValues.reduce((s, v) => s + v, 0) / cecValues.length : analysis.cec_me_per_100g;
  const cecConf = CEC_CLASS_CONFIG[analysis.cec_class];

  return (
    <Card className="animate-fade-in-up" style={{ animationDelay: '100ms' }}>
      <h3 className="font-display text-base text-soil-900 mb-4">Kompleks sorpcyjny (CEC)</h3>

      <div className="flex items-start gap-6 flex-wrap">
        <Gauge value={analysis.cec_me_per_100g} min={0} max={30} unit="mE/100g" label="CEC" />
        <div className="flex-1 min-w-[140px]">
          <div className="flex items-center gap-2 mb-3">
            <span className="font-body text-sm text-soil-600">Klasa:</span>
            <span
              className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border"
              style={{ color: cecConf?.color, backgroundColor: cecConf?.bgColor, borderColor: cecConf?.color + '33' }}
            >
              {cecConf?.label}
            </span>
          </div>

          {/* Min / Avg / Max / CV table */}
          <div className="grid grid-cols-4 gap-2 text-center">
            {[
              { label: 'Min', val: fmtDec(min) },
              { label: 'Srednia', val: fmtDec(avg) },
              { label: 'Max', val: fmtDec(max) },
              { label: 'CV%', val: `${Math.round(analysis.spatial_variability_cv_pct)}%` },
            ].map((item) => (
              <div key={item.label} className="bg-soil-50 rounded-input px-2 py-2">
                <p className="font-body text-xs text-soil-500 uppercase tracking-wider">{item.label}</p>
                <p className="font-mono text-sm font-semibold text-soil-900">{item.val}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Mosaic field alert */}
      {analysis.is_mosaic_field && (
        <div className="mt-4 flex items-start gap-2 rounded-input bg-harvest-50 border border-harvest-200 p-3">
          <span className="text-harvest-600 text-lg leading-none">&#9888;</span>
          <p className="font-body text-xs text-harvest-700">
            <strong>Pole mozaikowe</strong> &mdash; CV {Math.round(analysis.spatial_variability_cv_pct)}% wskazuje na duza zmiennosc przestrzenna.
            Zalecane nawozenie strefowe (VRA).
          </p>
        </div>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Section C: Cation Balance
// ---------------------------------------------------------------------------

function CationBalance({ analysis }: { analysis: SoilAnalysisData }) {
  const maxPct = 100;

  return (
    <Card className="animate-fade-in-up" style={{ animationDelay: '150ms' }}>
      <h3 className="font-display text-base text-soil-900 mb-4">Rownowaga kationowa (BCSR)</h3>
      <div className="space-y-3">
        {analysis.deviations.map((dev: CationDeviation) => {
          const ideal = IDEAL_RANGES[dev.parameter] ?? [0, 100];
          const color = CATION_COLORS[dev.parameter] ?? '#6B7280';
          return (
            <div key={dev.parameter}>
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-semibold text-soil-800 w-6">{dev.parameter}</span>
                  <span className="font-mono text-xs text-soil-600">{fmtDec(dev.actual_pct)}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-body text-xs text-soil-500">
                    ideal: {ideal[0]}&ndash;{ideal[1]}%
                  </span>
                  <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium ${SEVERITY_STYLE[dev.severity]}`}>
                    {dev.severity === 'optimal' ? 'OK' : dev.severity === 'minor' ? 'Lekkie' : dev.severity === 'moderate' ? 'Umiarkowane' : 'Silne'}
                  </span>
                </div>
              </div>
              {/* Stacked bar */}
              <div className="relative w-full h-3 rounded-full bg-soil-100">
                {/* Ideal range ghost */}
                <div
                  className="absolute top-0 h-3 rounded-full opacity-20"
                  style={{ left: `${(ideal[0] / maxPct) * 100}%`, width: `${((ideal[1] - ideal[0]) / maxPct) * 100}%`, backgroundColor: color }}
                />
                {/* Actual bar */}
                <div
                  className="absolute top-0 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${(dev.actual_pct / maxPct) * 100}%`, backgroundColor: color }}
                />
              </div>
              {dev.financial_impact_pln_ha != null && (
                <p className="font-body text-xs text-red-600 mt-0.5">
                  Strata: ~{fmt(dev.financial_impact_pln_ha)} PLN/ha/rok
                </p>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Recovery Timeline (expand inside Degradation Warnings)
// ---------------------------------------------------------------------------

function RecoveryTimeline({ plan }: { plan: RecoveryPlanData }) {
  return (
    <div className="mt-3 bg-soil-50/50 rounded-input p-4 animate-fade-in-up">
      <p className="font-body text-xs text-soil-600 mb-3">{plan.diagnosis_pl}</p>
      <p className="font-body text-xs text-field-700 font-medium mb-4">Cel: {plan.target_description}</p>
      <div className="relative pl-6">
        <div className="absolute left-2 top-2 bottom-2 w-0.5 bg-field-200" />
        {plan.steps.map((step, idx) => (
          <div key={idx} className="relative mb-4 last:mb-0">
            <div className="absolute -left-4 top-1 w-3 h-3 rounded-full border-2 border-field-500 bg-white" />
            <div className="mb-2">
              <span className="inline-block px-2 py-0.5 rounded-full bg-field-100 text-field-700 font-body text-xs font-medium">
                {step.season_label}
              </span>
              {step.retest_recommended && (
                <span className="ml-2 inline-block px-2 py-0.5 rounded-full bg-harvest-100 text-harvest-700 font-body text-xs font-medium">
                  Zalecany retest
                </span>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-soil-200">
                    <th className="font-body text-xs text-soil-500 uppercase tracking-wider pb-1 pr-2">Produkt</th>
                    <th className="font-body text-xs text-soil-500 uppercase tracking-wider pb-1 pr-2 text-right">Dawka</th>
                    <th className="font-body text-xs text-soil-500 uppercase tracking-wider pb-1 pr-2 text-right">Koszt</th>
                    <th className="font-body text-xs text-soil-500 uppercase tracking-wider pb-1 text-right">Termin</th>
                  </tr>
                </thead>
                <tbody>
                  {step.products.map((p, i) => (
                    <tr key={i} className="border-b border-soil-50">
                      <td className="font-body text-xs text-soil-800 py-1.5 pr-2">{p.product_name}</td>
                      <td className="font-mono text-xs text-soil-700 py-1.5 pr-2 text-right">{p.dose_kg_ha} kg/ha</td>
                      <td className="font-mono text-xs text-soil-700 py-1.5 pr-2 text-right">{p.cost_pln_ha} PLN</td>
                      <td className="font-body text-xs text-soil-600 py-1.5 text-right">{p.application_timing}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="font-body text-xs text-field-600 mt-1.5">Oczekiwany efekt: {step.expected_outcome}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 pt-3 border-t border-soil-200 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div><p className="font-body text-xs text-soil-500 uppercase">Koszt</p><p className="font-mono text-sm text-soil-900 font-semibold">{plan.total_cost_pln_ha} PLN/ha</p></div>
        <div><p className="font-body text-xs text-soil-500 uppercase">Czas</p><p className="font-mono text-sm text-soil-900 font-semibold">{plan.total_duration_seasons} {plan.total_duration_seasons === 1 ? 'sezon' : 'sezony'}</p></div>
        <div><p className="font-body text-xs text-soil-500 uppercase">Zysk netto</p><p className="font-mono text-sm text-field-700 font-semibold">+{plan.financial_impact.net_benefit_pln_ha} PLN/ha</p></div>
        <div><p className="font-body text-xs text-soil-500 uppercase">ROI</p><p className="font-mono text-sm text-field-700 font-semibold">+{plan.financial_impact.roi_pct}%</p></div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Section D: Degradation Warnings
// ---------------------------------------------------------------------------

function DegradationWarnings({ analysis, tier }: { analysis: SoilAnalysisData; tier: string }) {
  const sorted = useMemo(
    () => [...analysis.degradation_warnings].sort((a, b) => (WARNING_ORDER[a.severity] ?? 9) - (WARNING_ORDER[b.severity] ?? 9)),
    [analysis.degradation_warnings],
  );
  const [expandedType, setExpandedType] = useState<string | null>(null);
  const visible = tier === 'free' ? sorted.slice(0, 1) : sorted;
  const hiddenCount = sorted.length - visible.length;

  if (sorted.length === 0) return null;

  return (
    <Card className="animate-fade-in-up" style={{ animationDelay: '200ms' }}>
      <div className="flex items-center gap-2 mb-4">
        <span className="text-red-500 text-lg leading-none">&#9888;</span>
        <h3 className="font-display text-base text-soil-900">
          Alerty glebowe ({sorted.length})
        </h3>
      </div>

      <div className="space-y-3">
        {visible.map((w: DegradationWarningData) => (
          <div key={w.id}>
            <div className={`rounded-input p-3 ${WARNING_STYLE[w.severity]}`}>
              <p className="font-display text-sm font-semibold text-soil-900">{w.title_pl}</p>
              <p className="font-body text-xs text-soil-700 mt-1 leading-relaxed">{w.description_pl}</p>
              <div className="flex items-center justify-between mt-2">
                <span className="font-mono text-xs text-red-700 font-medium">
                  Strata: ~{fmt(w.estimated_cost_pln_ha)} PLN/ha/rok
                </span>
                <button
                  type="button"
                  onClick={() => setExpandedType(expandedType === w.type ? null : w.type)}
                  className="font-body text-xs text-field-700 hover:text-field-800 font-medium"
                >
                  {expandedType === w.type ? 'Ukryj plan' : 'Pokaz plan naprawy'} &rarr;
                </button>
              </div>
            </div>
            {expandedType === w.type && (() => {
              const plan = analysis.recovery_plans.find(
                (rp: RecoveryPlanData) => rp.degradation_type === w.type
              );
              if (!plan) return (
                <div className="mt-2 p-3 bg-soil-50 rounded-input">
                  <p className="font-body text-xs text-soil-500 italic">Plan naprawy w przygotowaniu...</p>
                </div>
              );
              return <RecoveryTimeline plan={plan} />;
            })()}
          </div>
        ))}
      </div>

      {hiddenCount > 0 && (
        <div className="mt-3 text-center">
          <Badge variant="warning" size="sm">
            +{hiddenCount} {hiddenCount === 1 ? 'alert' : 'alertow'} w planie Podstawowym
          </Badge>
        </div>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Section E: Financial Calculator
// ---------------------------------------------------------------------------

function FinancialCalculator({ analysis, fieldAreaHa }: { analysis: SoilAnalysisData; fieldAreaHa: number }) {
  const lines = useMemo(() => {
    const items: { label: string; pln_ha: number }[] = [];
    for (const dev of analysis.deviations) {
      if (dev.financial_impact_pln_ha != null && dev.severity !== 'optimal') {
        items.push({ label: `Korekta ${dev.parameter}`, pln_ha: dev.financial_impact_pln_ha });
      }
    }
    if (analysis.is_mosaic_field) {
      items.push({ label: 'Strefy VRA (nawozenie zmienne)', pln_ha: 100 });
    }
    return items;
  }, [analysis]);

  const totalHa = lines.reduce((s, l) => s + l.pln_ha, 0);
  const totalField = totalHa * fieldAreaHa;

  if (lines.length === 0) return null;

  return (
    <Card className="animate-fade-in-up" style={{ animationDelay: '250ms' }}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display text-base text-soil-900">Potencjal oszczednosci</h3>
        <span className="font-body text-xs text-soil-500">
          {analysis.field_name} ({fmtDec(fieldAreaHa, 1)} ha)
        </span>
      </div>

      <div className="divide-y divide-soil-100">
        {lines.map((line) => (
          <div key={line.label} className="flex items-center justify-between py-2">
            <span className="font-body text-sm text-soil-700">{line.label}</span>
            <span className="font-mono text-sm text-field-700 font-semibold">+{fmt(line.pln_ha)} PLN/ha/rok</span>
          </div>
        ))}
      </div>

      <div className="mt-3 pt-3 border-t-2 border-soil-200 flex items-center justify-between">
        <span className="font-display text-sm text-soil-900 font-semibold">RAZEM</span>
        <div className="text-right">
          <span className="font-mono text-base text-field-800 font-bold">+{fmt(totalHa)} PLN/ha/rok</span>
          <span className="font-mono text-sm text-field-600 ml-2">= +{fmt(totalField)} PLN/rok</span>
        </div>
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Section F: Optimization Scenarios
// ---------------------------------------------------------------------------

function OptimizationScenarios({
  analysis,
  tier,
}: {
  analysis: SoilAnalysisData;
  tier: 'free' | 'basic' | 'professional';
}) {
  const scenarios = analysis.scenarios;
  const maxVisible = tier === 'basic' ? 2 : scenarios.length;
  const visibleScenarios = scenarios.slice(0, maxVisible);
  const [activeIdx, setActiveIdx] = useState(0);

  if (scenarios.length === 0) return null;

  const active: OptimizationScenarioData | undefined = visibleScenarios[activeIdx] ?? visibleScenarios[0];
  if (!active) return null;

  return (
    <Card className="animate-fade-in-up" style={{ animationDelay: '300ms' }}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display text-base text-soil-900">
          Scenariusze &mdash; {active.crop_name} {active.season}
        </h3>
      </div>

      {/* Tab switcher */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {visibleScenarios.map((sc, idx) => (
          <button
            key={sc.id}
            type="button"
            onClick={() => setActiveIdx(idx)}
            className={`px-3 py-1.5 rounded-button text-xs font-body font-medium transition-colors duration-150 ${
              idx === activeIdx
                ? 'bg-field-600 text-white'
                : 'bg-soil-100 text-soil-600 hover:bg-soil-200'
            }`}
          >
            {sc.strategy_label_pl}
          </button>
        ))}
        {tier === 'basic' && scenarios.length > 2 && (
          <Badge variant="info" size="sm">+{scenarios.length - 2} w planie Profesjonalnym</Badge>
        )}
      </div>

      {/* Products table */}
      <div className="overflow-x-auto -mx-5 px-5">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-soil-200">
              <th className="font-body text-xs text-soil-500 uppercase tracking-wider pb-2 pr-3">Produkt</th>
              <th className="font-body text-xs text-soil-500 uppercase tracking-wider pb-2 pr-3 text-right">Dawka</th>
              <th className="font-body text-xs text-soil-500 uppercase tracking-wider pb-2 pr-3 text-right">Koszt</th>
              <th className="font-body text-xs text-soil-500 uppercase tracking-wider pb-2 text-right">Termin</th>
            </tr>
          </thead>
          <tbody>
            {active.products.map((p, i) => (
              <tr key={i} className="border-b border-soil-50">
                <td className="font-body text-sm text-soil-800 py-2 pr-3">{p.product_name}</td>
                <td className="font-mono text-sm text-soil-700 py-2 pr-3 text-right">{fmt(p.dose_kg_ha)} kg/ha</td>
                <td className="font-mono text-sm text-soil-700 py-2 pr-3 text-right">{fmt(p.cost_pln_ha)} PLN</td>
                <td className="font-body text-sm text-soil-600 py-2 text-right">{p.application_label}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Cost / ROI summary */}
      <div className="mt-4 pt-3 border-t border-soil-200 flex flex-wrap items-center justify-between gap-2">
        <span className="font-body text-sm text-soil-600">
          Koszt razem: <span className="font-mono font-semibold text-soil-900">{fmt(active.total_cost_pln_ha)} PLN/ha</span>
        </span>
        <div className="flex items-center gap-3">
          <span className="font-body text-sm text-field-700 font-semibold">
            Szacowany zysk: +{fmtDec(active.estimated_yield_change_dt_ha)} dt/ha
          </span>
          <Badge variant="success" size="sm">ROI: +{active.roi_pct}%</Badge>
        </div>
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function ProfilGlebyTab({ analysis, tier, fieldAreaHa }: ProfilGlebyTabProps) {
  return (
    <div className="space-y-4">
      {/* A. Hero Card -- always visible */}
      <HeroCard analysis={analysis} />

      {/* B. CEC Dashboard -- basic+ */}
      <PremiumGate tier={tier} requiredTier="basic" featureLabel="Kompleks sorpcyjny">
        <CecDashboard analysis={analysis} />
      </PremiumGate>

      {/* B2. CEC Zone Map -- professional */}
      {analysis.sample_points.length >= 3 && (
        <PremiumGate tier={tier} requiredTier="professional" featureLabel="Mapa stref CEC">
          <Card className="animate-fade-in-up" style={{ animationDelay: '120ms' }}>
            <h3 className="font-display text-base text-soil-900 mb-3">Strefy CEC</h3>
            <CecZoneMap analysis={analysis} height={380} />
            {analysis.cec_zones.length > 0 && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
                {analysis.cec_zones.map((zone) => {
                  const conf = CEC_CLASS_CONFIG[zone.cec_class];
                  return (
                    <div key={zone.id} className="rounded-input bg-soil-50 px-3 py-2">
                      <p className="font-body text-xs font-semibold text-soil-800">{zone.zone_name}</p>
                      <p className="font-mono text-sm text-soil-900">CEC: {zone.avg_cec.toLocaleString('pl-PL', { maximumFractionDigits: 1 })} mE/100g</p>
                      <span
                        className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium mt-1"
                        style={{ color: conf?.color, backgroundColor: conf?.bgColor }}
                      >
                        {conf?.label} &middot; {zone.area_hectares} ha
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </PremiumGate>
      )}

      {/* C. Cation Balance -- basic+ */}
      <PremiumGate tier={tier} requiredTier="basic" featureLabel="Rownowaga kationowa">
        <CationBalance analysis={analysis} />
      </PremiumGate>

      {/* D. Degradation Warnings -- free shows 1, basic+ shows all */}
      <DegradationWarnings analysis={analysis} tier={tier} />

      {/* E. Financial Calculator -- basic+ */}
      <PremiumGate tier={tier} requiredTier="basic" featureLabel="Kalkulator oszczednosci">
        <FinancialCalculator analysis={analysis} fieldAreaHa={fieldAreaHa} />
      </PremiumGate>

      {/* F. Optimization Scenarios -- basic: 2, professional: all */}
      <PremiumGate tier={tier} requiredTier="basic" featureLabel="Scenariusze nawozenia">
        <OptimizationScenarios analysis={analysis} tier={tier} />
      </PremiumGate>
    </div>
  );
}
