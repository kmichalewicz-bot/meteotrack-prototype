/**
 * Dynamic form types for Meteotrack platform (spec section 7.5)
 */

import type { Timestamp, UserType } from './auth';

// ---------------------------------------------------------------------------
// Union / Literal types
// ---------------------------------------------------------------------------

export type FieldType =
  | 'text'
  | 'email'
  | 'phone'
  | 'number'
  | 'nip'
  | 'select'
  | 'multiselect'
  | 'radio'
  | 'checkbox'
  | 'checkbox_group'
  | 'textarea'
  | 'map'
  | 'date'
  | 'file';

export type UserTypeVisibility = UserType | 'all';

// ---------------------------------------------------------------------------
// Interfaces
// ---------------------------------------------------------------------------

export interface FormSchema {
  id: string;
  app_id: string;
  version: number;
  updated_by: string;
  updated_at: Timestamp;
  status: 'draft' | 'active' | 'archived';
  sections: FormSection[];
}

export interface FormSection {
  id: string;
  order: number;
  title_key: string;
  description_key?: string;
  visibility: UserTypeVisibility[];
  fields: FormField[];
}

export interface FormField {
  id: string;
  type: FieldType;
  order: number;
  label_key: string;
  placeholder_key?: string;
  hint_key?: string;
  error_keys?: Record<string, string>;
  rules: FormFieldRules;
  validation?: FormFieldValidation;
  options?: FormFieldOption[];
  depends_on?: FormFieldDependency[];
  features?: FormFieldFeatures;
}

export interface FormFieldRules {
  visible: boolean;
  required: boolean;
  readonly: boolean;
}

export interface FormFieldValidation {
  min?: number;
  max?: number;
  min_length?: number;
  max_length?: number;
  pattern?: string;
  custom_validator?: string;
  error_key?: string;
}

export interface FormFieldOption {
  value: string;
  label_key: string;
  is_default?: boolean;
  disabled?: boolean;
}

export interface FormFieldDependency {
  field: string;
  operator:
    | 'equals'
    | 'not_equals'
    | 'contains'
    | 'not_contains'
    | 'in'
    | 'not_in'
    | 'gt'
    | 'gte'
    | 'lt'
    | 'lte'
    | 'is_empty'
    | 'is_not_empty';
  value: string | number | boolean | string[];
}

export interface FormFieldFeatures {
  gus_lookup?: boolean;
  auto_fill_fields?: string[];
  phone_format?: string;
  file_accept?: string[];
  file_max_size_mb?: number;
  map_default_center?: { lat: number; lng: number };
  map_default_zoom?: number;
}

export interface DynamicFormProps {
  schema: FormSchema;
  initial_values?: Record<string, unknown>;
  user_type: UserType;
  locale: string;
  on_submit: (values: Record<string, unknown>) => Promise<void>;
  on_change?: (field_id: string, value: unknown) => void;
  on_error?: (errors: Record<string, string>) => void;
  is_loading?: boolean;
  is_readonly?: boolean;
}
