'use client';

import { Card } from '@/components/ui/card';
import Link from 'next/link';

const actions = [
  {
    label: 'Dodaj pole',
    href: '/fields',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
      </svg>
    ),
    color: 'text-field-600 bg-field-50 hover:bg-field-100',
  },
  {
    label: 'Zamow badanie',
    href: '/fields',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714a2.25 2.25 0 00.659 1.591L19 14.5M14.25 3.104c.251.023.501.05.75.082M5 14.5l-1.43 1.43a2.25 2.25 0 000 3.182l1.61 1.61a2.25 2.25 0 003.182 0L9.78 19.3a2.25 2.25 0 001.591-.659H14.5" />
      </svg>
    ),
    color: 'text-harvest-600 bg-harvest-50 hover:bg-harvest-100',
  },
  {
    label: 'Kup nawozy',
    href: '/plans',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
      </svg>
    ),
    color: 'text-soil-600 bg-soil-50 hover:bg-soil-100',
  },
  {
    label: 'Zapytaj Copilota',
    href: '/copilot',
    icon: (
      <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456z" />
      </svg>
    ),
    color: 'text-violet-600 bg-violet-50 hover:bg-violet-100',
  },
];

export function QuickActionsWidget() {
  return (
    <Card className="animate-fade-in-up p-6">
      <h3 className="font-display text-base font-bold text-soil-900 mb-4">Szybkie akcje</h3>

      <div className="grid grid-cols-2 gap-3">
        {actions.map((action) => (
          <Link
            key={action.label}
            href={action.href}
            className={`flex flex-col items-center justify-center gap-2 rounded-xl p-4 transition-colors ${action.color}`}
          >
            {action.icon}
            <span className="font-body text-xs font-medium text-center">{action.label}</span>
          </Link>
        ))}
      </div>
    </Card>
  );
}
