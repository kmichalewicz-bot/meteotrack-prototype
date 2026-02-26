import type { TranslationRepository } from '../../domain/ports/driven/TranslationRepository';
import type { ConfigAuditLogger } from '../../domain/ports/driven/AuditLogger';
import { Locale } from '../../domain/value-objects/Locale';
import { getLocaleName } from '../../domain/entities/I18nLocale';
import type { TranslationMap, I18nLocaleData } from '../../domain/entities/I18nLocale';

export interface UpdateTranslationsCommand {
  uid: string;
  locale: string;
  translations: TranslationMap;
  ipAddress: string;
  userAgent: string;
}

export class UpdateTranslationsHandler {
  constructor(
    private readonly repo: TranslationRepository,
    private readonly auditLogger: ConfigAuditLogger,
  ) {}

  async execute(command: UpdateTranslationsCommand): Promise<{ updatedKeys: number; coverage: number }> {
    const locale = Locale.create(command.locale);
    const existing = await this.repo.getLocale(locale.value);

    const existingTranslations = existing?.translations ?? {};
    const mergedTranslations: TranslationMap = {
      ...existingTranslations,
      ...command.translations,
    };

    const coverage = await this.calculateCoverage(locale.value, mergedTranslations);
    const updatedKeys = Object.keys(command.translations).length;

    const localeData: I18nLocaleData = {
      locale: locale.value,
      name: getLocaleName(locale.value),
      is_default: locale.isDefault,
      is_active: true,
      coverage,
      updated_at: { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 },
      updated_by: command.uid,
      translations: mergedTranslations,
    };

    await this.repo.saveLocale(localeData);

    await this.auditLogger.log(command.uid, 'update_translations', command.ipAddress, command.userAgent, {
      locale: locale.value,
      updated_keys: updatedKeys,
      coverage,
    });

    return { updatedKeys, coverage };
  }

  private async calculateCoverage(locale: string, translations: TranslationMap): Promise<number> {
    if (locale === 'pl') return 100;

    const defaultTranslations = await this.repo.getDefaultTranslations();
    const defaultKeys = Object.keys(defaultTranslations);

    if (defaultKeys.length === 0) return 100;

    const translatedKeys = defaultKeys.filter((key) => key in translations);
    return Math.round((translatedKeys.length / defaultKeys.length) * 100);
  }
}
