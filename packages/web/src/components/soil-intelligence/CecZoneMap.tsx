'use client';

import { useRef, useEffect, useState, useMemo } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { CEC_CLASS_CONFIG } from '@/lib/mock-data/soil-intelligence';
import type { SoilAnalysisData, SoilSamplePoint, CecZoneData } from '@/lib/mock-data/types';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface CecZoneMapProps {
  analysis: SoilAnalysisData;
  /** Height in pixels (default 380) */
  height?: number;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const MAP_STYLE = 'mapbox://styles/mapbox/satellite-streets-v12';
const POINT_SOURCE = 'cec-points-src';
const POINT_LAYER = 'cec-points';
const POINT_LABEL_LAYER = 'cec-point-labels';
const ZONE_SOURCE = 'cec-zones-src';
const ZONE_FILL_LAYER = 'cec-zone-fill';
const ZONE_LINE_LAYER = 'cec-zone-line';

/** Map CEC class -> fill color */
const ZONE_FILL_COLORS: Record<string, string> = {
  very_low: '#DC2626',
  low: '#EA580C',
  medium: '#D97706',
  high: '#3D7A3D',
  very_high: '#1D4ED8',
};

// ---------------------------------------------------------------------------
// Helpers – build GeoJSON from sample points + zones
// ---------------------------------------------------------------------------

function pointsToGeoJSON(points: SoilSamplePoint[]): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: points.map((sp) => ({
      type: 'Feature' as const,
      properties: {
        id: sp.id,
        num: sp.sample_number,
        cec: sp.cec_me_per_100g,
        ca: sp.cation_saturation.calcium_pct,
        mg: sp.cation_saturation.magnesium_pct,
        k: sp.cation_saturation.potassium_pct,
        ph: sp.ph_kcl,
      },
      geometry: {
        type: 'Point' as const,
        coordinates: [sp.location.lng, sp.location.lat],
      },
    })),
  };
}

/** Build simple convex-hull polygons from zone sample points */
function zonesToGeoJSON(
  zones: CecZoneData[],
  points: SoilSamplePoint[],
): GeoJSON.FeatureCollection {
  const pointMap = new Map(points.map((p) => [p.id, p]));

  return {
    type: 'FeatureCollection',
    features: zones
      .map((zone) => {
        // If the zone already has a boundary polygon, use it
        if (zone.boundary) {
          return {
            type: 'Feature' as const,
            properties: {
              id: zone.id,
              name: zone.zone_name,
              cecClass: zone.cec_class,
              avgCec: zone.avg_cec,
              color: ZONE_FILL_COLORS[zone.cec_class] ?? '#6B7280',
            },
            geometry: zone.boundary,
          };
        }

        // Otherwise build a quick hull from the zone's sample points
        const zonePoints = zone.sample_point_ids
          .map((spId) => pointMap.get(spId))
          .filter(Boolean) as SoilSamplePoint[];

        if (zonePoints.length < 3) {
          // Not enough for a polygon – create a buffered circle around centroid
          if (zonePoints.length === 0) return null;
          const center = zonePoints.length === 1
            ? zonePoints[0]
            : {
                location: {
                  lat: zonePoints.reduce((s, p) => s + p.location.lat, 0) / zonePoints.length,
                  lng: zonePoints.reduce((s, p) => s + p.location.lng, 0) / zonePoints.length,
                },
              };
          // Create a small circle polygon (~150m radius)
          const R = 0.0015; // ~150m in degrees
          const coords: number[][] = [];
          for (let i = 0; i <= 36; i++) {
            const angle = (i / 36) * Math.PI * 2;
            coords.push([
              center.location.lng + R * Math.cos(angle),
              center.location.lat + R * Math.sin(angle) * 0.7,
            ]);
          }
          return {
            type: 'Feature' as const,
            properties: {
              id: zone.id,
              name: zone.zone_name,
              cecClass: zone.cec_class,
              avgCec: zone.avg_cec,
              color: ZONE_FILL_COLORS[zone.cec_class] ?? '#6B7280',
            },
            geometry: { type: 'Polygon' as const, coordinates: [coords] },
          };
        }

        // Simple convex hull (Graham scan lite)
        const pts = zonePoints.map((p) => [p.location.lng, p.location.lat]);
        const hull = convexHull(pts);

        // Buffer the hull slightly so points aren't on the edge
        const buffered = bufferPolygon(hull, 0.0008);

        return {
          type: 'Feature' as const,
          properties: {
            id: zone.id,
            name: zone.zone_name,
            cecClass: zone.cec_class,
            avgCec: zone.avg_cec,
            color: ZONE_FILL_COLORS[zone.cec_class] ?? '#6B7280',
          },
          geometry: { type: 'Polygon' as const, coordinates: [buffered] },
        };
      })
      .filter(Boolean) as GeoJSON.Feature[],
  };
}

