import { ValueObject } from '@meteotrack/shared-kernel';
import { InvalidUserIdError } from '../errors/AuthError';

interface UserIdProps {
  readonly value: string;
}

export class UserId extends ValueObject<UserIdProps> {
  private constructor(props: UserIdProps) {
    super(props);
  }

  static create(id: string): UserId {
    if (!id || id.trim().length === 0) {
      throw new InvalidUserIdError(id);
    }
    return new UserId({ value: id.trim() });
  }

  get value(): string {
    return this.props.value;
  }

  toString(): string {
    return this.props.value;
  }
}
