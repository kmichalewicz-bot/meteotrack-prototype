'use client';

import { Card } from '@/components/ui/card';
import { useMockData } from '@/lib/mock-data-context';
import Link from 'next/link';

export function SeasonalInsightWidget() {
  const { operatingMode } = useMockData();

  // Hidden in agronom mode
  if (operatingMode === 'agronom') {
    return null;
  }

  const insight = {
    title: 'Rekomendacja: Wapnowanie Pole Dolne',
    description:
      'pH gleby na Pole Dolne wynosi 5.2, co jest ponizej optymalnego zakresu dla rzepaku (6.0-7.0). Zalecamy wapnowanie dawka 2t CaO/ha przed siewem wiosennym.',
    impact: '+8% plonu szacunkowo',
    action_href: '/fields/pole-dolne',
    action_label: 'Zobacz szczegoly pola',
  };

  return (
    <Card className="animate-fade-in-up bg-gradient-to-br from-violet-50 to-white p-6">
      <div className="flex items-center gap-2 mb-3">
        <svg
          className="h-5 w-5 text-violet-500"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z"
          />
        </svg>
        <span className="font-display text-xs font-semibold text-violet-600 uppercase tracking-wide">
          AI Insight
        </span>
      </div>

      <h4 className="font-display text-sm font-bold text-soil-900 mb-2">{insight.title}</h4>

      <p className="font-body text-xs text-soil-600 leading-relaxed mb-3">
        {insight.description}
      </p>

      <div className="flex items-center justify-between">
        <span className="font-mono text-sm font-semibold text-field-600">{insight.impact}</span>
        <Link
          href={insight.action_href}
          className="text-xs font-body text-violet-600 hover:text-violet-700"
        >
          {insight.action_label} &rarr;
        </Link>
      </div>
    </Card>
  );
}
