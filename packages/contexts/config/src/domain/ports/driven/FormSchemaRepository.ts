import type { FormSchemaData, FormSchemaVersion } from '../../entities/FormSchema';

export interface FormSchemaRepository {
  getActive(formId: string): Promise<FormSchemaData | null>;
  saveActive(formId: string, schema: FormSchemaData): Promise<void>;
  saveVersion(formId: string, version: FormSchemaVersion): Promise<void>;
  getVersion(formId: string, versionNumber: number): Promise<FormSchemaVersion | null>;
}
