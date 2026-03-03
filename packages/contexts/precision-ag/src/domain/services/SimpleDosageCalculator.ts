import type { AgronomicSoilCategory, LabMethod } from '../reference-data/types';
import type { BoundaryRow, ContentClass } from '../reference-data/boundary-numbers-egner';
import { getContentClass, BOUNDARY_P_EGNER, BOUNDARY_K_EGNER, BOUNDARY_MG_EGNER } from '../reference-data/boundary-numbers-egner';
import { BOUNDARY_P_MEHLICH, BOUNDARY_K_MEHLICH, BOUNDARY_MG_MEHLICH } from '../reference-data/boundary-numbers-mehlich';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Default dose multipliers per soil content class */
export const DEFAULT_CLASS_MULTIPLIERS: Record<ContentClass, number> = {
  bardzo_niska: 1.4,
  niska: 1.2,
  srednia: 1.0,
  wysoka: 0.5,
  bardzo_wysoka: 0.0,
};

/** Standard nutrient IDs that support automatic classification via boundary numbers */
export type StandardNutrient = 'P2O5' | 'K2O' | 'MgO';

/** User-defined range for custom classification */
export interface CustomRange {
  label: string;
  min: number;
  max: number;
  multiplier: number;
}

/**
 * Classification mode for a single nutrient.
 *
 * - `direct`: User manually selects a content class (e.g. "niska")
 * - `standard`: Classify automatically using boundary numbers (Egner / Mehlich)
 * - `custom_ranges`: User defines their own value ranges with multipliers
 */
export type ClassificationMode =
  | { type: 'direct'; contentClass: ContentClass }
  | { type: 'standard'; sampleValue: number; nutrient: StandardNutrient; soilCategory: AgronomicSoilCategory; labMethod: LabMethod }
  | { type: 'custom_ranges'; sampleValue: number; ranges: CustomRange[] };

/** Input for a single nutrient */
export interface NutrientDosageInput {
  nutrientName: string;
  baseDoseKgHa: number;
  classification: ClassificationMode;
}

/** Complete plan input */
export interface SimpleDosagePlanInput {
  fieldName?: string;
  nutrients: NutrientDosageInput[];
  /** Override default multipliers for content classes (only for `direct` and `standard` modes) */
  classMultipliers?: Partial<Record<ContentClass, number>>;
}

/** Result for a single nutrient */
export interface NutrientDosageResult {
  nutrientName: string;
  baseDoseKgHa: number;
  classLabel: string;
  multiplier: number;
  adjustedDoseKgHa: number;
}

/** Full plan result */
export interface SimpleDosagePlanResult {
  fieldName?: string;
  nutrients: NutrientDosageResult[];
}

// ---------------------------------------------------------------------------
// Engine
// ---------------------------------------------------------------------------

export function calculateSimpleDosagePlan(input: SimpleDosagePlanInput): SimpleDosagePlanResult {
  const mergedMultipliers = { ...DEFAULT_CLASS_MULTIPLIERS, ...input.classMultipliers };

  const nutrients = input.nutrients.map((n): NutrientDosageResult => {
    const { classLabel, multiplier } = resolveClassification(n.classification, mergedMultipliers);
    const adjustedDoseKgHa = round2(Math.max(0, n.baseDoseKgHa * multiplier));

    return {
      nutrientName: n.nutrientName,
      baseDoseKgHa: n.baseDoseKgHa,
      classLabel,
      multiplier: round2(multiplier),
      adjustedDoseKgHa,
    };
  });

  return { fieldName: input.fieldName, nutrients };
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function resolveClassification(
  classification: ClassificationMode,
  multipliers: Record<ContentClass, number>,
): { classLabel: string; multiplier: number } {
  switch (classification.type) {
    case 'direct':
      return {
        classLabel: classification.contentClass,
        multiplier: multipliers[classification.contentClass],
      };

    case 'standard': {
      const boundaries = getStandardBoundaries(
        classification.nutrient,
        classification.soilCategory,
        classification.labMethod,
      );
      const contentClass = getContentClass(classification.sampleValue, boundaries);
      return {
        classLabel: contentClass,
        multiplier: multipliers[contentClass],
      };
    }

    case 'custom_ranges': {
      const range = findMatchingRange(classification.sampleValue, classification.ranges);
      if (!range) {
        return { classLabel: 'brak_klasyfikacji', multiplier: 1.0 };
      }
      return { classLabel: range.label, multiplier: range.multiplier };
    }
  }
}

function getStandardBoundaries(
  nutrient: StandardNutrient,
  soilCategory: AgronomicSoilCategory,
  labMethod: LabMethod,
): BoundaryRow {
  if (labMethod === 'egner') {
    switch (nutrient) {
      case 'P2O5': return BOUNDARY_P_EGNER[soilCategory];
      case 'K2O': return BOUNDARY_K_EGNER[soilCategory];
      case 'MgO': return BOUNDARY_MG_EGNER[soilCategory];
    }
  } else {
    switch (nutrient) {
      case 'P2O5': return BOUNDARY_P_MEHLICH[soilCategory];
      case 'K2O': return BOUNDARY_K_MEHLICH[soilCategory];
      case 'MgO': return BOUNDARY_MG_MEHLICH[soilCategory];
    }
  }
}

function findMatchingRange(value: number, ranges: CustomRange[]): CustomRange | null {
  for (const range of ranges) {
    if (value >= range.min && value < range.max) {
      return range;
    }
  }
  // Check if value matches the upper bound of the last range
  if (ranges.length > 0) {
    const last = ranges[ranges.length - 1];
    if (value >= last.max) return last;
  }
  return null;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}
