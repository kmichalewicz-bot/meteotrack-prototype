import { onCall } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpsError } from 'firebase-functions/v2/https';
import {
  createContactId,
  createCompanyId,
} from '@meteotrack/shared-kernel';
import { Contact } from '../../domain/entities/Contact';
import type {
  ContactRoleType,
  PreferredContactMethod,
  ContactStatus,
} from '../../domain/entities/Contact';
import { FirestoreContactRepository } from '../persistence/FirestoreContactRepository';
import type { ContactSearchFilters } from '../persistence/FirestoreContactRepository';
import { requireStaffPermission, getDb, mapCrmError } from './helpers';

// ---------------------------------------------------------------------------
// Serialization helper
// ---------------------------------------------------------------------------

function serializeContact(c: Contact) {
  return {
    id: c.id as string,
    firstName: c.firstName,
    lastName: c.lastName,
    email: c.email,
    phone: c.phone,
    position: c.position,
    contactRole: c.contactRole,
    preferredContactMethod: c.preferredContactMethod,
    companyId: c.companyId as string | null,
    notes: c.notes,
    tags: c.tags,
    ownerId: c.ownerId as string,
    status: c.status,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  };
}

// ---------------------------------------------------------------------------
// crmCreateContact
// ---------------------------------------------------------------------------

export const crmCreateContact = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      const { userId: staffId } = requireStaffPermission(request, 'crm.contact.write');
      const db = getDb();

      const data = request.data as {
        firstName: string;
        lastName: string;
        email?: string | null;
        phone?: string | null;
        position?: string | null;
        contactRole: ContactRoleType;
        preferredContactMethod: PreferredContactMethod;
        companyId?: string | null;
        notes?: string | null;
        tags?: string[];
      };

      const id = createContactId(crypto.randomUUID());

      const contact = Contact.create({
        id,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone,
        position: data.position,
        contactRole: data.contactRole,
        preferredContactMethod: data.preferredContactMethod,
        companyId: data.companyId ? createCompanyId(data.companyId) : null,
        notes: data.notes,
        tags: data.tags,
        ownerId: staffId,
      });

      const repo = new FirestoreContactRepository(db);
      await repo.save(contact);

      return { contactId: id as string };
    } catch (err) {
      mapCrmError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// crmUpdateContact
// ---------------------------------------------------------------------------

export const crmUpdateContact = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireStaffPermission(request, 'crm.contact.write');
      const db = getDb();

      const data = request.data as {
        contactId: string;
        firstName?: string;
        lastName?: string;
        email?: string | null;
        phone?: string | null;
        position?: string | null;
        contactRole?: ContactRoleType;
        preferredContactMethod?: PreferredContactMethod;
        notes?: string | null;
      };

      const repo = new FirestoreContactRepository(db);
      const contactId = createContactId(data.contactId);
      const contact = await repo.findById(contactId);

      if (!contact) {
        throw new HttpsError('not-found', `Contact ${data.contactId} not found`);
      }

      contact.updateDetails({
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone,
        position: data.position,
        contactRole: data.contactRole,
        preferredContactMethod: data.preferredContactMethod,
        notes: data.notes,
      });

      await repo.save(contact);

      return { success: true };
    } catch (err) {
      mapCrmError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// crmDeleteContact (soft delete via archive)
// ---------------------------------------------------------------------------

export const crmDeleteContact = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireStaffPermission(request, 'crm.contact.write');
      const db = getDb();

      const data = request.data as { contactId: string };

      const repo = new FirestoreContactRepository(db);
      const contactId = createContactId(data.contactId);
      const contact = await repo.findById(contactId);

      if (!contact) {
        throw new HttpsError('not-found', `Contact ${data.contactId} not found`);
      }

      contact.archive();
      await repo.save(contact);

      return { success: true };
    } catch (err) {
      mapCrmError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// crmListContacts
// ---------------------------------------------------------------------------

export const crmListContacts = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireStaffPermission(request, 'crm.contact.read');
      const db = getDb();

      const data = request.data as {
        query?: string;
        status?: ContactStatus;
        ownerId?: string;
        companyId?: string;
        tags?: string[];
        limit?: number;
        offset?: number;
      };

      const filters: ContactSearchFilters = {
        status: data.status,
        ownerId: data.ownerId,
        companyId: data.companyId,
        tags: data.tags,
      };

      const repo = new FirestoreContactRepository(db);
      const result = await repo.search(
        data.query ?? null,
        filters,
        data.limit ?? 25,
        data.offset ?? 0,
      );

      return {
        contacts: result.contacts.map(serializeContact),
        total: result.total,
      };
    } catch (err) {
      mapCrmError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// crmGetContact
// ---------------------------------------------------------------------------

export const crmGetContact = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireStaffPermission(request, 'crm.contact.read');
      const db = getDb();

      const data = request.data as { contactId: string };

      const repo = new FirestoreContactRepository(db);
      const contactId = createContactId(data.contactId);
      const contact = await repo.findById(contactId);

      if (!contact) {
        throw new HttpsError('not-found', `Contact ${data.contactId} not found`);
      }

      return serializeContact(contact);
    } catch (err) {
      mapCrmError(err);
    }
  },
);
