import type { GeoPolygon, GeoPoint } from '@meteotrack/shared-kernel';
import type { SoilCategory } from '../../../../domain/entities/Field';
import type { BoundarySource } from '../../../../domain/events';

export interface CreateFieldRequestDto {
  farmId: string;
  name: string;
  displayColor?: string;
  boundary?: GeoPolygon | null;
  boundarySource?: BoundarySource | null;
  areaHectares?: number;
  centroid?: GeoPoint | null;
  soilCategory?: SoilCategory | null;
}

export interface CreateFieldResponseDto {
  fieldId: string;
}
