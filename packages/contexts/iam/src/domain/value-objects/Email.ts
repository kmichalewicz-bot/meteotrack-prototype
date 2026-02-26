import { ValueObject } from '@meteotrack/shared-kernel';
import { InvalidEmailError } from '../errors/AuthError';

interface EmailProps {
  readonly value: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class Email extends ValueObject<EmailProps> {
  private constructor(props: EmailProps) {
    super(props);
  }

  static create(email: string): Email {
    const trimmed = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(trimmed)) {
      throw new InvalidEmailError(email);
    }
    return new Email({ value: trimmed });
  }

  get value(): string {
    return this.props.value;
  }

  get domain(): string {
    return this.props.value.split('@')[1];
  }

  isStaffEmail(): boolean {
    return this.domain === 'getmeteotrack.com';
  }
}
