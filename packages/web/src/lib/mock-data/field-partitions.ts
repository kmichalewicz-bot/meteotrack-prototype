import type { FieldPartition } from './types';

/**
 * Mock field partitions — seasonal splits of fields into sub-areas.
 *
 * For prototype: f4 (38 ha) and f7 (35 ha) are split in season 2026/27.
 * Boundaries are derived by splitting parent field polygons vertically.
 */
export const mockFieldPartitions: FieldPartition[] = [
  // ===== f4 — Pole przy Drodze (38 ha) → split in 2026/27 =====
  {
    id: 'fp-f4-2627-a',
    field_id: 'f4',
    season: '2026/27',
    label: 'A',
    displayName: 'Pole przy Drodze — A',
    areaHectares: 20,
    sortOrder: 0,
    boundary: {
      type: 'Polygon',
      coordinates: [[[16.9100, 52.3980], [16.9165, 52.3983], [16.9165, 52.3915], [16.9110, 52.3920], [16.9100, 52.3980]]],
    },
    centroid: { latitude: 52.3950, longitude: 16.9135 },
  },
  {
    id: 'fp-f4-2627-b',
    field_id: 'f4',
    season: '2026/27',
    label: 'B',
    displayName: 'Pole przy Drodze — B',
    areaHectares: 18,
    sortOrder: 1,
    boundary: {
      type: 'Polygon',
      coordinates: [[[16.9165, 52.3983], [16.9220, 52.3985], [16.9230, 52.3930], [16.9180, 52.3910], [16.9165, 52.3915], [16.9165, 52.3983]]],
    },
    centroid: { latitude: 52.3950, longitude: 16.9195 },
  },

  // ===== f7 — Pole Centralne (35 ha) → split in 2026/27 =====
  {
    id: 'fp-f7-2627-a',
    field_id: 'f7',
    season: '2026/27',
    label: 'A',
    displayName: 'Pole Centralne — A',
    areaHectares: 15,
    sortOrder: 0,
    boundary: {
      type: 'Polygon',
      coordinates: [[[21.0020, 52.2330], [21.0085, 52.2333], [21.0085, 52.2265], [21.0030, 52.2270], [21.0020, 52.2330]]],
    },
    centroid: { latitude: 52.2300, longitude: 21.0055 },
  },
  {
    id: 'fp-f7-2627-b',
    field_id: 'f7',
    season: '2026/27',
    label: 'B',
    displayName: 'Pole Centralne — B',
    areaHectares: 20,
    sortOrder: 1,
    boundary: {
      type: 'Polygon',
      coordinates: [[[21.0085, 52.2333], [21.0150, 52.2335], [21.0160, 52.2280], [21.0120, 52.2260], [21.0085, 52.2265], [21.0085, 52.2333]]],
    },
    centroid: { latitude: 52.2295, longitude: 21.0120 },
  },
];
