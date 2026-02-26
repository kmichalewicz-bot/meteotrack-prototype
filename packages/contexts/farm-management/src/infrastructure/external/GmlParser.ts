/**
 * GML Parser
 *
 * Supports three types of GML files:
 *
 * 1. **ARiMR dzialkiReferencyjne** – reference cadastral parcels
 *    Namespace: https://www.arimr.gov.pl/lpis/dzialki/referencyjne
 *    Coordinates: EPSG:2180 (PUWG-1992)
 *
 * 2. **ARiMR uprawy** – crop declarations
 *    Namespace: https://www.arimr.gov.pl/gospodarstwa/uprawa
 *    Coordinates: EPSG:2180 (PUWG-1992)
 *
 * 3. **Generic GML** – standard OGR/GML FeatureCollection
 *    Coordinates: WGS84 (EPSG:4326) via gml:coordinates or gml:coord
 *
 * Filename convention (ARiMR only):
 *   {kodProducenta}-PLA-{rok}-{nrWniosku}_{typDanych}_{dataCzas}.gml
 *   Example: 068973870-PLA-25-0003_uprawy_2025-08-08godz08-17-02.gml
 */

import { XMLParser } from 'fast-xml-parser';
import type { GeoPolygon, GeoPoint } from '@meteotrack/shared-kernel';
import { GmlParseError } from '../../domain/errors';
import {
  coordsToWgs84Polygon,
  centroidFromPolygon,
  areaHectaresFromEpsg2180,
  wgs84CoordsToPolygon,
  areaHectaresFromWgs84,
} from './coordinateConverter';

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export interface GmlImportResult {
  /** Raw gospodarstwo identifier, e.g. "068297014-PLA-25-0001" */
  readonly gospodarstwo: string;
  /** 9-digit producer code extracted from gospodarstwo */
  readonly kodProducenta: string;
  /** Campaign year from filename / gospodarstwo */
  readonly rokKampanii: number;
  /** Application version number from filename */
  readonly nrWersji: number;
  /** Parsed reference parcels (from _dzialkiReferencyjne_ GML) */
  readonly dzialki: ReadonlyArray<GmlDzialkaReferencyjna>;
  /** Parsed crops (from _uprawy_ GML) */
  readonly uprawy: ReadonlyArray<GmlUprawa>;
}

export interface GmlDzialkaReferencyjna {
  /** Cadastral number, e.g. "220106_5.0008.38" */
  readonly fid: string;
  /** TERYT municipality code, e.g. "220106" */
  readonly terytGminy: string;
  /** District, e.g. "5.0008" */
  readonly obreb: string;
  /** Parcel number, e.g. "38" */
  readonly nrDzialki: string;
  /** Area in hectares from GML */
  readonly powierzchniaHa: number;
  /** Raw EPSG:2180 coords */
  readonly boundaryEpsg2180: ReadonlyArray<[number, number]>;
  /** Converted WGS84 polygon */
  readonly boundaryWgs84: GeoPolygon;
  readonly centroid: GeoPoint;
}

export interface GmlEkoschemat {
  readonly name: string;
  readonly value: string;
}

export interface GmlUprawa {
  /** Internal crop id */
  readonly fid: string;
  /** Formal designation, e.g. "N", "AB" */
  readonly oznaczenie: string;
  /** Crop plant name, e.g. "ziemniak" */
  readonly roslinaUprawna: string;
  /** Area in hectares */
  readonly powierzchniaHa: number;
  readonly czyEkologiczna: boolean;
  readonly czyNiezgloszona: boolean;
  /** Payment list, e.g. ["ONW_2327", "PWD_2327"] */
  readonly platnosci: ReadonlyArray<string>;
  readonly ekoschematy: ReadonlyArray<GmlEkoschemat>;
  /** Raw EPSG:2180 coords */
  readonly boundaryEpsg2180: ReadonlyArray<[number, number]>;
  /** Converted WGS84 polygon */
  readonly boundaryWgs84: GeoPolygon;
  readonly centroid: GeoPoint;
}

// ---------------------------------------------------------------------------
// Filename parsing
// ---------------------------------------------------------------------------

const FILENAME_RE =
  /^(\d{9})-PLA-(\d{2})-(\d{4})_(dzialkiReferencyjne|uprawy)_/;

export interface GmlFilenameMeta {
  kodProducenta: string;
  rokKampanii: number;
  nrWersji: number;
  typ: 'dzialkiReferencyjne' | 'uprawy';
}

