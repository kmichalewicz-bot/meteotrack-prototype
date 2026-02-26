/**
 * Internationalization types for Meteotrack platform (spec section 7.6)
 */

import type { Timestamp } from './auth';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type SupportedLocale = 'pl' | 'en' | 'uk';

export type TranslationMap = Record<string, string>;

// ---------------------------------------------------------------------------
// Interfaces
// ---------------------------------------------------------------------------

export interface I18nLocale {
  locale: SupportedLocale;
  name: string;
  is_default: boolean;
  is_active: boolean;
  coverage: number;
  updated_at: Timestamp;
  updated_by: string;
  translations: TranslationMap;
}
