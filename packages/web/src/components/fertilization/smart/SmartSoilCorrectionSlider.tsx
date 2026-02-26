'use client';

import { Card } from '@/components/ui/card';

interface SmartSoilCorrectionSliderProps {
  value: number; // 0-100
  onChange: (pct: number) => void;
}

export function SmartSoilCorrectionSlider({ value, onChange }: SmartSoilCorrectionSliderProps) {
  return (
    <Card className="p-4 space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-soil-900">Korekta zasobnosci gleby</h3>
        <span className="text-sm font-mono font-bold text-stone-700">{value}%</span>
      </div>

      <p className="text-xs text-soil-500">
        Zmniejsz jesli nie chcesz pelnej korekty w jednym roku. 100% = pelna korekta, 0% = tylko potrzeby rosliny.
      </p>

      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-stone-600"
      />

      <div className="flex justify-between text-[10px] text-soil-400">
        <span>0% — tylko roslina</span>
        <span>100% — pelna korekta</span>
      </div>
    </Card>
  );
}
