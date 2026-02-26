import { ValueObject } from '@meteotrack/shared-kernel';
import type { Result } from '@meteotrack/shared-kernel';

interface FieldNameProps {
  readonly value: string;
}

export class FieldName extends ValueObject<FieldNameProps> {
  static readonly MAX_LENGTH = 60;
  static readonly MIN_LENGTH = 1;

  private constructor(props: FieldNameProps) {
    super(props);
  }

  static create(name: string): Result<FieldName, string> {
    const trimmed = name.trim();

    if (trimmed.length < FieldName.MIN_LENGTH) {
      return { ok: false, error: 'Field name cannot be empty' };
    }

    if (trimmed.length > FieldName.MAX_LENGTH) {
      return {
        ok: false,
        error: `Field name cannot exceed ${FieldName.MAX_LENGTH} characters`,
      };
    }

    return { ok: true, value: new FieldName({ value: trimmed }) };
  }

  get value(): string {
    return this.props.value;
  }
}