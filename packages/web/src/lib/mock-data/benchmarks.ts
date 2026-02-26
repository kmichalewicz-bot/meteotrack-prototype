import type { RegionalBenchmark } from './types';

export const mockBenchmarks: RegionalBenchmark[] = [
  { metric: 'Plon pszenicy ozimej', user_value: 7.8, regional_avg: 6.2, percentile: 82, unit: 't/ha' },
  { metric: 'Koszt nawozenia', user_value: 1123, regional_avg: 1380, percentile: 76, unit: 'PLN/ha' },
  { metric: 'Efektywnosc nawozenia N', user_value: 62, regional_avg: 48, percentile: 78, unit: 'kg plonu/kg N' },
  { metric: 'Zawartosc materii organicznej', user_value: 2.1, regional_avg: 1.8, percentile: 65, unit: '%' },
  { metric: 'Zrownowazona uprawa (Green Deal)', user_value: 72, regional_avg: 45, percentile: 85, unit: '% gotowosci' },
];
