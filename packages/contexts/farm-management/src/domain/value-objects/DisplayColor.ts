import { ValueObject, ok, err } from '@meteotrack/shared-kernel';
import type { Result } from '@meteotrack/shared-kernel';

interface DisplayColorProps {
  readonly hex: string;
}

export class DisplayColor extends ValueObject<DisplayColorProps> {
  private static readonly HEX_REGEX = /^#[0-9a-fA-F]{6}$/;

  private static readonly DEFAULTS = [
    '#4CAF50',
    '#FF9800',
    '#2196F3',
    '#9C27B0',
    '#F44336',
    '#00BCD4',
    '#8BC34A',
    '#FF5722',
  ];

  private constructor(props: DisplayColorProps) {
    super(props);
  }

  static create(hex: string): Result<DisplayColor, string> {
    if (!DisplayColor.HEX_REGEX.test(hex)) {
      return err('Invalid hex color format. Expected #RRGGBB');
    }

    return ok(new DisplayColor({ hex: hex.toUpperCase() }));
  }

  static random(): DisplayColor {
    const hex =
      DisplayColor.DEFAULTS[
        Math.floor(Math.random() * DisplayColor.DEFAULTS.length)
      ];
    return new DisplayColor({ hex: hex! });
  }

  get hex(): string {
    return this.props.hex;
  }
}
