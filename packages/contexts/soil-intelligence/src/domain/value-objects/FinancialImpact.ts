import { ValueObject } from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface FinancialImpactProps {
  readonly correctionCostPlnPerHa: number;
  readonly estimatedYieldGainDtPerHa: number;
  readonly estimatedRevenueGainPlnPerHa: number;
  readonly netBenefitPlnPerHa: number;
  readonly roiPct: number;
  readonly paybackSeasons: number;
}

// ---------------------------------------------------------------------------
// Value Object
// ---------------------------------------------------------------------------

export class FinancialImpact extends ValueObject<FinancialImpactProps> {
  // -- Factory --------------------------------------------------------------

  static compute(params: {
    correctionCost: number;
    yieldGain: number;
    cropPricePlnPerDt: number;
  }): FinancialImpact {
    const { correctionCost, yieldGain, cropPricePlnPerDt } = params;

    const estimatedRevenueGain = yieldGain * cropPricePlnPerDt;
    const netBenefit = estimatedRevenueGain - correctionCost;
    const roiPct = correctionCost > 0
      ? Math.round((netBenefit / correctionCost) * 100 * 100) / 100
      : 0;
    const paybackSeasons = estimatedRevenueGain > 0
      ? Math.ceil(correctionCost / estimatedRevenueGain)
      : 0;

    return new FinancialImpact({
      correctionCostPlnPerHa: correctionCost,
      estimatedYieldGainDtPerHa: yieldGain,
      estimatedRevenueGainPlnPerHa: Math.round(estimatedRevenueGain * 100) / 100,
      netBenefitPlnPerHa: Math.round(netBenefit * 100) / 100,
      roiPct,
      paybackSeasons,
    });
  }

  // -- Getters --------------------------------------------------------------

  get correctionCostPlnPerHa(): number { return this.props.correctionCostPlnPerHa; }
  get estimatedYieldGainDtPerHa(): number { return this.props.estimatedYieldGainDtPerHa; }
  get estimatedRevenueGainPlnPerHa(): number { return this.props.estimatedRevenueGainPlnPerHa; }
  get netBenefitPlnPerHa(): number { return this.props.netBenefitPlnPerHa; }
  get roiPct(): number { return this.props.roiPct; }
  get paybackSeasons(): number { return this.props.paybackSeasons; }
}
