'use client';

import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';

interface TrendPoint {
  month: string;
  created: number;
  accepted: number;
  value: number;
}

interface OfferTrendChartProps {
  data: TrendPoint[];
}

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: Array<Record<string, unknown>>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white rounded-card shadow-card px-3 py-2 border border-soil-100">
      <p className="text-xs font-body font-semibold text-soil-800">{label}</p>
      {payload.map((p: Record<string, unknown>) => (
        <p key={String(p.dataKey)} className="text-xs font-mono text-soil-600">
          {p.dataKey === 'created' ? 'Utworzone' : 'Akceptowane'}: {String(p.value)}
        </p>
      ))}
    </div>
  );
}

export function OfferTrendChart({ data }: OfferTrendChartProps) {
  return (
    <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
      <h3 className="font-display text-base font-semibold text-soil-900 mb-4">Trend ofert (miesiecznie)</h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E8E8E8" />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#7A7A7A' }} />
            <YAxis tick={{ fontSize: 11, fill: '#7A7A7A' }} />
            <Tooltip content={<CustomTooltip />} />
            <Area type="monotone" dataKey="created" stroke="#4C7A44" fill="#E8F0E6" strokeWidth={2} name="Utworzone" />
            <Area type="monotone" dataKey="accepted" stroke="#6AB06A" fill="#D4F0D4" strokeWidth={2} name="Akceptowane" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
