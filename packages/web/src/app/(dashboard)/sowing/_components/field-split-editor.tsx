'use client';

import { useRef, useEffect, useState, useCallback } from 'react';
import mapboxgl from 'mapbox-gl';
import MapboxDraw from '@mapbox/mapbox-gl-draw';
import 'mapbox-gl/dist/mapbox-gl.css';
import '@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css';
import { splitPolygonByLine, calculateAreaHa, lineIntersectsPolygon } from '../_lib/split-polygon';

// Draw styles for line splitting (yellow/orange for visibility)
const splitDrawStyles = [
  {
    id: 'gl-draw-line-active',
    type: 'line',
    filter: ['all', ['==', '$type', 'LineString'], ['!=', 'mode', 'static']],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#FF6B00', 'line-dasharray': [2, 1], 'line-width': 3 },
  },
  {
    id: 'gl-draw-line-static',
    type: 'line',
    filter: ['all', ['==', '$type', 'LineString'], ['==', 'mode', 'static']],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#FF6B00', 'line-width': 3 },
  },
  {
    id: 'gl-draw-vertex-active',
    type: 'circle',
    filter: ['all', ['==', 'meta', 'vertex'], ['==', '$type', 'Point']],
    paint: { 'circle-radius': 6, 'circle-color': '#FF6B00', 'circle-stroke-width': 2, 'circle-stroke-color': '#ffffff' },
  },
  {
    id: 'gl-draw-midpoint',
    type: 'circle',
    filter: ['all', ['==', '$type', 'Point'], ['==', 'meta', 'midpoint']],
    paint: { 'circle-radius': 4, 'circle-color': '#FF6B00' },
  },
];

interface SplitResult {
  polygons: GeoJSON.Polygon[];
  areas: number[];
}

interface FieldSplitEditorProps {
  accessToken: string;
  fieldBoundary: GeoJSON.Polygon;
  fieldName: string;
  onSplitComplete: (result: SplitResult) => void;
  onCancel: () => void;
}

const SATELLITE_STYLE = 'mapbox://styles/mapbox/satellite-streets-v12';

