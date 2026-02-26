import { ValueObject } from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type CecClass = 'very_low' | 'low' | 'medium' | 'high' | 'very_high';

export interface CecClassificationProps {
  readonly cecValue: number;
  readonly cecClass: CecClass;
  readonly polishLabel: string;
}

// ---------------------------------------------------------------------------
// Classification tables
// ---------------------------------------------------------------------------

const CEC_THRESHOLDS: ReadonlyArray<{ max: number; cecClass: CecClass; label: string }> = [
  { max: 5,  cecClass: 'very_low',  label: 'Bardzo niska' },
  { max: 10, cecClass: 'low',       label: 'Niska' },
  { max: 15, cecClass: 'medium',    label: 'Średnia' },
  { max: 25, cecClass: 'high',      label: 'Wysoka' },
  { max: Infinity, cecClass: 'very_high', label: 'Bardzo wysoka' },
];

const CEC_COLORS: Record<CecClass, string> = {
  very_low:  '#DC2626',
  low:       '#EA580C',
  medium:    '#D97706',
  high:      '#3D7A3D',
  very_high: '#1D4ED8',
};

const CEC_MANAGEMENT_IMPLICATIONS: Record<CecClass, string> = {
  very_low:
    'Gleba o bardzo niskiej pojemności sorpcyjnej. Wymagane częste, małe dawki nawozów. Unikać jednorazowych dużych aplikacji - ryzyko wymywania.',
  low:
    'Niska zdolność zatrzymywania składników. Zalecane dzielenie dawek nawozowych na 2-3 aplikacje w sezonie.',
  medium:
    'Przeciętna pojemność sorpcyjna. Standardowe dawkowanie nawozów, monitorować bilans kationów.',
  high:
    'Dobra pojemność sorpcyjna. Gleba efektywnie magazynuje składniki. Możliwe jednorazowe aplikacje większych dawek.',
  very_high:
    'Bardzo wysoka pojemność sorpcyjna. Gleba doskonale buforuje składniki. Uwaga na potencjalne blokowanie mikroelementów przy wysokim pH.',
};

// ---------------------------------------------------------------------------
// Value Object
// ---------------------------------------------------------------------------

export class CecClassification extends ValueObject<CecClassificationProps> {
  // -- Factory --------------------------------------------------------------

  static fromCecValue(cecValue: number): CecClassification {
    const entry = CEC_THRESHOLDS.find((t) => cecValue < t.max)
      ?? CEC_THRESHOLDS[CEC_THRESHOLDS.length - 1];

    return new CecClassification({
      cecValue,
      cecClass: entry.cecClass,
      polishLabel: entry.label,
    });
  }

  // -- Getters --------------------------------------------------------------

  get cecValue(): number { return this.props.cecValue; }
  get cecClass(): CecClass { return this.props.cecClass; }
  get polishLabel(): string { return this.props.polishLabel; }

  // -- UI helpers -----------------------------------------------------------

  get colorHex(): string {
    return CEC_COLORS[this.props.cecClass];
  }

  get managementImplication(): string {
    return CEC_MANAGEMENT_IMPLICATIONS[this.props.cecClass];
  }
}