export function parseGmlFilename(filename: string): GmlFilenameMeta | null {
  const m = FILENAME_RE.exec(filename);
  if (!m) return null;
  const yearShort = parseInt(m[2], 10);
  return {
    kodProducenta: m[1],
    rokKampanii: yearShort < 50 ? 2000 + yearShort : 1900 + yearShort,
    nrWersji: parseInt(m[3], 10),
    typ: m[4] as 'dzialkiReferencyjne' | 'uprawy',
  };
}

// ---------------------------------------------------------------------------
// XML parsing helpers
// ---------------------------------------------------------------------------

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  removeNSPrefix: true,
  parseAttributeValue: false,
  trimValues: true,
  isArray: (name: string) => {
    return [
      'dzialkaReferencyjna',
      'uprawa',
      'featureMember',
      'member',
      'coord',
      'polygonMember',
      'surfaceMember',
    ].includes(name);
  },
});

function parsePosList(posList: string): Array<[number, number]> {
  const values = posList.trim().split(/\s+/).map(Number);
  if (values.length % 2 !== 0) {
    throw new GmlParseError(`posList has odd number of values: ${values.length}`);
  }
  if (values.some(isNaN)) {
    throw new GmlParseError('posList contains non-numeric values');
  }

  const coords: Array<[number, number]> = [];
  for (let i = 0; i < values.length; i += 2) {
    // GML posList: X(easting) Y(northing)
    coords.push([values[i], values[i + 1]]);
  }
  return coords;
}

/**
 * Navigate through nested GML geometry structures to find posList.
 * Handles: Polygon > exterior > LinearRing > posList
 * Also handles: surfaceMember > Polygon > ... variants
 */
function extractPosList(geometryNode: unknown): string {
  const geo = geometryNode as Record<string, unknown>;

  // Direct Polygon
  const polygon =
    geo['Polygon'] ?? geo['polygon'] ?? geo;

  const poly = polygon as Record<string, unknown>;
  const exterior =
    poly['exterior'] ?? poly['outerBoundaryIs'];

  if (!exterior) {
    throw new GmlParseError('Missing exterior/outerBoundaryIs in Polygon');
  }

  const ext = exterior as Record<string, unknown>;
  const ring =
    ext['LinearRing'] ?? ext['linearRing'];

  if (!ring) {
    throw new GmlParseError('Missing LinearRing in exterior');
  }

  const lr = ring as Record<string, unknown>;
  const posList = lr['posList'] ?? lr['coordinates'];

  if (!posList || typeof posList !== 'string') {
    // posList might be nested in a text node
    const posListObj = posList as Record<string, unknown> | undefined;
    if (posListObj && typeof posListObj['#text'] === 'string') {
      return posListObj['#text'];
    }
    throw new GmlParseError('Missing or invalid posList in LinearRing');
  }

  return posList;
}

// ---------------------------------------------------------------------------
// Cadastral number parsing
// ---------------------------------------------------------------------------

function parseCadastralFid(fid: string): {
  terytGminy: string;
  obreb: string;
  nrDzialki: string;
} {
  // Format: "220106_5.0008.38" → teryt=220106, obreb=5.0008, nr=38
  const parts = fid.split('.');
  if (parts.length < 2) {
    throw new GmlParseError(`Invalid cadastral fid: "${fid}"`);
  }
  const nrDzialki = parts[parts.length - 1];
  const firstPart = parts[0]; // "220106_5"
  const underscoreIdx = firstPart.indexOf('_');

  if (underscoreIdx === -1) {
    throw new GmlParseError(`Invalid cadastral fid (no underscore): "${fid}"`);
  }

  const terytGminy = firstPart.substring(0, underscoreIdx);
  const obrebStart = firstPart.substring(underscoreIdx + 1);
  // Reconstruct obreb: "5.0008" (everything between teryt and last number)
  const obrebParts = [obrebStart, ...parts.slice(1, parts.length - 1)];
  const obreb = obrebParts.join('.');

  return { terytGminy, obreb, nrDzialki };
}

// ---------------------------------------------------------------------------
// Main parsing functions
// ---------------------------------------------------------------------------

