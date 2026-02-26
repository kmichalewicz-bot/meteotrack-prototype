import type { Firestore } from 'firebase-admin/firestore';
import type { PipelineId, Timestamp } from '@meteotrack/shared-kernel';
import { createPipelineId } from '@meteotrack/shared-kernel';
import { Pipeline } from '../../domain/entities/Pipeline';
import type { PipelineProps, PipelineStageProps, PipelineStageType } from '../../domain/entities/Pipeline';
import { pipelinesCol, pipelineDoc } from './collections';

// ---------------------------------------------------------------------------
// Firestore document shape
// ---------------------------------------------------------------------------

interface PipelineStageData {
  id: string;
  name: string;
  probability: number;
  rottingDays: number | null;
  color: string;
  sortOrder: number;
  type: string;
}

interface PipelineDocument {
  name: string;
  description: string | null;
  stages: PipelineStageData[];
  isDefault: boolean;
  isActive: boolean;
  createdAt: { seconds: number; nanoseconds: number };
  updatedAt: { seconds: number; nanoseconds: number };
}

// ---------------------------------------------------------------------------
// Mapping helpers
// ---------------------------------------------------------------------------

function toDocument(pipeline: Pipeline): PipelineDocument {
  return {
    name: pipeline.name,
    description: pipeline.description,
    stages: pipeline.stages.map((s) => ({
      id: s.id,
      name: s.name,
      probability: s.probability,
      rottingDays: s.rottingDays,
      color: s.color,
      sortOrder: s.sortOrder,
      type: s.type,
    })),
    isDefault: pipeline.isDefault,
    isActive: pipeline.isActive,
    createdAt: pipeline.createdAt as { seconds: number; nanoseconds: number },
    updatedAt: pipeline.updatedAt as { seconds: number; nanoseconds: number },
  };
}

function toDomain(id: string, data: PipelineDocument): Pipeline {
  const stages: PipelineStageProps[] = (data.stages ?? []).map((s) => ({
    id: s.id,
    name: s.name,
    probability: s.probability ?? 0,
    rottingDays: s.rottingDays ?? null,
    color: s.color ?? '#94A3B8',
    sortOrder: s.sortOrder ?? 0,
    type: (s.type ?? 'open') as PipelineStageType,
  }));

  const props: PipelineProps = {
    name: data.name,
    description: data.description ?? null,
    isDefault: data.isDefault ?? false,
    stages,
    isActive: data.isActive ?? true,
    createdAt: data.createdAt as Timestamp,
    updatedAt: data.updatedAt as Timestamp,
  };

  return Pipeline.reconstitute(createPipelineId(id), props);
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export class FirestorePipelineRepository {
  constructor(private readonly db: Firestore) {}

  async findById(id: PipelineId): Promise<Pipeline | null> {
    const snap = await pipelineDoc(this.db, id as string).get();
    if (!snap.exists) return null;
    return toDomain(snap.id, snap.data() as PipelineDocument);
  }

  async save(pipeline: Pipeline): Promise<void> {
    const ref = pipelineDoc(this.db, pipeline.id as string);
    await ref.set(toDocument(pipeline), { merge: true });
  }

  async delete(id: PipelineId): Promise<void> {
    await pipelineDoc(this.db, id as string).delete();
  }

  async findDefault(): Promise<Pipeline | null> {
    const snap = await pipelinesCol(this.db)
      .where('isDefault', '==', true)
      .where('isActive', '==', true)
      .limit(1)
      .get();
    if (snap.empty) return null;
    const doc = snap.docs[0];
    return toDomain(doc.id, doc.data() as PipelineDocument);
  }

  async listAll(): Promise<Pipeline[]> {
    const snap = await pipelinesCol(this.db)
      .where('isActive', '==', true)
      .orderBy('name')
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as PipelineDocument));
  }
}
