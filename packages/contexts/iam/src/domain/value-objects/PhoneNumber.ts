import { ValueObject } from '@meteotrack/shared-kernel';
import { InvalidPhoneError } from '../errors/AuthError';

interface PhoneNumberProps {
  readonly value: string;
}

/**
 * E.164 phone number format: +[country code][subscriber number]
 * Examples: +48123456789 (Poland), +1234567890 (US)
 */
const E164_REGEX = /^\+[1-9]\d{6,14}$/;

export class PhoneNumber extends ValueObject<PhoneNumberProps> {
  private constructor(props: PhoneNumberProps) {
    super(props);
  }

  static create(phone: string): PhoneNumber {
    const cleaned = phone.replace(/[\s()-]/g, '');
    if (!E164_REGEX.test(cleaned)) {
      throw new InvalidPhoneError(phone);
    }
    return new PhoneNumber({ value: cleaned });
  }

  get value(): string {
    return this.props.value;
  }

  get countryCode(): string {
    if (this.props.value.startsWith('+48')) return '+48';
    const match = this.props.value.match(/^\+(\d{1,3})/);
    return match ? `+${match[1]}` : '';
  }

  toString(): string {
    return this.props.value;
  }
}
