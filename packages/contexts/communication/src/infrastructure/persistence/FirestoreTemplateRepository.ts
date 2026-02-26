import type { Firestore } from 'firebase-admin/firestore';
import type { TemplateId } from '@meteotrack/shared-kernel';
import { createTemplateId } from '@meteotrack/shared-kernel';
import { Template } from '../../domain/entities/Template';
import type { TemplateProps } from '../../domain/entities/Template';
import type { TemplateRepository } from '../../domain/ports/driven';
import type { Channel, TemplateCategory } from '../../domain/value-objects';
import { templatesCol, templateDoc } from './collections';

interface TemplateDocument {
  name: string;
  channel: string;
  body: string;
  variables: string[];
  category: string;
  isActive: boolean;
  createdAt: unknown;
  updatedAt: unknown;
}

function toDocument(tmpl: Template): TemplateDocument {
  return {
    name: tmpl.name,
    channel: tmpl.channel,
    body: tmpl.body,
    variables: tmpl.variables,
    category: tmpl.category,
    isActive: tmpl.isActive,
    createdAt: tmpl.createdAt,
    updatedAt: tmpl.updatedAt,
  };
}

function fromDocument(id: string, doc: TemplateDocument): Template {
  const props: TemplateProps = {
    name: doc.name,
    channel: doc.channel as Channel,
    body: doc.body,
    variables: doc.variables ?? [],
    category: doc.category as TemplateCategory,
    isActive: doc.isActive,
    createdAt: doc.createdAt as TemplateProps['createdAt'],
    updatedAt: doc.updatedAt as TemplateProps['updatedAt'],
  };
  return Template.reconstitute(createTemplateId(id), props);
}

export class FirestoreTemplateRepository implements TemplateRepository {
  constructor(private readonly db: Firestore) {}

  async save(template: Template): Promise<void> {
    const ref = templateDoc(this.db, template.id as string);
    await ref.set(toDocument(template), { merge: true });
  }

  async findById(id: TemplateId): Promise<Template | null> {
    const snap = await templateDoc(this.db, id as string).get();
    if (!snap.exists) return null;
    return fromDocument(snap.id, snap.data() as TemplateDocument);
  }

  async listByChannel(channel: Channel | null, activeOnly: boolean): Promise<Template[]> {
    let query = templatesCol(this.db).orderBy('name', 'asc') as FirebaseFirestore.Query;

    if (channel) {
      query = query.where('channel', '==', channel);
    }
    if (activeOnly) {
      query = query.where('isActive', '==', true);
    }

    const snap = await query.get();
    return snap.docs.map((d) => fromDocument(d.id, d.data() as TemplateDocument));
  }
}
