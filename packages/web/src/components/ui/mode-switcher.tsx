'use client';

export type OperatingMode = 'auto-pilot' | 'agronom' | 'copilot';
interface ModeSwitcherProps { value: OperatingMode; onChange: (mode: OperatingMode) => void; }

const modes: { id: OperatingMode; label: string; color: string }[] = [
  { id: 'auto-pilot', label: 'Auto-Pilot', color: 'bg-field-700' },
  { id: 'agronom', label: 'Agronom', color: 'bg-harvest-600' },
  { id: 'copilot', label: 'Copilot', color: 'bg-blue-600' },
];

export function ModeSwitcher({ value, onChange }: ModeSwitcherProps) {
  return (
    <div className="flex items-center bg-soil-100 rounded-full p-1 gap-0.5">
      {modes.map((mode) => (
        <button key={mode.id} onClick={() => onChange(mode.id)}
          className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-300 ${value === mode.id ? `${mode.color} text-white shadow-sm` : 'text-soil-600 hover:text-soil-800'}`}>
          {mode.label}
        </button>
      ))}
    </div>
  );
}
