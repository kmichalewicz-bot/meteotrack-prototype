'use client';

interface ProgressBarProps {
  value: number; max?: number; color?: 'field' | 'harvest' | 'sky' | 'red' | 'soil';
  size?: 'sm' | 'md'; showLabel?: boolean; label?: string;
}

const colorMap = { field: 'bg-field-600', harvest: 'bg-harvest-500', sky: 'bg-blue-500', red: 'bg-red-500', soil: 'bg-soil-500' };

export function ProgressBar({ value, max = 100, color = 'field', size = 'md', showLabel, label }: ProgressBarProps) {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div>
      {(showLabel || label) && (
        <div className="flex justify-between mb-1">
          {label && <span className="text-sm text-soil-600">{label}</span>}
          {showLabel && <span className="text-sm font-mono text-soil-500">{Math.round(pct)}%</span>}
        </div>
      )}
      <div className={`w-full rounded-full bg-soil-100 ${size === 'sm' ? 'h-1.5' : 'h-2.5'}`}>
        <div className={`${colorMap[color]} rounded-full transition-all duration-500 ${size === 'sm' ? 'h-1.5' : 'h-2.5'}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
