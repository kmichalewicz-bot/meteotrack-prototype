import type { Contact } from '../../../domain/entities/Contact';
import type { ContactDto } from './dtos/ContactQueryDto';

export function serializeContact(contact: Contact): ContactDto {
  return {
    id: contact.id as string,
    firstName: contact.firstName,
    lastName: contact.lastName,
    email: contact.email,
    phone: contact.phone,
    position: contact.position,
    contactRole: contact.contactRole,
    preferredContactMethod: contact.preferredContactMethod,
    companyId: contact.companyId as string | null,
    notes: contact.notes,
    tags: contact.tags,
    ownerId: contact.ownerId as string,
    status: contact.status,
    totalCallsCount: contact.totalCallsCount,
    totalCallDurationSeconds: contact.totalCallDurationSeconds,
    averageSentimentScore: contact.averageSentimentScore,
    lastInteractionAt: contact.lastInteractionAt as any,
    lastInteractionType: contact.lastInteractionType,
    createdAt: contact.createdAt as any,
    updatedAt: contact.updatedAt as any,
  };
}
