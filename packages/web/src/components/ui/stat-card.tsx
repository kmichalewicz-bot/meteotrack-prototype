'use client';
import { Card } from './card';

interface StatCardProps {
  label: string; value: string; unit?: string;
  trend?: { value: string; positive: boolean };
  icon?: React.ReactNode; className?: string;
}

export function StatCard({ label, value, unit, trend, icon, className = '' }: StatCardProps) {
  return (
    <Card className={`animate-fade-in-up ${className}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-body text-soil-500 mb-1">{label}</p>
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-mono font-semibold text-soil-900 tabular-nums">{value}</span>
            {unit && <span className="text-sm text-soil-500">{unit}</span>}
          </div>
          {trend && (
            <div className={`flex items-center gap-1 mt-2 text-sm font-medium ${trend.positive ? 'text-field-700' : 'text-red-600'}`}>
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={!trend.positive ? 'rotate-180' : ''}>
                <path d="M6 2L10 7H2L6 2Z" fill="currentColor" />
              </svg>
              {trend.value}
            </div>
          )}
        </div>
        {icon && <div className="text-soil-400">{icon}</div>}
      </div>
    </Card>
  );
}
