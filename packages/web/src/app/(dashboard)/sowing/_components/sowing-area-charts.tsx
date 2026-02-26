'use client';

import { useMemo } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { CropGroup, CropRotationEntry, MockField } from '@/lib/mock-data/types';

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

interface AreaData {
  byCrop: { crop: string; group: CropGroup; ha: number; pct: number }[];
  byGroup: { group: CropGroup; label: string; ha: number; pct: number; color: string }[];
  totalHa: number;
}

interface SowingAreaChartsProps {
  fields: (MockField & { farm_id: string })[];
  entryMap: Map<string, CropRotationEntry>;
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white rounded-card shadow-card px-3 py-2 border border-soil-100">
      <p className="text-xs font-body font-semibold text-soil-800">{payload[0]?.payload?.label ?? payload[0]?.payload?.crop ?? label}</p>
      <p className="text-xs font-mono text-soil-600">{payload[0]?.value?.toFixed(1)} ha</p>
    </div>
  );
}

export function SowingAreaCharts({ fields, entryMap }: SowingAreaChartsProps) {
  const data: AreaData = useMemo(() => {
    const cropMap = new Map<string, { group: CropGroup; ha: number }>();
    const groupMap = new Map<CropGroup, number>();
    let totalHa = 0;

    for (const field of fields) {
      const entry = entryMap.get(field.id);
      if (!entry) continue;

      totalHa += field.area_ha;

      const existing = cropMap.get(entry.crop);
      if (existing) {
        existing.ha += field.area_ha;
      } else {
        cropMap.set(entry.crop, { group: entry.cropGroup, ha: field.area_ha });
      }

      groupMap.set(entry.cropGroup, (groupMap.get(entry.cropGroup) ?? 0) + field.area_ha);
    }

    const byCrop = [...cropMap.entries()]
      .map(([crop, { group, ha }]) => ({
        crop,
        group,
        ha,
        pct: totalHa > 0 ? (ha / totalHa) * 100 : 0,
      }))
      .sort((a, b) => b.ha - a.ha);

    const byGroup = [...groupMap.entries()]
      .map(([group, ha]) => ({
        group,
        label: GROUP_LABELS[group],
        ha,
        pct: totalHa > 0 ? (ha / totalHa) * 100 : 0,
        color: CROP_GROUP_COLORS[group],
      }))
      .sort((a, b) => b.ha - a.ha);

    return { byCrop, byGroup, totalHa };
  }, [fields, entryMap]);

  if (data.totalHa === 0) {
    return (
      <div className="flex items-center justify-center h-[300px] text-soil-400 font-body text-sm">
        Brak danych arealowych
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Donut chart — ha per crop group */}
      <div>
        <h4 className="text-sm font-body font-semibold text-soil-700 mb-2">Areal wg grup</h4>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={data.byGroup}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={100}
              paddingAngle={2}
              dataKey="ha"
              nameKey="label"
            >
              {data.byGroup.map((g) => (
                <Cell key={g.group} fill={g.color} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            {/* Center label */}
            <text x="50%" y="48%" textAnchor="middle" className="text-2xl font-mono font-bold" fill="#3D3028">
              {data.totalHa.toFixed(0)}
            </text>
            <text x="50%" y="56%" textAnchor="middle" className="text-xs font-body" fill="#A09080">
              ha
            </text>
          </PieChart>
        </ResponsiveContainer>
        {/* Legend */}
        <div className="flex flex-wrap gap-x-4 gap-y-1 justify-center">
          {data.byGroup.map((g) => (
            <div key={g.group} className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: g.color }} />
              <span className="text-xs font-body text-soil-600">{g.label} ({g.ha.toFixed(1)} ha)</span>
            </div>
          ))}
        </div>
      </div>

      {/* Horizontal bar chart — ha per crop */}
      <div>
        <h4 className="text-sm font-body font-semibold text-soil-700 mb-2">Areal wg upraw</h4>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart
            data={data.byCrop}
            layout="vertical"
            margin={{ left: 10, right: 40, top: 5, bottom: 5 }}
          >
            <XAxis type="number" hide />
            <YAxis
              type="category"
              dataKey="crop"
              width={110}
              tick={{ fontSize: 11, fill: '#6B5E52' }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="ha" radius={[0, 4, 4, 0]} maxBarSize={24}>
              {data.byCrop.map((c) => (
                <Cell key={c.crop} fill={CROP_GROUP_COLORS[c.group]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
