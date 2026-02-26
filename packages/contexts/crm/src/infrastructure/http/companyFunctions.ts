import { onCall } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpsError } from 'firebase-functions/v2/https';
import { createCompanyId } from '@meteotrack/shared-kernel';
import { Company } from '../../domain/entities/Company';
import type {
  LegalEntityType,
  AddressProps,
  CompanyStatus,
} from '../../domain/entities/Company';
import { FirestoreCompanyRepository } from '../persistence/FirestoreCompanyRepository';
import type { CompanySearchFilters } from '../persistence/FirestoreCompanyRepository';
import { requireStaffPermission, getDb, mapCrmError } from './helpers';

// ---------------------------------------------------------------------------
// Serialization helper
// ---------------------------------------------------------------------------

function serializeCompany(c: Company) {
  return {
    id: c.id as string,
    name: c.name,
    nip: c.nip,
    legalEntityType: c.legalEntityType,
    address: c.address,
    totalHectares: c.totalHectares,
    mainCrops: c.mainCrops,
    farmCount: c.farmCount,
    website: c.website,
    notes: c.notes,
    tags: c.tags,
    ownerId: c.ownerId as string,
    meteotrackAccountId: c.meteotrackAccountId,
    status: c.status,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  };
}

// ---------------------------------------------------------------------------
// crmCreateCompany
// ---------------------------------------------------------------------------

export const crmCreateCompany = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      const { userId: staffId } = requireStaffPermission(request, 'crm.contact.write');
      const db = getDb();

      const data = request.data as {
        name: string;
        nip?: string | null;
        legalEntityType: LegalEntityType;
        address: AddressProps;
        totalHectares?: number | null;
        mainCrops?: string[];
        farmCount?: number;
        website?: string | null;
        notes?: string | null;
        tags?: string[];
        meteotrackAccountId?: string | null;
      };

      const id = createCompanyId(crypto.randomUUID());

      const company = Company.create({
        id,
        name: data.name,
        nip: data.nip,
        legalEntityType: data.legalEntityType,
        address: data.address,
        totalHectares: data.totalHectares,
        mainCrops: data.mainCrops,
        farmCount: data.farmCount,
        website: data.website,
        notes: data.notes,
        tags: data.tags,
        ownerId: staffId,
        meteotrackAccountId: data.meteotrackAccountId,
      });

      const repo = new FirestoreCompanyRepository(db);
      await repo.save(company);

      return { companyId: id as string };
    } catch (err) {
      mapCrmError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// crmUpdateCompany
// ---------------------------------------------------------------------------

export const crmUpdateCompany = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireStaffPermission(request, 'crm.contact.write');
      const db = getDb();

      const data = request.data as {
        companyId: string;
        name?: string;
        nip?: string | null;
        legalEntityType?: LegalEntityType;
        address?: AddressProps;
        totalHectares?: number | null;
        mainCrops?: string[];
        farmCount?: number;
        website?: string | null;
        notes?: string | null;
        meteotrackAccountId?: string | null;
      };

      const repo = new FirestoreCompanyRepository(db);
      const companyId = createCompanyId(data.companyId);
      const company = await repo.findById(companyId);

      if (!company) {
        throw new HttpsError('not-found', `Company ${data.companyId} not found`);
      }

      company.updateDetails({
        name: data.name,
        nip: data.nip,
        legalEntityType: data.legalEntityType,
        address: data.address,
        totalHectares: data.totalHectares,
        mainCrops: data.mainCrops,
        farmCount: data.farmCount,
        website: data.website,
        notes: data.notes,
        meteotrackAccountId: data.meteotrackAccountId,
      });

      await repo.save(company);

      return { success: true };
    } catch (err) {
      mapCrmError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// crmDeleteCompany (soft delete via archive)
// ---------------------------------------------------------------------------

export const crmDeleteCompany = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireStaffPermission(request, 'crm.contact.write');
      const db = getDb();

      const data = request.data as { companyId: string };

      const repo = new FirestoreCompanyRepository(db);
      const companyId = createCompanyId(data.companyId);
      const company = await repo.findById(companyId);

      if (!company) {
        throw new HttpsError('not-found', `Company ${data.companyId} not found`);
      }

      company.archive();
      await repo.save(company);

      return { success: true };
    } catch (err) {
      mapCrmError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// crmListCompanies
// ---------------------------------------------------------------------------

export const crmListCompanies = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireStaffPermission(request, 'crm.contact.read');
      const db = getDb();

      const data = request.data as {
        query?: string;
        status?: CompanyStatus;
        ownerId?: string;
        tags?: string[];
        voivodeship?: string;
        limit?: number;
        offset?: number;
      };

      const filters: CompanySearchFilters = {
        status: data.status,
        ownerId: data.ownerId,
        tags: data.tags,
        voivodeship: data.voivodeship,
      };

      const repo = new FirestoreCompanyRepository(db);
      const result = await repo.search(
        data.query ?? null,
        filters,
        data.limit ?? 25,
        data.offset ?? 0,
      );

      return {
        companies: result.companies.map(serializeCompany),
        total: result.total,
      };
    } catch (err) {
      mapCrmError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// crmGetCompany
// ---------------------------------------------------------------------------

export const crmGetCompany = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireStaffPermission(request, 'crm.contact.read');
      const db = getDb();

      const data = request.data as { companyId: string };

      const repo = new FirestoreCompanyRepository(db);
      const companyId = createCompanyId(data.companyId);
      const company = await repo.findById(companyId);

      if (!company) {
        throw new HttpsError('not-found', `Company ${data.companyId} not found`);
      }

      return serializeCompany(company);
    } catch (err) {
      mapCrmError(err);
    }
  },
);