function findFeatureMembers(parsed: Record<string, unknown>): unknown[] {
  // GML wraps features in <gml:featureMember> or <gml:featureMembers>
  // Skip XML declaration (<?xml ...?>) which fast-xml-parser stores as '?xml' key
  const rootKey = Object.keys(parsed).find((k) => !k.startsWith('?'));
  const root = rootKey
    ? (parsed[rootKey] as Record<string, unknown>)
    : null;
  if (!root) throw new GmlParseError('Empty GML document');

  const members =
    root['featureMember'] ??
    root['featureMembers'] ??
    root['member'];

  if (Array.isArray(members)) return members;
  if (members) return [members];

  // Maybe features are direct children
  return [root];
}

function parseDzialkiReferencyjne(
  xmlContent: string,
): GmlDzialkaReferencyjna[] {
  const parsed = xmlParser.parse(xmlContent) as Record<string, unknown>;
  const members = findFeatureMembers(parsed);
  const dzialki: GmlDzialkaReferencyjna[] = [];

  for (const member of members) {
    const m = member as Record<string, unknown>;
    const dzialka = (m['dzialkaReferencyjna'] ?? m) as Record<string, unknown>;

    if (!dzialka || typeof dzialka !== 'object') continue;

    const items = Array.isArray(dzialka) ? dzialka : [dzialka];
    for (const item of items) {
      const d = item as Record<string, unknown>;
      const fid = (d['@_fid'] ?? d['@_gml:id'] ?? '') as string;
      if (!fid) continue;

      const geometry = d['geometry'] ?? d['geometria'];
      if (!geometry) {
        throw new GmlParseError(`dzialkaReferencyjna ${fid}: missing geometry`);
      }

      const posList = extractPosList(geometry);
      const epsg2180Coords = parsePosList(posList);
      const boundaryWgs84 = coordsToWgs84Polygon(epsg2180Coords);
      const centroid = centroidFromPolygon(boundaryWgs84);

      const powierzchniaRaw = d['powierzchnia'] ?? d['area'];
      const powierzchniaHa =
        typeof powierzchniaRaw === 'number'
          ? powierzchniaRaw
          : parseFloat(String(powierzchniaRaw ?? '0'));

      const { terytGminy, obreb, nrDzialki } = parseCadastralFid(fid);

      dzialki.push({
        fid,
        terytGminy,
        obreb,
        nrDzialki,
        powierzchniaHa: isNaN(powierzchniaHa)
          ? areaHectaresFromEpsg2180(epsg2180Coords)
          : powierzchniaHa,
        boundaryEpsg2180: epsg2180Coords,
        boundaryWgs84,
        centroid,
      });
    }
  }

  return dzialki;
}

function parseEkoschematy(raw: string | undefined | null): GmlEkoschemat[] {
  if (!raw) return [];
  // Format: "UprawaRolna: 66, Ekoschemat: E_OPN, ..."
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((entry) => {
      const colonIdx = entry.indexOf(':');
      if (colonIdx === -1) return { name: entry, value: '' };
      return {
        name: entry.substring(0, colonIdx).trim(),
        value: entry.substring(colonIdx + 1).trim(),
      };
    });
}

function parseUprawy(xmlContent: string): GmlUprawa[] {
  const parsed = xmlParser.parse(xmlContent) as Record<string, unknown>;
  const members = findFeatureMembers(parsed);
  const uprawy: GmlUprawa[] = [];

  for (const member of members) {
    const m = member as Record<string, unknown>;
    const uprawa = (m['uprawa'] ?? m) as Record<string, unknown>;

    if (!uprawa || typeof uprawa !== 'object') continue;

    const items = Array.isArray(uprawa) ? uprawa : [uprawa];
    for (const item of items) {
      const u = item as Record<string, unknown>;
      const fid = String(u['@_fid'] ?? u['@_gml:id'] ?? '');
      if (!fid) continue;

      const geometry = u['geometry'] ?? u['geometria'];
      if (!geometry) {
        throw new GmlParseError(`uprawa ${fid}: missing geometry`);
      }

      const posList = extractPosList(geometry);
      const epsg2180Coords = parsePosList(posList);
      const boundaryWgs84 = coordsToWgs84Polygon(epsg2180Coords);
      const centroid = centroidFromPolygon(boundaryWgs84);

      const powierzchniaRaw = u['powierzchnia'] ?? u['area'];
      const powierzchniaHa =
        typeof powierzchniaRaw === 'number'
          ? powierzchniaRaw
          : parseFloat(String(powierzchniaRaw ?? '0'));

      const platnosci = u['lista_platnosci']
        ? String(u['lista_platnosci'])
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

      uprawy.push({
        fid,
        oznaczenie: String(u['oznaczenie_uprawy'] ?? ''),
        roslinaUprawna: String(u['roslina_uprawna'] ?? ''),
        powierzchniaHa: isNaN(powierzchniaHa)
          ? areaHectaresFromEpsg2180(epsg2180Coords)
          : powierzchniaHa,
        czyEkologiczna: String(u['czy_ekologiczna']) === 'true',
        czyNiezgloszona: String(u['czy_niezgloszona']) === 'true',
        platnosci,
        ekoschematy: parseEkoschematy(
          u['lista_ekoschematow'] as string | undefined,
        ),
        boundaryEpsg2180: epsg2180Coords,
        boundaryWgs84,
        centroid,
      });
    }
  }

  return uprawy;
}

