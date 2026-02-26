import { createCompanyId } from '@meteotrack/shared-kernel';
import type { Company } from '../../domain/entities/Company';
import type { CompanyRepository } from '../../domain/ports/driven';
import { HttpsError } from 'firebase-functions/v2/https';

export interface GetCompanyQuery {
  companyId: string;
}

export type GetCompanyResult = Company;

export class GetCompanyHandler {
  constructor(private readonly companyRepo: CompanyRepository) {}

  async execute(query: GetCompanyQuery): Promise<GetCompanyResult> {
    const companyId = createCompanyId(query.companyId);
    const company = await this.companyRepo.findById(companyId);

    if (!company) {
      throw new HttpsError('not-found', `Company ${query.companyId} not found`);
    }

    return company;
  }
}
