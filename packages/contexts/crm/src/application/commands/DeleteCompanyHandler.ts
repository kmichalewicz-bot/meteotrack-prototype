import { createCompanyId } from '@meteotrack/shared-kernel';
import type { CompanyRepository } from '../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';
import { HttpsError } from 'firebase-functions/v2/https';

export interface DeleteCompanyCommand {
  companyId: string;
}

export interface DeleteCompanyResult {
  success: boolean;
}

export class DeleteCompanyHandler {
  constructor(
    private readonly companyRepo: CompanyRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: DeleteCompanyCommand): Promise<DeleteCompanyResult> {
    const companyId = createCompanyId(cmd.companyId);
    const company = await this.companyRepo.findById(companyId);

    if (!company) {
      throw new HttpsError('not-found', `Company ${cmd.companyId} not found`);
    }

    company.archive();
    await this.companyRepo.save(company);

    await this.eventPublisher.publishMany(company.clearDomainEvents());

    return { success: true };
  }
}
