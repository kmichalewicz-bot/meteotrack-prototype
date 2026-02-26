'use client';

import { Card } from '@/components/ui/card';
import { useMockData } from '@/lib/mock-data-context';
import Link from 'next/link';

const defaultForecast = [
  { day_name: 'Pon', emoji: '🌤️', temp_max: 4, temp_min: -2, frost: true },
  { day_name: 'Wt', emoji: '☁️', temp_max: 3, temp_min: -1, frost: true },
  { day_name: 'Sr', emoji: '🌧️', temp_max: 5, temp_min: 1, frost: false },
  { day_name: 'Czw', emoji: '🌧️', temp_max: 6, temp_min: 2, frost: false },
  { day_name: 'Pt', emoji: '⛅', temp_max: 7, temp_min: 0, frost: false },
  { day_name: 'Sob', emoji: '☀️', temp_max: 8, temp_min: -1, frost: true },
  { day_name: 'Nd', emoji: '🌤️', temp_max: 6, temp_min: -3, frost: true },
];

export function WeatherWidget() {
  useMockData();

  const today = { emoji: '🌤️', temp: 3, description: 'Pochmurnie z przejasnieniami' };
  const forecast = defaultForecast;
  const frostDays = forecast.filter((d: { frost: boolean }) => d.frost).length;

  return (
    <Card className="animate-fade-in-up p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display text-base font-bold text-soil-900">Pogoda</h3>
        <Link href="/weather" className="text-xs font-body text-field-600 hover:text-field-700">
          Poznan, Wielkopolska &rarr;
        </Link>
      </div>

      {/* Today */}
      <div className="flex items-center gap-4 mb-5">
        <span className="text-4xl">{today.emoji}</span>
        <div>
          <p className="font-mono text-3xl font-bold text-soil-900">{today.temp}°C</p>
          <p className="font-body text-sm text-soil-500">{today.description}</p>
        </div>
      </div>

      {/* Frost risk */}
      {frostDays > 0 && (
        <div className="mb-4 flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-2">
          <span className="text-sm">❄️</span>
          <span className="text-xs font-body text-blue-700">
            Ryzyko przymrozkow: {frostDays} z 7 dni
          </span>
        </div>
      )}

      {/* 7-day strip */}
      <div className="grid grid-cols-7 gap-1">
        {forecast.map((day: { day_name: string; emoji: string; temp_max: number; temp_min: number; frost: boolean }, i: number) => (
          <div
            key={i}
            className="flex flex-col items-center rounded-lg py-2 px-1 hover:bg-soil-50 transition-colors"
          >
            <span className="text-xs font-body text-soil-500 mb-1">{day.day_name}</span>
            <span className="text-lg mb-1">{day.emoji}</span>
            <span className="font-mono text-xs font-semibold text-soil-900">{day.temp_max}°</span>
            <span className="font-mono text-xs text-soil-400">{day.temp_min}°</span>
            {day.frost && (
              <span className="mt-1 h-1.5 w-1.5 rounded-full bg-blue-400" title="Przymrozek" />
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}
