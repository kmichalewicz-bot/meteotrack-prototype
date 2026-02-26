import type { I18nLocaleData, SupportedLocale, TranslationMap } from '../../entities/I18nLocale';

export interface TranslationRepository {
  getLocale(locale: SupportedLocale): Promise<I18nLocaleData | null>;
  saveLocale(data: I18nLocaleData): Promise<void>;
  getDefaultTranslations(): Promise<TranslationMap>;
}
