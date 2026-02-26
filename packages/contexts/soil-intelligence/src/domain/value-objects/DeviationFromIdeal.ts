import { ValueObject } from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type CationParameter = 'Ca' | 'Mg' | 'K' | 'Na';

export type DeviationSeverity = 'optimal' | 'minor' | 'moderate' | 'severe';

export interface DeviationFromIdealProps {
  readonly parameter: CationParameter;
  readonly actualPct: number;
  readonly idealMinPct: number;
  readonly idealMaxPct: number;
  readonly deviationPct: number;
  readonly severity: DeviationSeverity;
}

// ---------------------------------------------------------------------------
// Financial impact estimation per parameter (PLN/ha)
// ---------------------------------------------------------------------------

const FINANCIAL_IMPACT_RANGES: Record<CationParameter, { min: number; max: number }> = {
  Ca: { min: 100, max: 300 },
  Mg: { min: 380, max: 900 },
  K:  { min: 200, max: 500 },
  Na: { min: 50, max: 150 },
};

// ---------------------------------------------------------------------------
// Value Object
// ---------------------------------------------------------------------------

export class DeviationFromIdeal extends ValueObject<DeviationFromIdealProps> {
  // -- Factory --------------------------------------------------------------

  static create(params: {
    parameter: CationParameter;
    actualPct: number;
    idealMinPct: number;
    idealMaxPct: number;
  }): DeviationFromIdeal {
    const { parameter, actualPct, idealMinPct, idealMaxPct } = params;
    const idealMid = (idealMinPct + idealMaxPct) / 2;

    let deviationPct: number;
    if (actualPct < idealMinPct) {
      deviationPct = actualPct - idealMinPct;
    } else if (actualPct > idealMaxPct) {
      deviationPct = actualPct - idealMaxPct;
    } else {
      deviationPct = 0;
    }

    const absDeviationFromMid = Math.abs(actualPct - idealMid);
    const halfRange = (idealMaxPct - idealMinPct) / 2;
    const relativeDeviation = halfRange > 0
      ? (absDeviationFromMid - halfRange) / halfRange
      : absDeviationFromMid;

    let severity: DeviationSeverity;
    if (deviationPct === 0) {
      severity = 'optimal';
    } else if (Math.abs(relativeDeviation) < 0.2 || Math.abs(deviationPct) < 2) {
      severity = 'minor';
    } else if (Math.abs(relativeDeviation) < 0.5 || Math.abs(deviationPct) < 5) {
      severity = 'moderate';
    } else {
      severity = 'severe';
    }

    return new DeviationFromIdeal({
      parameter,
      actualPct,
      idealMinPct,
      idealMaxPct,
      deviationPct: Math.round(deviationPct * 100) / 100,
      severity,
    });
  }

  // -- Getters --------------------------------------------------------------

  get parameter(): CationParameter { return this.props.parameter; }
  get actualPct(): number { return this.props.actualPct; }
  get idealMinPct(): number { return this.props.idealMinPct; }
  get idealMaxPct(): number { return this.props.idealMaxPct; }
  get deviationPct(): number { return this.props.deviationPct; }
  get severity(): DeviationSeverity { return this.props.severity; }

  // -- Computed properties --------------------------------------------------

  get financialImpactPlnPerHa(): number | null {
    if (this.props.severity === 'optimal') {
      return null;
    }

    const range = FINANCIAL_IMPACT_RANGES[this.props.parameter];
    const severityMultiplier: Record<DeviationSeverity, number> = {
      optimal: 0,
      minor: 0.3,
      moderate: 0.6,
      severe: 1.0,
    };

    const multiplier = severityMultiplier[this.props.severity];
    return Math.round(range.min + (range.max - range.min) * multiplier);
  }
}
