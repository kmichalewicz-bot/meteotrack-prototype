'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useCrmPipelines, useCrmDeals } from '@/hooks/use-crm';
import { callCrmMoveDealStage } from '@/lib/firebase-callable';
import { Badge } from '@/components/ui/badge';

type KanbanDeal = {
  id: string;
  name: string;
  companyName?: string;
  value: number;
  stageId: string;
  status: string;
  season: string;
  ownerId: string;
  stageEnteredAt: { seconds: number };
};

type PipelineStage = {
  id: string;
  name: string;
  probability: number;
  rottingDays: number | null;
  color: string;
  sortOrder: number;
  type: string;
};

type Pipeline = {
  id: string;
  name: string;
  stages: PipelineStage[];
  isDefault: boolean;
};

export default function DealsKanbanPage() {
  const { data: pipeData, loading: pipeLoading } = useCrmPipelines();
  const { data: dealData, loading: dealLoading, refetch } = useCrmDeals();
  const [movingDealId, setMovingDealId] = useState<string | null>(null);

  const pipelines = (pipeData.pipelines ?? []) as Pipeline[];
  const defaultPipeline = pipelines.find((p) => p.isDefault) ?? pipelines[0];
  const stages = defaultPipeline?.stages?.sort((a, b) => a.sortOrder - b.sortOrder) ?? [];

  const deals = (dealData.deals ?? []) as KanbanDeal[];

  // Group deals by stageId
  const dealsByStage = new Map<string, KanbanDeal[]>();
  stages.forEach((s) => dealsByStage.set(s.id, []));
  deals.forEach((d) => {
    const list = dealsByStage.get(d.stageId);
    if (list) list.push(d);
  });

  const daysInStage = (deal: KanbanDeal) => {
    if (!deal.stageEnteredAt?.seconds) return 0;
    const enteredAt = new Date(deal.stageEnteredAt.seconds * 1000);
    return Math.floor((Date.now() - enteredAt.getTime()) / (1000 * 60 * 60 * 24));
  };

  const handleMoveDeal = async (dealId: string, newStageId: string) => {
    setMovingDealId(dealId);
    try {
      await callCrmMoveDealStage({ dealId, newStageId });
      await refetch();
    } finally {
      setMovingDealId(null);
    }
  };

  const loading = pipeLoading || dealLoading;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-soil-900">Transakcje</h1>
          <p className="font-body text-sm text-soil-500 mt-1">
            Pipeline sprzedazowy — widok Kanban
            {defaultPipeline ? ` · ${defaultPipeline.name}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/crm/deals/list"
            className="px-4 py-2 bg-white border border-soil-200 text-soil-700 rounded-lg text-sm font-body hover:bg-soil-50 transition-colors"
          >
            Widok tabeli
          </Link>
          <button className="px-4 py-2 bg-field-600 text-white rounded-lg text-sm font-body hover:bg-field-700 transition-colors">
            + Dodaj transakcje
          </button>
        </div>
      </div>

      {/* Kanban Columns */}
      {loading ? (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {Array.from({ length: 7 }).map((_, i) => (
            <div
              key={i}
              className="flex-shrink-0 w-72 bg-white rounded-xl border border-soil-200 shadow-sm overflow-hidden animate-pulse"
            >
              <div className="h-1.5 bg-soil-200" />
              <div className="p-4 space-y-3">
                <div className="h-4 bg-soil-100 rounded w-2/3" />
                <div className="h-3 bg-soil-100 rounded w-1/2" />
                <div className="h-24 bg-soil-50 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : stages.length === 0 ? (
        <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-8 text-center">
          <p className="text-soil-500 font-body">
            Brak pipeline —{' '}
            <Link href="/crm/settings" className="text-field-600 hover:text-field-700">
              skonfiguruj etapy
            </Link>
          </p>
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {stages.map((stage, stageIdx) => {
            const stageDeals = dealsByStage.get(stage.id) ?? [];
            const stageValue = stageDeals.reduce((sum, d) => sum + d.value, 0);
            const prevStage = stageIdx > 0 ? stages[stageIdx - 1] : null;
            const nextStage = stageIdx < stages.length - 1 ? stages[stageIdx + 1] : null;

            return (
              <div
                key={stage.id}
                className="flex-shrink-0 w-72 bg-soil-50/50 rounded-xl border border-soil-200 overflow-hidden"
              >
                {/* Stage header bar */}
                <div className="h-1.5" style={{ backgroundColor: stage.color }} />
                <div className="px-4 pt-3 pb-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-semibold text-soil-800">
                      {stage.name}
                    </h3>
                    <span className="text-xs text-soil-400 font-body">
                      {Math.round(stage.probability)}%
                    </span>
                  </div>
                  <p className="text-xs text-soil-400 font-body mt-0.5">
                    {stageDeals.length}{' '}
                    {stageDeals.length === 1 ? 'transakcja' : 'transakcji'} ·{' '}
                    <span className="font-mono tabular-nums">
                      {stageValue.toLocaleString('pl-PL')}
                    </span>{' '}
                    PLN
                  </p>
                </div>

                {/* Deal cards */}
                <div className="px-3 pb-3 space-y-2 min-h-[80px]">
                  {stageDeals.length === 0 ? (
                    <p className="text-xs text-soil-300 font-body text-center py-6">
                      Brak transakcji
                    </p>
                  ) : (
                    stageDeals.map((deal) => {
                      const days = daysInStage(deal);
                      const isRotting =
                        stage.rottingDays != null && days > stage.rottingDays;
                      const isMoving = movingDealId === deal.id;

                      return (
                        <div
                          key={deal.id}
                          className={`bg-white rounded-lg border p-3 transition-shadow ${
                            isRotting
                              ? 'border-red-300 bg-red-50/30'
                              : 'border-soil-200'
                          } ${isMoving ? 'opacity-50' : ''}`}
                        >
                          <Link
                            href={`/crm/deals/${deal.id}`}
                            className="block hover:opacity-80"
                          >
                            <p className="text-sm font-medium text-soil-900 truncate">
                              {deal.name}
                            </p>
                            {deal.companyName && (
                              <p className="text-xs text-soil-500 font-body truncate mt-0.5">
                                {deal.companyName}
                              </p>
                            )}
                            <div className="flex items-center justify-between mt-2">
                              <span className="font-mono text-sm font-semibold text-soil-800 tabular-nums">
                                {deal.value.toLocaleString('pl-PL')} PLN
                              </span>
                              {isRotting && (
                                <Badge variant="error" size="sm">
                                  {days}d
                                </Badge>
                              )}
                              {!isRotting && days > 0 && (
                                <span className="text-xs text-soil-400 font-body">
                                  {days}d
                                </span>
                              )}
                            </div>
                          </Link>

                          {/* Stage movement buttons */}
                          <div className="flex items-center gap-1 mt-2 pt-2 border-t border-soil-100">
                            {prevStage && (
                              <button
                                disabled={isMoving}
                                onClick={() =>
                                  handleMoveDeal(deal.id, prevStage.id)
                                }
                                className="flex-1 px-2 py-1 text-xs font-body text-soil-500 bg-soil-50 rounded hover:bg-soil-100 transition-colors disabled:opacity-40 truncate"
                                title={`Przesun do: ${prevStage.name}`}
                              >
                                &larr; {prevStage.name}
                              </button>
                            )}
                            {nextStage && (
                              <button
                                disabled={isMoving}
                                onClick={() =>
                                  handleMoveDeal(deal.id, nextStage.id)
                                }
                                className="flex-1 px-2 py-1 text-xs font-body text-soil-500 bg-soil-50 rounded hover:bg-soil-100 transition-colors disabled:opacity-40 truncate"
                                title={`Przesun do: ${nextStage.name}`}
                              >
                                {nextStage.name} &rarr;
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