// ---------------------------------------------------------------------------
// Auto-detect GML type from content
// ---------------------------------------------------------------------------

export type GmlType = 'dzialkiReferencyjne' | 'uprawy' | 'generic' | 'unknown';

export function detectGmlType(xmlContent: string): GmlType {
  if (
    xmlContent.includes('dzialkaReferencyjna') ||
    xmlContent.includes('dzialkiReferencyjne') ||
    xmlContent.includes('lpis/dzialki')
  ) {
    return 'dzialkiReferencyjne';
  }
  if (
    xmlContent.includes('<uprawa') ||
    xmlContent.includes('gospodarstwa/uprawa')
  ) {
    return 'uprawy';
  }
  // Generic GML (OGR FeatureCollection, standard GML, etc.)
  if (
    xmlContent.includes('FeatureCollection') ||
    xmlContent.includes('featureMember') ||
    xmlContent.includes('gml:Polygon') ||
    xmlContent.includes('gml:coordinates') ||
    xmlContent.includes('gml:coord')
  ) {
    return 'generic';
  }
  return 'unknown';
}

// ---------------------------------------------------------------------------
// Generic GML parsing (OGR / standard GML with WGS84 coordinates)
// ---------------------------------------------------------------------------

/**
 * Parse GML coordinates string. Supports two formats:
 * - "lng,lat lng,lat ..." (gml:coordinates with comma-separated tuples)
 * - "lng,lat,z lng,lat,z ..." (3D variant)
 */
function parseGmlCoordinates(coordStr: string): Array<[number, number]> {
  const coords: Array<[number, number]> = [];
  const tuples = coordStr.trim().split(/\s+/);
  for (const tuple of tuples) {
    const parts = tuple.split(',').map(Number);
    if (parts.length >= 2 && !parts.slice(0, 2).some(isNaN)) {
      coords.push([parts[0], parts[1]]);
    }
  }
  return coords;
}

/**
 * Parse gml:coord elements (used in GML2 Box/Polygon):
 * <gml:coord><gml:X>14.5</gml:X><gml:Y>52.4</gml:Y></gml:coord>
 */
function parseGmlCoordElements(
  coordNodes: unknown[],
): Array<[number, number]> {
  const coords: Array<[number, number]> = [];
  for (const node of coordNodes) {
    const c = node as Record<string, unknown>;
    const x = parseFloat(String(c['X'] ?? c['x'] ?? ''));
    const y = parseFloat(String(c['Y'] ?? c['y'] ?? ''));
    if (!isNaN(x) && !isNaN(y)) {
      coords.push([x, y]);
    }
  }
  return coords;
}

/**
 * Extract WGS84 coordinates from a single Polygon node.
 * Handles: Polygon > outerBoundaryIs/exterior > LinearRing > coordinates/coord/posList
 */
