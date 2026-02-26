import { ValueObject } from '@meteotrack/shared-kernel';

interface PriceTierProps {
  readonly minHa: number;
  readonly maxHa: number;
  readonly pricePerHa: number;
}

export class PriceTier extends ValueObject<PriceTierProps> {
  private constructor(props: PriceTierProps) {
    super(props);
  }

  static create(minHa: number, maxHa: number, pricePerHa: number): PriceTier {
    if (minHa < 0) {
      throw new Error('PriceTier minHa cannot be negative');
    }
    if (maxHa < 0) {
      throw new Error('PriceTier maxHa cannot be negative');
    }
    if (minHa >= maxHa) {
      throw new Error(
        `PriceTier minHa (${minHa}) must be less than maxHa (${maxHa})`,
      );
    }
    if (pricePerHa < 0) {
      throw new Error('PriceTier pricePerHa cannot be negative');
    }
    return new PriceTier({ minHa, maxHa, pricePerHa });
  }

  get minHa(): number {
    return this.props.minHa;
  }

  get maxHa(): number {
    return this.props.maxHa;
  }

  get pricePerHa(): number {
    return this.props.pricePerHa;
  }

  containsHa(ha: number): boolean {
    return ha >= this.minHa && ha < this.maxHa;
  }

  calculatePrice(ha: number): number {
    return ha * this.pricePerHa;
  }
}
