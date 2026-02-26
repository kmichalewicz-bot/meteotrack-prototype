import { ValueObject, ok, err } from '@meteotrack/shared-kernel';
import type { Result } from '@meteotrack/shared-kernel';

interface CropNameProps {
  readonly name: string;
  readonly variety: string | null;
}

export class CropName extends ValueObject<CropNameProps> {
  static readonly MAX_LENGTH = 100;

  private constructor(props: CropNameProps) {
    super(props);
  }

  static create(
    name: string,
    variety?: string | null,
  ): Result<CropName, string> {
    const trimmedName = name.trim();

    if (!trimmedName) {
      return err('Crop name cannot be empty');
    }

    if (trimmedName.length > CropName.MAX_LENGTH) {
      return err('Crop name too long');
    }

    const trimmedVariety = variety?.trim() || null;

    return ok(new CropName({ name: trimmedName, variety: trimmedVariety }));
  }

  get name(): string {
    return this.props.name;
  }

  get variety(): string | null {
    return this.props.variety;
  }

  get displayName(): string {
    return this.props.variety
      ? `${this.props.name} (${this.props.variety})`
      : this.props.name;
  }
}
