import type { GeoPolygon, GeoPoint } from '@meteotrack/shared-kernel';
import { parseGmlFile as parseGml, detectGmlType } from '../../infrastructure/external/GmlParser';
import type { GmlType } from '../../infrastructure/external/GmlParser';
import { GmlParseError } from '../../domain/errors';

/**
 * Parsed field data from GML file (without DB persistence)
 */
export interface ParsedGmlField {
  /** Feature ID from GML */
  readonly fid: string;
  /** Field name (from crop name, cadastral number, or generic feature name) */
  readonly name: string;
  /** Boundary polygon in WGS84 */
  readonly boundary: GeoPolygon;
  /** Area in hectares */
  readonly areaHectares: number;
  /** Centroid for map positioning */
  readonly centroid: GeoPoint;
  /** Optional crop name (from uprawy) */
  readonly cropName?: string;
  /** Optional formal designation (from uprawy) */
  readonly oznaczenie?: string;
}

export interface ParseGmlFileQuery {
  /** GML file content (XML string) */
  readonly gmlContent: string;
  /** Optional filename for metadata extraction */
  readonly filename?: string;
}

export interface ParseGmlFileResult {
  /** Parsed fields ready for form pre-filling */
  readonly fields: ReadonlyArray<ParsedGmlField>;
  /** Producer code if available (ARiMR GML only) */
  readonly kodProducenta?: string;
  /** Detected GML type */
  readonly gmlType: GmlType;
  /** Warnings (non-fatal parsing issues) */
  readonly warnings: ReadonlyArray<string>;
}

/**
 * Parse GML file and return structured field data.
 * Does NOT create fields in database - just returns parsed data.
 */
export class ParseGmlFileHandler {
  async execute(query: ParseGmlFileQuery): Promise<ParseGmlFileResult> {
    const { gmlContent, filename } = query;

    if (!gmlContent || gmlContent.trim().length === 0) {
      throw new GmlParseError('Pusta zawartość pliku GML');
    }

    // Detect GML type
    const gmlType = detectGmlType(gmlContent);

    // Parse GML
    const result = parseGml(gmlContent, filename, false);

    const warnings: string[] = [];
    const fields: ParsedGmlField[] = [];

    // Convert dzialkiReferencyjne to ParsedGmlField
    for (const dzialka of result.dzialki) {
      fields.push({
        fid: dzialka.fid,
        name: `Działka ${dzialka.nrDzialki} (obręb ${dzialka.obreb})`,
        boundary: dzialka.boundaryWgs84,
        areaHectares: dzialka.powierzchniaHa,
        centroid: dzialka.centroid,
      });
    }

    // Convert uprawy to ParsedGmlField
    for (const uprawa of result.uprawy) {
      let fieldName = uprawa.roslinaUprawna || 'Bez nazwy';

      // Add designation if available
      if (uprawa.oznaczenie) {
        fieldName = `${uprawa.oznaczenie} – ${fieldName}`;
      }

      fields.push({
        fid: uprawa.fid,
        name: fieldName,
        boundary: uprawa.boundaryWgs84,
        areaHectares: uprawa.powierzchniaHa,
        centroid: uprawa.centroid,
        cropName: uprawa.roslinaUprawna || undefined,
        oznaczenie: uprawa.oznaczenie || undefined,
      });
    }

    // Validation warnings
    if (fields.length === 0) {
      warnings.push('Nie znaleziono pól w pliku GML');
    }

    if (gmlType === 'unknown') {
      warnings.push('Nie rozpoznano typu pliku GML - parsowanie może być niekompletne');
    }

    // Round areas to 2 decimal places
    const roundedFields = fields.map(f => ({
      ...f,
      areaHectares: Math.round(f.areaHectares * 100) / 100,
    }));

    return {
      fields: roundedFields,
      kodProducenta: result.kodProducenta || undefined,
      gmlType,
      warnings,
    };
  }
}
