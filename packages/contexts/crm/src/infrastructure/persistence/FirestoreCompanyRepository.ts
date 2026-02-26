import type { Firestore } from 'firebase-admin/firestore';
import type { CompanyId, UserId, Timestamp } from '@meteotrack/shared-kernel';
import { createCompanyId, createUserId } from '@meteotrack/shared-kernel';
import { Company } from '../../domain/entities/Company';
import type {
  CompanyProps,
  CompanyStatus,
  LegalEntityType,
  AddressProps,
} from '../../domain/entities/Company';
import { companiesCol, companyDoc } from './collections';

// ---------------------------------------------------------------------------
// Firestore <-> Domain mapping
// ---------------------------------------------------------------------------

interface CompanyDocument {
  name: string;
  nip: string | null;
  legalEntityType: string;
  address: AddressProps;
  totalHectares: number | null;
  mainCrops: string[];
  farmCount: number;
  website: string | null;
  notes: string | null;
  tags: string[];
  ownerId: string;
  meteotrackAccountId: string | null;
  fieldCount?: number | null;
  totalFieldHectares?: number | null;
  soilHealthScore?: number | null;
  lastNdviDate?: { seconds: number; nanoseconds: number } | null;
  activeAlerts?: string[];
  status: string;
  createdAt: { seconds: number; nanoseconds: number };
  updatedAt: { seconds: number; nanoseconds: number };
  // Lowercase search fields
  _search_name?: string;
  _search_nip?: string;
}

function toDocument(company: Company): CompanyDocument {
  return {
    name: company.name,
    nip: company.nip,
    legalEntityType: company.legalEntityType,
    address: company.address,
    totalHectares: company.totalHectares,
    mainCrops: company.mainCrops,
    farmCount: company.farmCount,
    website: company.website,
    notes: company.notes,
    tags: company.tags,
    ownerId: company.ownerId as string,
    meteotrackAccountId: company.meteotrackAccountId,
    fieldCount: company.fieldCount,
    totalFieldHectares: company.totalFieldHectares,
    soilHealthScore: company.soilHealthScore,
    lastNdviDate: company.lastNdviDate as { seconds: number; nanoseconds: number } | null,
    activeAlerts: company.activeAlerts,
    status: company.status,
    createdAt: company.createdAt as { seconds: number; nanoseconds: number },
    updatedAt: company.updatedAt as { seconds: number; nanoseconds: number },
    _search_name: company.name.toLowerCase(),
    _search_nip: company.nip?.toLowerCase() ?? null,
  } as CompanyDocument;
}

function toDomain(id: string, data: CompanyDocument): Company {
  const props: CompanyProps = {
    name: data.name,
    nip: data.nip,
    legalEntityType: data.legalEntityType as LegalEntityType,
    address: data.address,
    totalHectares: data.totalHectares,
    mainCrops: data.mainCrops ?? [],
    farmCount: data.farmCount ?? 0,
    website: data.website,
    notes: data.notes,
    tags: data.tags ?? [],
    ownerId: createUserId(data.ownerId),
    meteotrackAccountId: data.meteotrackAccountId,
    fieldCount: data.fieldCount ?? null,
    totalFieldHectares: data.totalFieldHectares ?? null,
    soilHealthScore: data.soilHealthScore ?? null,
    lastNdviDate: (data.lastNdviDate as Timestamp) ?? null,
    activeAlerts: data.activeAlerts ?? [],
    status: data.status as CompanyStatus,
    createdAt: data.createdAt as Timestamp,
    updatedAt: data.updatedAt as Timestamp,
  };
  return Company.reconstitute(createCompanyId(id), props);
}

// ---------------------------------------------------------------------------
// Search filters
// ---------------------------------------------------------------------------

export interface CompanySearchFilters {
  status?: CompanyStatus;
  ownerId?: string;
  tags?: string[];
  voivodeship?: string;
}

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export class FirestoreCompanyRepository {
  constructor(private readonly db: Firestore) {}

  async findById(id: CompanyId): Promise<Company | null> {
    const snap = await companyDoc(this.db, id as string).get();
    if (!snap.exists) return null;
    return toDomain(snap.id, snap.data() as CompanyDocument);
  }

  async save(company: Company): Promise<void> {
    const ref = companyDoc(this.db, company.id as string);
    await ref.set(toDocument(company), { merge: true });
  }

  async delete(id: CompanyId): Promise<void> {
    await companyDoc(this.db, id as string).delete();
  }

  async search(
    query: string | null,
    filters: CompanySearchFilters,
    limit: number,
    offset: number,
  ): Promise<{ companies: Company[]; total: number }> {
    let ref: FirebaseFirestore.Query = companiesCol(this.db);

    if (filters.status) {
      ref = ref.where('status', '==', filters.status);
    }
    if (filters.ownerId) {
      ref = ref.where('ownerId', '==', filters.ownerId);
    }
    if (filters.tags && filters.tags.length > 0) {
      ref = ref.where('tags', 'array-contains-any', filters.tags);
    }
    if (filters.voivodeship) {
      ref = ref.where('address.voivodeship', '==', filters.voivodeship);
    }

    // Text search -- prefix match on name or NIP
    if (query) {
      const lowerQuery = query.toLowerCase();
      const snap = await ref.limit(500).get();
      const all = snap.docs
        .map((d) => ({ id: d.id, data: d.data() as CompanyDocument }))
        .filter((item) => {
          const name = item.data._search_name ?? item.data.name.toLowerCase();
          const nip = item.data._search_nip ?? (item.data.nip?.toLowerCase() ?? '');
          return name.startsWith(lowerQuery) || nip.startsWith(lowerQuery);
        });
      const total = all.length;
      const page = all.slice(offset, offset + limit);
      return {
        companies: page.map((item) => toDomain(item.id, item.data)),
        total,
      };
    }

    ref = ref.orderBy('updatedAt', 'desc');
    const countSnap = await ref.count().get();
    const total = countSnap.data().count;

    const snap = await ref.offset(offset).limit(limit).get();
    return {
      companies: snap.docs.map((d) => toDomain(d.id, d.data() as CompanyDocument)),
      total,
    };
  }
}