function extractPolygonCoords(polygon: Record<string, unknown>): Array<[number, number]> {
  // Navigate to exterior ring
  const exterior =
    polygon['exterior'] ??
    polygon['outerBoundaryIs'];

  if (!exterior) {
    throw new GmlParseError('Missing exterior/outerBoundaryIs in generic GML Polygon');
  }

  const ext = exterior as Record<string, unknown>;
  const ring = ext['LinearRing'] ?? ext['linearRing'];

  if (!ring) {
    throw new GmlParseError('Missing LinearRing in generic GML exterior');
  }

  const lr = ring as Record<string, unknown>;

  // Try gml:coordinates (comma-separated tuples)
  const coordsStr = lr['coordinates'];
  if (coordsStr && typeof coordsStr === 'string') {
    return parseGmlCoordinates(coordsStr);
  }
  // coordinates may be wrapped in a text node
  if (coordsStr && typeof coordsStr === 'object') {
    const text = (coordsStr as Record<string, unknown>)['#text'];
    if (typeof text === 'string') {
      return parseGmlCoordinates(text);
    }
  }

  // Try gml:coord elements
  const coordElems = lr['coord'];
  if (coordElems) {
    const arr = Array.isArray(coordElems) ? coordElems : [coordElems];
    return parseGmlCoordElements(arr);
  }

  // Try posList (might be WGS84 too)
  const posList = lr['posList'];
  if (posList && typeof posList === 'string') {
    const values = posList.trim().split(/\s+/).map(Number);
    if (values.length >= 4 && values.length % 2 === 0) {
      const coords: Array<[number, number]> = [];
      for (let i = 0; i < values.length; i += 2) {
        coords.push([values[i], values[i + 1]]);
      }
      return coords;
    }
  }

  throw new GmlParseError('Could not extract coordinates from generic GML geometry');
}

/**
 * Extract WGS84 coordinates from a generic GML geometry node.
 * Handles: Polygon, MultiPolygon > polygonMember > Polygon,
 *          MultiSurface > surfaceMember > Polygon
 */
function extractWgs84Coords(geometryNode: unknown): Array<[number, number]> {
  const geo = geometryNode as Record<string, unknown>;

  // Handle MultiPolygon: extract first polygonMember
  const multiPoly = geo['MultiPolygon'] ?? geo['multiPolygon'] ?? geo['MultiSurface'];
  if (multiPoly && multiPoly !== geo) {
    const mp = multiPoly as Record<string, unknown>;
    const members = mp['polygonMember'] ?? mp['surfaceMember'];
    if (members) {
      const memberArr = Array.isArray(members) ? members : [members];
      if (memberArr.length > 0) {
        const firstMember = memberArr[0] as Record<string, unknown>;
        const innerPoly = firstMember['Polygon'] ?? firstMember['polygon'] ?? firstMember;
        return extractPolygonCoords(innerPoly as Record<string, unknown>);
      }
    }
  }

  // Direct Polygon
  const polygon = geo['Polygon'] ?? geo['polygon'];
  if (polygon) {
    return extractPolygonCoords(polygon as Record<string, unknown>);
  }

  // geo itself might be a Polygon node
  return extractPolygonCoords(geo);
}

/**
 * Search for a geometry node within a feature's properties.
 * Generic GML features may store geometry under various keys.
 */
function findGeometryInFeature(
  feature: Record<string, unknown>,
): unknown | null {
  // Common geometry property names
  const geometryKeys = [
    'geometry', 'geometria', 'geometryProperty',
    'GEOMETRY', 'the_geom', 'geom', 'shape',
  ];

  for (const key of geometryKeys) {
    if (feature[key]) return feature[key];
  }

  // Look for any property containing a Polygon or MultiPolygon
  for (const [, value] of Object.entries(feature)) {
    if (value && typeof value === 'object') {
      const v = value as Record<string, unknown>;
      if (v['Polygon'] || v['polygon'] || v['MultiPolygon'] || v['multiPolygon'] || v['MultiSurface']) {
        return value;
      }
    }
  }

  return null;
}

/**
 * Try to extract a name for the feature from common property names.
 */
function findFeatureName(
  feature: Record<string, unknown>,
  index: number,
): string {
  const nameKeys = [
    'NAME', 'name', 'nazwa', 'Name', 'NAZWA',
    'label', 'LABEL', 'Label',
    'description', 'DESCRIPTION',
  ];

  for (const key of nameKeys) {
    const val = feature[key];
    if (val && typeof val === 'string' && val.trim()) return val.trim();
  }

  return `Pole ${index + 1}`;
}

