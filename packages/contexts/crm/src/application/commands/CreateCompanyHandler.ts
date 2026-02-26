import { createCompanyId } from '@meteotrack/shared-kernel';
import type { CompanyId, UserId } from '@meteotrack/shared-kernel';
import { Company } from '../../domain/entities/Company';
import type { LegalEntityType, AddressProps } from '../../domain/entities/Company';
import type { CompanyRepository } from '../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';

export interface CreateCompanyCommand {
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
  ownerId: UserId;
  meteotrackAccountId?: string | null;
}

export interface CreateCompanyResult {
  companyId: CompanyId;
}

export class CreateCompanyHandler {
  constructor(
    private readonly companyRepo: CompanyRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: CreateCompanyCommand): Promise<CreateCompanyResult> {
    const companyId = createCompanyId(crypto.randomUUID());

    const company = Company.create({
      id: companyId,
      name: cmd.name,
      nip: cmd.nip,
      legalEntityType: cmd.legalEntityType,
      address: cmd.address,
      totalHectares: cmd.totalHectares,
      mainCrops: cmd.mainCrops,
      farmCount: cmd.farmCount,
      website: cmd.website,
      notes: cmd.notes,
      tags: cmd.tags,
      ownerId: cmd.ownerId,
      meteotrackAccountId: cmd.meteotrackAccountId,
    });

    await this.companyRepo.save(company);

    await this.eventPublisher.publishMany(company.clearDomainEvents());

    return { companyId };
  }
}
