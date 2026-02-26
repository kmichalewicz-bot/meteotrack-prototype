import type { Firestore } from 'firebase-admin/firestore';
import type {
  CadastralParcelId,
  FieldId,
  AccountId,
  Timestamp,
} from '@meteotrack/shared-kernel';
import {
  createCadastralParcelId,
  createFieldId,
} from '@meteotrack/shared-kernel';
import type { GeoPolygon } from '@meteotrack/shared-kernel';
import { CadastralParcel } from '../../domain/entities/CadastralParcel';
import type { CadastralParcelProps } from '../../domain/entities/CadastralParcel';
import type { CadastralParcelRepository } from '../../domain/ports/driven/CadastralParcelRepository';
import { cadastralParcelsCol } from './collections';

// ---------------------------------------------------------------------------
// Firestore ↔ Domain mapping
// ---------------------------------------------------------------------------

interface CadastralParcelDocument {
  fullNumber: string;
  terytGminy: string;
  obreb: string;
  nrDzialki: string;
  boundary: { type: 'Polygon'; coordinates: number[][][] } | null;
  areaHectares: number | null;
  fieldIds: string[];
  lastSyncedFromUldk: { seconds: number; nanoseconds: number } | null;
}

function toDocument(parcel: CadastralParcel): CadastralParcelDocument {
  return {
    fullNumber: parcel.fullNumber,
    terytGminy: parcel.terytGminy,
    obreb: parcel.obreb,
    nrDzialki: parcel.nrDzialki,
    boundary: parcel.boundary as { type: 'Polygon'; coordinates: number[][][] } | null,
    areaHectares: parcel.areaHectares,
    fieldIds: [...parcel.fieldIds] as string[],
    lastSyncedFromUldk: parcel.lastSyncedFromUldk as { seconds: number; nanoseconds: number } | null,
  };
}

function toDomain(id: string, data: CadastralParcelDocument): CadastralParcel {
  const props: CadastralParcelProps = {
    fullNumber: data.fullNumber,
    terytGminy: data.terytGminy,
    obreb: data.obreb,
    nrDzialki: data.nrDzialki,
    boundary: data.boundary as GeoPolygon | null,
    areaHectares: data.areaHectares,
    fieldIds: (data.fieldIds ?? []).map(createFieldId),
    lastSyncedFromUldk: data.lastSyncedFromUldk as Timestamp | null,
  };
  return CadastralParcel.reconstitute(createCadastralParcelId(id), props);
}

// ---------------------------------------------------------------------------
// Repository implementation
// ---------------------------------------------------------------------------

export class FirestoreCadastralParcelRepository implements CadastralParcelRepository {
  constructor(
    private readonly db: Firestore,
    private readonly accountId: AccountId,
  ) {}

  private get col() {
    return cadastralParcelsCol(this.db, this.accountId);
  }

  async findById(id: CadastralParcelId): Promise<CadastralParcel | null> {
    const snap = await this.col.doc(id as string).get();
    if (!snap.exists) return null;
    return toDomain(snap.id, snap.data() as CadastralParcelDocument);
  }

  async save(parcel: CadastralParcel): Promise<void> {
    await this.col.doc(parcel.id as string).set(toDocument(parcel), { merge: true });
  }

  async delete(id: CadastralParcelId): Promise<void> {
    await this.col.doc(id as string).delete();
  }

  async findByFullNumber(fullNumber: string): Promise<CadastralParcel | null> {
    const snap = await this.col
      .where('fullNumber', '==', fullNumber)
      .limit(1)
      .get();
    if (snap.empty) return null;
    const doc = snap.docs[0];
    return toDomain(doc.id, doc.data() as CadastralParcelDocument);
  }

  async findByFieldId(fieldId: FieldId): Promise<CadastralParcel[]> {
    const snap = await this.col
      .where('fieldIds', 'array-contains', fieldId as string)
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as CadastralParcelDocument));
  }

  async findByTerytAndObreb(
    terytGminy: string,
    obreb: string,
  ): Promise<CadastralParcel[]> {
    const snap = await this.col
      .where('terytGminy', '==', terytGminy)
      .where('obreb', '==', obreb)
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as CadastralParcelDocument));
  }
}
