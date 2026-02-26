import type { CropRotationEntry } from './types';
import { getFieldRotationHistory, seasonStartYear } from './crop-rotation-utils';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface RotationTemplate {
  id: string;
  name: string;
  /** Short description of the rotation */
  description: string;
  /** Ordered list of crops in one full cycle */
  cycle: string[];
  /** Number of years in one full cycle */
  cycleLength: number;
  /** Soil types this rotation is best suited for (empty = universal) */
  suitableSoils: string[];
  /** Tags for categorisation */
  tags: ('intensive' | 'extensive' | 'ecological' | 'with-legume' | 'with-root-crop' | 'simplified')[];
}

export interface RotationMatch {
  template: RotationTemplate;
  /** 0-1 score — how well the history matches this template */
  confidence: number;
  /** Position in the cycle the field is currently at (0-based) */
  currentPosition: number;
  /** Next crop suggested by this template */
  suggestedNextCrop: string;
  /** How many consecutive seasons matched */
  matchedSeasons: number;
}

// ---------------------------------------------------------------------------
// Predefined rotation templates (common Polish plodozmian cycles)
// ---------------------------------------------------------------------------

export const ROTATION_TEMPLATES: RotationTemplate[] = [
  {
    id: 'norfolk-4',
    name: 'Norfolk 4-letni',
    description: 'Klasyczny plodozmian: rzepak, pszenica, kukurydza, jeczmien',
    cycle: ['Rzepak ozimy', 'Pszenica ozima', 'Kukurydza', 'Jeczmien jary'],
    cycleLength: 4,
    suitableSoils: ['Glina lekka', 'Glina srednia', 'Less'],
    tags: ['intensive'],
  },
  {
    id: 'intensive-wheat-4',
    name: 'Pszeniczny intensywny',
    description: 'Burak — pszenica — rzepak — pszenica (silne gleby)',
    cycle: ['Burak cukrowy', 'Pszenica ozima', 'Rzepak ozimy', 'Pszenica ozima'],
    cycleLength: 4,
    suitableSoils: ['Czarnoziem', 'Glina srednia', 'Less'],
    tags: ['intensive', 'with-root-crop'],
  },
  {
    id: 'legume-5',
    name: 'Z roslina straczkowa (5-letni)',
    description: 'Rzepak, pszenica, kukurydza, groch, pszenica',
    cycle: ['Rzepak ozimy', 'Pszenica ozima', 'Kukurydza', 'Groch', 'Pszenica ozima'],
    cycleLength: 5,
    suitableSoils: [],
    tags: ['extensive', 'with-legume'],
  },
  {
    id: 'simplified-3',
    name: 'Uproszczony 3-letni',
    description: 'Rzepak, pszenica, jeczmien — rotacja minimum',
    cycle: ['Rzepak ozimy', 'Pszenica ozima', 'Jeczmien jary'],
    cycleLength: 3,
    suitableSoils: [],
    tags: ['simplified'],
  },
  {
    id: 'corn-based-3',
    name: 'Kukurydziany 3-letni',
    description: 'Kukurydza, pszenica, rzepak',
    cycle: ['Kukurydza', 'Pszenica ozima', 'Rzepak ozimy'],
    cycleLength: 3,
    suitableSoils: ['Glina lekka', 'Glina srednia', 'Czarnoziem'],
    tags: ['intensive'],
  },
  {
    id: 'ecological-6',
    name: 'Ekologiczny 6-letni',
    description: 'Rzepak, pszenica, kukurydza, groch, pszenica, jeczmien',
    cycle: ['Rzepak ozimy', 'Pszenica ozima', 'Kukurydza', 'Groch', 'Pszenica ozima', 'Jeczmien jary'],
    cycleLength: 6,
    suitableSoils: [],
    tags: ['ecological', 'extensive', 'with-legume'],
  },
  {
    id: 'root-crop-4',
    name: 'Okopowy 4-letni',
    description: 'Ziemniak/burak, pszenica, rzepak, jeczmien',
    cycle: ['Ziemniak', 'Pszenica ozima', 'Rzepak ozimy', 'Jeczmien jary'],
    cycleLength: 4,
    suitableSoils: ['Piasek gliniasty', 'Glina lekka'],
    tags: ['with-root-crop'],
  },
  {
    id: 'winter-intensive-4',
    name: 'Oziminy intensywne',
    description: 'Rzepak, pszenica oz., burak, pszenica oz.',
    cycle: ['Rzepak ozimy', 'Pszenica ozima', 'Burak cukrowy', 'Pszenica ozima'],
    cycleLength: 4,
    suitableSoils: ['Czarnoziem', 'Less', 'Glina srednia'],
    tags: ['intensive', 'with-root-crop'],
  },
];

