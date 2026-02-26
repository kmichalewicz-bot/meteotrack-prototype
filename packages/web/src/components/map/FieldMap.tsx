'use client';

import { useRef, useEffect, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import type { GeoPolygon } from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface FieldFeature {
  id: string;
  name: string;
  cropName?: string | null;
  displayColor: string;
  areaHectares: number;
  boundary: GeoPolygon | null;
  centroid?: { latitude: number; longitude: number } | null;
}

export interface FieldMapProps {
  /** Mapbox public token (from env NEXT_PUBLIC_MAPBOX_TOKEN) */
  accessToken: string;
  /** Fields to render on the map */
  fields: FieldFeature[];
  /** Initial center [lng, lat]. Defaults to Poland center. */
  center?: [number, number];
  /** Initial zoom level */
  zoom?: number;
  /** Called when a field polygon is clicked */
  onFieldClick?: (fieldId: string) => void;
  /** Map style URL */
  mapStyle?: string;
  /** Additional CSS class */
  className?: string;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const POLAND_CENTER: [number, number] = [19.4803, 52.0693];
const DEFAULT_ZOOM = 7;
const SATELLITE_STYLE = 'mapbox://styles/mapbox/satellite-streets-v12';
const FIELD_SOURCE = 'fields-source';
const FIELD_FILL_LAYER = 'fields-fill';
const FIELD_LINE_LAYER = 'fields-line';
const FIELD_LABEL_LAYER = 'fields-label';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function fieldsToGeoJSON(
  fields: FieldFeature[],
): GeoJSON.FeatureCollection<GeoJSON.Polygon> {
  return {
    type: 'FeatureCollection',
    features: fields
      .filter((f) => f.boundary !== null)
      .map((f) => ({
        type: 'Feature' as const,
        id: f.id,
        properties: {
          id: f.id,
          name: f.name,
          cropName: f.cropName ?? '',
          displayColor: f.displayColor,
          areaHectares: f.areaHectares,
        },
        geometry: f.boundary! as unknown as GeoJSON.Polygon,
      })),
  };
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function FieldMap({
  accessToken,
  fields,
  center = POLAND_CENTER,
  zoom = DEFAULT_ZOOM,
  onFieldClick,
  mapStyle = SATELLITE_STYLE,
  className = '',
}: FieldMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);

  // Initialize map
  useEffect(() => {
    if (!mapContainer.current) return;

    mapboxgl.accessToken = accessToken;

    const m = new mapboxgl.Map({
      container: mapContainer.current,
      style: mapStyle,
      center,
      zoom,
      attributionControl: false,
    });

    m.addControl(new mapboxgl.NavigationControl(), 'top-right');
    m.addControl(
      new mapboxgl.AttributionControl({ compact: true }),
      'bottom-right',
    );

    m.on('load', () => {
      setMapLoaded(true);
    });

    map.current = m;

    return () => {
      m.remove();
      map.current = null;
      setMapLoaded(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken, mapStyle]);

  // Add/update field layers when fields change
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    const m = map.current;
    const geojson = fieldsToGeoJSON(fields);

    const existingSource = m.getSource(FIELD_SOURCE) as mapboxgl.GeoJSONSource | undefined;

    if (existingSource) {
      existingSource.setData(geojson);
    } else {
      m.addSource(FIELD_SOURCE, {
        type: 'geojson',
        data: geojson,
      });

      // Fill layer - colored by field displayColor
      m.addLayer({
        id: FIELD_FILL_LAYER,
        type: 'fill',
        source: FIELD_SOURCE,
        paint: {
          'fill-color': ['get', 'displayColor'],
          'fill-opacity': 0.35,
        },
      });

      // Outline layer
      m.addLayer({
        id: FIELD_LINE_LAYER,
        type: 'line',
        source: FIELD_SOURCE,
        paint: {
          'line-color': ['get', 'displayColor'],
          'line-width': 2,
          'line-opacity': 0.9,
        },
      });

      // Label layer
      m.addLayer({
        id: FIELD_LABEL_LAYER,
        type: 'symbol',
        source: FIELD_SOURCE,
        layout: {
          'text-field': ['concat', ['get', 'name'], '\n', ['get', 'cropName']],
          'text-size': 12,
          'text-anchor': 'center',
          'text-allow-overlap': false,
        },
        paint: {
          'text-color': '#ffffff',
          'text-halo-color': '#000000',
          'text-halo-width': 1.5,
        },
      });

      // Hover cursor
      m.on('mouseenter', FIELD_FILL_LAYER, () => {
        m.getCanvas().style.cursor = 'pointer';
      });
      m.on('mouseleave', FIELD_FILL_LAYER, () => {
        m.getCanvas().style.cursor = '';
      });

      // Click handler
      m.on('click', FIELD_FILL_LAYER, (e) => {
        const feature = e.features?.[0];
        if (feature?.properties?.id && onFieldClick) {
          onFieldClick(feature.properties.id as string);
        }
      });
    }

    // Fit bounds if fields have boundaries
    if (geojson.features.length > 0) {
      const bounds = new mapboxgl.LngLatBounds();
      let hasValidBounds = false;
      for (const feature of geojson.features) {
        for (const ring of feature.geometry.coordinates) {
          for (const coord of ring) {
            bounds.extend(coord as [number, number]);
            hasValidBounds = true;
          }
        }
      }
      if (hasValidBounds) {
        m.fitBounds(bounds, { padding: 50, maxZoom: 16 });
      }
    }
  }, [fields, mapLoaded, onFieldClick]);

  // Update center when it changes (for single fields without boundaries)
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    // Only update center if fields don't have boundaries (to avoid conflict with fitBounds)
    const hasFieldsWithBoundaries = fields.some(f => f.boundary && f.boundary.coordinates.length > 0);
    if (!hasFieldsWithBoundaries) {
      const currentCenter = map.current.getCenter();
      // Only update if center actually changed (compare values, not references)
      if (Math.abs(currentCenter.lng - center[0]) > 0.00001 || Math.abs(currentCenter.lat - center[1]) > 0.00001) {
        map.current.setCenter(center);
      }
    }
  }, [center, mapLoaded, fields]);

  return (
    <div
      ref={mapContainer}
      className={`w-full h-full min-h-[400px] rounded-lg field-map ${className}`}
    />
  );
}
