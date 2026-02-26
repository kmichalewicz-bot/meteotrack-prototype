import { describe, it, expect } from 'vitest';
import { createLeadId, createContactId, createCompanyId, createTimestamp, createUserId } from '@meteotrack/shared-kernel';
import { Lead } from '../domain/entities/Lead';
import {
  TEST_LEAD_ID,
  TEST_OWNER_ID,
  TEST_CONTACT_ID,
  TEST_COMPANY_ID,
  makeLeadParams,
} from './fixtures';

describe('Lead', () => {
  // -------------------------------------------------------------------------
  // create()
  // -------------------------------------------------------------------------

  describe('create()', () => {
    it('sets all defaults and emits crm.lead.created event', () => {
      const params = makeLeadParams();
      const lead = Lead.create(params);

      expect(lead.id).toBe(TEST_LEAD_ID);
      expect(lead.phoneNumber).toBe('+48601234567');
      expect(lead.firstName).toBe('Tomasz');
      expect(lead.lastName).toBe('Zielinski');
      expect(lead.regionId).toBe('mazowieckie/radomski');
      expect(lead.estimatedHectares).toBe(300);
      expect(lead.estimatedCropTypes).toEqual(['pszenica', 'rzepak']);
      expect(lead.source).toBe('manual');
      expect(lead.pipelineStatus).toBe('new');
      expect(lead.assignedTo).toBe(TEST_OWNER_ID);
      expect(lead.notes).toBe('Potencjalny klient z regionu radomskiego');
      expect(lead.tags).toEqual(['cold-call']);
      expect(lead.conversationHistory).toEqual([]);
      expect(lead.conversionResult).toBeNull();
      expect(lead.lastContactedAt).toBeNull();
      expect(lead.nextFollowUpAt).toBeNull();
      expect(lead.rejectionReason).toBeNull();
      expect(lead.createdAt).toBeDefined();
      expect(lead.updatedAt).toBeDefined();

      // Domain event
      expect(lead.domainEvents).toHaveLength(1);
      expect(lead.domainEvents[0]).toMatchObject({
        eventType: 'crm.lead.created',
        leadId: TEST_LEAD_ID,
        phoneNumber: '+48601234567',
        source: 'manual',
      });
    });

    it('creates with minimal required params, defaulting nullable fields', () => {
      const lead = Lead.create({
        id: TEST_LEAD_ID,
        phoneNumber: '+48600000000',
        source: 'inbound',
      });

      expect(lead.phoneNumber).toBe('+48600000000');
      expect(lead.firstName).toBeNull();
      expect(lead.lastName).toBeNull();
      expect(lead.regionId).toBeNull();
      expect(lead.estimatedHectares).toBeNull();
      expect(lead.estimatedCropTypes).toEqual([]);
      expect(lead.assignedTo).toBeNull();
      expect(lead.campaignId).toBeNull();
      expect(lead.notes).toBeNull();
      expect(lead.tags).toEqual([]);
      expect(lead.pipelineStatus).toBe('new');
      expect(lead.domainEvents).toHaveLength(1);
    });
  });

  // -------------------------------------------------------------------------
  // updateDetails()
  // -------------------------------------------------------------------------

  describe('updateDetails()', () => {
    it('changes details and emits crm.lead.updated event', () => {
      const lead = Lead.create(makeLeadParams());
      lead.clearDomainEvents();

      lead.updateDetails({
        firstName: 'Marek',
        lastName: 'Nowak',
        estimatedHectares: 500,
      });

      expect(lead.firstName).toBe('Marek');
      expect(lead.lastName).toBe('Nowak');
      expect(lead.estimatedHectares).toBe(500);

      expect(lead.domainEvents).toHaveLength(1);
      expect(lead.domainEvents[0]).toMatchObject({
        eventType: 'crm.lead.updated',
        leadId: TEST_LEAD_ID,
      });
    });

    it('partial update only changes specified fields', () => {
      const lead = Lead.create(makeLeadParams());
      lead.clearDomainEvents();

      lead.updateDetails({ firstName: 'Zbigniew' });

      expect(lead.firstName).toBe('Zbigniew');
      expect(lead.lastName).toBe('Zielinski');
      expect(lead.regionId).toBe('mazowieckie/radomski');
      expect(lead.estimatedHectares).toBe(300);
    });
  });

  // -------------------------------------------------------------------------
  // markContacted()
  // -------------------------------------------------------------------------

  describe('markContacted()', () => {
    it('sets pipelineStatus to contacted and updates lastContactedAt', () => {
      const lead = Lead.create(makeLeadParams());
      lead.clearDomainEvents();

      lead.markContacted();

      expect(lead.pipelineStatus).toBe('contacted');
      expect(lead.lastContactedAt).toBeDefined();
      expect(lead.domainEvents).toHaveLength(1);
    });
  });

  // -------------------------------------------------------------------------
  // qualify()
  // -------------------------------------------------------------------------

  describe('qualify()', () => {
    it('sets pipelineStatus to qualified and emits crm.lead.qualified event', () => {
      const lead = Lead.create(makeLeadParams());
      lead.clearDomainEvents();

      lead.qualify();

      expect(lead.pipelineStatus).toBe('qualified');
      expect(lead.domainEvents).toHaveLength(1);
      expect(lead.domainEvents[0]).toMatchObject({
        eventType: 'crm.lead.qualified',
        leadId: TEST_LEAD_ID,
      });
    });
  });

  // -------------------------------------------------------------------------
  // reject()
  // -------------------------------------------------------------------------

  describe('reject()', () => {
    it('sets pipelineStatus to rejected with reason and emits crm.lead.rejected', () => {
      const lead = Lead.create(makeLeadParams());
      lead.clearDomainEvents();

      lead.reject('Nie zainteresowany');

      expect(lead.pipelineStatus).toBe('rejected');
      expect(lead.rejectionReason).toBe('Nie zainteresowany');
      expect(lead.domainEvents).toHaveLength(1);
      expect(lead.domainEvents[0]).toMatchObject({
        eventType: 'crm.lead.rejected',
        leadId: TEST_LEAD_ID,
        reason: 'Nie zainteresowany',
      });
    });
  });

  // -------------------------------------------------------------------------
  // convertToContact()
  // -------------------------------------------------------------------------

  describe('convertToContact()', () => {
    it('sets pipelineStatus to converted with conversionResult', () => {
      const lead = Lead.create(makeLeadParams());
      lead.clearDomainEvents();

      lead.convertToContact(TEST_CONTACT_ID, TEST_COMPANY_ID);

      expect(lead.pipelineStatus).toBe('converted');
      expect(lead.conversionResult).toBeDefined();
      expect(lead.conversionResult!.contactId).toBe(TEST_CONTACT_ID);
      expect(lead.conversionResult!.companyId).toBe(TEST_COMPANY_ID);
      expect(lead.conversionResult!.convertedAt).toBeDefined();

      expect(lead.domainEvents).toHaveLength(1);
      expect(lead.domainEvents[0]).toMatchObject({
        eventType: 'crm.lead.converted',
        leadId: TEST_LEAD_ID,
        contactId: TEST_CONTACT_ID,
        companyId: TEST_COMPANY_ID,
      });
    });
  });

  // -------------------------------------------------------------------------
  // assignTo()
  // -------------------------------------------------------------------------

  describe('assignTo()', () => {
    it('changes assignedTo and emits crm.lead.updated event', () => {
      const lead = Lead.create(makeLeadParams({ assignedTo: undefined }));
      lead.clearDomainEvents();

      const newUserId = createUserId('user-new');
      lead.assignTo(newUserId);

      expect(lead.assignedTo).toBe(newUserId);
      expect(lead.domainEvents).toHaveLength(1);
      expect(lead.domainEvents[0]).toMatchObject({
        eventType: 'crm.lead.updated',
        leadId: TEST_LEAD_ID,
      });
    });
  });

  // -------------------------------------------------------------------------
  // addTag() / removeTag()
  // -------------------------------------------------------------------------

  describe('addTag()', () => {
    it('adds a tag to the tags array', () => {
      const lead = Lead.create(makeLeadParams({ tags: [] }));

      lead.addTag('hot-lead');

      expect(lead.tags).toEqual(['hot-lead']);
    });

    it('is idempotent -- adding the same tag twice does not duplicate it', () => {
      const lead = Lead.create(makeLeadParams({ tags: ['cold-call'] }));

      lead.addTag('cold-call');

      expect(lead.tags).toEqual(['cold-call']);
    });
  });

  describe('removeTag()', () => {
    it('removes a tag from the tags array', () => {
      const lead = Lead.create(makeLeadParams({ tags: ['cold-call', 'vip'] }));

      lead.removeTag('cold-call');

      expect(lead.tags).toEqual(['vip']);
    });
  });

  // -------------------------------------------------------------------------
  // reconstitute()
  // -------------------------------------------------------------------------

  describe('reconstitute()', () => {
    it('creates entity without emitting domain events', () => {
      const now = createTimestamp();
      const lead = Lead.reconstitute(TEST_LEAD_ID, {
        phoneNumber: '+48601234567',
        firstName: 'Tomasz',
        lastName: 'Zielinski',
        regionId: 'mazowieckie/radomski',
        estimatedHectares: 300,
        estimatedCropTypes: ['pszenica', 'rzepak'],
        source: 'manual',
        pipelineStatus: 'new',
        assignedTo: TEST_OWNER_ID,
        campaignId: null,
        conversationHistory: [],
        conversionResult: null,
        notes: null,
        tags: ['cold-call'],
        lastContactedAt: null,
        nextFollowUpAt: null,
        rejectionReason: null,
        createdAt: now,
        updatedAt: now,
      });

      expect(lead.id).toBe(TEST_LEAD_ID);
      expect(lead.phoneNumber).toBe('+48601234567');
      expect(lead.domainEvents).toHaveLength(0);
    });
  });
});
