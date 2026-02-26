import { ValueObject, ok, err } from '@meteotrack/shared-kernel';
import type { Result } from '@meteotrack/shared-kernel';

interface FieldAreaProps {
  readonly hectares: number;
}

export class FieldArea extends ValueObject<FieldAreaProps> {
  static readonly MAX_HECTARES = 10_000;

  private constructor(props: FieldAreaProps) {
    super(props);
  }

  static create(hectares: number): Result<FieldArea, string> {
    if (hectares <= 0) {
      return err('Area must be positive');
    }

    if (hectares > FieldArea.MAX_HECTARES) {
      return err(`Area cannot exceed ${FieldArea.MAX_HECTARES} ha`);
    }

    // 4 decimal precision
    const rounded = Math.round(hectares * 10000) / 10000;
    return ok(new FieldArea({ hectares: rounded }));
  }

  get hectares(): number {
    return this.props.hectares;
  }

  get squareMeters(): number {
    return this.props.hectares * 10000;
  }
}
