import type { Firestore } from 'firebase-admin/firestore';
import type { FieldId, AccountId, Timestamp } from '@meteotrack/shared-kernel';
import { createBoundaryRevisionId, createFieldId } from '@meteotrack/shared-kernel';
import type { GeoPolygon } from '@meteotrack/shared-kernel';
import { BoundaryRevision } from '../../domain/entities/BoundaryRevision';
import type { BoundaryRevisionProps } from '../../domain/entities/BoundaryRevision';
import type { BoundarySource } from '../../domain/events';
import type { BoundaryRevisionRepository } from '../../domain/ports/driven/BoundaryRevisionRepository';
import { boundaryRevisionsCol } from './collections';

// ---------------------------------------------------------------------------
// Firestore ↔ Domain mapping
// ---------------------------------------------------------------------------

interface BoundaryRevisionDocument {
  fieldId: string;
  // Firestore doesn't support nested arrays, so we store coordinates as JSON string
  boundary: { type: 'Polygon'; coordinates: string };
  source: string;
  areaHectares: number;
  reason: string;
  createdAt: { seconds: number; nanoseconds: number };
  createdBy: string;
}

function toDocument(rev: BoundaryRevision): BoundaryRevisionDocument {
  return {
    fieldId: rev.fieldId as string,
    boundary: { type: 'Polygon', coordinates: JSON.stringify(rev.boundary.coordinates) },
    source: rev.source,
    areaHectares: rev.areaHectares,
    reason: rev.reason,
    createdAt: rev.createdAt as { seconds: number; nanoseconds: number },
    createdBy: rev.createdBy,
  };
}

function toDomain(id: string, data: BoundaryRevisionDocument): BoundaryRevision {
  const props: BoundaryRevisionProps = {
    fieldId: createFieldId(data.fieldId),
    boundary: { type: 'Polygon', coordinates: JSON.parse(data.boundary.coordinates) } as GeoPolygon,
    source: data.source as BoundarySource,
    areaHectares: data.areaHectares,
    reason: data.reason,
    createdAt: data.createdAt as Timestamp,
    createdBy: data.createdBy,
  };
  return BoundaryRevision.reconstitute(createBoundaryRevisionId(id), props);
}

// ---------------------------------------------------------------------------
// Repository implementation
// ---------------------------------------------------------------------------

export class FirestoreBoundaryRevisionRepository
  implements BoundaryRevisionRepository
{
  constructor(
    private readonly db: Firestore,
    private readonly accountId: AccountId,
  ) {}

  async save(revision: BoundaryRevision): Promise<void> {
    const ref = boundaryRevisionsCol(
      this.db,
      this.accountId,
      revision.fieldId,
    ).doc(revision.id as string);
    await ref.set(toDocument(revision));
  }

  async findByFieldId(fieldId: FieldId): Promise<BoundaryRevision[]> {
    const snap = await boundaryRevisionsCol(this.db, this.accountId, fieldId)
      .orderBy('createdAt', 'desc')
      .get();
    return snap.docs.map((d) =>
      toDomain(d.id, d.data() as BoundaryRevisionDocument),
    );
  }

  async findLatestByFieldId(
    fieldId: FieldId,
  ): Promise<BoundaryRevision | null> {
    const snap = await boundaryRevisionsCol(this.db, this.accountId, fieldId)
      .orderBy('createdAt', 'desc')
      .limit(1)
      .get();
    if (snap.empty) return null;
    const doc = snap.docs[0];
    return toDomain(doc.id, doc.data() as BoundaryRevisionDocument);
  }
}
