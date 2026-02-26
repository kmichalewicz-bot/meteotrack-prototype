import { isValidLocale, SUPPORTED_LOCALES } from '../entities/I18nLocale';
import type { SupportedLocale } from '../entities/I18nLocale';

export class Locale {
  private constructor(private readonly _value: SupportedLocale) {}

  static create(locale: string): Locale {
    if (!isValidLocale(locale)) {
      throw new Error(
        `Unsupported locale: ${locale}. Supported: ${SUPPORTED_LOCALES.join(', ')}`
      );
    }
    return new Locale(locale);
  }

  get value(): SupportedLocale { return this._value; }
  get isDefault(): boolean { return this._value === 'pl'; }

  equals(other: Locale): boolean {
    return this._value === other._value;
  }
}
