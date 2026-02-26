import type { FormSchemaRepository } from '../../domain/ports/driven/FormSchemaRepository';
import type { FormSchemaData, FormSchemaVersion } from '../../domain/entities/FormSchema';
import { db } from './FirebaseInit';

export class FirestoreFormSchemaRepository implements FormSchemaRepository {
  async getActive(formId: string): Promise<FormSchemaData | null> {
    const doc = await db.doc(`config/forms/${formId}/active`).get();
    if (!doc.exists) return null;
    return doc.data() as FormSchemaData;
  }

  async saveActive(formId: string, schema: FormSchemaData): Promise<void> {
    await db.doc(`config/forms/${formId}/active`).set(schema);
  }

  async saveVersion(formId: string, version: FormSchemaVersion): Promise<void> {
    await db.doc(`config/forms/${formId}/versions/${version.version}`).set(version);
  }

  async getVersion(formId: string, versionNumber: number): Promise<FormSchemaVersion | null> {
    const doc = await db.doc(`config/forms/${formId}/versions/${versionNumber}`).get();
    if (!doc.exists) return null;
    return doc.data() as FormSchemaVersion;
  }
}
