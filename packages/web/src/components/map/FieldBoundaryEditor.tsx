'use client';

import { useRef, useEffect, useState, useCallback } from 'react';
import mapboxgl from 'mapbox-gl';
import MapboxDraw from '@mapbox/mapbox-gl-draw';
import * as turf from '@turf/turf';
import 'mapbox-gl/dist/mapbox-gl.css';
import '@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css';

// ---------------------------------------------------------------------------
// Draw styles (ported from legacy drawStyles.ts)
// ---------------------------------------------------------------------------

const drawStyles = [
  // ACTIVE — polygon fill
  {
    id: 'gl-draw-polygon-fill',
    type: 'fill',
    filter: ['all', ['==', '$type', 'Polygon'], ['!=', 'mode', 'static']],
    paint: { 'fill-color': '#ffffff', 'fill-outline-color': '#ffffff', 'fill-opacity': 0.3 },
  },
  // ACTIVE — polygon outline stroke (dashed)
  {
    id: 'gl-draw-polygon-stroke-active',
    type: 'line',
    filter: ['all', ['==', '$type', 'Polygon'], ['!=', 'mode', 'static']],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#ffffff', 'line-dasharray': [0.2, 2], 'line-width': 3 },
  },
  // Vertex points
  {
    id: 'gl-draw-polygon-and-line-vertex-active',
    type: 'circle',
    filter: ['all', ['==', 'meta', 'vertex'], ['==', '$type', 'Point'], ['!=', 'mode', 'static']],
    paint: { 'circle-radius': 8, 'circle-color': '#ffffff' },
  },
  // Vertex point halos (touch target)
  {
    id: 'gl-draw-polygon-and-line-vertex-halo-active',
    type: 'circle',
    filter: ['all', ['==', 'meta', 'vertex'], ['==', '$type', 'Point'], ['!=', 'mode', 'static']],
    paint: { 'circle-radius': 12, 'circle-color': 'transparent' },
  },
  // Midpoints
  {
    id: 'gl-draw-polygon-midpoint',
    type: 'circle',
    filter: ['all', ['==', '$type', 'Point'], ['==', 'meta', 'midpoint']],
    paint: { 'circle-radius': 6, 'circle-color': '#ffffff' },
  },
  // STATIC — polygon fill
  {
    id: 'gl-draw-polygon-fill-static',
    type: 'fill',
    filter: ['all', ['==', '$type', 'Polygon'], ['==', 'mode', 'static']],
    paint: { 'fill-color': '#ffffff', 'fill-outline-color': '#ffffff', 'fill-opacity': 0.3 },
  },
  // STATIC — polygon outline stroke (solid)
  {
    id: 'gl-draw-polygon-stroke-static',
    type: 'line',
    filter: ['all', ['==', '$type', 'Polygon'], ['==', 'mode', 'static']],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#ffffff', 'line-width': 3 },
  },
  // Line stroke (for active drawing edge)
  {
    id: 'gl-draw-line-active',
    type: 'line',
    filter: ['all', ['==', '$type', 'LineString'], ['!=', 'mode', 'static']],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#ffffff', 'line-dasharray': [0.2, 2], 'line-width': 3 },
  },
];

// ---------------------------------------------------------------------------
// CustomDirectSelectMode — disables polygon dragging, allows vertex dragging
// ---------------------------------------------------------------------------

