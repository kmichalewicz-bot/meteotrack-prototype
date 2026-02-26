import type { GeoPoint, GeoPolygon } from '@meteotrack/shared-kernel';

export interface LpisParcel {
  readonly parcelId: string;
  readonly boundary: GeoPolygon;
  readonly areaHectares: number;
  readonly voivodeship: string;
  readonly county: string;
  readonly municipality: string;
}

export interface LpisDataProvider {
  searchByLocation(point: GeoPoint, radiusKm: number): Promise<LpisParcel[]>;
  searchByParcelId(parcelId: string): Promise<LpisParcel | null>;
  searchByCadastralUnit(unit: string): Promise<LpisParcel[]>;
  getParcelBoundary(parcelId: string): Promise<GeoPolygon | null>;
}
