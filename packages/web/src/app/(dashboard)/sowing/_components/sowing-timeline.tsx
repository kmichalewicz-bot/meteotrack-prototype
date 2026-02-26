'use client';

import { useMemo, useRef, useEffect, useState } from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { getFieldRotationHistory, seasonStartYear } from '@/lib/mock-data/crop-rotation-utils';
import type { CropRotationEntry, CropGroup, CropRotationStatus, MockField } from '@/lib/mock-data/types';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const CROP_GROUP_COLORS: Record<CropGroup, string> = {
  cereals: '#D4A76A',
  oilseeds: '#E8B960',
  root_crops: '#C7956D',
  legumes: '#6AB06A',
  grasses: '#4E9A4E',
  other: '#B5A08E',
};

const GROUP_LABELS: Record<CropGroup, string> = {
  cereals: 'Zboza',
  oilseeds: 'Oleiste',
  root_crops: 'Okopowe',
  legumes: 'Straczkowe',
  grasses: 'Trawy',
  other: 'Inne',
};

const STATUS_LABELS: Record<CropRotationStatus, string> = {
  planned: 'Planowany',
  sown: 'Zasiany',
  growing: 'Rosnie',
  harvested: 'Zebrany',
  failed: 'Nieudany',
};

// Bar pattern for planned/sown (no end date known)
const STATUS_STYLE: Record<CropRotationStatus, { opacity: number; dashed: boolean }> = {
  harvested: { opacity: 1, dashed: false },
  growing: { opacity: 0.85, dashed: false },
  sown: { opacity: 0.7, dashed: false },
  planned: { opacity: 0.5, dashed: true },
  failed: { opacity: 0.6, dashed: false },
};

const MONTH_LABELS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const FIELD_COL_W = 150; // px for field name column
const MONTH_W = 36; // px per month cell
const ROW_H = 52; // px per field row
const BAR_H = 28; // px bar height
const HEADER_H = 48; // px for header

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Convert ISO date string to months since epoch origin */
function dateToMonths(iso: string, origin: Date): number {
  const d = new Date(iso);
  return (d.getFullYear() - origin.getFullYear()) * 12 + (d.getMonth() - origin.getMonth());
}

/** Fallback start date from season if sowing_date missing: Aug 1 of startYear for winter, Mar 1 for spring */
function inferStart(entry: CropRotationEntry): string {
  if (entry.sowing_date) return entry.sowing_date;
  const year = seasonStartYear(entry.season);
  // Rough heuristic: oilseeds/winter cereals sown in autumn, rest in spring
  const isWinter = entry.cropGroup === 'oilseeds' ||
    entry.crop.toLowerCase().includes('ozim') ||
    entry.cropGroup === 'grasses';
  return isWinter ? `${year}-08-01` : `${year + 1}-03-01`;
}

