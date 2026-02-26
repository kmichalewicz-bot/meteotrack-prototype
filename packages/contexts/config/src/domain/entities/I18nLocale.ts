export type SupportedLocale = 'pl' | 'en' | 'uk';

export type TranslationMap = Record<string, string>;

export interface I18nLocaleData {
  locale: SupportedLocale;
  name: string;
  is_default: boolean;
  is_active: boolean;
  coverage: number;
  updated_at: { seconds: number; nanoseconds: number };
  updated_by: string;
  translations: TranslationMap;
}

export const SUPPORTED_LOCALES: SupportedLocale[] = ['pl', 'en', 'uk'];

export function isValidLocale(locale: string): locale is SupportedLocale {
  return SUPPORTED_LOCALES.includes(locale as SupportedLocale);
}

export function getLocaleName(locale: SupportedLocale): string {
  const names: Record<SupportedLocale, string> = {
    pl: 'Polski',
    en: 'English',
    uk: 'Українська',
  };
  return names[locale];
}
