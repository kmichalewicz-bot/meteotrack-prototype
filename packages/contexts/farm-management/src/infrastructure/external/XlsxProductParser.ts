/**
 * XlsxProductParser
 *
 * Parses downloaded XLSX registry files from Polish government (MRiRW)
 * into normalized product records.
 *
 * Handles two formats:
 *  - Fertilizers / SWUR (nawozy / srodki wspomagajace)
 *  - PPP / SOR         (srodki ochrony roslin)
 *
 * The parser is defensive: unparseable rows are skipped with a warning
 * so a single malformed row never crashes the whole sync.
 */

import * as XLSX from 'xlsx';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ParsedProduct {
  registrationNumber: string;
  name: string;
  manufacturer: string;
  category: 'FERTILIZER' | 'PPP';
  /** Fertilizer-specific: NPK composition / nutrient percentages. */
  composition?: string;
  /** PPP-specific: active substance(s). */
  activeSubstance?: string;
  /** PPP-specific: formulation type (e.g. "SC", "WG"). */
  formulation?: string;
  /** PPP-specific: Pre-Harvest Interval in days. */
  phi?: number;
  status: 'ACTIVE' | 'WITHDRAWN';
  /** Human-readable registry identifier. */
  sourceRegistry: string;
}

export interface ParseResult {
  products: ParsedProduct[];
  warnings: string[];
  totalRowsProcessed: number;
  skippedRows: number;
}

// ---------------------------------------------------------------------------
// Polish column header mappings
// ---------------------------------------------------------------------------

/**
 * Column aliases allow the parser to find the right column even when
 * the ministry tweaks the exact header text between quarterly exports.
 * Each key maps to an array of known variants (lowercase, trimmed).
 */
const FERTILIZER_COLUMNS: Record<string, string[]> = {
  lp: ['lp.', 'lp', 'l.p.'],
  name: ['nazwa nawozu', 'nazwa', 'nazwa srodka', 'nazwa nawozu/srodka'],
  type: ['typ nawozu', 'typ', 'rodzaj'],
  manufacturer: [
    'producent/importer',
    'producent',
    'importer',
    'producent / importer',
  ],
  registrationNumber: [
    'nr pozwolenia',
    'numer pozwolenia',
    'nr decyzji',
    'numer decyzji',
    'nr',
  ],
  composition: [
    'sklad',
    'zawartosc skladnikow',
    'npk',
    'zawartosc',
    'sklad chemiczny',
  ],
  status: ['status', 'stan', 'uwagi'],
};

const PPP_COLUMNS: Record<string, string[]> = {
  lp: ['lp.', 'lp', 'l.p.'],
  name: ['nazwa handlowa', 'nazwa srodka', 'nazwa', 'nazwa preparatu'],
  activeSubstance: [
    'substancja czynna',
    'substancje czynne',
    's. czynna',
    'substancja',
  ],
  formulation: ['formulacja', 'forma uzytkowa', 'forma'],
  manufacturer: [
    'producent',
    'podmiot odpowiedzialny',
    'producent/importer',
    'podmiot',
  ],
  registrationNumber: [
    'nr zezwolenia',
    'numer zezwolenia',
    'nr',
    'nr decyzji',
  ],
  phi: ['okres karencji', 'karencja', 'phi', 'karencja (dni)'],
  status: ['status', 'stan', 'uwagi'],
};

// ---------------------------------------------------------------------------
// Parser
// ---------------------------------------------------------------------------

export class XlsxProductParser {
  // -------------------------------------------------------------------
  // Public API
  // -------------------------------------------------------------------

  /**
   * Parse a fertilizer / SWUR registry XLSX buffer.
   */
  parseFertilizers(
    buffer: Buffer,
    sourceRegistry: string,
  ): ParseResult {
    return this.parseWorkbook(buffer, 'FERTILIZER', sourceRegistry, FERTILIZER_COLUMNS);
  }

  /**
   * Parse a PPP (SOR) registry XLSX buffer.
   */
  parsePPP(buffer: Buffer, sourceRegistry: string): ParseResult {
    return this.parseWorkbook(buffer, 'PPP', sourceRegistry, PPP_COLUMNS);
  }

  // -------------------------------------------------------------------
  // Core parse logic
  // -------------------------------------------------------------------

  private parseWorkbook(
    buffer: Buffer,
    category: 'FERTILIZER' | 'PPP',
    sourceRegistry: string,
    columnDefs: Record<string, string[]>,
  ): ParseResult {
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];

    if (!sheetName) {
      return {
        products: [],
        warnings: ['Workbook contains no sheets'],
        totalRowsProcessed: 0,
        skippedRows: 0,
      };
    }

    const sheet = workbook.Sheets[sheetName];
    const rows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(sheet, {
      defval: '',
    });

    if (rows.length === 0) {
      return {
        products: [],
        warnings: ['Sheet is empty'],
        totalRowsProcessed: 0,
        skippedRows: 0,
      };
    }

    // Resolve header indices
    const headerMap = this.resolveHeaders(rows[0], columnDefs);
    const warnings: string[] = [];
    const products: ParsedProduct[] = [];
    let skippedRows = 0;

