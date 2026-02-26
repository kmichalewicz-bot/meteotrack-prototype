import * as turf from '@turf/turf';

/**
 * Split a polygon by a line string into two or more polygons.
 * Uses turf.lineSplit + turf.polygonize approach.
 */
export function splitPolygonByLine(
  polygon: GeoJSON.Polygon,
  line: GeoJSON.LineString,
): GeoJSON.Polygon[] {
  try {
    const poly = turf.polygon(polygon.coordinates);
    const lineFeature = turf.lineString(line.coordinates);

    // Get the polygon boundary as a LineString
    const polyBoundary = turf.polygonToLine(poly);

    // Split the boundary by the cutting line
    // First, we need to combine the boundary and the cutting line
    const boundaryLine = polyBoundary.type === 'Feature'
      ? polyBoundary
      : (polyBoundary as GeoJSON.FeatureCollection<GeoJSON.LineString>).features[0];

    // Combine the boundary line with the splitting line
    const combined = turf.featureCollection([
      boundaryLine,
      lineFeature,
    ]);

    // Use polygonize to create polygons from the combined lines
    const polygonized = turf.polygonize(combined as unknown as GeoJSON.FeatureCollection<GeoJSON.LineString>);

    if (!polygonized || polygonized.features.length < 2) {
      // Fallback: line didn't properly split the polygon
      return [polygon];
    }

    // Filter out polygons that are within the original polygon
    const result: GeoJSON.Polygon[] = [];
    for (const feature of polygonized.features) {
      const centroid = turf.centroid(feature);
      if (turf.booleanPointInPolygon(centroid, poly)) {
        result.push(feature.geometry);
      }
    }

    return result.length >= 2 ? result : [polygon];
  } catch {
    // If splitting fails, return original polygon
    return [polygon];
  }
}

/**
 * Calculate area of a polygon in hectares.
 */
export function calculateAreaHa(polygon: GeoJSON.Polygon): number {
  try {
    const areaM2 = turf.area(turf.polygon(polygon.coordinates));
    return Math.round(areaM2 / 100) / 100; // ha with 2 decimal places
  } catch {
    return 0;
  }
}

/**
 * Compute centroid of a polygon.
 */
export function computeCentroid(polygon: GeoJSON.Polygon): { latitude: number; longitude: number } {
  try {
    const center = turf.centroid(turf.polygon(polygon.coordinates));
    const [lng, lat] = center.geometry.coordinates;
    return { latitude: lat, longitude: lng };
  } catch {
    return { latitude: 0, longitude: 0 };
  }
}

/**
 * Split a polygon into N parts using vertical lines, distributing area
 * according to the given fractions (e.g. [0.5, 0.5] for equal halves).
 */
export function splitPolygonVertically(
  polygon: GeoJSON.Polygon,
  fractions: number[],
): { polygons: GeoJSON.Polygon[]; areas: number[] } {
  try {
    const poly = turf.polygon(polygon.coordinates);
    const bbox = turf.bbox(poly);
    const [minX, minY, maxX, maxY] = bbox;
    const width = maxX - minX;
    const margin = (maxY - minY) * 0.15;

    // Calculate cumulative x-positions for vertical split lines
    const splitXs: number[] = [];
    let cum = 0;
    for (let i = 0; i < fractions.length - 1; i++) {
      cum += fractions[i];
      splitXs.push(minX + cum * width);
    }

    // Iteratively split: take left piece each time, continue with remainder
    let remaining = polygon;
    const resultPolygons: GeoJSON.Polygon[] = [];

    for (const x of splitXs) {
      const splitLine: GeoJSON.LineString = {
        type: 'LineString',
        coordinates: [[x, minY - margin], [x, maxY + margin]],
      };
      const parts = splitPolygonByLine(remaining, splitLine);
      if (parts.length >= 2) {
        // Sort by centroid x to pick left-most
        const sorted = [...parts].sort((a, b) => {
          const ca = computeCentroid(a);
          const cb = computeCentroid(b);
          return ca.longitude - cb.longitude;
        });
        resultPolygons.push(sorted[0]);
        remaining = sorted[sorted.length - 1];
      }
    }
    resultPolygons.push(remaining);

    const areas = resultPolygons.map(calculateAreaHa);
    return { polygons: resultPolygons, areas };
  } catch {
    // Fallback: return original polygon as single partition
    return { polygons: [polygon], areas: [calculateAreaHa(polygon)] };
  }
}

/**
 * Check if a line properly crosses a polygon (enters and exits).
 */
export function lineIntersectsPolygon(
  polygon: GeoJSON.Polygon,
  line: GeoJSON.LineString,
): boolean {
  try {
    const poly = turf.polygon(polygon.coordinates);
    const lineFeature = turf.lineString(line.coordinates);
    const boundary = turf.polygonToLine(poly);

    const boundaryLine = boundary.type === 'Feature'
      ? boundary
      : (boundary as GeoJSON.FeatureCollection<GeoJSON.LineString>).features[0];

    const intersections = turf.lineIntersect(lineFeature, boundaryLine);
    // Need at least 2 intersection points to split
    return intersections.features.length >= 2;
  } catch {
    return false;
  }
}
