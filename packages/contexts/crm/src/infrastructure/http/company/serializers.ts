import type { Company } from '../../../domain/entities/Company';
import type { CompanyDto } from './dtos/CompanyQueryDto';

export function serializeCompany(company: Company): CompanyDto {
  return {
    id: company.id as string,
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
    status: company.status,
    createdAt: company.createdAt,
    updatedAt: company.updatedAt,
  };
}
