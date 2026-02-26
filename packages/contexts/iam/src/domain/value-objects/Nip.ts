import { ValueObject } from '@meteotrack/shared-kernel';
import { InvalidNipError } from '../errors/AuthError';

interface NipProps {
  readonly value: string;
}

const NIP_WEIGHTS = [6, 5, 7, 2, 3, 4, 5, 6, 7] as const;
const NIP_LENGTH = 10;

export class Nip extends ValueObject<NipProps> {
  private constructor(props: NipProps) {
    super(props);
  }

  static create(nip: string): Nip {
    const cleaned = Nip.format(nip);
    if (!Nip.isValidFormat(cleaned)) {
      throw new InvalidNipError(nip, 'NIP must be exactly 10 digits');
    }
    if (!Nip.validateChecksum(cleaned)) {
      throw new InvalidNipError(nip, 'NIP checksum is invalid');
    }
    return new Nip({ value: cleaned });
  }

  private static format(nip: string): string {
    return nip.replace(/[\s-]/g, '');
  }

  private static isValidFormat(nip: string): boolean {
    return /^\d{10}$/.test(nip);
  }

  private static validateChecksum(nip: string): boolean {
    const digits = nip.split('').map(Number);

    let sum = 0;
    for (let i = 0; i < NIP_LENGTH - 1; i++) {
      sum += digits[i] * NIP_WEIGHTS[i];
    }

    const checkDigit = sum % 11;

    if (checkDigit === 10) {
      return false;
    }

    return checkDigit === digits[NIP_LENGTH - 1];
  }

  get value(): string {
    return this.props.value;
  }

  get formatted(): string {
    const v = this.props.value;
    return `${v.slice(0, 3)}-${v.slice(3, 6)}-${v.slice(6, 8)}-${v.slice(8)}`;
  }

  toString(): string {
    return this.props.value;
  }
}
