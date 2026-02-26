/**
 * EPSG:2180 (PUWG-1992) ↔ WGS84 (EPSG:4326) coordinate converter.
 *
 * All ARiMR GML files use the Polish EPSG:2180 coordinate system.
 * Mapbox / GeoJSON require WGS84. This module wraps proj4 with the
 * PUWG-1992 projection definition.
 */

import proj4 from 'proj4';
import type { GeoPolygon, GeoPoint } from '@meteotrack/shared-kernel';
import { CoordinateConversionError } from '../../domain/errors';

// EPSG:2180 – PUWG-1992 (Poland)
const EPSG_2180_DEF =
  '+proj=tmerc +lat_0=0 +lon_0=19 +k=0.9993 +x_0=500000 +y_0=-5300000 ' +
  '+ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs +type=crs';

proj4.defs('EPSG:2180', EPSG_2180_DEF);

/**
 * Convert a single point from EPSG:2180 (Easting, Northing) to WGS84 (lng, lat).
 */
export function toWgs84(easting: number, northing: number): [number, number] {
  try {
    const [lng, lat] = proj4('EPSG:2180', 'EPSG:4326', [easting, northing]);
    return [lng, lat];
  } catch (err) {
    throw new CoordinateConversionError(
      'EPSG:2180',
      'EPSG:4326',
      `Failed to convert (${easting}, ${northing}): ${(err as Error).message}`,
    );
  }
}

/**
 * Convert a single point from WGS84 to EPSG:2180.
 */
export function toEpsg2180(lng: number, lat: number): [number, number] {
  try {
    const [easting, northing] = proj4('EPSG:4326', 'EPSG:2180', [lng, lat]);
    return [easting, northing];
  } catch (err) {
    throw new CoordinateConversionError(
      'EPSG:4326',
      'EPSG:2180',
      `Failed to convert (${lng}, ${lat}): ${(err as Error).message}`,
    );
  }
}

/**
 * Convert a list of EPSG:2180 coordinate pairs into a WGS84 GeoJSON Polygon.
 *
 * Input: array of [easting, northing] in EPSG:2180.
 * Output: GeoJSON Polygon with [lng, lat] rings in WGS84.
 *
 * Automatically closes the ring if needed.
 */
export function coordsToWgs84Polygon(
  epsg2180Coords: ReadonlyArray<[number, number]>,
): GeoPolygon {
  if (epsg2180Coords.length < 3) {
    throw new CoordinateConversionError(
      'EPSG:2180',
      'EPSG:4326',
      `Ring must have at least 3 points, got ${epsg2180Coords.length}`,
    );
  }

  const ring: Array<[number, number]> = epsg2180Coords.map(([e, n]) =>
    toWgs84(e, n),
  );

  // Ensure ring is closed (first == last)
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    ring.push([first[0], first[1]]);
  }

  return {
    type: 'Polygon',
    coordinates: [ring],
  } as unknown as GeoPolygon;
}

/**
 * Calculate a simple centroid from a WGS84 polygon (average of ring coords).
 */
export function centroidFromPolygon(polygon: GeoPolygon): GeoPoint {
  const ring = polygon.coordinates[0] as unknown as Array<[number, number]>;
  // Exclude the closing point (last == first)
  const points = ring.slice(0, ring.length - 1);
  const sumLng = points.reduce((s, p) => s + p[0], 0);
  const sumLat = points.reduce((s, p) => s + p[1], 0);
  return {
    latitude: sumLat / points.length,
    longitude: sumLng / points.length,
  };
}

/**
 * Calculate polygon area in hectares using the Shoelace formula on EPSG:2180
 * coordinates (meters), which gives m² directly.
 */
export function areaHectaresFromEpsg2180(
  epsg2180Coords: ReadonlyArray<[number, number]>,
): number {
  let area = 0;
  const n = epsg2180Coords.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area +=
      epsg2180Coords[i][0] * epsg2180Coords[j][1] -
      epsg2180Coords[j][0] * epsg2180Coords[i][1];
  }
  const sqMeters = Math.abs(area) / 2;
  return sqMeters / 10_000; // m² → ha
}

// ---------------------------------------------------------------------------
// WGS84 helpers (for generic GML files already in EPSG:4326)
// ---------------------------------------------------------------------------

/**
 * Build a GeoJSON Polygon from WGS84 [lng, lat] pairs.
 * Automatically closes the ring if needed.
 */
export function wgs84CoordsToPolygon(
  coords: ReadonlyArray<[number, number]>,
): GeoPolygon {
  if (coords.length < 3) {
    throw new CoordinateConversionError(
      'WGS84',
      'GeoJSON',
      `Ring must have at least 3 points, got ${coords.length}`,
    );
  }

  const ring: Array<[number, number]> = coords.map(([lng, lat]) => [lng, lat]);

  // Ensure ring is closed
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) {
    ring.push([first[0], first[1]]);
  }

  return {
    type: 'Polygon',
    coordinates: [ring],
  } as unknown as GeoPolygon;
}

/**
 * Approximate polygon area in hectares from WGS84 coordinates.
 * Uses spherical excess formula (good enough for field-sized polygons).
 */
export function areaHectaresFromWgs84(
  coords: ReadonlyArray<[number, number]>,
): number {
  const DEG_TO_RAD = Math.PI / 180;
  const EARTH_RADIUS = 6371000; // meters

  // Shoelace on projected coordinates (equirectangular approximation)
  const midLat = coords.reduce((s, c) => s + c[1], 0) / coords.length;
  const cosLat = Math.cos(midLat * DEG_TO_RAD);

  let area = 0;
  const n = coords.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    // Project to meters: x = lng * cos(midLat) * R * deg2rad, y = lat * R * deg2rad
    const x1 = coords[i][0] * cosLat * EARTH_RADIUS * DEG_TO_RAD;
    const y1 = coords[i][1] * EARTH_RADIUS * DEG_TO_RAD;
    const x2 = coords[j][0] * cosLat * EARTH_RADIUS * DEG_TO_RAD;
    const y2 = coords[j][1] * EARTH_RADIUS * DEG_TO_RAD;
    area += x1 * y2 - x2 * y1;
  }
  const sqMeters = Math.abs(area) / 2;
  return sqMeters / 10_000; // m² → ha
}