    for (let i = 0; i < rows.length; i++) {
      try {
        const row = rows[i];
        const product = this.rowToProduct(
          row,
          headerMap,
          category,
          sourceRegistry,
        );

        if (product) {
          products.push(product);
        } else {
          skippedRows++;
        }
      } catch (err) {
        skippedRows++;
        warnings.push(
          `Row ${i + 1}: ${(err as Error).message}`,
        );
      }
    }

    const deduplicated = this.deduplicateByRegistration(products);

    if (deduplicated.length < products.length) {
      warnings.push(
        `Deduplicated ${products.length - deduplicated.length} duplicate registration numbers`,
      );
    }

    return {
      products: deduplicated,
      warnings,
      totalRowsProcessed: rows.length,
      skippedRows,
    };
  }

  // -------------------------------------------------------------------
  // Header resolution
  // -------------------------------------------------------------------

  /**
   * Build a map from logical field name to actual column key in the JSON row.
   * We match lowercased/trimmed header texts against known aliases.
   */
  private resolveHeaders(
    sampleRow: Record<string, unknown>,
    columnDefs: Record<string, string[]>,
  ): Record<string, string> {
    const actualKeys = Object.keys(sampleRow);
    const headerMap: Record<string, string> = {};

    for (const [logicalName, aliases] of Object.entries(columnDefs)) {
      const matchedKey = actualKeys.find((key) => {
        const normalized = key.toLowerCase().trim();
        return aliases.some((alias) => normalized.includes(alias));
      });

      if (matchedKey) {
        headerMap[logicalName] = matchedKey;
      }
    }

    return headerMap;
  }

  // -------------------------------------------------------------------
  // Row parsing
  // -------------------------------------------------------------------

  private rowToProduct(
    row: Record<string, unknown>,
    headerMap: Record<string, string>,
    category: 'FERTILIZER' | 'PPP',
    sourceRegistry: string,
  ): ParsedProduct | null {
    const name = this.getCell(row, headerMap, 'name');
    const registrationNumber = this.getCell(row, headerMap, 'registrationNumber');
    const manufacturer = this.getCell(row, headerMap, 'manufacturer');

    // Skip rows without a usable name or registration number
    if (!name && !registrationNumber) {
      return null;
    }

    // A product must have at least a name
    if (!name) {
      return null;
    }

    const statusRaw = this.getCell(row, headerMap, 'status');
    const status = this.parseStatus(statusRaw);

    const product: ParsedProduct = {
      registrationNumber: registrationNumber || `UNKNOWN-${this.slugify(name)}`,
      name: this.normalize(name),
      manufacturer: this.normalize(manufacturer),
      category,
      status,
      sourceRegistry,
    };

    if (category === 'FERTILIZER') {
      const composition = this.getCell(row, headerMap, 'composition');
      if (composition) {
        product.composition = composition.trim();
      }
    }

    if (category === 'PPP') {
      const activeSubstance = this.getCell(row, headerMap, 'activeSubstance');
      if (activeSubstance) {
        product.activeSubstance = activeSubstance.trim();
      }

      const formulation = this.getCell(row, headerMap, 'formulation');
      if (formulation) {
        product.formulation = formulation.trim();
      }

      const phiRaw = this.getCell(row, headerMap, 'phi');
      if (phiRaw) {
        const phiNum = parseInt(phiRaw, 10);
        if (!isNaN(phiNum) && phiNum >= 0) {
          product.phi = phiNum;
        }
      }
    }

    return product;
  }

  // -------------------------------------------------------------------
  // Helpers
  // -------------------------------------------------------------------

  private getCell(
    row: Record<string, unknown>,
    headerMap: Record<string, string>,
    logicalName: string,
  ): string {
    const key = headerMap[logicalName];
    if (!key) return '';
    const val = row[key];
    if (val === null || val === undefined) return '';
    return String(val).trim();
  }

  /**
   * Normalize a product name:
   *  - Trim whitespace
   *  - Collapse multiple spaces
   *  - Capitalize first letter
   */
  normalize(name: string): string {
    if (!name) return '';
    const trimmed = name.trim().replace(/\s+/g, ' ');
    if (trimmed.length === 0) return '';
    return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  }

  /**
   * Determine product status from the status cell value.
   * Polish registries may use "cofniete", "wycofane", "nieaktywny" etc.
   */
  private parseStatus(raw: string): 'ACTIVE' | 'WITHDRAWN' {
    if (!raw) return 'ACTIVE';
    const lower = raw.toLowerCase();
    const withdrawnKeywords = [
      'cofni',
      'wycof',
      'nieaktywn',
      'uchylon',
      'wygas',
      'anulowa',
    ];
    return withdrawnKeywords.some((kw) => lower.includes(kw))
      ? 'WITHDRAWN'
      : 'ACTIVE';
  }

  /**
   * Remove duplicate products based on registrationNumber,
   * keeping the first occurrence.
   */
  deduplicateByRegistration(products: ParsedProduct[]): ParsedProduct[] {
    const seen = new Set<string>();
    const unique: ParsedProduct[] = [];

    for (const product of products) {
      const key = `${product.category}:${product.registrationNumber}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(product);
      }
    }

    return unique;
  }

  /**
   * Create a URL-safe slug from a name for fallback IDs.
   */
  private slugify(text: string): string {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60);
  }
}
