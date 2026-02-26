import { ValueObject, ok, err } from '@meteotrack/shared-kernel';
import type { Result } from '@meteotrack/shared-kernel';

interface CadastralNumberProps {
  readonly fullNumber: string;
  readonly terytGminy: string;
  readonly obreb: string;
  readonly nrDzialki: string;
}

export class CadastralNumber extends ValueObject<CadastralNumberProps> {
  private constructor(props: CadastralNumberProps) {
    super(props);
  }

  static create(fullNumber: string): Result<CadastralNumber, string> {
    const trimmed = fullNumber.trim();

    // Format: "TERYT_obreb.nrDzialki" e.g. "220106_5.0008.38"
    const parts = trimmed.split('_');
    if (parts.length !== 2) {
      return err(
        'Invalid cadastral number format. Expected TERYT_obreb.nrDzialki',
      );
    }

    const terytGminy = parts[0]!;
    const rest = parts[1]!;
    const dotParts = rest.split('.');

    if (dotParts.length < 2) {
      return err('Invalid cadastral number: missing obreb or nr dzialki');
    }

    // Last part is nr dzialki, everything before is obreb
    const nrDzialki = dotParts[dotParts.length - 1]!;
    const obreb = dotParts.slice(0, -1).join('.');

    return ok(
      new CadastralNumber({
        fullNumber: trimmed,
        terytGminy,
        obreb,
        nrDzialki,
      }),
    );
  }

  static fromParts(
    terytGminy: string,
    obreb: string,
    nrDzialki: string,
  ): CadastralNumber {
    return new CadastralNumber({
      fullNumber: `${terytGminy}_${obreb}.${nrDzialki}`,
      terytGminy,
      obreb,
      nrDzialki,
    });
  }

  get fullNumber(): string {
    return this.props.fullNumber;
  }

  get terytGminy(): string {
    return this.props.terytGminy;
  }

  get obreb(): string {
    return this.props.obreb;
  }

  get nrDzialki(): string {
    return this.props.nrDzialki;
  }
}
