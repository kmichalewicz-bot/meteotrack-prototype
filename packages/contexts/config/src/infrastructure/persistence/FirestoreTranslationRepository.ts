import type { TranslationRepository } from '../../domain/ports/driven/TranslationRepository';
import type { I18nLocaleData, SupportedLocale, TranslationMap } from '../../domain/entities/I18nLocale';
import { db } from './FirebaseInit';

export class FirestoreTranslationRepository implements TranslationRepository {
  async getLocale(locale: SupportedLocale): Promise<I18nLocaleData | null> {
    const doc = await db.doc(`config/i18n/${locale}/translations`).get();
    if (!doc.exists) return null;
    return doc.data() as I18nLocaleData;
  }

  async saveLocale(data: I18nLocaleData): Promise<void> {
    await db.doc(`config/i18n/${data.locale}/translations`).set(data);
  }

  async getDefaultTranslations(): Promise<TranslationMap> {
    const doc = await db.doc('config/i18n/pl/translations').get();
    if (!doc.exists) return {};
    return (doc.data()?.translations ?? {}) as TranslationMap;
  }
}
