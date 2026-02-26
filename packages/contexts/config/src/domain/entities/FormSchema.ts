export type FieldType =
  | 'text' | 'email' | 'phone' | 'number' | 'nip'
  | 'select' | 'multiselect' | 'radio' | 'checkbox' | 'checkbox_group'
  | 'textarea' | 'map' | 'date' | 'file';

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
  operator: 'equals' | 'not_equals' | 'contains' | 'not_contains' | 'in' | 'not_in' | 'gt' | 'gte' | 'lt' | 'lte' | 'is_empty' | 'is_not_empty';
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

export interface FormSection {
  id: string;
  order: number;
  title_key: string;
  description_key?: string;
  visibility: string[];
  fields: FormField[];
}

export interface FormSchemaData {
  id: string;
  app_id: string;
  version: number;
  updated_by: string;
  updated_at: { seconds: number; nanoseconds: number };
  status: 'draft' | 'active' | 'archived';
  sections: FormSection[];
}

export interface FormSchemaVersion {
  version: number;
  created_at: { seconds: number; nanoseconds: number };
  created_by: string;
  change_summary: string;
  snapshot: FormSchemaData;
}
