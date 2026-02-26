import type { AddressProps, CompanyStatus } from '../../../../domain/entities/Company';

export interface ListCompaniesRequestDto {
  query?: string | null;
  status?: CompanyStatus;
  ownerId?: string;
  tags?: string[];
  voivodeship?: string;
  limit?: number;
  offset?: number;
}

export interface GetCompanyRequestDto {
  companyId: string;
}

export interface CompanyDto {
  id: string;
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
  status: CompanyStatus;
  createdAt: any;
  updatedAt: any;
}

export interface ListCompaniesResponseDto {
  companies: CompanyDto[];
  total: number;
}
