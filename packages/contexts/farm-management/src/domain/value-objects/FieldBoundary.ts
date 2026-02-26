import { ValueObject, ok, err } from '@meteotrack/shared-kernel';
import type { Result, GeoPolygon, GeoPoint } from '@meteotrack/shared-kernel';

interface FieldBoundaryProps {
  readonly polygon: GeoPolygon;
  readonly areaHectares: number;
  readonly centroid: GeoPoint;
}

export class FieldBoundary extends ValueObject<FieldBoundaryProps> {
  private constructor(props: FieldBoundaryProps) {
    super(props);
  }

  static create(
    polygon: GeoPolygon,
    areaHectares: number,
    centroid: GeoPoint,
  ): Result<FieldBoundary, string> {
    if (polygon.type !== 'Polygon') {
      return err('Boundary must be a Polygon');
    }

    if (!polygon.coordinates.length) {
      return err('Polygon must have at least one ring');
    }

    const ring = polygon.coordinates[0];
    if (!ring || ring.length < 4) {
      return err('Polygon ring must have at least 4 coordinates');
    }

    if (areaHectares <= 0) {
      return err('Area must be positive');
    }

    return ok(new FieldBoundary({ polygon, areaHectares, centroid }));
  }

  get polygon(): GeoPolygon {
    return this.props.polygon;
  }

  get areaHectares(): number {
    return this.props.areaHectares;
  }

  get centroid(): GeoPoint {
    return this.props.centroid;
  }
}
