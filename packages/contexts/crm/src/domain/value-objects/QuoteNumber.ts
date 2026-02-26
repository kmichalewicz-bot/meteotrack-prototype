import { ValueObject } from '@meteotrack/shared-kernel';

const QUOTE_NUMBER_REGEX = /^MET-\d{4}-\d{4}$/;

interface QuoteNumberProps {
  readonly value: string;
}

export class QuoteNumber extends ValueObject<QuoteNumberProps> {
  private constructor(props: QuoteNumberProps) {
    super(props);
  }

  static create(value: string): QuoteNumber {
    if (!QUOTE_NUMBER_REGEX.test(value)) {
      throw new Error(
        `Invalid quote number format: "${value}". Expected MET-YYYY-NNNN`,
      );
    }
    return new QuoteNumber({ value });
  }

  static generate(year: number, sequence: number): QuoteNumber {
    if (year < 2020 || year > 2100) {
      throw new Error(`Invalid year for quote number: ${year}`);
    }
    if (sequence < 1 || sequence > 9999) {
      throw new Error(`Quote sequence must be between 1 and 9999. Got ${sequence}`);
    }
    const padded = String(sequence).padStart(4, '0');
    return new QuoteNumber({ value: `MET-${year}-${padded}` });
  }

  get value(): string {
    return this.props.value;
  }

  get year(): number {
    return parseInt(this.props.value.split('-')[1], 10);
  }

  get sequence(): number {
    return parseInt(this.props.value.split('-')[2], 10);
  }
}
