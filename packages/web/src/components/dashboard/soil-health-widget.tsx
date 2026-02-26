'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ProgressBar } from '@/components/ui/progress-bar';
import { useMockData } from '@/lib/mock-data-context';
import { SOIL_GRADE_CONFIG, CEC_CLASS_CONFIG } from '@/lib/mock-data/soil-intelligence';
import type { SoilAnalysisData, SoilClass, PhClass } from '@/lib/mock-data/types';

// ---------------------------------------------------------------------------
// Lookup tables (consistent with SoilTab in field-detail-client.tsx)
// ---------------------------------------------------------------------------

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

const fmt = (n: number) => n.toLocaleString('pl-PL');

const WARNING_BADGE: Record<string, 'error' | 'warning' | 'info'> = {
  critical: 'error',
  warning: 'warning',
  info: 'info',
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function SoilHealthWidget() {
  const { soilAnalyses, farm } = useMockData();
  const fields = farm.fields;

  // Map field IDs to analyses for quick lookup
  const analysisMap = new Map<string, SoilAnalysisData>();
  for (const sa of soilAnalyses) {
    analysisMap.set(sa.field_id, sa);
  }

  // Build field list
  const fieldEntries = fields.map((f) => ({
    id: f.id,
    name: f.name,
    analysis: analysisMap.get(f.id) ?? null,
  }));

  const [activeFieldId, setActiveFieldId] = useState(fieldEntries[0]?.id);
  const active = fieldEntries.find((f) => f.id === activeFieldId) ?? fieldEntries[0];

  if (!active) return null;

  const analysis = active.analysis;
  const gradeConf = analysis ? SOIL_GRADE_CONFIG[analysis.soil_health_score.grade] : null;
  const cecConf = analysis ? CEC_CLASS_CONFIG[analysis.cec_class] : null;

  // Top warning (most severe)
  const topWarning = analysis
    ? [...analysis.degradation_warnings].sort((a, b) => {
        const order: Record<string, number> = { critical: 0, warning: 1, info: 2 };
        return (order[a.severity] ?? 9) - (order[b.severity] ?? 9);
      })[0] ?? null
    : null;

  // Nutrient bars for classic soil section
  const nutrients = analysis
    ? [
        { label: 'Fosfor (P)', value: analysis.phosphorus_mg, cls: analysis.p_class, max: 30, unit: 'mg/100g' },
        { label: 'Potas (K)', value: analysis.potassium_mg, cls: analysis.k_class, max: 30, unit: 'mg/100g' },
        { label: 'Magnez (Mg)', value: analysis.magnesium_mg, cls: analysis.mg_class, max: 15, unit: 'mg/100g' },
      ]
    : [];

  return (
    <Card className="animate-fade-in-up p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display text-base font-bold text-soil-900">Zdrowie gleby</h3>
        {analysis && (
          <Link
            href={`/fields/${active.id}?tab=profil-gleby`}
            className="text-xs font-body text-field-700 hover:text-field-800 font-medium transition-colors"
          >
            Zobacz pelny profil &rarr;
          </Link>
        )}
      </div>

      {/* Field tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-5 scrollbar-hide">
        {fieldEntries.map((f) => (
          <button
            key={f.id}
            onClick={() => setActiveFieldId(f.id)}
            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-body font-medium transition-colors ${
              activeFieldId === f.id
                ? 'bg-soil-900 text-white'
                : 'bg-soil-100 text-soil-600 hover:bg-soil-200'
            }`}
          >
            {f.name}
          </button>
        ))}
      </div>

      {analysis ? (
        <div className="space-y-4">
          {/* ── Section 1: CEC Intelligence ── */}

          {/* Row 1: Grade circle + Score */}
          <div className="flex items-center gap-4">
            <div
              className="flex-shrink-0 flex items-center justify-center rounded-full font-display font-bold text-xl text-white"
              style={{ width: 48, height: 48, backgroundColor: gradeConf?.color ?? '#6B7280' }}
            >
              {analysis.soil_health_score.grade}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-body text-sm text-soil-900 font-semibold">
                Score: {analysis.soil_health_score.numeric_score}/100{' '}
                <span style={{ color: gradeConf?.color }}>({gradeConf?.label})</span>
              </p>
            </div>
          </div>

          {/* Row 2: CEC value + class badge (separate line — no overlap) */}
          <div className="flex items-center gap-3">
            <span className="font-body text-sm text-soil-600">CEC:</span>
            <span className="font-mono text-sm font-semibold text-soil-900">
              {analysis.cec_me_per_100g.toLocaleString('pl-PL', { minimumFractionDigits: 1 })} mE/100g
            </span>
            {cecConf && (
              <span
                className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border"
                style={{ color: cecConf.color, backgroundColor: cecConf.bgColor, borderColor: cecConf.color + '33' }}
              >
                {cecConf.label}
              </span>
            )}
            {analysis.is_mosaic_field && (
              <span className="text-xs text-harvest-600 font-body">
                &#9888; Mozaika (CV {Math.round(analysis.spatial_variability_cv_pct)}%)
              </span>
            )}
          </div>

          {/* Row 3: Top alert */}
          {topWarning && (
            <div className="flex items-start gap-2 rounded-input bg-red-50 border border-red-200 p-2.5">
              <Badge variant={WARNING_BADGE[topWarning.severity] ?? 'info'} size="sm">
                {topWarning.severity === 'critical' ? 'Krytyczny' : topWarning.severity === 'warning' ? 'Ostrzezenie' : 'Info'}
              </Badge>
              <div className="flex-1 min-w-0">
                <p className="font-body text-xs text-soil-800 font-medium truncate">{topWarning.title_pl}</p>
                <p className="font-mono text-xs text-red-600">~{fmt(topWarning.estimated_cost_pln_ha)} PLN/ha/rok</p>
              </div>
            </div>
          )}

          {/* Row 4: Total savings */}
          <div className="flex items-center justify-between pt-2 border-t border-soil-100">
            <span className="font-body text-xs text-soil-500">Koszt braku dzialania:</span>
            <span className="font-mono text-sm text-red-600 font-semibold">
              ~{fmt(analysis.total_potential_savings_pln_ha)} PLN/ha
            </span>
          </div>

          {/* ── Section 2: Classic Soil Test ── */}
          <div className="pt-3 border-t border-soil-200">
            <p className="font-body text-xs text-soil-500 uppercase tracking-wider font-medium mb-3">
              Badania gleby
            </p>

            {/* pH + Nutrients grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
              {/* pH */}
              <div className="text-center p-2.5 bg-soil-50 rounded-input">
                <span className="text-xs text-soil-500 font-body block mb-1">pH KCl</span>
                <span className="text-xl font-mono font-semibold text-soil-900">{analysis.ph_kcl}</span>
                <div className="mt-1">
                  <Badge
                    variant={analysis.ph_kcl < 5.5 ? 'error' : analysis.ph_kcl < 6.0 ? 'warning' : 'success'}
                    size="sm"
                  >
                    {phLabels[analysis.ph_class]}
                  </Badge>
                </div>
              </div>
              {/* P, K, Mg cards */}
              {nutrients.map((n) => (
                <div key={n.label} className="text-center p-2.5 bg-soil-50 rounded-input">
                  <span className="text-xs text-soil-500 font-body block mb-1">{n.label}</span>
                  <span className="text-lg font-mono font-semibold text-soil-900">{n.value}</span>
                  <span className="text-xs text-soil-400 ml-0.5">{n.unit}</span>
                  <div className="mt-1">
                    <Badge variant={classBadge[n.cls]} size="sm">
                      {classLabels[n.cls]}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>

            {/* Nutrient progress bars */}
            <div className="space-y-2.5">
              {nutrients.map((n) => (
                <div key={n.label + '-bar'}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-body text-xs text-soil-600">{n.label}</span>
                    <span className="font-mono text-xs text-soil-700">
                      {n.value} {n.unit}
                    </span>
                  </div>
                  <ProgressBar value={n.value} max={n.max} color={classBarColor[n.cls]} />
                </div>
              ))}
            </div>

            {/* CEC & Organic matter footer */}
            <div className="grid grid-cols-2 gap-3 pt-3 mt-3 border-t border-soil-100">
              <div>
                <span className="text-xs text-soil-400 font-body">Materia organiczna</span>
                <p className="font-mono text-sm font-semibold text-soil-800">
                  {analysis.organic_matter_pct}%
                </p>
              </div>
              <div>
                <span className="text-xs text-soil-400 font-body">Laboratorium</span>
                <p className="font-body text-sm font-medium text-soil-700 truncate">
                  {analysis.lab_name}
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-6">
          <p className="font-body text-sm text-soil-500 mb-2">Brak wynikow badania gleby dla tego pola.</p>
          <Link
            href={`/fields/${active.id}?tab=profil-gleby`}
            className="text-xs font-body text-field-700 hover:text-field-800 font-medium"
          >
            Dodaj wyniki badania &rarr;
          </Link>
        </div>
      )}
    </Card>
  );
}
