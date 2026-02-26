import { ValueObject } from '@meteotrack/shared-kernel';

interface MoneyProps {
  readonly amount: number;
  readonly currency: 'PLN';
}

export class Money extends ValueObject<MoneyProps> {
  private constructor(props: MoneyProps) {
    super(props);
  }

  static create(amount: number, currency: 'PLN' = 'PLN'): Money {
    if (amount < 0) {
      throw new Error('Money amount cannot be negative');
    }
    return new Money({ amount, currency });
  }

  get amount(): number {
    return this.props.amount;
  }

  get currency(): 'PLN' {
    return this.props.currency;
  }

  add(other: Money): Money {
    return Money.create(this.amount + other.amount, this.currency);
  }

  subtract(other: Money): Money {
    return Money.create(this.amount - other.amount, this.currency);
  }

  multiply(factor: number): Money {
    return Money.create(this.amount * factor, this.currency);
  }

  applyDiscount(percent: number): Money {
    return Money.create(this.amount * (1 - percent / 100), this.currency);
  }
}
