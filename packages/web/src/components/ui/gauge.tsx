'use client';

interface GaugeProps {
  value: number; min?: number; max?: number; label?: string; unit?: string;
  size?: number; thresholds?: { value: number; color: string }[];
}

const defaultThresholds = [
  { value: 33, color: '#DC2626' }, { value: 66, color: '#D97706' }, { value: 100, color: '#3D7A3D' },
];

export function Gauge({ value, min = 0, max = 10, label, unit, size = 120, thresholds = defaultThresholds }: GaugeProps) {
  const pct = Math.min(Math.max(((value - min) / (max - min)) * 100, 0), 100);
  const angle = (pct / 100) * 180;
  const color = thresholds.reduce((c, t) => (pct <= t.value ? c || t.color : c), '' as string) || thresholds[thresholds.length - 1].color;
  const r = 45; const cx = 50; const cy = 50;
  const rad = (angle * Math.PI) / 180;
  const endX = cx - r * Math.cos(rad);
  const endY = cy - r * Math.sin(rad);
  const largeArc = angle > 180 ? 1 : 0;

  return (
    <div className="flex flex-col items-center" style={{ width: size }}>
      <svg viewBox="0 0 100 60" width={size} height={size * 0.6}>
        <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} fill="none" stroke="#E8DDD0" strokeWidth="8" strokeLinecap="round" />
        {pct > 0 && (
          <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 ${largeArc} 1 ${endX} ${endY}`} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" />
        )}
      </svg>
      <div className="text-center -mt-2">
        <span className="text-xl font-mono font-semibold text-soil-900">{value.toFixed(1)}</span>
        {unit && <span className="text-sm text-soil-500 ml-0.5">{unit}</span>}
      </div>
      {label && <span className="text-xs text-soil-500 mt-0.5">{label}</span>}
    </div>
  );
}
