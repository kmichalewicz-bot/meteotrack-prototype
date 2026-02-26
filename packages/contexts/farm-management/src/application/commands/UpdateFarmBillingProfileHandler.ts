import type { FarmId } from '@meteotrack/shared-kernel';
import type { FarmRepository } from '../../domain/ports/driven/FarmRepository';
import type { EventPublisherPort } from '../../domain/ports/driven';
import type { FarmManagementDomainEvent } from '../../domain/events';
import { BillingProfile } from '../../domain/value-objects/BillingProfile';
import type { BillingType } from '../../domain/value-objects/BillingProfile';
import { FarmNotFoundError } from '../../domain/errors';

export interface UpdateFarmBillingProfileCommand {
  readonly farmId: FarmId;
  readonly billingType: BillingType;
  readonly nip?: string;
  readonly companyName?: string;
  readonly companyAddress?: string;
  readonly firstName?: string;
  readonly lastName?: string;
  readonly address?: {
    readonly street: string;
    readonly postalCode: string;
    readonly city: string;
  };
  readonly producerCode?: string | null;
}

export class UpdateFarmBillingProfileHandler {
  constructor(
    private readonly farmRepository: FarmRepository,
    private readonly eventPublisher: EventPublisherPort,
  ) {}

  async execute(command: UpdateFarmBillingProfileCommand): Promise<void> {
    const farm = await this.farmRepository.findById(command.farmId);
    if (!farm) {
      throw new FarmNotFoundError(command.farmId as string);
    }

    let profileResult;

    if (command.billingType === 'company') {
      profileResult = BillingProfile.createCompany({
        nip: command.nip!,
        companyName: command.companyName!,
        companyAddress: command.companyAddress!,
        producerCode: command.producerCode,
      });
    } else {
      profileResult = BillingProfile.createIndividual({
        firstName: command.firstName!,
        lastName: command.lastName!,
        address: command.address!,
        producerCode: command.producerCode,
      });
    }

    if (!profileResult.ok) {
      throw new Error(profileResult.error);
    }

    farm.updateBillingProfile(profileResult.value.toJSON());
    await this.farmRepository.save(farm);

    const events = farm.clearDomainEvents();
    await this.eventPublisher.publishMany(
      events as unknown as FarmManagementDomainEvent[],
    );
  }
}
