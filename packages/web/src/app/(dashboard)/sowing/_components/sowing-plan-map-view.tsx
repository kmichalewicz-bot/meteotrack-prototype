'use client';

import { useRef, useEffect, useState, useCallback } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import type { GeoPolygon } from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface SowingFieldFeature {
  id: string;
  name: string;
  cropName?: string | null;
  displayColor: string;
  areaHectares: number;
  boundary: GeoPolygon | null;
  centroid?: { latitude: number; longitude: number } | null;
  /** If this is a partition sub-feature */
  partitionLabel?: string;
}

export interface SowingPlanMapViewProps {
  accessToken: string;
  fields: SowingFieldFeature[];
  selectedFieldId?: string | null;
  onFieldClick?: (fieldId: string) => void;
  className?: string;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const POLAND_CENTER: [number, number] = [19.4803, 52.0693];
const DEFAULT_ZOOM = 7;
const SATELLITE_STYLE = 'mapbox://styles/mapbox/satellite-streets-v12';
const SOURCE_ID = 'sowing-fields-source';
const FILL_LAYER = 'sowing-fields-fill';
const LINE_LAYER = 'sowing-fields-line';
const LABEL_LAYER = 'sowing-fields-label';
const SELECTION_LINE_LAYER = 'sowing-fields-selection-line';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function fieldsToGeoJSON(
  fields: SowingFieldFeature[],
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
          partitionLabel: f.partitionLabel ?? '',
        },
        geometry: f.boundary! as unknown as GeoJSON.Polygon,
      })),
  };
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function SowingPlanMapView({
  accessToken,
  fields,
  selectedFieldId,
  onFieldClick,
  className = '',
}: SowingPlanMapViewProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const popupRef = useRef<mapboxgl.Popup | null>(null);

  // Store callbacks in refs for stable access in map event handlers
  const onFieldClickRef = useRef(onFieldClick);
  useEffect(() => { onFieldClickRef.current = onFieldClick; }, [onFieldClick]);

  const selectedFieldIdRef = useRef(selectedFieldId);
  useEffect(() => { selectedFieldIdRef.current = selectedFieldId; }, [selectedFieldId]);

  // Initialize map
  useEffect(() => {
    if (!mapContainer.current) return;

    mapboxgl.accessToken = accessToken;

    const m = new mapboxgl.Map({
      container: mapContainer.current,
      style: SATELLITE_STYLE,
      center: POLAND_CENTER,
      zoom: DEFAULT_ZOOM,
      attributionControl: false,
    });

    m.addControl(new mapboxgl.NavigationControl(), 'top-right');
    m.addControl(new mapboxgl.AttributionControl({ compact: true }), 'bottom-right');

    m.on('load', () => {
      setMapLoaded(true);
    });

    mapRef.current = m;

    return () => {
      if (popupRef.current) {
        popupRef.current.remove();
        popupRef.current = null;
      }
      m.remove();
      mapRef.current = null;
      setMapLoaded(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  // Add/update layers when fields change
  useEffect(() => {
    if (!mapRef.current || !mapLoaded) return;

    const m = mapRef.current;
    const geojson = fieldsToGeoJSON(fields);

    const existingSource = m.getSource(SOURCE_ID) as mapboxgl.GeoJSONSource | undefined;

    if (existingSource) {
      existingSource.setData(geojson);
    } else {
      m.addSource(SOURCE_ID, { type: 'geojson', data: geojson });

      // Fill layer
      m.addLayer({
        id: FILL_LAYER,
        type: 'fill',
        source: SOURCE_ID,
        paint: {
          'fill-color': ['get', 'displayColor'],
          'fill-opacity': 0.4,
        },
      });

      // Outline layer
      m.addLayer({
        id: LINE_LAYER,
        type: 'line',
        source: SOURCE_ID,
        paint: {
          'line-color': ['get', 'displayColor'],
          'line-width': 2,
          'line-opacity': 0.9,
        },
      });

      // Selection outline layer (white, thicker, filtered to selected field)
      m.addLayer({
        id: SELECTION_LINE_LAYER,
        type: 'line',
        source: SOURCE_ID,
        paint: {
          'line-color': '#ffffff',
          'line-width': 4,
          'line-opacity': 1,
        },
        filter: ['==', ['get', 'id'], ''],
      });

      // Label layer
      m.addLayer({
        id: LABEL_LAYER,
        type: 'symbol',
        source: SOURCE_ID,
        layout: {
          'text-field': [
            'case',
            ['!=', ['get', 'partitionLabel'], ''],
            ['concat', ['get', 'name'], ' ', ['get', 'partitionLabel'], '\n', ['get', 'cropName']],
            ['concat', ['get', 'name'], '\n', ['get', 'cropName']],
          ],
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

      // Hover cursor + tooltip
      m.on('mouseenter', FILL_LAYER, () => {
        m.getCanvas().style.cursor = 'pointer';
      });

      m.on('mouseleave', FILL_LAYER, () => {
        m.getCanvas().style.cursor = '';
        if (popupRef.current) {
          popupRef.current.remove();
          popupRef.current = null;
        }
      });

      m.on('mousemove', FILL_LAYER, (e) => {
        const feature = e.features?.[0];
        if (!feature?.properties) return;

        const { name, cropName, areaHectares, partitionLabel } = feature.properties;
        const label = partitionLabel ? `${name} ${partitionLabel}` : name;
        const cropText = cropName || 'Brak planu';

        if (popupRef.current) {
          popupRef.current.remove();
        }

        popupRef.current = new mapboxgl.Popup({
          closeButton: false,
          closeOnClick: false,
          offset: 10,
          className: 'sowing-map-popup',
        })
          .setLngLat(e.lngLat)
          .setHTML(`
            <div style="font-family: var(--font-body, sans-serif); font-size: 12px; line-height: 1.4;">
              <strong>${label}</strong><br/>
              ${cropText} &middot; ${Number(areaHectares).toFixed(1)} ha
            </div>
          `)
          .addTo(m);
      });

      // Click handler
      m.on('click', FILL_LAYER, (e) => {
        const feature = e.features?.[0];
        if (feature?.properties?.id && onFieldClickRef.current) {
          onFieldClickRef.current(feature.properties.id as string);
        }
      });
    }

    // Fit bounds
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
  }, [fields, mapLoaded]);

  // Update selection filter when selectedFieldId changes
  useEffect(() => {
    if (!mapRef.current || !mapLoaded) return;
    const m = mapRef.current;

    if (m.getLayer(SELECTION_LINE_LAYER)) {
      m.setFilter(SELECTION_LINE_LAYER, [
        '==', ['get', 'id'], selectedFieldId ?? '',
      ]);
    }

    // Increase fill opacity for selected field
    if (m.getLayer(FILL_LAYER)) {
      m.setPaintProperty(FILL_LAYER, 'fill-opacity', [
        'case',
        ['==', ['get', 'id'], selectedFieldId ?? ''],
        0.6,
        0.35,
      ]);
    }
  }, [selectedFieldId, mapLoaded]);

  return (
    <div
      ref={mapContainer}
      className={`w-full h-full min-h-[400px] rounded-lg ${className}`}
    />
  );
}
