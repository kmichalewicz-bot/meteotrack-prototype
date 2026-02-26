import type { TranslationRepository } from '../../domain/ports/driven/TranslationRepository';
import type { I18nLocaleData } from '../../domain/entities/I18nLocale';
import { Locale } from '../../domain/value-objects/Locale';

export class GetTranslationsHandler {
  constructor(private readonly repo: TranslationRepository) {}

  async execute(locale: string): Promise<I18nLocaleData | null> {
    const localeVO = Locale.create(locale);
    return this.repo.getLocale(localeVO.value);
  }
}
