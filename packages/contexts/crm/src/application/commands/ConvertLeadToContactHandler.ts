import { createLeadId, createContactId, createCompanyId } from '@meteotrack/shared-kernel';
import type { UserId } from '@meteotrack/shared-kernel';
import { Lead } from '../../domain/entities/Lead';
import { Contact } from '../../domain/entities/Contact';
import { Company } from '../../domain/entities/Company';
import type { ContactRoleType, PreferredContactMethod } from '../../domain/entities/Contact';
import type { LegalEntityType, AddressProps } from '../../domain/entities/Company';
import type { LeadRepository, ContactRepository, CompanyRepository } from '../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';
import { LeadNotFoundError } from '../../domain/errors';

export interface ConvertLeadToContactCommand {
  leadId: string;
  // Contact details
  contactRole: ContactRoleType;
  preferredContactMethod: PreferredContactMethod;
  email?: string | null;
  // Company details
  companyName: string;
  legalEntityType: LegalEntityType;
  address: AddressProps;
  totalHectares?: number | null;
  mainCrops?: string[];
  nip?: string | null;
  ownerId: UserId;
}

export interface ConvertLeadToContactResult {
  contactId: string;
  companyId: string;
}

export class ConvertLeadToContactHandler {
  constructor(
    private readonly leadRepo: LeadRepository,
    private readonly contactRepo: ContactRepository,
    private readonly companyRepo: CompanyRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: ConvertLeadToContactCommand): Promise<ConvertLeadToContactResult> {
    const leadId = createLeadId(cmd.leadId);
    const lead = await this.leadRepo.findById(leadId);

    if (!lead) {
      throw new LeadNotFoundError(cmd.leadId);
    }

    // Create Company
    const companyId = createCompanyId(crypto.randomUUID());
    const company = Company.create({
      id: companyId,
      name: cmd.companyName,
      nip: cmd.nip,
      legalEntityType: cmd.legalEntityType,
      address: cmd.address,
      totalHectares: cmd.totalHectares ?? lead.estimatedHectares,
      mainCrops: cmd.mainCrops ?? lead.estimatedCropTypes,
      ownerId: cmd.ownerId,
    });

    // Create Contact
    const contactId = createContactId(crypto.randomUUID());
    const contact = Contact.create({
      id: contactId,
      firstName: lead.firstName ?? 'Unknown',
      lastName: lead.lastName ?? 'Unknown',
      phone: lead.phoneNumber,
      email: cmd.email,
      contactRole: cmd.contactRole,
      preferredContactMethod: cmd.preferredContactMethod,
      companyId,
      notes: lead.notes,
      tags: lead.tags,
      ownerId: cmd.ownerId,
    });

    // Mark Lead as converted
    lead.convertToContact(contactId, companyId);

    // Persist all
    await this.companyRepo.save(company);
    await this.contactRepo.save(contact);
    await this.leadRepo.save(lead);

    // Publish events from all aggregates
    await this.eventPublisher.publishMany([
      ...company.clearDomainEvents(),
      ...contact.clearDomainEvents(),
      ...lead.clearDomainEvents(),
    ]);

    return {
      contactId: contactId as string,
      companyId: companyId as string,
    };
  }
}
