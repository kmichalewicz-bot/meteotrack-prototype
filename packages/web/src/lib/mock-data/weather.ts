import type { WeatherDay } from './types';

export const mockWeather: WeatherDay[] = [
  { date: '2026-02-03', day_name: 'Pon', temp_min: -2, temp_max: 3, humidity_pct: 78, precipitation_mm: 0, wind_kmh: 12, condition: 'partly_cloudy', frost_risk: true },
  { date: '2026-02-04', day_name: 'Wt', temp_min: -1, temp_max: 4, humidity_pct: 72, precipitation_mm: 0, wind_kmh: 8, condition: 'sunny', frost_risk: true },
  { date: '2026-02-05', day_name: 'Sr', temp_min: -6, temp_max: -1, humidity_pct: 85, precipitation_mm: 2, wind_kmh: 18, condition: 'snow', frost_risk: true },
  { date: '2026-02-06', day_name: 'Czw', temp_min: -5, temp_max: 0, humidity_pct: 82, precipitation_mm: 1, wind_kmh: 15, condition: 'cloudy', frost_risk: true },
  { date: '2026-02-07', day_name: 'Pt', temp_min: -4, temp_max: 1, humidity_pct: 80, precipitation_mm: 0, wind_kmh: 10, condition: 'partly_cloudy', frost_risk: true },
  { date: '2026-02-08', day_name: 'Sob', temp_min: 0, temp_max: 5, humidity_pct: 68, precipitation_mm: 0, wind_kmh: 6, condition: 'sunny', frost_risk: false },
  { date: '2026-02-09', day_name: 'Nd', temp_min: 1, temp_max: 6, humidity_pct: 65, precipitation_mm: 0, wind_kmh: 8, condition: 'sunny', frost_risk: false },
  { date: '2026-02-10', day_name: 'Pon', temp_min: -1, temp_max: 4, humidity_pct: 74, precipitation_mm: 3, wind_kmh: 14, condition: 'rain', frost_risk: true },
  { date: '2026-02-11', day_name: 'Wt', temp_min: 0, temp_max: 5, humidity_pct: 70, precipitation_mm: 1, wind_kmh: 10, condition: 'cloudy', frost_risk: false },
  { date: '2026-02-12', day_name: 'Sr', temp_min: 1, temp_max: 7, humidity_pct: 62, precipitation_mm: 0, wind_kmh: 6, condition: 'sunny', frost_risk: false },
  { date: '2026-02-13', day_name: 'Czw', temp_min: 2, temp_max: 8, humidity_pct: 58, precipitation_mm: 0, wind_kmh: 5, condition: 'sunny', frost_risk: false },
  { date: '2026-02-14', day_name: 'Pt', temp_min: 0, temp_max: 6, humidity_pct: 66, precipitation_mm: 2, wind_kmh: 12, condition: 'rain', frost_risk: false },
  { date: '2026-02-15', day_name: 'Sob', temp_min: 1, temp_max: 5, humidity_pct: 72, precipitation_mm: 0, wind_kmh: 8, condition: 'partly_cloudy', frost_risk: false },
  { date: '2026-02-16', day_name: 'Nd', temp_min: 2, temp_max: 7, humidity_pct: 60, precipitation_mm: 0, wind_kmh: 6, condition: 'sunny', frost_risk: false },
];