// ---------------------------------------------------------------------------
// Pattern detection — match field history against rotation templates
// ---------------------------------------------------------------------------

/**
 * Try to match a crop sequence (from history) against a rotation template cycle.
 * The cycle repeats, so we test all possible starting positions.
 * Returns the best match (position + number of matched crops).
 */
function matchSequenceToTemplate(
  cropSequence: string[],
  template: RotationTemplate,
): { matchedSeasons: number; currentPosition: number } | null {
  if (cropSequence.length === 0) return null;

  const { cycle } = template;
  let bestMatch = 0;
  let bestPosition = 0;

  // Try every possible starting offset in the cycle
  for (let offset = 0; offset < cycle.length; offset++) {
    let matched = 0;
    for (let i = 0; i < cropSequence.length; i++) {
      const cycleIdx = (offset + i) % cycle.length;
      if (cropSequence[i] === cycle[cycleIdx]) {
        matched++;
      } else {
        // Allow one mismatch if we already have good matches
        if (matched >= 2 && i === cropSequence.length - 1) {
          // Last entry doesn't match — still count previous matches
        } else if (matched < 2 && i < 2) {
          // Early mismatch — break
          break;
        }
      }
    }
    if (matched > bestMatch) {
      bestMatch = matched;
      bestPosition = (offset + cropSequence.length) % cycle.length;
    }
  }

  if (bestMatch < 2) return null; // Need at least 2 consecutive matches

  return { matchedSeasons: bestMatch, currentPosition: bestPosition };
}

/**
 * Detect which rotation templates best fit a field's crop history.
 * Only considers entries BEFORE the target season.
 * Returns matches sorted by confidence (highest first).
 */
export function detectRotationPattern(
  entries: CropRotationEntry[],
  fieldId: string,
  targetSeason?: string,
): RotationMatch[] {
  const history = getFieldRotationHistory(entries, fieldId);
  // Only look at entries before the target season (so suggestion = what to plant NOW)
  const prior = targetSeason
    ? history.filter((e) => seasonStartYear(e.season) < seasonStartYear(targetSeason))
    : history;
  if (prior.length < 2) return [];

  // Extract crop names in chronological order
  const cropSequence = prior.map((e) => e.crop);

  const matches: RotationMatch[] = [];

  for (const template of ROTATION_TEMPLATES) {
    const result = matchSequenceToTemplate(cropSequence, template);
    if (!result) continue;

    const confidence = result.matchedSeasons / Math.max(cropSequence.length, template.cycleLength);
    const suggestedNextCrop = template.cycle[result.currentPosition % template.cycle.length];

    matches.push({
      template,
      confidence,
      currentPosition: result.currentPosition,
      suggestedNextCrop,
      matchedSeasons: result.matchedSeasons,
    });
  }

  // Sort by confidence descending
  matches.sort((a, b) => b.confidence - a.confidence);

  return matches;
}

/**
 * Get the best rotation suggestion for a field's target season.
 * Returns the top-matching template's suggestion, or null if no good match.
 */
export function suggestNextCrop(
  entries: CropRotationEntry[],
  fieldId: string,
  targetSeason?: string,
): { crop: string; template: RotationTemplate; confidence: number } | null {
  const matches = detectRotationPattern(entries, fieldId, targetSeason);
  if (matches.length === 0) return null;

  const best = matches[0];
  // Only suggest if confidence is reasonable (at least 50%)
  if (best.confidence < 0.4) return null;

  return {
    crop: best.suggestedNextCrop,
    template: best.template,
    confidence: best.confidence,
  };
}

/**
 * Get all templates suitable for a given soil type.
 * Returns templates sorted by specificity (soil-specific first, then universal).
 */
export function getTemplatesForSoil(soilType: string): RotationTemplate[] {
  const specific = ROTATION_TEMPLATES.filter((t) =>
    t.suitableSoils.length > 0 && t.suitableSoils.includes(soilType),
  );
  const universal = ROTATION_TEMPLATES.filter((t) => t.suitableSoils.length === 0);
  return [...specific, ...universal];
}
