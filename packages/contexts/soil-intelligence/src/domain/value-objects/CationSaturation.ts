import { ValueObject, ValidationError } from '@meteotrack/shared-kernel';
import { DeviationFromIdeal } from './DeviationFromIdeal';
import type { CationParameter } from './DeviationFromIdeal';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type AnalysisFramework = 'bcsr' | 'sufficiency_level';

export interface CationSaturationProps {
  readonly calciumPct: number;
  readonly magnesiumPct: number;
  readonly potassiumPct: number;
  readonly sodiumPct: number;
}

// ---------------------------------------------------------------------------
// Ideal ranges per framework
// ---------------------------------------------------------------------------

interface IdealRange {
  readonly min: number;
  readonly max: number;
}

const BCSR_IDEALS: Record<CationParameter, IdealRange> = {
  Ca: { min: 60, max: 70 },
  Mg: { min: 10, max: 20 },
  K:  { min: 2, max: 5 },
  Na: { min: 0.5, max: 3 },
};

const SUFFICIENCY_IDEALS: Record<CationParameter, IdealRange> = {
  Ca: { min: 40, max: 80 },
  Mg: { min: 5, max: 25 },
  K:  { min: 1, max: 7 },
  Na: { min: 0, max: 5 },
};

// ---------------------------------------------------------------------------
// Value Object
// ---------------------------------------------------------------------------

export class CationSaturation extends ValueObject<CationSaturationProps> {
  // -- Factory --------------------------------------------------------------

  static create(params: {
    calciumPct: number;
    magnesiumPct: number;
    potassiumPct: number;
    sodiumPct: number;
  }): CationSaturation {
    const { calciumPct, magnesiumPct, potassiumPct, sodiumPct } = params;

    if (calciumPct < 0 || calciumPct > 100) {
      throw new ValidationError('calciumPct must be between 0 and 100');
    }
    if (magnesiumPct < 0 || magnesiumPct > 100) {
      throw new ValidationError('magnesiumPct must be between 0 and 100');
    }
    if (potassiumPct < 0 || potassiumPct > 100) {
      throw new ValidationError('potassiumPct must be between 0 and 100');
    }
    if (sodiumPct < 0 || sodiumPct > 100) {
      throw new ValidationError('sodiumPct must be between 0 and 100');
    }

    const sum = calciumPct + magnesiumPct + potassiumPct + sodiumPct;
    // Tolerance for IEEE 754 floating-point arithmetic (lab data uses decimals)
    const EPSILON = 0.01;
    if (sum > 100 + EPSILON) {
      throw new ValidationError(
        `Sum of base cation saturations (${sum}%) cannot exceed 100%`,
      );
    }

    return new CationSaturation({ calciumPct, magnesiumPct, potassiumPct, sodiumPct });
  }

  // -- Getters --------------------------------------------------------------

  get calciumPct(): number { return this.props.calciumPct; }
  get magnesiumPct(): number { return this.props.magnesiumPct; }
  get potassiumPct(): number { return this.props.potassiumPct; }
  get sodiumPct(): number { return this.props.sodiumPct; }

  get totalBaseSaturationPct(): number {
    return (
      this.props.calciumPct +
      this.props.magnesiumPct +
      this.props.potassiumPct +
      this.props.sodiumPct
    );
  }

  get hydrogenPct(): number {
    return Math.max(0, 100 - this.totalBaseSaturationPct);
  }

  // -- Deviation analysis ---------------------------------------------------

  deviationsFromIdeal(framework: AnalysisFramework): DeviationFromIdeal[] {
    const ideals = framework === 'bcsr' ? BCSR_IDEALS : SUFFICIENCY_IDEALS;

    const parameterMap: Record<CationParameter, number> = {
      Ca: this.props.calciumPct,
      Mg: this.props.magnesiumPct,
      K: this.props.potassiumPct,
      Na: this.props.sodiumPct,
    };

    return (Object.keys(ideals) as CationParameter[]).map((parameter) =>
      DeviationFromIdeal.create({
        parameter,
        actualPct: parameterMap[parameter],
        idealMinPct: ideals[parameter].min,
        idealMaxPct: ideals[parameter].max,
      }),
    );
  }
}