function parseGenericGml(xmlContent: string): GmlUprawa[] {
  const parsed = xmlParser.parse(xmlContent) as Record<string, unknown>;
  const members = findFeatureMembers(parsed);
  const results: GmlUprawa[] = [];

  let featureIndex = 0;

  for (const member of members) {
    const m = member as Record<string, unknown>;

    // In OGR GML, featureMember wraps a layer-named element (e.g. <ogr:myLayer>)
    // Find the first non-attribute child that is an object
    let feature: Record<string, unknown> | null = null;
    for (const [key, value] of Object.entries(m)) {
      if (key.startsWith('@_') || key.startsWith('?')) continue;
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        feature = value as Record<string, unknown>;
        break;
      }
    }
    // If no nested feature found, treat the member itself as the feature
    if (!feature) feature = m;

    const geometryNode = findGeometryInFeature(feature);
    if (!geometryNode) continue;

    try {
      const wgs84Coords = extractWgs84Coords(geometryNode);
      if (wgs84Coords.length < 3) continue;

      const boundaryWgs84 = wgs84CoordsToPolygon(wgs84Coords);
      const centroid = centroidFromPolygon(boundaryWgs84);
      const powierzchniaHa = areaHectaresFromWgs84(wgs84Coords);
      const name = findFeatureName(feature, featureIndex);
      const fid = String(
        feature['@_fid'] ?? feature['@_gml:id'] ?? `generic-${featureIndex + 1}`,
      );

      results.push({
        fid,
        oznaczenie: '',
        roslinaUprawna: name,
        powierzchniaHa,
        czyEkologiczna: false,
        czyNiezgloszona: false,
        platnosci: [],
        ekoschematy: [],
        boundaryEpsg2180: [], // Not applicable for WGS84 input
        boundaryWgs84,
        centroid,
      });

      featureIndex++;
    } catch {
      // Skip features with geometry errors
      continue;
    }
  }

  return results;
}

// ---------------------------------------------------------------------------
// Main entry point
// ---------------------------------------------------------------------------

/**
 * Parse a GML file. Accepts either a single file or both types.
 *
 * @param xmlContent  Raw GML/XML string
 * @param filename    Original filename for metadata extraction
 * @param requireProducerCode  If true, throw if producer code not found (default: false)
 */
export function parseGmlFile(
  xmlContent: string,
  filename?: string,
  requireProducerCode = false,
): GmlImportResult {
  if (!xmlContent || xmlContent.trim().length === 0) {
    throw new GmlParseError('Empty GML content');
  }

  // Extract metadata from filename
  const meta = filename ? parseGmlFilename(filename) : null;

  // Detect type
  const detectedType = detectGmlType(xmlContent);

  // Extract gospodarstwo from content
  const gospMatch = xmlContent.match(
    /<gospodarstwo[^>]*>([^<]+)<\/gospodarstwo>/,
  );
  const gospodarstwo = gospMatch
    ? gospMatch[1].trim()
    : meta
      ? `${meta.kodProducenta}-PLA-${String(meta.rokKampanii % 100).padStart(2, '0')}-0001`
      : '';

  // Extract producer code (optional - handler will deal with missing code)
  const kodProducenta =
    meta?.kodProducenta ??
    (/^(\d{9})/.exec(gospodarstwo)?.[1] ?? '');

  if (!kodProducenta && requireProducerCode) {
    throw new GmlParseError(
      'Could not determine producer code from filename or content',
    );
  }

  const rokKampanii = meta?.rokKampanii ?? new Date().getFullYear();
  const nrWersji = meta?.nrWersji ?? 1;

  let dzialki: GmlDzialkaReferencyjna[] = [];
  let uprawy: GmlUprawa[] = [];

  if (detectedType === 'dzialkiReferencyjne') {
    dzialki = parseDzialkiReferencyjne(xmlContent);
  } else if (detectedType === 'uprawy') {
    uprawy = parseUprawy(xmlContent);
  } else if (detectedType === 'generic') {
    uprawy = parseGenericGml(xmlContent);
    if (uprawy.length === 0) {
      throw new GmlParseError(
        'Generic GML file was detected but no polygon features were found',
      );
    }
  } else {
    // Try all parsers
    let lastError: Error | null = null;

    try {
      dzialki = parseDzialkiReferencyjne(xmlContent);
    } catch (err) {
      lastError = err as Error;
    }
    if (dzialki.length === 0) {
      try {
        uprawy = parseUprawy(xmlContent);
      } catch (err) {
        lastError = err as Error;
      }
    }
    if (dzialki.length === 0 && uprawy.length === 0) {
      try {
        uprawy = parseGenericGml(xmlContent);
      } catch (err) {
        lastError = err as Error;
      }
    }

    if (dzialki.length === 0 && uprawy.length === 0) {
      const preview = xmlContent.substring(0, 500);
      throw new GmlParseError(
        `Could not parse GML file. No features found. ${lastError ? `Last error: ${lastError.message}` : ''} File preview: ${preview}...`,
      );
    }
  }

  return {
    gospodarstwo,
    kodProducenta,
    rokKampanii,
    nrWersji,
    dzialki,
    uprawy,
  };
}
