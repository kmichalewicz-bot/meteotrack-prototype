'use client';

import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';

interface CategoryData {
  category: string;
  label: string;
  count: number;
  revenue: number;
}

interface ProductCategoryChartProps {
  data: CategoryData[];
}

function fmtPLN(v: number): string {
  return v.toLocaleString('pl-PL', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function CustomTooltip({ active, payload }: { active?: boolean; payload?: Array<Record<string, unknown>> }) {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload as Record<string, unknown> | undefined;
  return (
    <div className="bg-white rounded-card shadow-card px-3 py-2 border border-soil-100">
      <p className="text-xs font-body font-semibold text-soil-800">{String(d?.label ?? '')}</p>
      <p className="text-xs font-mono text-soil-600">Pozycji: {String(d?.count ?? 0)}</p>
      <p className="text-xs font-mono text-soil-600">Przychod: {fmtPLN(Number(d?.revenue ?? 0))} PLN</p>
    </div>
  );
}

export function ProductCategoryChart({ data }: ProductCategoryChartProps) {
  return (
    <div className="bg-white rounded-xl border border-soil-200 shadow-sm p-6">
      <h3 className="font-display text-base font-semibold text-soil-900 mb-4">Przychod wg kategorii produktow</h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E8E8E8" />
            <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#7A7A7A' }} angle={-30} textAnchor="end" height={60} />
            <YAxis tick={{ fontSize: 11, fill: '#7A7A7A' }} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="revenue" fill="#4C7A44" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
