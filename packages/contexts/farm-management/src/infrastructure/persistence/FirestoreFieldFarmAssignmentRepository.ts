import type { Firestore } from 'firebase-admin/firestore';
import type {
  FieldFarmAssignmentId,
  FieldId,
  FarmId,
  AccountId,
  Timestamp,
} from '@meteotrack/shared-kernel';
import {
  createFieldFarmAssignmentId,
  createFieldId,
  createFarmId,
} from '@meteotrack/shared-kernel';
import { FieldFarmAssignment } from '../../domain/entities/FieldFarmAssignment';
import type { FieldFarmAssignmentProps } from '../../domain/entities/FieldFarmAssignment';
import type { FieldFarmAssignmentRepository } from '../../domain/ports/driven/FieldFarmAssignmentRepository';
import { fieldAssignmentsCol } from './collections';

// ---------------------------------------------------------------------------
// Firestore ↔ Domain mapping
// ---------------------------------------------------------------------------

interface AssignmentDocument {
  fieldId: string;
  farmId: string;
  seasonYear: number;
  reason: string | null;
  createdAt: { seconds: number; nanoseconds: number };
}

function toDocument(a: FieldFarmAssignment): AssignmentDocument {
  return {
    fieldId: a.fieldId as string,
    farmId: a.farmId as string,
    seasonYear: a.seasonYear,
    reason: a.reason,
    createdAt: a.createdAt as { seconds: number; nanoseconds: number },
  };
}

function toDomain(id: string, data: AssignmentDocument): FieldFarmAssignment {
  const props: FieldFarmAssignmentProps = {
    fieldId: createFieldId(data.fieldId),
    farmId: createFarmId(data.farmId),
    seasonYear: data.seasonYear,
    reason: data.reason,
    createdAt: data.createdAt as Timestamp,
  };
  return FieldFarmAssignment.reconstitute(
    createFieldFarmAssignmentId(id),
    props,
  );
}

// ---------------------------------------------------------------------------
// Repository implementation
// ---------------------------------------------------------------------------

export class FirestoreFieldFarmAssignmentRepository
  implements FieldFarmAssignmentRepository
{
  constructor(
    private readonly db: Firestore,
    private readonly accountId: AccountId,
  ) {}

  private get col() {
    return fieldAssignmentsCol(this.db, this.accountId);
  }

  async save(assignment: FieldFarmAssignment): Promise<void> {
    await this.col
      .doc(assignment.id as string)
      .set(toDocument(assignment), { merge: true });
  }

  async findByFieldId(fieldId: FieldId): Promise<FieldFarmAssignment[]> {
    const snap = await this.col
      .where('fieldId', '==', fieldId as string)
      .orderBy('seasonYear', 'desc')
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as AssignmentDocument));
  }

  async findByFarmIdAndYear(
    farmId: FarmId,
    seasonYear: number,
  ): Promise<FieldFarmAssignment[]> {
    const snap = await this.col
      .where('farmId', '==', farmId as string)
      .where('seasonYear', '==', seasonYear)
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as AssignmentDocument));
  }

  async findCurrentByFieldId(
    fieldId: FieldId,
  ): Promise<FieldFarmAssignment | null> {
    const snap = await this.col
      .where('fieldId', '==', fieldId as string)
      .orderBy('seasonYear', 'desc')
      .limit(1)
      .get();
    if (snap.empty) return null;
    const doc = snap.docs[0];
    return toDomain(doc.id, doc.data() as AssignmentDocument);
  }
}
