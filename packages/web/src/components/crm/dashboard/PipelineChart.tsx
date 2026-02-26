'use client';

import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';

interface StageData {
  stage: string;
  count: number;
  value: number;
}

interface PipelineChartProps {
  data: StageData[];
}

function fmtPLN(v: number): string {
  return v.toLocaleString('pl-PL', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function CustomTooltip({ active, payload }: { active?: boolean; payload?: Array<Record<string, unknown>> }) {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload as Record<string, unknown> | undefined;
  return (
    <div className="bg-white rounded-card shadow-card px-3 py-2 border border-soil-100">
      <p className="text-xs font-body font-semibold text-soil-800">{String(d?.stage ?? '')}</p>
      <p className="text-xs font-mono text-soil-600">Ofert: {String(d?.count ?? 0)}</p>
      <p className="text-xs font-mono text-soil-600">Wartosc: {fmtPLN(Number(d?.value ?? 0))} PLN</p>
    </div>
  );
}

export function PipelineChart({ data }: PipelineChartProps) {
  return (
    <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
      <h3 className="font-display text-base font-semibold text-soil-900 mb-4">Pipeline ofert</h3>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 5, right: 10, bottom: 5, left: 60 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E8E8E8" />
            <XAxis type="number" tick={{ fontSize: 11, fill: '#7A7A7A' }} />
            <YAxis type="category" dataKey="stage" tick={{ fontSize: 11, fill: '#7A7A7A' }} width={80} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="count" fill="#6AB06A" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