const DirectSelectMode = MapboxDraw.modes.direct_select;
const CustomDirectSelectMode = {
  ...DirectSelectMode,
  dragFeature() {
    // noop — disable dragging the whole polygon; vertex drag still works
  },
};

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface FieldBoundaryEditorProps {
  accessToken: string;
  value: GeoJSON.Polygon | null;
  onChange: (polygon: GeoJSON.Polygon | null) => void;
  center?: [number, number];
  className?: string;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

const SATELLITE_STYLE = 'mapbox://styles/mapbox/satellite-streets-v12';
const POLAND_CENTER: [number, number] = [19.4803, 52.0693];

export function FieldBoundaryEditor({
  accessToken,
  value,
  onChange,
  center = POLAND_CENTER,
  className = '',
}: FieldBoundaryEditorProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const drawRef = useRef<MapboxDraw | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [mapArea, setMapArea] = useState<number | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const valueRef = useRef(value);
  valueRef.current = value;

  const computeArea = useCallback((polygon: GeoJSON.Polygon | null) => {
    if (!polygon) {
      setMapArea(null);
      return;
    }
    try {
      const areaM2 = turf.area(turf.polygon(polygon.coordinates));
      setMapArea(Math.round(areaM2 / 100) / 100); // ha with 2 decimal places
    } catch {
      setMapArea(null);
    }
  }, []);

  // Validate and emit only for completed polygons (after creation/update)
  const validateAndEmit = useCallback((polygon: GeoJSON.Polygon) => {
    // Always compute area first
    computeArea(polygon);
    
    // Check for self-intersections
    try {
      const kinksResult = turf.kinks(turf.polygon(polygon.coordinates));
      if (kinksResult.features.length > 0) {
        setValidationError('Granice pola nie moga sie przecinac');
        return;
      }
    } catch {
      // turf error — skip validation
    }
    setValidationError(null);
    onChangeRef.current(polygon);
  }, [computeArea]);

  // Just compute area without validation (for real-time preview during drawing)
  const computeAreaOnly = useCallback((polygon: GeoJSON.Polygon) => {
    computeArea(polygon);
    // Clear validation error during active drawing
    setValidationError(null);
  }, [computeArea]);

  // Initialize map + draw
  useEffect(() => {
    if (!mapContainer.current) return;
    mapboxgl.accessToken = accessToken;

    const map = new mapboxgl.Map({
      container: mapContainer.current,
      style: SATELLITE_STYLE,
      center,
      zoom: 14,
      attributionControl: false,
    });
    map.addControl(new mapboxgl.NavigationControl(), 'top-right');

    const draw = new MapboxDraw({
      displayControlsDefault: false,
      controls: { polygon: true, trash: true },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      styles: drawStyles as any,
      modes: {
        ...MapboxDraw.modes,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        direct_select: CustomDirectSelectMode as any,
      },
    });

    map.on('load', () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      map.addControl(draw as any);
      drawRef.current = draw;

      // Load existing polygon
      const initialValue = valueRef.current;
      if (initialValue) {
        const feature: GeoJSON.Feature<GeoJSON.Polygon> = {
          type: 'Feature',
          geometry: initialValue,
          properties: {},
        };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const ids = draw.add(feature as any);
        const featureId = ids[0];

        // Fit bounds to existing polygon
        const bounds = new mapboxgl.LngLatBounds();
        for (const coord of initialValue.coordinates[0]) {
          bounds.extend(coord as [number, number]);
        }
        map.fitBounds(bounds, { padding: 80, maxZoom: 16 });

        // Auto direct_select to show vertices
        setTimeout(() => {
          try {
            draw.changeMode('direct_select', { featureId });
          } catch {
            // ignore
          }
        }, 300);

        // Compute initial area
        try {
          const areaM2 = turf.area(turf.polygon(initialValue.coordinates));
          setMapArea(Math.round(areaM2 / 100) / 100);
        } catch {
          // ignore
        }
      } else {
        // No polygon — enter draw mode
        draw.changeMode('draw_polygon');
      }

      // --- Event handlers ---

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      map.on('draw.create', (e: any) => {
        const polygon = e.features?.[0]?.geometry as GeoJSON.Polygon | undefined;
        if (polygon) {
          validateAndEmit(polygon);
          // Auto switch to direct_select
          const fId = e.features[0].id;
          setTimeout(() => {
            try { draw.changeMode('direct_select', { featureId: fId }); } catch { /* */ }
          }, 50);
        }
      });

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      map.on('draw.update', (e: any) => {
        const polygon = e.features?.[0]?.geometry as GeoJSON.Polygon | undefined;
        if (polygon) {
          validateAndEmit(polygon);
        }
      });

      map.on('draw.delete', () => {
        setValidationError(null);
        setMapArea(null);
        onChangeRef.current(null);
        // Re-enter draw mode
        setTimeout(() => {
          try { draw.changeMode('draw_polygon'); } catch { /* */ }
        }, 50);
      });

      // Block second polygon — redirect to direct_select on existing one
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      map.on('draw.modechange', (e: any) => {
        const mode = e.mode;
        const features = draw.getAll().features;
        if (mode === 'draw_polygon' && features.length > 0 && features[0].geometry.type === 'Polygon') {
          const coords = (features[0].geometry as GeoJSON.Polygon).coordinates;
          if (coords[0]?.[0] !== null) {
            try {
              draw.changeMode('direct_select', { featureId: features[0].id as string });
            } catch { /* */ }
          }
        }
        if (mode === 'simple_select' && features.length > 0 && features[0].id) {
          try {
            draw.changeMode('direct_select', { featureId: features[0].id as string });
          } catch { /* */ }
        }
      });

      // Catch vertex movements not captured by draw.update (legacy saveState pattern)
      const saveState = () => {
        setTimeout(() => {
          if (!draw) return;
          const currentMode = draw.getMode();
          const features = draw.getAll().features;
          if (features.length > 0 && features[0].geometry.type === 'Polygon') {
            const polygon = features[0].geometry as GeoJSON.Polygon;
            // Only validate in direct_select mode (editing completed polygon)
            // In draw_polygon mode, just show area preview without validation
            if (currentMode === 'direct_select' && polygon.coordinates[0]?.length >= 4) {
              validateAndEmit(polygon);
            } else if (polygon.coordinates[0]?.length >= 3) {
              // During drawing - just compute area preview without validation
              computeAreaOnly(polygon);
            }
          }
        }, 0);
      };
      map.on('mouseup', saveState);
      map.on('touchend', saveState);

      // Real-time area preview during drawing
      map.on('draw.render', () => {
        const features = draw.getAll().features;
        if (features.length > 0 && features[0].geometry.type === 'Polygon') {
          const polygon = features[0].geometry as GeoJSON.Polygon;
          const coords = polygon.coordinates[0];
          // Need at least 3 points for area calculation (turf needs closed ring, so 4 with closing point)
          if (coords && coords.length >= 3) {
            try {
              // For incomplete polygon, create temporary closed version for area calc
              const tempCoords = [...coords];
              if (tempCoords.length >= 3 && tempCoords[tempCoords.length - 1] !== tempCoords[0]) {
                tempCoords.push(tempCoords[0]); // close the ring temporarily
              }
              if (tempCoords.length >= 4) {
                const tempPolygon = turf.polygon([tempCoords]);
                const areaM2 = turf.area(tempPolygon);
                setMapArea(Math.round(areaM2 / 100) / 100);
              }
            } catch {
              // ignore errors during drawing
            }
          }
        }
      });
    });

    mapRef.current = map;

    return () => {
      drawRef.current = null;
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  // Handle external value updates (e.g., from GML import)
  useEffect(() => {
    if (!drawRef.current || !mapRef.current) return;

    const draw = drawRef.current;
    const map = mapRef.current;

    // Clear existing features
    draw.deleteAll();

    if (value) {
      // Add new polygon
      const feature: GeoJSON.Feature<GeoJSON.Polygon> = {
        type: 'Feature',
        geometry: value,
        properties: {},
      };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const ids = draw.add(feature as any);
      const featureId = ids[0];

      // Fit bounds to polygon
      const bounds = new mapboxgl.LngLatBounds();
      for (const coord of value.coordinates[0]) {
        bounds.extend(coord as [number, number]);
      }
      map.fitBounds(bounds, { padding: 80, maxZoom: 16 });

      // Switch to direct_select mode
      setTimeout(() => {
        try {
          draw.changeMode('direct_select', { featureId });
        } catch {
          // ignore
        }
      }, 300);

      // Compute area
      computeArea(value);
    } else {
      // No value - enter draw mode
      draw.changeMode('draw_polygon');
      setMapArea(null);
      setValidationError(null);
    }
  }, [value, computeArea]);

  const handleReset = useCallback(() => {
    if (drawRef.current) {
      drawRef.current.deleteAll();
      drawRef.current.changeMode('draw_polygon');
    }
    setValidationError(null);
    setMapArea(null);
    onChange(null);
  }, [onChange]);

  return (
    <div className={className}>
      <div
        ref={mapContainer}
        className="w-full rounded-lg"
        style={{ height: 400 }}
      />

      {/* Info bar below map */}
      <div className="flex items-center justify-between mt-3 px-1">
        <div className="flex items-center gap-4">
          {mapArea !== null && (
            <p className="text-sm font-body text-soil-600">
              Pow. z mapy:{' '}
              <span className="font-semibold text-soil-900 font-mono">{mapArea.toFixed(2)} ha</span>
            </p>
          )}
          {validationError && (
            <p className="text-sm font-body text-red-600">{validationError}</p>
          )}
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="text-sm font-body text-soil-500 hover:text-soil-700 transition-colors"
        >
          Resetuj granice
        </button>
      </div>
    </div>
  );
}
