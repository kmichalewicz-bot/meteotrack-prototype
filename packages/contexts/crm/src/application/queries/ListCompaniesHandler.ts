import type { Company, CompanyStatus } from '../../domain/entities/Company';
import type { CompanyRepository, CompanySearchFilters } from '../../domain/ports/driven';

export interface ListCompaniesQuery {
  query?: string | null;
  status?: CompanyStatus;
  ownerId?: string;
  tags?: string[];
  voivodeship?: string;
  limit: number;
  offset: number;
}

export interface ListCompaniesResult {
  companies: ReadonlyArray<Company>;
  total: number;
}

export class ListCompaniesHandler {
  constructor(private readonly companyRepo: CompanyRepository) {}

  async execute(query: ListCompaniesQuery): Promise<ListCompaniesResult> {
    const filters: CompanySearchFilters = {
      status: query.status,
      ownerId: query.ownerId,
      tags: query.tags,
      voivodeship: query.voivodeship,
    };

    const result = await this.companyRepo.search(
      query.query ?? null,
      filters,
      query.limit,
      query.offset,
    );

    return result;
  }
}
