/**
 * Configuration and organization types for Meteotrack platform
 */

import type { Timestamp } from './auth';
import type { FormSchema } from './forms';

// ---------------------------------------------------------------------------
// Interfaces
// ---------------------------------------------------------------------------

export interface FormSchemaVersion {
  version: number;
  created_at: Timestamp;
  created_by: string;
  change_summary: string;
  snapshot: FormSchema;
}

export interface GusCompanyData {
  nazwa: string;
  adres: string;
  regon: string;
  pkd_main: string;
  forma_prawna: string;
  status: 'active' | 'inactive' | 'unknown';
  fetched_at: Timestamp;
}

export interface Organization {
  nip: string;
  nip_verified: boolean;
  gus_data?: GusCompanyData;
  company_name: string;
  company_type: 'sole_proprietorship' | 'partnership' | 'corporation' | 'cooperative' | 'other';
}
