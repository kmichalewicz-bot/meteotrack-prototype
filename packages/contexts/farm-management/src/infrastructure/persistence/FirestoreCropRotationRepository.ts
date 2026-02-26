import type { Firestore } from 'firebase-admin/firestore';
import type {
  CropRotationEntryId,
  FieldId,
  AccountId,
  Timestamp,
} from '@meteotrack/shared-kernel';
import {
  createCropRotationEntryId,
  createFieldId,
} from '@meteotrack/shared-kernel';
import { CropRotationEntry } from '../../domain/entities/CropRotationEntry';
import type { CropRotationEntryProps, SeasonType } from '../../domain/entities/CropRotationEntry';
import type { CropRotationRepository } from '../../domain/ports/driven/CropRotationRepository';
import { cropRotationsCol } from './collections';

// ---------------------------------------------------------------------------
// Firestore ↔ Domain mapping
// ---------------------------------------------------------------------------

interface CropRotationDocument {
  fieldId: string;
  seasonYear: number;
  seasonType: string;
  cropName: string;
  cropVariety: string | null;
  sowingDate: { seconds: number; nanoseconds: number } | null;
  harvestDate: { seconds: number; nanoseconds: number } | null;
  yieldTonnesPerHa: number | null;
  capCompliant: boolean;
  notes: string | null;
}

function toDocument(entry: CropRotationEntry): CropRotationDocument {
  return {
    fieldId: entry.fieldId as string,
    seasonYear: entry.seasonYear,
    seasonType: entry.seasonType,
    cropName: entry.cropName,
    cropVariety: entry.cropVariety,
    sowingDate: entry.sowingDate as { seconds: number; nanoseconds: number } | null,
    harvestDate: entry.harvestDate as { seconds: number; nanoseconds: number } | null,
    yieldTonnesPerHa: entry.yieldTonnesPerHa,
    capCompliant: entry.capCompliant,
    notes: entry.notes,
  };
}

function toDomain(id: string, data: CropRotationDocument): CropRotationEntry {
  const props: CropRotationEntryProps = {
    fieldId: createFieldId(data.fieldId),
    seasonYear: data.seasonYear,
    seasonType: data.seasonType as SeasonType,
    cropName: data.cropName,
    cropVariety: data.cropVariety,
    sowingDate: data.sowingDate as Timestamp | null,
    harvestDate: data.harvestDate as Timestamp | null,
    yieldTonnesPerHa: data.yieldTonnesPerHa,
    capCompliant: data.capCompliant ?? false,
    notes: data.notes,
  };
  return CropRotationEntry.reconstitute(createCropRotationEntryId(id), props);
}

// ---------------------------------------------------------------------------
// Repository implementation
// ---------------------------------------------------------------------------

export class FirestoreCropRotationRepository implements CropRotationRepository {
  constructor(
    private readonly db: Firestore,
    private readonly accountId: AccountId,
  ) {}

  async save(entry: CropRotationEntry): Promise<void> {
    const ref = cropRotationsCol(this.db, this.accountId, entry.fieldId).doc(
      entry.id as string,
    );
    await ref.set(toDocument(entry), { merge: true });
  }

  async findByFieldId(fieldId: FieldId): Promise<CropRotationEntry[]> {
    const snap = await cropRotationsCol(this.db, this.accountId, fieldId)
      .orderBy('seasonYear', 'desc')
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as CropRotationDocument));
  }

  async findByFieldIdAndYear(
    fieldId: FieldId,
    seasonYear: number,
  ): Promise<CropRotationEntry[]> {
    const snap = await cropRotationsCol(this.db, this.accountId, fieldId)
      .where('seasonYear', '==', seasonYear)
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as CropRotationDocument));
  }

  async findCurrentByFieldId(
    fieldId: FieldId,
  ): Promise<CropRotationEntry | null> {
    const currentYear = new Date().getFullYear();
    const snap = await cropRotationsCol(this.db, this.accountId, fieldId)
      .where('seasonYear', '==', currentYear)
      .where('seasonType', '==', 'main')
      .limit(1)
      .get();
    if (snap.empty) return null;
    const doc = snap.docs[0];
    return toDomain(doc.id, doc.data() as CropRotationDocument);
  }

  async delete(id: CropRotationEntryId): Promise<void> {
    // CropRotation is a subcollection of field – we need fieldId to locate it.
    // Since the id is unique we search across a collection group.
    const snap = await this.db
      .collectionGroup('crop_rotations')
      .where('__name__', '==', id as string)
      .limit(1)
      .get();
    if (!snap.empty) {
      await snap.docs[0].ref.delete();
    }
  }
}