/** Minimal convex hull via gift-wrapping */
function convexHull(points: number[][]): number[][] {
  if (points.length < 3) return [...points, points[0]];

  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (O: number[], A: number[], B: number[]) =>
    (A[0] - O[0]) * (B[1] - O[1]) - (A[1] - O[1]) * (B[0] - O[0]);

  const lower: number[][] = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0)
      lower.pop();
    lower.push(p);
  }

  const upper: number[][] = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0)
      upper.pop();
    upper.push(p);
  }

  upper.pop();
  lower.pop();
  const hull = lower.concat(upper);
  hull.push(hull[0]); // close ring
  return hull;
}

/** Expand polygon outward from centroid by ~buffer degrees */
function bufferPolygon(ring: number[][], buffer: number): number[][] {
  const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length;
  const cy = ring.reduce((s, p) => s + p[1], 0) / ring.length;
  return ring.map((p) => {
    const dx = p[0] - cx;
    const dy = p[1] - cy;
    const dist = Math.sqrt(dx * dx + dy * dy) || 0.0001;
    const scale = (dist + buffer) / dist;
    return [cx + dx * scale, cy + dy * scale];
  });
}

// ---------------------------------------------------------------------------
// Legend component
// ---------------------------------------------------------------------------

function CecLegend({ zones }: { zones: CecZoneData[] }) {
  const classes = [...new Set(zones.map((z) => z.cec_class))];
  return (
    <div className="absolute bottom-3 left-3 bg-white/90 backdrop-blur-sm rounded-lg p-2.5 shadow-md z-10">
      <p className="font-body text-[10px] text-soil-500 uppercase tracking-wider mb-1.5">Strefy CEC</p>
      {classes.map((cls) => {
        const conf = CEC_CLASS_CONFIG[cls];
        return (
          <div key={cls} className="flex items-center gap-1.5 mb-1 last:mb-0">
            <span
              className="inline-block w-3 h-3 rounded-sm border border-white/50"
              style={{ backgroundColor: ZONE_FILL_COLORS[cls] ?? '#6B7280', opacity: 0.6 }}
            />
            <span className="font-body text-[11px] text-soil-700">{conf?.label ?? cls}</span>
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function CecZoneMap({ analysis, height = 380 }: CecZoneMapProps) {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  const points = analysis.sample_points;
  const zones = analysis.cec_zones;

  const pointsGeoJSON = useMemo(() => pointsToGeoJSON(points), [points]);
  const zonesGeoJSON = useMemo(() => zonesToGeoJSON(zones, points), [zones, points]);

  // Center on points
  const center = useMemo<[number, number]>(() => {
    if (points.length === 0) return [17.9260, 50.6640];
    const lngAvg = points.reduce((s, p) => s + p.location.lng, 0) / points.length;
    const latAvg = points.reduce((s, p) => s + p.location.lat, 0) / points.length;
    return [lngAvg, latAvg];
  }, [points]);

  // No token -> fallback
  if (!token) {
    return (
      <div
        className="flex items-center justify-center bg-soil-50 rounded-lg border border-soil-200 text-soil-500 font-body text-sm"
        style={{ height }}
      >
        Mapa wymaga tokena Mapbox (NEXT_PUBLIC_MAPBOX_TOKEN)
      </div>
    );
  }

  // No points -> message
  if (points.length === 0) {
    return (
      <div
        className="flex items-center justify-center bg-soil-50 rounded-lg border border-soil-200 text-soil-500 font-body text-sm"
        style={{ height }}
      >
        Brak punktow pomiarowych do wyswietlenia
      </div>
    );
  }

  // Init map
  // eslint-disable-next-line react-hooks/rules-of-hooks
  useEffect(() => {
    if (!mapContainer.current || !token) return;

    mapboxgl.accessToken = token;

    const m = new mapboxgl.Map({
      container: mapContainer.current,
      style: MAP_STYLE,
      center,
      zoom: 14,
      attributionControl: false,
    });

    m.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right');

    m.on('load', () => setMapLoaded(true));

    mapRef.current = m;
    return () => {
      m.remove();
      mapRef.current = null;
      setMapLoaded(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Add layers
  // eslint-disable-next-line react-hooks/rules-of-hooks
  useEffect(() => {
    const m = mapRef.current;
    if (!m || !mapLoaded) return;

    // -- Zone polygons --
    if (!m.getSource(ZONE_SOURCE)) {
      m.addSource(ZONE_SOURCE, { type: 'geojson', data: zonesGeoJSON });
      m.addLayer({
        id: ZONE_FILL_LAYER,
        type: 'fill',
        source: ZONE_SOURCE,
        paint: {
          'fill-color': ['get', 'color'],
          'fill-opacity': 0.35,
        },
      });
      m.addLayer({
        id: ZONE_LINE_LAYER,
        type: 'line',
        source: ZONE_SOURCE,
        paint: {
          'line-color': ['get', 'color'],
          'line-width': 2,
          'line-opacity': 0.8,
        },
      });
    } else {
      (m.getSource(ZONE_SOURCE) as mapboxgl.GeoJSONSource).setData(zonesGeoJSON);
    }

    // -- Sample points --
    if (!m.getSource(POINT_SOURCE)) {
      m.addSource(POINT_SOURCE, { type: 'geojson', data: pointsGeoJSON });
      m.addLayer({
        id: POINT_LAYER,
        type: 'circle',
        source: POINT_SOURCE,
        paint: {
          'circle-radius': [
            'interpolate', ['linear'], ['get', 'cec'],
            5, 6,
            15, 10,
            25, 14,
          ],
          'circle-color': '#ffffff',
          'circle-stroke-color': '#1a1a1a',
          'circle-stroke-width': 2,
          'circle-opacity': 0.9,
        },
      });
      m.addLayer({
        id: POINT_LABEL_LAYER,
        type: 'symbol',
        source: POINT_SOURCE,
        layout: {
          'text-field': ['to-string', ['get', 'num']],
          'text-size': 11,
          'text-font': ['DIN Pro Medium', 'Arial Unicode MS Regular'],
          'text-allow-overlap': true,
        },
        paint: {
          'text-color': '#1a1a1a',
        },
      });

      // Popup on click
      m.on('click', POINT_LAYER, (e) => {
        const feat = e.features?.[0];
        if (!feat || !feat.properties) return;
        const p = feat.properties;
        const coords = (feat.geometry as GeoJSON.Point).coordinates.slice() as [number, number];
        new mapboxgl.Popup({ offset: 12, closeButton: false })
          .setLngLat(coords)
          .setHTML(
            `<div style="font-family:system-ui;font-size:12px;line-height:1.5;min-width:120px">
              <strong>Probka #${p.num}</strong><br/>
              CEC: <b>${p.cec}</b> mE/100g<br/>
              Ca: ${p.ca}% · Mg: ${p.mg}%<br/>
              K: ${p.k}% · pH: ${p.ph}
            </div>`,
          )
          .addTo(m);
      });

      // Hover cursor
      m.on('mouseenter', POINT_LAYER, () => { m.getCanvas().style.cursor = 'pointer'; });
      m.on('mouseleave', POINT_LAYER, () => { m.getCanvas().style.cursor = ''; });
    } else {
      (m.getSource(POINT_SOURCE) as mapboxgl.GeoJSONSource).setData(pointsGeoJSON);
    }

    // Fit bounds
    const bounds = new mapboxgl.LngLatBounds();
    for (const sp of points) {
      bounds.extend([sp.location.lng, sp.location.lat]);
    }
    m.fitBounds(bounds, { padding: 60, maxZoom: 16 });
  }, [mapLoaded, pointsGeoJSON, zonesGeoJSON, points]);

  return (
    <div className="relative rounded-lg overflow-hidden" style={{ height }}>
      <div ref={mapContainer} className="w-full h-full" />
      {zones.length > 0 && <CecLegend zones={zones} />}
    </div>
  );
}
