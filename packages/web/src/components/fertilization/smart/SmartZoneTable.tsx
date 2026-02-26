'use client';

import type { SmartSampleResult, SmartFieldSummary } from '@meteotrack/ctx-precision-ag-smart';
import {
  classifyContent,
  CONTENT_CLASS_NAMES,
  CONTENT_CLASS_COLORS,
  P_BOUNDARIES,
  K_BOUNDARIES,
  MG_BOUNDARIES,
  SOIL_CATEGORY_NAMES,
  getMineralFertilizerById,
} from '@meteotrack/ctx-precision-ag-smart';

interface SmartZoneTableProps {
  results: SmartSampleResult[];
  fieldSummary: SmartFieldSummary;
  /** Soil correction percentage 0-100 (applied post-calculation) */
  correctionPct: number;
  /** Selected mineral fertilizers per nutrient (for kg conversion) */
  mineralSelections: Record<string, string>;
}

/** Apply correction % to a single sample result (post-calc) */
function applyCorrection(r: SmartSampleResult, pct: number) {
  const f = pct / 100;
  return {
    N: Math.round(r.plantReq.N),
    P2O5: Math.round(r.plantReq.P + r.soilCorrection.P * f),
    K2O: Math.round(r.plantReq.K + r.soilCorrection.K * f),
    MgO: Math.round(r.plantReq.Mg + r.soilCorrection.Mg * f),
    S: Math.round(r.plantReq.S),
    CaO: r.liming.dose,
  };
}

/** Compute corrected field summary */
function correctedSummary(results: SmartSampleResult[], pct: number): SmartFieldSummary {
  const n = results.length;
  if (n === 0) return { N: 0, P2O5: 0, K2O: 0, MgO: 0, S: 0, CaO: 0 };
  const f = pct / 100;
  return {
    N: Math.round(results.reduce((s, r) => s + r.plantReq.N, 0) / n),
    P2O5: Math.round(results.reduce((s, r) => s + r.plantReq.P + r.soilCorrection.P * f, 0) / n),
    K2O: Math.round(results.reduce((s, r) => s + r.plantReq.K + r.soilCorrection.K * f, 0) / n),
    MgO: Math.round(results.reduce((s, r) => s + r.plantReq.Mg + r.soilCorrection.Mg * f, 0) / n),
    S: Math.round(results.reduce((s, r) => s + r.plantReq.S, 0) / n),
    CaO: Math.round(results.reduce((s, r) => s + r.liming.dose, 0) / n * 100) / 100,
  };
}

/** Convert kg of nutrient to kg of selected fertilizer */
function nutrientToFertKg(kgNutrient: number, fertId: string, nutrientKey: 'N' | 'P' | 'K' | 'Mg' | 'S'): string {
  const fert = getMineralFertilizerById(fertId);
  if (!fert || kgNutrient <= 0) return '';
  const content = fert[nutrientKey];
  if (content <= 0) return '';
  const kgFert = kgNutrient / (content / 100);
  return `${Math.round(kgFert)} kg ${fert.name}`;
}

