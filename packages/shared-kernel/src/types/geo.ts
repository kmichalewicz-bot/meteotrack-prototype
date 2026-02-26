export interface GeoPoint {
  readonly latitude: number;
  readonly longitude: number;
}

export interface BoundingBox {
  readonly northEast: GeoPoint;
  readonly southWest: GeoPoint;
}

export interface GeoPolygon {
  readonly type: 'Polygon';
  readonly coordinates: ReadonlyArray<ReadonlyArray<[number, number]>>;
}

export interface GeoMultiPolygon {
  readonly type: 'MultiPolygon';
  readonly coordinates: ReadonlyArray<ReadonlyArray<ReadonlyArray<[number, number]>>>;
}
