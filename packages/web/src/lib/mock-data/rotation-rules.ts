import type { CropRotationEntry, CropCatalogEntry, CropGroup } from './types';
import { getFieldRotationHistory, seasonStartYear } from './crop-rotation-utils';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface RotationWarning {
  rule: string;
  severity: 'info' | 'warning' | 'error';
  message: string;
}

// ---------------------------------------------------------------------------
// Group labels (Polish)
// ---------------------------------------------------------------------------

const GROUP_LABELS: Record<CropGroup, string> = {
  cereals: 'Zboza',
  oilseeds: 'Oleiste',
  root_crops: 'Okopowe',
  legumes: 'Straczkowe',
  grasses: 'Trawy',
  other: 'Inne',
};

// ---------------------------------------------------------------------------
// Enhanced rotation checker — 7 agronomic rules
// ---------------------------------------------------------------------------

export function checkRotationWarningsEnhanced(
  entries: CropRotationEntry[],
  fieldId: string,
  newCrop: CropCatalogEntry,
  targetSeason: string,
): RotationWarning[] {
  const warnings: RotationWarning[] = [];
  const history = getFieldRotationHistory(entries, fieldId);
  const targetYear = seasonStartYear(targetSeason);

  // Find entries before the target season (sorted oldest→newest)
  const prior = history.filter((e) => seasonStartYear(e.season) < targetYear);

  const prev1 = prior.length > 0 ? prior[prior.length - 1] : undefined;
  const prev2 = prior.length > 1 ? prior[prior.length - 2] : undefined;

  // Rule 1: Same crop 2 seasons in a row
  if (prev1 && prev1.crop === newCrop.name) {
    warnings.push({
      rule: 'same-crop-repeat',
      severity: 'warning',
      message: 'Ta sama uprawa dwa sezony z rzedu moze obnizac plony',
    });
  }

  // Rule 2: Cereals after cereals
  if (
    prev1 &&
    prev1.cropGroup === 'cereals' &&
    newCrop.group === 'cereals' &&
    prev1.crop !== newCrop.name // Rule 1 already covers exact match
  ) {
    warnings.push({
      rule: 'cereals-after-cereals',
      severity: 'warning',
      message: 'Zboza po zbozach — rozwaz roslina okopowa lub straczkowa',
    });
  }

  // Rule 3: Same group 3 seasons in a row
  if (
    prev1 &&
    prev2 &&
    prev1.cropGroup === newCrop.group &&
    prev2.cropGroup === newCrop.group
  ) {
    warnings.push({
      rule: 'group-3x',
      severity: 'warning',
      message: `3 sezony z rzedu grupy ${GROUP_LABELS[newCrop.group]} — ryzyko wyczerpania gleby`,
    });
  }

  // Rule 4: Rapeseed max every 4 years
  if (newCrop.name === 'Rzepak ozimy') {
    const recentRapeseed = prior.filter(
      (e) =>
        e.crop === 'Rzepak ozimy' &&
        targetYear - seasonStartYear(e.season) < 4,
    );
    if (recentRapeseed.length > 0) {
      warnings.push({
        rule: 'rapeseed-4yr',
        severity: 'error',
        message: 'Rzepak ozimy maks. co 4 lata na tym samym polu',
      });
    }
  }

  // Rule 5: Root crops max every 3 years
  if (newCrop.group === 'root_crops') {
    const recentRoot = prior.filter(
      (e) =>
        e.cropGroup === 'root_crops' &&
        targetYear - seasonStartYear(e.season) < 3,
    );
    if (recentRoot.length > 0) {
      warnings.push({
        rule: 'root-crops-3yr',
        severity: 'warning',
        message: 'Rosliny okopowe co 3 lata (burak/ziemniak)',
      });
    }
  }

  // Rule 6: Good predecessor — legumes before cereals
  if (prev1 && prev1.cropGroup === 'legumes' && newCrop.group === 'cereals') {
    warnings.push({
      rule: 'legume-predecessor',
      severity: 'info',
      message: 'Straczkowe to dobry przedplon dla zboz — wyzszy plon',
    });
  }

  // Rule 7: Oilseeds after oilseeds
  if (
    prev1 &&
    prev1.cropGroup === 'oilseeds' &&
    newCrop.group === 'oilseeds'
  ) {
    warnings.push({
      rule: 'oilseeds-after-oilseeds',
      severity: 'warning',
      message: 'Oleiste po oleistych — ryzyko chorob grzybowych',
    });
  }

  return warnings;
}