export function SmartZoneTable({ results, correctionPct, mineralSelections }: SmartZoneTableProps) {
  if (!results.length) return null;

  const summary = correctedSummary(results, correctionPct);

  return (
    <div className="rounded-xl border border-soil-200 bg-white overflow-hidden">
      <div className="px-4 py-3 border-b border-soil-100 bg-soil-50">
        <h3 className="text-sm font-semibold text-soil-900">Tabela stref — wyniki</h3>
        <p className="text-xs text-soil-500 mt-0.5">{results.length} stref &middot; Dawki w kg/ha &middot; (roslina + gleba)</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-soil-50 text-soil-500 font-semibold">
              <th className="text-left px-3 py-2 sticky left-0 bg-soil-50 z-10">Probka</th>
              <th className="text-center px-2 py-2">Gleba</th>
              <th className="text-center px-2 py-2">pH</th>
              <th className="text-center px-2 py-2">P</th>
              <th className="text-center px-2 py-2">K</th>
              <th className="text-center px-2 py-2">Mg</th>
              <th className="px-2 py-2 text-center font-bold text-green-700">N</th>
              <th className="px-2 py-2 text-center font-bold text-orange-700">P₂O₅</th>
              <th className="px-2 py-2 text-center font-bold text-purple-700">K₂O</th>
              <th className="px-2 py-2 text-center font-bold text-teal-700">MgO</th>
              <th className="px-2 py-2 text-center font-bold text-amber-600">S</th>
              <th className="px-2 py-2 text-center font-bold text-stone-600">CaO</th>
            </tr>
            <tr className="bg-soil-50/50 text-[10px] text-soil-400">
              <th className="sticky left-0 bg-soil-50/50 z-10"></th>
              <th></th>
              <th></th>
              <th className="text-center">klasa</th>
              <th className="text-center">klasa</th>
              <th className="text-center">klasa</th>
              <th colSpan={6} className="text-center">dawki nawozenia (kg/ha)</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r, i) => {
              const corrected = applyCorrection(r, correctionPct);
              const pCls = r.soilCorrection.P > 0 ? (r.soilCorrection.P > 100 ? 0 : 1) : (r.soilCorrection.P === 0 && r.plantReq.P > 0 ? 2 : 3);
              const kCls = r.soilCorrection.K > 0 ? (r.soilCorrection.K > 100 ? 0 : 1) : 3;
              const mgCls = r.soilCorrection.Mg > 0 ? (r.soilCorrection.Mg > 40 ? 0 : 1) : 3;

              return (
                <tr key={r.sampleId} className={i % 2 === 0 ? 'bg-white' : 'bg-soil-50/30'}>
                  <td className="px-3 py-2 font-medium text-soil-700 sticky left-0 bg-inherit z-10">
                    {r.sampleId}
                  </td>
                  <td className="text-center px-2 py-2 text-soil-500 text-[10px]">
                    {SOIL_CATEGORY_NAMES[r.soilCategory]}
                  </td>
                  <td className="text-center px-2 py-2 font-mono">
                    {r.pH.toFixed(1)}
                  </td>
                  <td className="text-center px-1 py-2"><ContentBadge cls={pCls} /></td>
                  <td className="text-center px-1 py-2"><ContentBadge cls={kCls} /></td>
                  <td className="text-center px-1 py-2"><ContentBadge cls={mgCls} /></td>

                  {/* N — only plant (no soil correction) */}
                  <DoseCell
                    total={corrected.N}
                    plant={Math.round(r.plantReq.N)}
                    soil={0}
                    color="text-green-700"
                  />
                  {/* P2O5 */}
                  <DoseCell
                    total={corrected.P2O5}
                    plant={Math.round(r.plantReq.P)}
                    soil={Math.round(r.soilCorrection.P * correctionPct / 100)}
                    color="text-orange-700"
                  />
                  {/* K2O */}
                  <DoseCell
                    total={corrected.K2O}
                    plant={Math.round(r.plantReq.K)}
                    soil={Math.round(r.soilCorrection.K * correctionPct / 100)}
                    color="text-purple-700"
                  />
                  {/* MgO */}
                  <DoseCell
                    total={corrected.MgO}
                    plant={Math.round(r.plantReq.Mg)}
                    soil={Math.round(r.soilCorrection.Mg * correctionPct / 100)}
                    color="text-teal-700"
                  />
                  {/* S — only plant */}
                  <DoseCell
                    total={corrected.S}
                    plant={Math.round(r.plantReq.S)}
                    soil={0}
                    color="text-amber-600"
                  />
                  {/* CaO */}
                  <td className="text-center px-2 py-2">
                    <div className="font-mono font-bold text-stone-600">
                      {corrected.CaO > 0 ? corrected.CaO.toFixed(1) : '-'}
                    </div>
                    {r.liming.d2 > 0 && (
                      <div className="text-[9px] text-stone-400">
                        {r.liming.d1.toFixed(1)}+{r.liming.d2.toFixed(1)}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}

            {/* SUMMARY ROW */}
            <tr className="bg-field-50 border-t-2 border-field-300 font-bold">
              <td className="px-3 py-2.5 text-soil-900 sticky left-0 bg-field-50 z-10">
                SREDNIA
              </td>
              <td colSpan={2} className="text-center px-2 py-2.5 text-[10px] text-soil-500">
                {results.length} stref
              </td>
              <td colSpan={3}></td>
              <td className="text-center px-2 py-2.5 font-mono text-green-700">{summary.N}</td>
              <td className="text-center px-2 py-2.5 font-mono text-orange-700">{summary.P2O5}</td>
              <td className="text-center px-2 py-2.5 font-mono text-purple-700">{summary.K2O}</td>
              <td className="text-center px-2 py-2.5 font-mono text-teal-700">{summary.MgO}</td>
              <td className="text-center px-2 py-2.5 font-mono text-amber-600">{summary.S}</td>
              <td className="text-center px-2 py-2.5 font-mono text-stone-600">
                {summary.CaO > 0 ? summary.CaO.toFixed(1) : '-'}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Fertilizer conversion row below table */}
      <div className="px-4 py-2.5 bg-stone-50 border-t border-stone-200 text-[10px] text-stone-600">
        <span className="font-semibold mr-2">Przelicznik na nawoz:</span>
        {(['N', 'P', 'K', 'Mg', 'S'] as const).map(nut => {
          const demand = nut === 'N' ? summary.N : nut === 'P' ? summary.P2O5 : nut === 'K' ? summary.K2O : nut === 'Mg' ? summary.MgO : summary.S;
          const fertId = mineralSelections[nut];
          if (!fertId || demand <= 0) return null;
          const conv = nutrientToFertKg(demand, fertId, nut);
          if (!conv) return null;
          return (
            <span key={nut} className="inline-block mr-3">
              <span className="font-medium">{nut === 'P' ? 'P₂O₅' : nut === 'K' ? 'K₂O' : nut === 'Mg' ? 'MgO' : nut}:</span>{' '}
              {conv}/ha
            </span>
          );
        })}
      </div>
    </div>
  );
}

// --- Sub-components ---

function DoseCell({ total, plant, soil, color }: { total: number; plant: number; soil: number; color: string }) {
  return (
    <td className="text-center px-2 py-2">
      <div className={`font-mono font-bold ${color}`}>{total}</div>
      {soil > 0 && (
        <div className="text-[9px] text-soil-400 leading-tight">
          <span>{plant}r</span>
          <span className="mx-0.5">+</span>
          <span>{soil}g</span>
        </div>
      )}
    </td>
  );
}

function ContentBadge({ cls }: { cls: number }) {
  const safeClass = Math.max(0, Math.min(4, cls));
  return (
    <span
      className="inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold"
      style={{
        backgroundColor: CONTENT_CLASS_COLORS[safeClass] + '18',
        color: CONTENT_CLASS_COLORS[safeClass],
        border: `1px solid ${CONTENT_CLASS_COLORS[safeClass]}44`,
      }}
    >
      {CONTENT_CLASS_NAMES[safeClass]}
    </span>
  );
}
