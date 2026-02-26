import type { CropRotationEntry, CropSeason, CropRotationStatus, MockField, CropCatalogEntry } from './types';

export { checkRotationWarningsEnhanced } from './rotation-rules';
export type { RotationWarning } from './rotation-rules';

/** Current agricultural season — boundary is August 1 */
export function getCurrentSeason(date: Date = new Date()): CropSeason {
  const year = date.getFullYear();
  const month = date.getMonth() + 1; // 1-12
  if (month >= 8) {
    const next = (year + 1) % 100;
    return `${year}/${String(next).padStart(2, '0')}`;
  }
  const prev = year - 1;
  const curr = year % 100;
  return `${prev}/${String(curr).padStart(2, '0')}`;
}

/** Parse season start year, e.g. "2024/25" → 2024 */
export function seasonStartYear(season: CropSeason): number {
  return parseInt(season.split('/')[0], 10);
}

/** Get next season string */
export function nextSeason(season: CropSeason): CropSeason {
  const start = seasonStartYear(season);
  const next = (start + 2) % 100;
  return `${start + 1}/${String(next).padStart(2, '0')}`;
}

/** Previous season string */
export function prevSeason(season: CropSeason): CropSeason {
  const start = seasonStartYear(season);
  const prev = start % 100;
  return `${start - 1}/${String(prev).padStart(2, '0')}`;
}

/** Find rotation entry for a field in a given season */
export function getFieldCropForSeason(
  entries: CropRotationEntry[],
  fieldId: string,
  season: CropSeason,
): CropRotationEntry | undefined {
  return entries.find(
    (e) => e.field_id === fieldId && e.season === season && e.seasonType === 'main',
  );
}

/** Derive current crop from rotation entries (with fallback to flat field data) */
export function deriveCurrentCrop(
  entries: CropRotationEntry[],
  field: MockField,
): { crop: string; variety: string; status: CropRotationStatus } {
  const season = getCurrentSeason();
  const entry = getFieldCropForSeason(entries, field.id, season);
  if (entry) {
    return { crop: entry.crop, variety: entry.variety, status: entry.status };
  }
  return { crop: field.crop, variety: field.crop_variety, status: 'growing' };
}

/** Derive previous crop (season n-1) */
export function derivePreviousCrop(
  entries: CropRotationEntry[],
  fieldId: string,
): string | undefined {
  const season = getCurrentSeason();
  const prev = prevSeason(season);
  const entry = getFieldCropForSeason(entries, fieldId, prev);
  return entry?.crop;
}

/** Derive planned crop (next season) */
export function derivePlannedCrop(
  entries: CropRotationEntry[],
  fieldId: string,
): CropRotationEntry | undefined {
  const season = getCurrentSeason();
  const next = nextSeason(season);
  return getFieldCropForSeason(entries, fieldId, next);
}

/** All rotation entries for a field, sorted oldest → newest */
export function getFieldRotationHistory(
  entries: CropRotationEntry[],
  fieldId: string,
): CropRotationEntry[] {
  return entries
    .filter((e) => e.field_id === fieldId && e.seasonType === 'main')
    .sort((a, b) => a.season.localeCompare(b.season));
}

/** Rotation warnings — e.g. cereals after cereals */
export function checkRotationWarnings(
  entries: CropRotationEntry[],
  fieldId: string,
  newCrop: CropCatalogEntry,
): string[] {
  const warnings: string[] = [];
  const season = getCurrentSeason();
  const current = getFieldCropForSeason(entries, fieldId, season);

  if (current && current.cropGroup === 'cereals' && newCrop.group === 'cereals') {
    warnings.push('Zboza po zbozach — rozwaz przerwanie rotacji roslina okopowa lub straczkowa');
  }
  if (current && current.crop === newCrop.name) {
    warnings.push('Ta sama uprawa dwa sezony z rzedu moze obnizac plony');
  }
  return warnings;
}
