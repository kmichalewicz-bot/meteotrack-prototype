import type { TranslationRepository } from '../../domain/ports/driven/TranslationRepository';
import type { TranslationMap } from '../../domain/entities/I18nLocale';
import { Locale } from '../../domain/value-objects/Locale';

export class ExportTranslationsHandler {
  constructor(private readonly repo: TranslationRepository) {}

  async execute(locale: string): Promise<{ locale: string; translations: TranslationMap }> {
    const localeVO = Locale.create(locale);
    const data = await this.repo.getLocale(localeVO.value);
    if (!data) {
      throw new Error(`No translations found for locale: ${locale}`);
    }
    return { locale: localeVO.value, translations: data.translations };
  }
}
