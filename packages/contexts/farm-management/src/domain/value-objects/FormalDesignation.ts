import { ValueObject, ok, err } from '@meteotrack/shared-kernel';
import type { Result } from '@meteotrack/shared-kernel';

interface FormalDesignationProps {
  readonly seasonYear: number;
  readonly designation: string;
  readonly applicationId: string | null;
}

export class FormalDesignation extends ValueObject<FormalDesignationProps> {
  private constructor(props: FormalDesignationProps) {
    super(props);
  }

  static create(
    seasonYear: number,
    designation: string,
    applicationId?: string | null,
  ): Result<FormalDesignation, string> {
    if (seasonYear < 2000 || seasonYear > 2100) {
      return err('Invalid season year');
    }

    const trimmed = designation.trim();

    if (!trimmed) {
      return err('Designation cannot be empty');
    }

    if (trimmed.length > 10) {
      return err('Designation too long');
    }

    return ok(
      new FormalDesignation({
        seasonYear,
        designation: trimmed,
        applicationId: applicationId ?? null,
      }),
    );
  }

  get seasonYear(): number {
    return this.props.seasonYear;
  }

  get designation(): string {
    return this.props.designation;
  }

  get applicationId(): string | null {
    return this.props.applicationId;
  }
}
