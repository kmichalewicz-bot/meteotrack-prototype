import { describe, it, expect } from 'vitest';
import { createContactId, createCompanyId, createTimestamp } from '@meteotrack/shared-kernel';
import { Contact } from '../domain/entities/Contact';
import {
  TEST_CONTACT_ID,
  TEST_COMPANY_ID,
  TEST_OWNER_ID,
  makeContactParams,
} from './fixtures';

describe('Contact', () => {
  // -------------------------------------------------------------------------
  // create()
  // -------------------------------------------------------------------------

  describe('create()', () => {
    it('sets all defaults and emits crm.contact.created event', () => {
      const params = makeContactParams();
      const contact = Contact.create(params);

      expect(contact.id).toBe(TEST_CONTACT_ID);
      expect(contact.firstName).toBe('Jan');
      expect(contact.lastName).toBe('Kowalski');
      expect(contact.email).toBe('jan@kowalski.pl');
      expect(contact.phone).toBe('+48600100200');
      expect(contact.position).toBe('Wlasciciel');
      expect(contact.contactRole).toBe('decision_maker');
      expect(contact.preferredContactMethod).toBe('phone');
      expect(contact.companyId).toBe(TEST_COMPANY_ID);
      expect(contact.notes).toBe('Duzy rolnik, 500ha');
      expect(contact.tags).toEqual(['vip', 'rzepak']);
      expect(contact.ownerId).toBe(TEST_OWNER_ID);
      expect(contact.status).toBe('active');
      expect(contact.createdAt).toBeDefined();
      expect(contact.updatedAt).toBeDefined();

      // Domain event
      expect(contact.domainEvents).toHaveLength(1);
      expect(contact.domainEvents[0]).toMatchObject({
        eventType: 'crm.contact.created',
        contactId: TEST_CONTACT_ID,
        firstName: 'Jan',
        lastName: 'Kowalski',
        ownerId: TEST_OWNER_ID,
      });
    });

    it('creates with minimal required params, defaulting nullable fields', () => {
      const contact = Contact.create({
        id: TEST_CONTACT_ID,
        firstName: 'Anna',
        lastName: 'Nowak',
        contactRole: 'technical',
        preferredContactMethod: 'email',
        ownerId: TEST_OWNER_ID,
      });

      expect(contact.firstName).toBe('Anna');
      expect(contact.lastName).toBe('Nowak');
      expect(contact.email).toBeNull();
      expect(contact.phone).toBeNull();
      expect(contact.position).toBeNull();
      expect(contact.companyId).toBeNull();
      expect(contact.notes).toBeNull();
      expect(contact.tags).toEqual([]);
      expect(contact.status).toBe('active');
      expect(contact.domainEvents).toHaveLength(1);
    });
  });

  // -------------------------------------------------------------------------
  // updateDetails()
  // -------------------------------------------------------------------------

  describe('updateDetails()', () => {
    it('changes firstName, lastName, email, position and emits crm.contact.updated', () => {
      const contact = Contact.create(makeContactParams());
      contact.clearDomainEvents();

      contact.updateDetails({
        firstName: 'Piotr',
        lastName: 'Wisniewski',
        email: 'piotr@wisniewski.pl',
        position: 'Dyrektor',
      });

      expect(contact.firstName).toBe('Piotr');
      expect(contact.lastName).toBe('Wisniewski');
      expect(contact.email).toBe('piotr@wisniewski.pl');
      expect(contact.position).toBe('Dyrektor');

      expect(contact.domainEvents).toHaveLength(1);
      expect(contact.domainEvents[0]).toMatchObject({
        eventType: 'crm.contact.updated',
        contactId: TEST_CONTACT_ID,
      });
    });

    it('partial update only changes specified fields, leaving others unchanged', () => {
      const contact = Contact.create(makeContactParams());
      contact.clearDomainEvents();

      contact.updateDetails({ firstName: 'Zbigniew' });

      expect(contact.firstName).toBe('Zbigniew');
      expect(contact.lastName).toBe('Kowalski');
      expect(contact.email).toBe('jan@kowalski.pl');
      expect(contact.phone).toBe('+48600100200');
      expect(contact.position).toBe('Wlasciciel');
      expect(contact.contactRole).toBe('decision_maker');
      expect(contact.preferredContactMethod).toBe('phone');
    });
  });

  // -------------------------------------------------------------------------
  // assignToCompany()
  // -------------------------------------------------------------------------

  describe('assignToCompany()', () => {
    it('sets companyId and emits crm.contact.updated event', () => {
      const contact = Contact.create(makeContactParams({ companyId: undefined }));
      contact.clearDomainEvents();

      const newCompanyId = createCompanyId('company-new');
      contact.assignToCompany(newCompanyId);

      expect(contact.companyId).toBe(newCompanyId);
      expect(contact.domainEvents).toHaveLength(1);
      expect(contact.domainEvents[0]).toMatchObject({
        eventType: 'crm.contact.updated',
        contactId: TEST_CONTACT_ID,
        companyId: newCompanyId,
      });
    });

    it('clears companyId when called with null', () => {
      const contact = Contact.create(makeContactParams());
      contact.clearDomainEvents();

      contact.assignToCompany(null);

      expect(contact.companyId).toBeNull();
      expect(contact.domainEvents).toHaveLength(1);
      expect(contact.domainEvents[0]).toMatchObject({
        eventType: 'crm.contact.updated',
        companyId: null,
      });
    });
  });

  // -------------------------------------------------------------------------
  // archive()
  // -------------------------------------------------------------------------

  describe('archive()', () => {
    it('sets status to archived and emits crm.contact.archived event', () => {
      const contact = Contact.create(makeContactParams());
      contact.clearDomainEvents();

      contact.archive();

      expect(contact.status).toBe('archived');
      expect(contact.domainEvents).toHaveLength(1);
      expect(contact.domainEvents[0]).toMatchObject({
        eventType: 'crm.contact.archived',
        contactId: TEST_CONTACT_ID,
      });
    });
  });

  // -------------------------------------------------------------------------
  // addTag() / removeTag()
  // -------------------------------------------------------------------------

  describe('addTag()', () => {
    it('adds a tag to the tags array', () => {
      const contact = Contact.create(makeContactParams({ tags: [] }));

      contact.addTag('premium');

      expect(contact.tags).toEqual(['premium']);
    });

    it('is idempotent -- adding the same tag twice does not duplicate it', () => {
      const contact = Contact.create(makeContactParams({ tags: ['vip'] }));

      contact.addTag('vip');

      expect(contact.tags).toEqual(['vip']);
    });
  });

  describe('removeTag()', () => {
    it('removes a tag from the tags array', () => {
      const contact = Contact.create(makeContactParams({ tags: ['vip', 'rzepak'] }));

      contact.removeTag('vip');

      expect(contact.tags).toEqual(['rzepak']);
    });
  });

  // -------------------------------------------------------------------------
  // reconstitute()
  // -------------------------------------------------------------------------

  describe('reconstitute()', () => {
    it('creates entity without emitting domain events', () => {
      const now = createTimestamp();
      const contact = Contact.reconstitute(TEST_CONTACT_ID, {
        firstName: 'Jan',
        lastName: 'Kowalski',
        email: 'jan@kowalski.pl',
        phone: '+48600100200',
        position: 'Wlasciciel',
        contactRole: 'decision_maker',
        preferredContactMethod: 'phone',
        companyId: TEST_COMPANY_ID,
        notes: null,
        tags: ['vip'],
        ownerId: TEST_OWNER_ID,
        status: 'active',
        communicationPreferences: null,
        lastInteractionAt: null,
        lastInteractionType: null,
        totalCallsCount: 0,
        totalCallDurationSeconds: 0,
        averageSentimentScore: null,
        createdAt: now,
        updatedAt: now,
      });

      expect(contact.id).toBe(TEST_CONTACT_ID);
      expect(contact.firstName).toBe('Jan');
      expect(contact.domainEvents).toHaveLength(0);
    });
  });
});
