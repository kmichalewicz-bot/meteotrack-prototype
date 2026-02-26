'use client';

import { useState, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useMockData } from '@/lib/mock-data-context';
import { CROP_CATALOG } from '@/lib/mock-data/crop-catalog';
import { getFieldCropForSeason } from '@/lib/mock-data/crop-rotation-utils';
import { checkRotationWarningsEnhanced } from '@/lib/mock-data/rotation-rules';
import type { SeasonPlanStatus } from '@/lib/mock-data/types';

interface PendingPlan {
  season: string;
  status: SeasonPlanStatus;
  farmNames: string[];
  fieldCount: number;
  totalAreaHa: number;
  cropBreakdown: { crop: string; count: number; areaHa: number }[];
  warningCount: number;
  submittedAt: string;
  submittedBy: string;
}

export default function ApprovalsPage() {
  const { allFields, cropRotations, seasonPlanStatuses, setSeasonPlanStatus, farms } = useMockData();
  const [rejectingSeason, setRejectingSeason] = useState<string | null>(null);
  const [rejectComment, setRejectComment] = useState('');

  // Build pending plans from seasonPlanStatuses
  const pendingPlans: PendingPlan[] = useMemo(() => {
    const reviewSeasons = Object.entries(seasonPlanStatuses)
      .filter(([, status]) => status === 'review')
      .map(([season]) => season);

    return reviewSeasons.map((season) => {
      const fieldEntries = allFields.map((field) => {
        const entry = getFieldCropForSeason(cropRotations, field.id, season);
        return { field, entry };
      });

      const withEntries = fieldEntries.filter((fe) => fe.entry != null);

      // Crop breakdown
      const cropMap = new Map<string, { count: number; areaHa: number }>();
      for (const { field, entry } of withEntries) {
        if (!entry) continue;
        const existing = cropMap.get(entry.crop) ?? { count: 0, areaHa: 0 };
        cropMap.set(entry.crop, {
          count: existing.count + 1,
          areaHa: existing.areaHa + field.area_ha,
        });
      }
      const cropBreakdown = [...cropMap.entries()]
        .map(([crop, data]) => ({ crop, ...data }))
        .sort((a, b) => b.areaHa - a.areaHa);

      // Warning count
      let warningCount = 0;
      for (const { field, entry } of withEntries) {
        if (!entry) continue;
        const catalogEntry = CROP_CATALOG.find((c) => c.name === entry.crop);
        if (!catalogEntry) continue;
        const warnings = checkRotationWarningsEnhanced(cropRotations, field.id, catalogEntry, season);
        warningCount += warnings.length;
      }

      // Farm names
      const farmIds = new Set(allFields.map((f) => f.farm_id));
      const farmNames = farms
        .filter((f) => farmIds.has(f.id))
        .map((f) => f.name);

      const totalAreaHa = withEntries.reduce((sum, { field }) => sum + field.area_ha, 0);

      return {
        season,
        status: 'review' as SeasonPlanStatus,
        farmNames,
        fieldCount: withEntries.length,
        totalAreaHa,
        cropBreakdown,
        warningCount,
        submittedAt: new Date().toISOString().split('T')[0],
        submittedBy: 'Agronom',
      };
    });
  }, [seasonPlanStatuses, allFields, cropRotations, farms]);

  const handleApprove = (season: string) => {
    setSeasonPlanStatus(season, 'approved');
  };

  const handleReject = (season: string) => {
    setSeasonPlanStatus(season, 'draft');
    setRejectingSeason(null);
    setRejectComment('');
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl text-soil-900">Akceptacja planow</h1>
        <p className="text-soil-500 text-sm mt-1 font-body">Plany zasiewow oczekujace na akceptacje</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card>
          <p className="text-xs text-soil-500 font-body uppercase tracking-wider">Oczekujace</p>
          <p className="text-2xl font-display text-harvest-600 mt-1">{pendingPlans.length}</p>
        </Card>
        <Card>
          <p className="text-xs text-soil-500 font-body uppercase tracking-wider">Zaakceptowane sezony</p>
          <p className="text-2xl font-display text-field-700 mt-1">
            {Object.values(seasonPlanStatuses).filter((s) => s === 'approved' || s === 'active' || s === 'completed').length}
          </p>
        </Card>
      </div>

      {/* Empty state */}
      {pendingPlans.length === 0 && (
        <Card>
          <div className="text-center py-12">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" className="mx-auto mb-4 text-field-400">
              <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" fill="currentColor" />
            </svg>
            <h2 className="font-display text-xl text-soil-900 mb-2">Brak oczekujacych planow</h2>
            <p className="text-soil-500 text-sm font-body">Wszystkie plany zasiewow zostaly przetworzone.</p>
            <p className="text-soil-400 text-xs font-body mt-2">
              Plany pojawia sie tutaj gdy agronom wysle je do akceptacji ze strony Plan zasiewow.
            </p>
          </div>
        </Card>
      )}

      {/* Pending plans */}
      {pendingPlans.map((plan) => (
        <Card key={plan.season}>
          <div className="space-y-4">
            {/* Header row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-3">
                  <h3 className="font-display text-lg text-soil-900">Sezon {plan.season}</h3>
                  <Badge variant="warning" size="md">Do akceptacji</Badge>
                </div>
                <p className="text-sm text-soil-500 font-body mt-0.5">
                  {plan.farmNames.join(', ')}
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs text-soil-500 font-body">
                <span>Wyslano: {plan.submittedAt}</span>
                <span className="text-soil-300">&middot;</span>
                <span>Przez: {plan.submittedBy}</span>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-soil-50 rounded-lg p-3">
                <p className="text-xs text-soil-500 font-body">Pola z planem</p>
                <p className="text-lg font-display text-soil-900">{plan.fieldCount}</p>
              </div>
              <div className="bg-soil-50 rounded-lg p-3">
                <p className="text-xs text-soil-500 font-body">Powierzchnia</p>
                <p className="text-lg font-display text-soil-900 font-mono">{plan.totalAreaHa.toFixed(1)} ha</p>
              </div>
              <div className="bg-soil-50 rounded-lg p-3">
                <p className="text-xs text-soil-500 font-body">Uprawy</p>
                <p className="text-lg font-display text-soil-900">{plan.cropBreakdown.length}</p>
              </div>
              <div className={`rounded-lg p-3 ${plan.warningCount > 0 ? 'bg-harvest-50' : 'bg-field-50'}`}>
                <p className={`text-xs font-body ${plan.warningCount > 0 ? 'text-harvest-600' : 'text-field-600'}`}>Ostrzezenia</p>
                <p className={`text-lg font-display ${plan.warningCount > 0 ? 'text-harvest-700' : 'text-field-700'}`}>{plan.warningCount}</p>
              </div>
            </div>

            {/* Crop breakdown */}
            <div>
              <p className="text-xs font-semibold text-soil-500 uppercase tracking-wider font-body mb-2">Uprawy w planie</p>
              <div className="flex flex-wrap gap-2">
                {plan.cropBreakdown.map((cb) => (
                  <div key={cb.crop} className="flex items-center gap-2 bg-soil-50 rounded-lg px-3 py-1.5">
                    <span className="text-sm font-body text-soil-800">{cb.crop}</span>
                    <span className="text-xs font-mono text-soil-500">{cb.count} pol</span>
                    <span className="text-xs font-mono text-soil-400">{cb.areaHa.toFixed(1)} ha</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Warning notice */}
            {plan.warningCount > 0 && (
              <div className="flex items-start gap-2 p-3 bg-harvest-50 border border-harvest-200 rounded-lg">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="text-harvest-600 shrink-0 mt-0.5">
                  <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z" />
                </svg>
                <p className="text-sm text-harvest-700 font-body">
                  Plan zawiera {plan.warningCount} {plan.warningCount === 1 ? 'ostrzezenie' : 'ostrzezen'} dotyczacych plodozmian.
                  Sprawdz szczegoly w widoku Plan zasiewow.
                </p>
              </div>
            )}

            {/* Rejection comment */}
            {rejectingSeason === plan.season && (
              <div className="space-y-2">
                <label className="text-sm font-medium text-soil-700 font-body block">Komentarz do odrzucenia</label>
                <textarea
                  value={rejectComment}
                  onChange={(e) => setRejectComment(e.target.value)}
                  placeholder="Powod odrzucenia planu..."
                  rows={3}
                  className="w-full px-3 py-2.5 rounded-input border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors resize-none"
                />
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center gap-3 pt-2 border-t border-soil-100">
              {rejectingSeason === plan.season ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleReject(plan.season)}
                    className="px-5 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold text-sm rounded-button transition-colors font-body"
                  >
                    Potwierdz odrzucenie
                  </button>
                  <button
                    type="button"
                    onClick={() => { setRejectingSeason(null); setRejectComment(''); }}
                    className="px-5 py-2 border border-soil-200 text-soil-600 hover:bg-soil-50 text-sm font-medium rounded-button transition-colors font-body"
                  >
                    Anuluj
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleApprove(plan.season)}
                    className="px-5 py-2 bg-field-700 hover:bg-field-800 active:bg-field-900 text-white font-semibold text-sm rounded-button transition-colors font-body"
                  >
                    Zatwierdz plan
                  </button>
                  <button
                    type="button"
                    onClick={() => setRejectingSeason(plan.season)}
                    className="px-5 py-2 bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 text-sm font-medium rounded-button transition-colors font-body"
                  >
                    Odrzuc
                  </button>
                </>
              )}
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
