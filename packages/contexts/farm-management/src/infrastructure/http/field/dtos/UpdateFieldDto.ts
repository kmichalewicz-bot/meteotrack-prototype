import type { GeoPolygon, GeoPoint } from '@meteotrack/shared-kernel';
import type { SoilCategory } from '../../../../domain/entities/Field';
import type { BoundarySource } from '../../../../domain/events';

export interface UpdateFieldBoundaryRequestDto {
  fieldId: string;
  boundary: GeoPolygon;
  source: BoundarySource;
  areaHectares: number;
  centroid: GeoPoint;
  reason?: string;
}

export interface UpdateFieldDetailsRequestDto {
  fieldId: string;
  name?: string | null;
  displayColor?: string | null;
  soilCategory?: SoilCategory | null;
}

export interface UpdateFieldResponseDto {
  success: true;
}
