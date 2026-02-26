'use client';

export type ViewMode = 'table' | 'map' | 'timeline';

interface ViewToggleProps {
  value: ViewMode;
  onChange: (value: ViewMode) => void;
}

const options: { mode: ViewMode; label: string; icon: React.ReactNode }[] = [
  {
    mode: 'table',
    label: 'Tabela',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <line x1="3" y1="9" x2="21" y2="9" />
        <line x1="3" y1="15" x2="21" y2="15" />
        <line x1="9" y1="3" x2="9" y2="21" />
      </svg>
    ),
  },
  {
    mode: 'map',
    label: 'Mapa',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
        <line x1="8" y1="2" x2="8" y2="18" />
        <line x1="16" y1="6" x2="16" y2="22" />
      </svg>
    ),
  },
  {
    mode: 'timeline',
    label: 'Os czasu',
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="3" y1="12" x2="21" y2="12" />
        <circle cx="7" cy="12" r="2" fill="currentColor" />
        <circle cx="12" cy="12" r="2" fill="currentColor" />
        <circle cx="17" cy="12" r="2" fill="currentColor" />
        <line x1="7" y1="6" x2="7" y2="10" />
        <line x1="12" y1="14" x2="12" y2="18" />
        <line x1="17" y1="6" x2="17" y2="10" />
      </svg>
    ),
  },
];

export function ViewToggle({ value, onChange }: ViewToggleProps) {
  return (
    <div className="inline-flex rounded-button border border-soil-200 bg-soil-50 p-0.5">
      {options.map(({ mode, label, icon }) => (
        <button
          key={mode}
          type="button"
          onClick={() => onChange(mode)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-body font-medium rounded-button transition-all ${
            value === mode
              ? 'bg-field-700 text-white shadow-sm'
              : 'text-soil-600 hover:bg-soil-200'
          }`}
        >
          {icon}
          {label}
        </button>
      ))}
    </div>
  );
}
