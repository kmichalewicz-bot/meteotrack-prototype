'use client';

const STEPS = ['Klient i transakcja', 'Strefy i produkty', 'Podsumowanie'];

interface WizardStepIndicatorProps {
  current: number;
  onStepClick: (step: number) => void;
}

export function WizardStepIndicator({ current, onStepClick }: WizardStepIndicatorProps) {
  return (
    <div className="flex items-center gap-2">
      {STEPS.map((label, i) => (
        <button
          key={label}
          onClick={() => onStepClick(i)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-body transition-colors ${
            i === current
              ? 'bg-field-100 text-field-800 font-medium'
              : i < current
                ? 'text-field-600 hover:bg-field-50'
                : 'text-soil-400'
          }`}
        >
          <span
            className={`w-5 h-5 rounded-full text-xs flex items-center justify-center font-medium ${
              i === current
                ? 'bg-field-600 text-white'
                : i < current
                  ? 'bg-field-200 text-field-700'
                  : 'bg-soil-100 text-soil-400'
            }`}
          >
            {i + 1}
          </span>
          {label}
        </button>
      ))}
    </div>
  );
}
