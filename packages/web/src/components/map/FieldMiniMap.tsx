'use client';

import { useRef, useEffect } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import type { GeoPolygon } from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface FieldMiniMapProps {
  /** Mapbox public token */
  accessToken: string;
  /** Polygon boundary for the field */
  boundary: GeoPolygon;
  /** Fill color for the polygon */
  color: string;
  /** Center point [lng, lat] */
  center: [number, number];
  /** CSS class */
  className?: string;
}

// ---------------------------------------------------------------------------
// Component — lightweight, non-interactive satellite thumbnail
// ---------------------------------------------------------------------------

export function FieldMiniMap({
  accessToken,
  boundary,
  color,
  center,
  className = '',
}: FieldMiniMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current || !accessToken) return;

    mapboxgl.accessToken = accessToken;

    const m = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/satellite-v9',
      center,
      zoom: 14,
      interactive: false,
      attributionControl: false,
      fadeDuration: 0,
    });

    m.on('load', () => {
      m.addSource('field', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: boundary as unknown as GeoJSON.Polygon,
        },
      });

      m.addLayer({
        id: 'field-fill',
        type: 'fill',
        source: 'field',
        paint: {
          'fill-color': color,
          'fill-opacity': 0.35,
        },
      });

      m.addLayer({
        id: 'field-outline',
        type: 'line',
        source: 'field',
        paint: {
          'line-color': color,
          'line-width': 2,
          'line-opacity': 0.9,
        },
      });

      // Fit to polygon bounds
      const bounds = new mapboxgl.LngLatBounds();
      for (const ring of boundary.coordinates) {
        for (const coord of ring) {
          bounds.extend(coord as [number, number]);
        }
      }
      m.fitBounds(bounds, { padding: 12, maxZoom: 16, duration: 0 });
    });

    mapRef.current = m;

    return () => {
      m.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  return (
    <div
      ref={containerRef}
      className={`w-full h-full overflow-hidden field-minimap ${className}`}
    />
  );
}