/** Fallback end date: harvest_date, or infer from crop type */
function inferEnd(entry: CropRotationEntry, today: Date): string {
  if (entry.harvest_date) return entry.harvest_date;
  if (entry.status === 'planned' || entry.status === 'sown' || entry.status === 'growing') {
    // Show bar extending to "expected harvest" or today, whichever is later
    const year = seasonStartYear(entry.season) + 1;
    const isWinter = entry.cropGroup === 'oilseeds' ||
      entry.crop.toLowerCase().includes('ozim') ||
      entry.cropGroup === 'grasses';
    const expectedEnd = isWinter ? new Date(year, 6, 15) : new Date(year, 9, 1);
    const endDate = expectedEnd > today ? expectedEnd : today;
    return endDate.toISOString().slice(0, 10);
  }
  // failed — use rough season end
  const year = seasonStartYear(entry.season) + 1;
  return `${year}-07-01`;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface SowingTimelineProps {
  fields: (MockField & { farm_id: string })[];
  rotations: CropRotationEntry[];
  currentSeason: string;
  selectedSeason: string;
}

export function SowingTimeline({
  fields,
  rotations,
  currentSeason,
  selectedSeason,
}: SowingTimelineProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [hoveredEntry, setHoveredEntry] = useState<string | null>(null);

  // Time range: find min/max dates across all entries
  const { origin, totalMonths, months, todayOffset } = useMemo(() => {
    const today = new Date();
    let minDate = new Date('2099-01-01');
    let maxDate = new Date('2000-01-01');

    for (const e of rotations) {
      if (e.seasonType !== 'main') continue;
      const start = new Date(inferStart(e));
      const end = new Date(inferEnd(e, today));
      if (start < minDate) minDate = start;
      if (end > maxDate) maxDate = end;
    }

    // Snap to first of month, add 1 month padding on each side
    const originDate = new Date(minDate.getFullYear(), minDate.getMonth() - 1, 1);
    const endDate = new Date(maxDate.getFullYear(), maxDate.getMonth() + 2, 1);
    const total = (endDate.getFullYear() - originDate.getFullYear()) * 12 + (endDate.getMonth() - originDate.getMonth());

    const monthsList: { year: number; month: number; label: string }[] = [];
    for (let i = 0; i < total; i++) {
      const d = new Date(originDate.getFullYear(), originDate.getMonth() + i, 1);
      monthsList.push({
        year: d.getFullYear(),
        month: d.getMonth(),
        label: MONTH_LABELS[d.getMonth()],
      });
    }

    const todayOff = dateToMonths(today.toISOString().slice(0, 10), originDate);

    return { origin: originDate, totalMonths: total, months: monthsList, todayOffset: todayOff };
  }, [rotations]);

  // Per-field bars
  const rows = useMemo(() => {
    const today = new Date();
    return fields.map((field) => {
      const history = getFieldRotationHistory(rotations, field.id);
      const bars = history.map((entry) => {
        const startIso = inferStart(entry);
        const endIso = inferEnd(entry, today);
        const startM = dateToMonths(startIso, origin);
        const endM = dateToMonths(endIso, origin);
        const width = Math.max(endM - startM, 1); // min 1 month
        return { entry, startM, width };
      });
      return { field, bars };
    });
  }, [fields, rotations, origin]);

  // Auto-scroll to "today" on mount
  useEffect(() => {
    if (scrollRef.current) {
      const scrollTo = todayOffset * MONTH_W - scrollRef.current.clientWidth / 2;
      scrollRef.current.scrollLeft = Math.max(0, scrollTo);
    }
  }, [todayOffset]);

  const chartWidth = totalMonths * MONTH_W;

  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-body font-semibold text-soil-800">Os czasu upraw</h3>
        <span className="text-xs font-body text-soil-400">Przewijaj w prawo/lewo</span>
      </div>

      <div className="flex">
        {/* Fixed field names column */}
        <div className="shrink-0" style={{ width: FIELD_COL_W }}>
          {/* Header spacer */}
          <div style={{ height: HEADER_H }} className="border-b border-soil-200 flex items-end pb-1 px-2">
            <span className="text-xs font-body font-semibold text-soil-500 uppercase">Pole</span>
          </div>
          {rows.map(({ field }) => (
            <div
              key={field.id}
              style={{ height: ROW_H }}
              className="flex items-center px-2 border-b border-soil-50"
            >
              <div>
                <Link
                  href={`/fields/${field.id}`}
                  className="font-body font-semibold text-soil-900 hover:text-field-700 transition-colors text-sm block leading-tight"
                >
                  {field.name}
                </Link>
                <span className="text-[10px] font-mono text-soil-400">{field.area_ha} ha</span>
              </div>
            </div>
          ))}
        </div>

        {/* Scrollable timeline area */}
        <div ref={scrollRef} className="overflow-x-auto flex-1">
          <div style={{ width: chartWidth, position: 'relative' }}>
            {/* Month header */}
            <div style={{ height: HEADER_H }} className="flex border-b border-soil-200 sticky top-0 bg-white z-10">
              {months.map((m, i) => {
                const isJan = m.month === 0;
                return (
                  <div
                    key={i}
                    style={{ width: MONTH_W, minWidth: MONTH_W }}
                    className={`text-center flex flex-col justify-end pb-1 ${
                      isJan ? 'border-l border-soil-300' : 'border-l border-soil-100'
                    }`}
                  >
                    {isJan && (
                      <span className="text-[10px] font-mono font-bold text-soil-700 leading-none">{m.year}</span>
                    )}
                    <span className={`text-[10px] font-mono ${isJan ? 'text-soil-600 font-semibold' : 'text-soil-400'}`}>
                      {m.label}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Today marker */}
            <div
              className="absolute top-0 bottom-0 w-px bg-red-400 z-20 pointer-events-none"
              style={{ left: todayOffset * MONTH_W + MONTH_W / 2 }}
            >
              <div className="absolute -top-0 -translate-x-1/2 bg-red-500 text-white text-[9px] font-mono px-1 py-0.5 rounded-b">
                dziś
              </div>
            </div>

            {/* Rows with bars */}
            {rows.map(({ field, bars }) => (
              <div
                key={field.id}
                style={{ height: ROW_H, position: 'relative' }}
                className="border-b border-soil-50"
              >
                {/* Month grid lines */}
                {months.map((m, i) => (
                  <div
                    key={i}
                    className={`absolute top-0 bottom-0 ${m.month === 0 ? 'border-l border-soil-200/60' : 'border-l border-soil-100/40'}`}
                    style={{ left: i * MONTH_W }}
                  />
                ))}

                {/* Crop bars */}
                {bars.map(({ entry, startM, width }) => {
                  const color = CROP_GROUP_COLORS[entry.cropGroup];
                  const style = STATUS_STYLE[entry.status];
                  const isHovered = hoveredEntry === entry.id;
                  const left = startM * MONTH_W;
                  const barWidth = width * MONTH_W;

                  return (
                    <div
                      key={entry.id}
                      className="absolute transition-all"
                      style={{
                        left,
                        width: barWidth,
                        top: (ROW_H - BAR_H) / 2,
                        height: BAR_H,
                      }}
                      onMouseEnter={() => setHoveredEntry(entry.id)}
                      onMouseLeave={() => setHoveredEntry(null)}
                    >
                      {/* Bar */}
                      <div
                        className="h-full rounded-md flex items-center overflow-hidden relative"
                        style={{
                          backgroundColor: color,
                          opacity: style.opacity,
                          border: style.dashed ? `1.5px dashed ${color}` : 'none',
                          boxShadow: isHovered ? `0 2px 8px ${color}60` : 'none',
                          transform: isHovered ? 'scale(1, 1.12)' : 'none',
                          transition: 'transform 0.15s, box-shadow 0.15s',
                        }}
                      >
                        {/* Failed stripe overlay */}
                        {entry.status === 'failed' && (
                          <div className="absolute inset-0 opacity-30" style={{
                            background: `repeating-linear-gradient(135deg, transparent, transparent 3px, rgba(0,0,0,0.15) 3px, rgba(0,0,0,0.15) 6px)`,
                          }} />
                        )}

                        {/* Label inside bar */}
                        {barWidth > 60 && (
                          <div className="px-2 truncate relative z-10">
                            <span className="text-[11px] font-body font-semibold text-white drop-shadow-sm leading-none">
                              {entry.crop}
                            </span>
                            {barWidth > 120 && (
                              <span className="text-[9px] font-body text-white/80 ml-1">
                                {entry.variety}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Sowing marker (dot at start) */}
                      {entry.sowing_date && (
                        <div
                          className="absolute w-2 h-2 rounded-full border border-white"
                          style={{
                            backgroundColor: color,
                            left: -1,
                            top: (BAR_H - 8) / 2,
                            filter: 'brightness(0.8)',
                          }}
                          title={`Siew: ${entry.sowing_date}`}
                        />
                      )}

                      {/* Harvest marker (flag at end) */}
                      {entry.harvest_date && (
                        <div
                          className="absolute w-2 h-2 rounded-full border border-white"
                          style={{
                            backgroundColor: color,
                            right: -1,
                            top: (BAR_H - 8) / 2,
                            filter: 'brightness(0.7)',
                          }}
                          title={`Zbior: ${entry.harvest_date}`}
                        />
                      )}

                      {/* Tooltip on hover */}
                      {isHovered && (
                        <div
                          className="absolute z-30 bg-white rounded-card shadow-card border border-soil-100 px-3 py-2 pointer-events-none whitespace-nowrap"
                          style={{
                            bottom: BAR_H + 6,
                            left: Math.min(barWidth / 2, 80),
                            transform: 'translateX(-50%)',
                          }}
                        >
                          <p className="text-xs font-body font-semibold text-soil-800">
                            {entry.crop} <span className="font-normal text-soil-500">({entry.variety})</span>
                          </p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="inline-block w-2 h-2 rounded-sm" style={{ backgroundColor: color }} />
                            <span className="text-[10px] font-body text-soil-500">{GROUP_LABELS[entry.cropGroup]}</span>
                            <span className="text-[10px] font-body text-soil-400">|</span>
                            <span className="text-[10px] font-body text-soil-500">{STATUS_LABELS[entry.status]}</span>
                          </div>
                          <div className="flex gap-3 mt-1 text-[10px] font-mono text-soil-500">
                            {entry.sowing_date && <span>Siew: {entry.sowing_date}</span>}
                            {entry.harvest_date && <span>Zbior: {entry.harvest_date}</span>}
                            {entry.yield_dt_ha != null && <span className="font-semibold text-soil-700">{entry.yield_dt_ha} dt/ha</span>}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-3 pt-3 border-t border-soil-100 flex flex-wrap gap-x-4 gap-y-1.5 items-center">
        <span className="text-xs font-body text-soil-500 font-semibold mr-1">Grupy:</span>
        {(Object.entries(CROP_GROUP_COLORS) as [CropGroup, string][]).map(([group, color]) => (
          <div key={group} className="flex items-center gap-1">
            <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: color }} />
            <span className="text-xs font-body text-soil-500">{GROUP_LABELS[group]}</span>
          </div>
        ))}
        <span className="mx-2 text-soil-200">|</span>
        <div className="flex items-center gap-1">
          <div className="w-6 h-2.5 rounded-sm bg-soil-400 opacity-50" style={{ border: '1px dashed #A09080' }} />
          <span className="text-xs font-body text-soil-500">Planowany</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-red-400" />
          <span className="text-xs font-body text-soil-500">Dzis</span>
        </div>
      </div>
    </Card>
  );
}
