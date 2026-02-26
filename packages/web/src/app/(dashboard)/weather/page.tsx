'use client';

import { Card } from '@/components/ui/card';

interface ForecastDay {
  date: string;
  day_name: string;
  emoji: string;
  description: string;
  temp_max: number;
  temp_min: number;
  precipitation_mm: number;
  wind_kmh: number;
  frost: boolean;
}

const defaultForecast: ForecastDay[] = [
  { date: '03.02', day_name: 'Poniedzialek', emoji: '🌤️', description: 'Pochmurnie z przejasnieniami', temp_max: 4, temp_min: -2, precipitation_mm: 0, wind_kmh: 15, frost: true },
  { date: '04.02', day_name: 'Wtorek', emoji: '☁️', description: 'Zachmurzenie duze', temp_max: 3, temp_min: -1, precipitation_mm: 0, wind_kmh: 12, frost: true },
  { date: '05.02', day_name: 'Sroda', emoji: '🌧️', description: 'Opady deszczu', temp_max: 5, temp_min: 1, precipitation_mm: 8, wind_kmh: 20, frost: false },
  { date: '06.02', day_name: 'Czwartek', emoji: '🌧️', description: 'Opady deszczu', temp_max: 6, temp_min: 2, precipitation_mm: 12, wind_kmh: 25, frost: false },
  { date: '07.02', day_name: 'Piatek', emoji: '⛅', description: 'Umiarkowane zachmurzenie', temp_max: 7, temp_min: 0, precipitation_mm: 2, wind_kmh: 18, frost: false },
  { date: '08.02', day_name: 'Sobota', emoji: '☀️', description: 'Slonecznie', temp_max: 8, temp_min: -1, precipitation_mm: 0, wind_kmh: 10, frost: true },
  { date: '09.02', day_name: 'Niedziela', emoji: '🌤️', description: 'Lekkie zachmurzenie', temp_max: 6, temp_min: -3, precipitation_mm: 0, wind_kmh: 8, frost: true },
  { date: '10.02', day_name: 'Poniedzialek', emoji: '❄️', description: 'Opady sniegu', temp_max: 1, temp_min: -5, precipitation_mm: 5, wind_kmh: 22, frost: true },
  { date: '11.02', day_name: 'Wtorek', emoji: '❄️', description: 'Snieg z deszczem', temp_max: 2, temp_min: -4, precipitation_mm: 7, wind_kmh: 20, frost: true },
  { date: '12.02', day_name: 'Sroda', emoji: '☁️', description: 'Zachmurzenie calkowite', temp_max: 3, temp_min: -2, precipitation_mm: 1, wind_kmh: 15, frost: true },
  { date: '13.02', day_name: 'Czwartek', emoji: '⛅', description: 'Umiarkowane zachmurzenie', temp_max: 5, temp_min: -1, precipitation_mm: 0, wind_kmh: 12, frost: true },
  { date: '14.02', day_name: 'Piatek', emoji: '🌤️', description: 'Lekkie zachmurzenie', temp_max: 6, temp_min: 0, precipitation_mm: 0, wind_kmh: 10, frost: false },
  { date: '15.02', day_name: 'Sobota', emoji: '☀️', description: 'Slonecznie', temp_max: 8, temp_min: 1, precipitation_mm: 0, wind_kmh: 8, frost: false },
  { date: '16.02', day_name: 'Niedziela', emoji: '🌤️', description: 'Lekkie zachmurzenie', temp_max: 7, temp_min: -1, precipitation_mm: 0, wind_kmh: 14, frost: true },
];

export default function WeatherPage() {
  const forecast: ForecastDay[] = defaultForecast;
  const today = forecast[0];

  const avgTemp = Math.round(forecast.reduce((sum, d) => sum + d.temp_max, 0) / forecast.length);
  const totalPrecipitation = forecast.reduce((sum, d) => sum + d.precipitation_mm, 0);
  const frostDays = forecast.filter((d) => d.frost).length;

  const summaryCards = [
    { label: 'Dzisiaj', value: `${today?.temp_max ?? 4}°C`, sub: today?.description ?? 'Pochmurnie', emoji: today?.emoji ?? '🌤️' },
    { label: 'Srednia temp.', value: `${avgTemp}°C`, sub: 'Najblizsze 14 dni', emoji: '🌡️' },
    { label: 'Opady', value: `${totalPrecipitation} mm`, sub: 'Suma 14 dni', emoji: '💧' },
    { label: 'Dni z przymrozkiem', value: `${frostDays}`, sub: `z ${forecast.length} dni`, emoji: '❄️' },
  ];

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-bold text-soil-900">Pogoda</h1>
        <p className="font-body text-sm text-soil-500 mt-1">Poznan, Wielkopolska &middot; Prognoza 14-dniowa</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map((card) => (
          <Card key={card.label} className="p-4">
            <div className="flex items-center gap-3">
              <span className="text-2xl">{card.emoji}</span>
              <div>
                <p className="font-body text-xs text-soil-400">{card.label}</p>
                <p className="font-mono text-xl font-bold text-soil-900">{card.value}</p>
                <p className="font-body text-xs text-soil-500">{card.sub}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* 14-day forecast list */}
      <Card className="p-6">
        <h3 className="font-display text-base font-bold text-soil-900 mb-4">Prognoza 14-dniowa</h3>

        <div className="space-y-1">
          {forecast.map((day, i) => (
            <div
              key={i}
              className={`flex items-center gap-4 rounded-lg px-4 py-3 ${
                i === 0 ? 'bg-field-50 border border-field-100' : 'hover:bg-soil-50'
              } transition-colors`}
            >
              {/* Date */}
              <div className="w-24 shrink-0">
                <p className="font-body text-sm font-medium text-soil-900">
                  {i === 0 ? 'Dzisiaj' : day.day_name}
                </p>
                <p className="font-mono text-xs text-soil-400">{day.date}</p>
              </div>

              {/* Emoji */}
              <span className="text-2xl w-10 text-center shrink-0">{day.emoji}</span>

              {/* Description */}
              <p className="font-body text-sm text-soil-600 flex-1 min-w-0 truncate">
                {day.description}
              </p>

              {/* Temp */}
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono text-sm font-bold text-soil-900">{day.temp_max}°</span>
                <span className="font-mono text-sm text-soil-400">{day.temp_min}°</span>
              </div>

              {/* Precipitation */}
              <div className="w-16 text-right shrink-0">
                {day.precipitation_mm > 0 ? (
                  <span className="font-mono text-xs text-blue-600">{day.precipitation_mm} mm</span>
                ) : (
                  <span className="font-mono text-xs text-soil-300">-</span>
                )}
              </div>

              {/* Wind */}
              <div className="w-16 text-right shrink-0">
                <span className="font-mono text-xs text-soil-500">{day.wind_kmh} km/h</span>
              </div>

              {/* Frost indicator */}
              <div className="w-6 shrink-0 flex justify-center">
                {day.frost && <span className="h-2 w-2 rounded-full bg-blue-400" title="Przymrozek" />}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
