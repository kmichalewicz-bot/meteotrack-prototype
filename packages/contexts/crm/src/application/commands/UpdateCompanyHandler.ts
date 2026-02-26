import { createCompanyId } from '@meteotrack/shared-kernel';
import type { LegalEntityType, AddressProps } from '../../domain/entities/Company';
import type { CompanyRepository } from '../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';
import { HttpsError } from 'firebase-functions/v2/https';

export interface UpdateCompanyCommand {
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
}

export interface UpdateCompanyResult {
  success: boolean;
}

export class UpdateCompanyHandler {
  constructor(
    private readonly companyRepo: CompanyRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: UpdateCompanyCommand): Promise<UpdateCompanyResult> {
    const companyId = createCompanyId(cmd.companyId);
    const company = await this.companyRepo.findById(companyId);

    if (!company) {
      throw new HttpsError('not-found', `Company ${cmd.companyId} not found`);
    }

    company.updateDetails({
      name: cmd.name,
      nip: cmd.nip,
      legalEntityType: cmd.legalEntityType,
      address: cmd.address,
      totalHectares: cmd.totalHectares,
      mainCrops: cmd.mainCrops,
      farmCount: cmd.farmCount,
      website: cmd.website,
      notes: cmd.notes,
      meteotrackAccountId: cmd.meteotrackAccountId,
    });

    await this.companyRepo.save(company);

    await this.eventPublisher.publishMany(company.clearDomainEvents());

    return { success: true };
  }
}
