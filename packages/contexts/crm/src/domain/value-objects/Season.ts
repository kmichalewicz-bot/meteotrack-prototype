import { ValueObject } from '@meteotrack/shared-kernel';

const SEASON_REGEX = /^\d{4}\/\d{4}$/;

interface SeasonProps {
  readonly value: string;
}

export class Season extends ValueObject<SeasonProps> {
  private constructor(props: SeasonProps) {
    super(props);
  }

  static create(season: string): Season {
    if (!SEASON_REGEX.test(season)) {
      throw new Error(`Invalid season format: "${season}". Expected YYYY/YYYY`);
    }
    const [startStr, endStr] = season.split('/');
    const startYear = parseInt(startStr, 10);
    const endYear = parseInt(endStr, 10);
    if (endYear !== startYear + 1) {
      throw new Error(
        `Invalid season: end year must be start year + 1. Got ${startYear}/${endYear}`,
      );
    }
    return new Season({ value: season });
  }

  static fromYear(startYear: number): Season {
    return Season.create(`${startYear}/${startYear + 1}`);
  }

  get value(): string {
    return this.props.value;
  }

  get startYear(): number {
    return parseInt(this.props.value.split('/')[0], 10);
  }

  get endYear(): number {
    return parseInt(this.props.value.split('/')[1], 10);
  }
}
