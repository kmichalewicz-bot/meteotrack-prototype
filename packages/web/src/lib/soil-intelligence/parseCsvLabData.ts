/**
 * CSV/JSON parser for FarmTech lab data.
 * Supports FarmTech Opole column format + generic CEC lab exports.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ParsedSamplePoint {
  sample_number: number;
  lat: number | null;
  lng: number | null;
  cec_me_per_100g: number;
  calcium_pct: number;
  magnesium_pct: number;
  potassium_pct: number;
  sodium_pct: number;
  ph_kcl: number | null;
  phosphorus_mg: number | null;
  potassium_mg: number | null;
  magnesium_mg: number | null;
  organic_matter_pct: number | null;
}

export interface ParseError {
  row: number;
  column: string;
  message: string;
}

export interface ParseWarning {
  row: number;
  column: string;
  message: string;
}

export interface ParseResult {
  points: ParsedSamplePoint[];
  errors: ParseError[];
  warnings: ParseWarning[];
  fieldName: string | null;
}

// ---------------------------------------------------------------------------
// Column aliases (FarmTech Opole format + generic)
// ---------------------------------------------------------------------------

const COLUMN_ALIASES: Record<string, string[]> = {
  sample_number: ['Numer próbki', 'Nr', 'Nr próbki', 'Sample', 'sample_number', 'nr'],
  cec: ['CEC', 'TCEC', 'CEC (mE/100g)', 'cec_me_per_100g', 'cec'],
  ca_pct: ['%Ca', 'Ca%', 'Ca (%)', 'calcium_pct', 'Ca'],
  mg_pct: ['%Mg', 'Mg%', 'Mg (%)', 'magnesium_pct', 'Mg'],
  k_pct: ['%K', 'K%', 'K (%)', 'potassium_pct', 'K sat'],
  na_pct: ['%Na', 'Na%', 'Na (%)', 'sodium_pct', 'Na'],
  ph: ['pH', 'pH KCl', 'pH_KCl', 'ph_kcl'],
  p_mg: ['P', 'P (mg)', 'P2O5', 'phosphorus_mg', 'Fosfor'],
  k_mg: ['K (mg)', 'K2O', 'potassium_mg', 'Potas'],
  mg_mg: ['Mg (mg)', 'MgO', 'magnesium_mg', 'Magnez'],
  om: ['OM', 'OM%', 'Materia organiczna', 'organic_matter_pct', 'Próchnica'],
  lat: ['lat', 'Lat', 'szerokosc', 'GPS_N', 'latitude'],
  lng: ['lng', 'Lng', 'lon', 'dlugosc', 'GPS_E', 'longitude'],
  field_name: ['Nazwa Pola', 'Pole', 'Field', 'field_name'],
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text;
}

function detectDelimiter(firstLine: string): string {
  const counts = { ';': 0, ',': 0, '\t': 0 };
  for (const ch of firstLine) {
    if (ch in counts) counts[ch as keyof typeof counts]++;
  }
  if (counts[';'] > counts[','] && counts[';'] > counts['\t']) return ';';
  if (counts['\t'] > counts[',']) return '\t';
  return ',';
}

function parsePolishNumber(val: string): number {
  // Handle Polish decimal format: "11,85" -> 11.85
  return parseFloat(val.replace(',', '.'));
}

function resolveColumn(header: string): string | null {
  const cleaned = header.trim();
  for (const [key, aliases] of Object.entries(COLUMN_ALIASES)) {
    for (const alias of aliases) {
      if (cleaned.toLowerCase() === alias.toLowerCase()) return key;
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// CSV Parser
// ---------------------------------------------------------------------------

export function parseCsvLabData(csvContent: string): ParseResult {
  const raw = stripBom(csvContent).trim();
  const lines = raw.split(/\r?\n/);
  if (lines.length < 2) {
    return { points: [], errors: [{ row: 0, column: '', message: 'Plik jest pusty lub zawiera tylko naglowek' }], warnings: [], fieldName: null };
  }

  const delimiter = detectDelimiter(lines[0]);
  const headers = lines[0].split(delimiter).map((h) => h.trim());
  const columnMap = new Map<string, number>();
  for (let i = 0; i < headers.length; i++) {
    const resolved = resolveColumn(headers[i]);
    if (resolved) columnMap.set(resolved, i);
  }

  // Require at least CEC and one cation
  if (!columnMap.has('cec')) {
    return { points: [], errors: [{ row: 0, column: 'CEC', message: 'Brak kolumny CEC/TCEC w pliku' }], warnings: [], fieldName: null };
  }

  const points: ParsedSamplePoint[] = [];
  const errors: ParseError[] = [];
  const warnings: ParseWarning[] = [];
  let fieldName: string | null = null;

  const maxRows = Math.min(lines.length, 201); // Cap at 200 data rows

  for (let i = 1; i < maxRows; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const cols = line.split(delimiter).map((c) => c.trim());
    const row = i + 1; // 1-indexed for user display

    const get = (key: string): string | null => {
      const idx = columnMap.get(key);
      return idx != null && idx < cols.length ? cols[idx] || null : null;
    };

    const getNum = (key: string): number | null => {
      const val = get(key);
      if (val == null) return null;
      const n = parsePolishNumber(val);
      return isNaN(n) ? null : n;
    };

    // Extract field name from first row if available
    if (i === 1 && !fieldName) {
      fieldName = get('field_name');
    }

    const cec = getNum('cec');
    if (cec == null) {
      errors.push({ row, column: 'CEC', message: `Brak wartosci CEC w wierszu ${row}` });
      continue;
    }
    if (cec <= 0 || cec > 100) {
      errors.push({ row, column: 'CEC', message: `CEC ${cec} poza zakresem 0-100 w wierszu ${row}` });
      continue;
    }

    const ca = getNum('ca_pct') ?? 0;
    const mg = getNum('mg_pct') ?? 0;
    const k = getNum('k_pct') ?? 0;
    const na = getNum('na_pct') ?? 0;
    const cationSum = ca + mg + k + na;

    if (cationSum > 100) {
      errors.push({ row, column: 'Kationy', message: `Suma kationow ${cationSum.toFixed(1)}% > 100% w wierszu ${row}` });
      continue;
    }

    if (ca === 0 && mg === 0 && k === 0) {
      warnings.push({ row, column: 'Kationy', message: `Brak danych o saturacji kationowej w wierszu ${row}` });
    }

    const ph = getNum('ph');
    if (ph != null && (ph < 3 || ph > 9)) {
      warnings.push({ row, column: 'pH', message: `pH ${ph} poza typowym zakresem 3-9 w wierszu ${row}` });
    }

    const sampleNum = getNum('sample_number') ?? points.length + 1;

    points.push({
      sample_number: Math.round(sampleNum),
      lat: getNum('lat'),
      lng: getNum('lng'),
      cec_me_per_100g: cec,
      calcium_pct: ca,
      magnesium_pct: mg,
      potassium_pct: k,
      sodium_pct: na,
      ph_kcl: ph,
      phosphorus_mg: getNum('p_mg'),
      potassium_mg: getNum('k_mg'),
      magnesium_mg: getNum('mg_mg'),
      organic_matter_pct: getNum('om'),
    });
  }

  if (lines.length > 201) {
    warnings.push({ row: 201, column: '', message: 'Plik przekracza 200 wierszy. Przetworzono pierwsze 200.' });
  }

  return { points, errors, warnings, fieldName };
}

// ---------------------------------------------------------------------------
// JSON Parser
// ---------------------------------------------------------------------------

export function parseJsonLabData(jsonContent: string): ParseResult {
  try {
    const data = JSON.parse(jsonContent);
    const rows: Record<string, unknown>[] = Array.isArray(data) ? data : data.sample_points ?? data.points ?? data.samples ?? [];

    if (rows.length === 0) {
      return { points: [], errors: [{ row: 0, column: '', message: 'Brak danych probek w pliku JSON' }], warnings: [], fieldName: data.field_name ?? null };
    }

    const points: ParsedSamplePoint[] = [];
    const errors: ParseError[] = [];
    const warnings: ParseWarning[] = [];

    for (let i = 0; i < Math.min(rows.length, 200); i++) {
      const r = rows[i];
      const row = i + 1;

      const num = (key: string): number | null => {
        const val = r[key];
        if (val == null) return null;
        const n = typeof val === 'number' ? val : parseFloat(String(val).replace(',', '.'));
        return isNaN(n) ? null : n;
      };

      const cec = num('cec_me_per_100g') ?? num('cec') ?? num('TCEC');
      if (cec == null || cec <= 0 || cec > 100) {
        errors.push({ row, column: 'CEC', message: `CEC nieprawidlowy lub brak w obiekcie ${row}` });
        continue;
      }

      const sat = (r.cation_saturation ?? r) as Record<string, unknown>;
      const ca = num('calcium_pct') ?? (typeof sat.calcium_pct === 'number' ? sat.calcium_pct : 0);
      const mg = num('magnesium_pct') ?? (typeof sat.magnesium_pct === 'number' ? sat.magnesium_pct : 0);
      const k = num('potassium_pct') ?? (typeof sat.potassium_pct === 'number' ? sat.potassium_pct : 0);
      const na = num('sodium_pct') ?? (typeof sat.sodium_pct === 'number' ? sat.sodium_pct : 0);

      const loc = r.location as { lat?: number; lng?: number } | undefined;

      points.push({
        sample_number: (num('sample_number') ?? i + 1),
        lat: loc?.lat ?? num('lat') ?? null,
        lng: loc?.lng ?? num('lng') ?? null,
        cec_me_per_100g: cec,
        calcium_pct: ca,
        magnesium_pct: mg,
        potassium_pct: k,
        sodium_pct: na,
        ph_kcl: num('ph_kcl') ?? num('ph') ?? null,
        phosphorus_mg: num('phosphorus_mg') ?? null,
        potassium_mg: num('potassium_mg') ?? null,
        magnesium_mg: num('magnesium_mg') ?? null,
        organic_matter_pct: num('organic_matter_pct') ?? null,
      });
    }

    return { points, errors, warnings, fieldName: typeof data.field_name === 'string' ? data.field_name : null };
  } catch {
    return { points: [], errors: [{ row: 0, column: '', message: 'Nieprawidlowy format JSON' }], warnings: [], fieldName: null };
  }
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

export function validateParsedPoints(points: ParsedSamplePoint[]): { errors: ParseError[]; warnings: ParseWarning[] } {
  const errors: ParseError[] = [];
  const warnings: ParseWarning[] = [];

  if (points.length === 0) {
    errors.push({ row: 0, column: '', message: 'Brak prawidlowych probek do importu' });
    return { errors, warnings };
  }

  if (points.length < 3) {
    warnings.push({ row: 0, column: '', message: 'Mniej niz 3 probki. Wyniki moga byc mniej wiarygodne.' });
  }

  const cecValues = points.map((p) => p.cec_me_per_100g);
  const avg = cecValues.reduce((s, v) => s + v, 0) / cecValues.length;
  const stdDev = Math.sqrt(cecValues.reduce((s, v) => s + (v - avg) ** 2, 0) / cecValues.length);
  const cv = avg > 0 ? (stdDev / avg) * 100 : 0;

  if (cv > 30) {
    warnings.push({ row: 0, column: 'CEC', message: `CV=${cv.toFixed(0)}% > 30%. Pole mozaikowe — rozważ nawożenie strefowe.` });
  }

  return { errors, warnings };
}