export function FieldSplitEditor({
  accessToken,
  fieldBoundary,
  fieldName,
  onSplitComplete,
  onCancel,
}: FieldSplitEditorProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const drawRef = useRef<MapboxDraw | null>(null);
  const [splitPreview, setSplitPreview] = useState<SplitResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onSplitCompleteRef = useRef(onSplitComplete);
  useEffect(() => { onSplitCompleteRef.current = onSplitComplete; }, [onSplitComplete]);

  // Initialize map
  useEffect(() => {
    if (!mapContainer.current) return;

    mapboxgl.accessToken = accessToken;

    const map = new mapboxgl.Map({
      container: mapContainer.current,
      style: SATELLITE_STYLE,
      center: [19.4803, 52.0693],
      zoom: 14,
      attributionControl: false,
    });

    map.addControl(new mapboxgl.NavigationControl(), 'top-right');

    map.on('load', () => {
      // Show the field polygon as a read-only background
      map.addSource('split-field', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: fieldBoundary,
        },
      });

      map.addLayer({
        id: 'split-field-fill',
        type: 'fill',
        source: 'split-field',
        paint: { 'fill-color': '#ffffff', 'fill-opacity': 0.2 },
      });

      map.addLayer({
        id: 'split-field-line',
        type: 'line',
        source: 'split-field',
        paint: { 'line-color': '#ffffff', 'line-width': 2, 'line-opacity': 0.8 },
      });

      // Fit to field bounds
      const bounds = new mapboxgl.LngLatBounds();
      for (const coord of fieldBoundary.coordinates[0]) {
        bounds.extend(coord as [number, number]);
      }
      map.fitBounds(bounds, { padding: 80, maxZoom: 17 });

      // Initialize draw for line mode
      const draw = new MapboxDraw({
        displayControlsDefault: false,
        controls: { line_string: true, trash: true },
        defaultMode: 'draw_line_string',
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        styles: splitDrawStyles as any,
      });

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      map.addControl(draw as any);
      drawRef.current = draw;

      // Handle line creation
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      map.on('draw.create', (e: any) => {
        const line = e.features?.[0]?.geometry as GeoJSON.LineString | undefined;
        if (!line) return;

        // Check if line properly intersects the polygon
        if (!lineIntersectsPolygon(fieldBoundary, line)) {
          setError('Linia musi przechodzic przez pole (wejsc i wyjsc z granic)');
          setSplitPreview(null);
          // Delete and restart
          draw.deleteAll();
          setTimeout(() => draw.changeMode('draw_line_string'), 100);
          return;
        }

        const polygons = splitPolygonByLine(fieldBoundary, line);
        if (polygons.length < 2) {
          setError('Nie udalo sie podzielic pola. Sprobuj narysowac linie w innym miejscu.');
          setSplitPreview(null);
          draw.deleteAll();
          setTimeout(() => draw.changeMode('draw_line_string'), 100);
          return;
        }

        setError(null);
        const areas = polygons.map(calculateAreaHa);
        setSplitPreview({ polygons, areas });

        // Show preview on map
        if (map.getSource('split-preview')) {
          (map.getSource('split-preview') as mapboxgl.GeoJSONSource).setData({
            type: 'FeatureCollection',
            features: polygons.map((p, i) => ({
              type: 'Feature' as const,
              properties: { label: String.fromCharCode(65 + i), area: areas[i] },
              geometry: p,
            })),
          });
        } else {
          map.addSource('split-preview', {
            type: 'geojson',
            data: {
              type: 'FeatureCollection',
              features: polygons.map((p, i) => ({
                type: 'Feature' as const,
                properties: { label: String.fromCharCode(65 + i), area: areas[i] },
                geometry: p,
              })),
            },
          });

          const colors = ['#6AB06A', '#D4A76A', '#E8B960', '#C7956D', '#8B9DC3', '#D4869C', '#7FB5B0', '#C9A96E'];
          map.addLayer({
            id: 'split-preview-fill',
            type: 'fill',
            source: 'split-preview',
            paint: {
              'fill-color': [
                'match', ['get', 'label'],
                ...colors.flatMap((c, i) => [String.fromCharCode(65 + i), c]),
                '#888888',
              ],
              'fill-opacity': 0.4,
            },
          });

          map.addLayer({
            id: 'split-preview-line',
            type: 'line',
            source: 'split-preview',
            paint: { 'line-color': '#ffffff', 'line-width': 2 },
          });

          map.addLayer({
            id: 'split-preview-label',
            type: 'symbol',
            source: 'split-preview',
            layout: {
              'text-field': ['concat', ['get', 'label'], '\n', ['to-string', ['get', 'area']], ' ha'],
              'text-size': 14,
              'text-anchor': 'center',
            },
            paint: {
              'text-color': '#ffffff',
              'text-halo-color': '#000000',
              'text-halo-width': 1.5,
            },
          });
        }
      });

      map.on('draw.delete', () => {
        setSplitPreview(null);
        setError(null);
        // Remove preview layers
        if (map.getLayer('split-preview-label')) map.removeLayer('split-preview-label');
        if (map.getLayer('split-preview-line')) map.removeLayer('split-preview-line');
        if (map.getLayer('split-preview-fill')) map.removeLayer('split-preview-fill');
        if (map.getSource('split-preview')) map.removeSource('split-preview');
        setTimeout(() => draw.changeMode('draw_line_string'), 100);
      });
    });

    mapRef.current = map;

    return () => {
      drawRef.current = null;
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, fieldBoundary]);

  const handleConfirm = useCallback(() => {
    if (splitPreview) {
      onSplitCompleteRef.current(splitPreview);
    }
  }, [splitPreview]);

  const handleReset = useCallback(() => {
    if (drawRef.current) {
      drawRef.current.deleteAll();
      drawRef.current.changeMode('draw_line_string');
    }
    setSplitPreview(null);
    setError(null);

    const m = mapRef.current;
    if (m) {
      if (m.getLayer('split-preview-label')) m.removeLayer('split-preview-label');
      if (m.getLayer('split-preview-line')) m.removeLayer('split-preview-line');
      if (m.getLayer('split-preview-fill')) m.removeLayer('split-preview-fill');
      if (m.getSource('split-preview')) m.removeSource('split-preview');
    }
  }, []);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-soil-900 font-body">
          Dzielenie pola: {fieldName}
        </h3>
        <p className="text-xs text-soil-500 font-body">
          Narysuj linie podzialu na mapie
        </p>
      </div>

      <div
        ref={mapContainer}
        className="w-full rounded-lg border border-soil-200"
        style={{ height: 400 }}
      />

      {error && (
        <div className="px-3 py-2 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-xs text-red-700 font-body">{error}</p>
        </div>
      )}

      {splitPreview && (
        <div className="px-3 py-2 bg-field-50 border border-field-200 rounded-lg">
          <p className="text-xs font-semibold text-field-800 font-body mb-1">Podglad podzialu:</p>
          <div className="flex gap-3">
            {splitPreview.polygons.map((_, i) => (
              <span key={i} className="text-xs text-soil-700 font-body">
                <strong>{String.fromCharCode(65 + i)}</strong>: {splitPreview.areas[i].toFixed(2)} ha
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center gap-3">
        {splitPreview && (
          <button
            type="button"
            onClick={handleConfirm}
            className="px-5 py-2 bg-field-700 hover:bg-field-800 text-white font-semibold text-sm rounded-button transition-colors font-body"
          >
            Zatwierdz podzial
          </button>
        )}
        <button
          type="button"
          onClick={handleReset}
          className="px-4 py-2 border border-soil-200 text-soil-600 hover:bg-soil-50 text-sm font-medium rounded-button transition-colors font-body"
        >
          Rysuj ponownie
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-soil-500 hover:text-soil-700 text-sm font-medium rounded-button transition-colors font-body"
        >
          Anuluj
        </button>
      </div>
    </div>
  );
}
