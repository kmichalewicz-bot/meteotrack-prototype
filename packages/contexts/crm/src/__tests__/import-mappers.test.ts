import { describe, it, expect } from 'vitest';
import { createUserId } from '@meteotrack/shared-kernel';
import { mapHubSpotContact } from '../infrastructure/import/hubspot/HubSpotContactMapper';
import { mapHubSpotCompany } from '../infrastructure/import/hubspot/HubSpotCompanyMapper';
import { mapHubSpotDeal } from '../infrastructure/import/hubspot/HubSpotDealMapper';
import { mapHubSpotProduct } from '../infrastructure/import/hubspot/HubSpotProductMapper';
import { mapHubSpotEngagement } from '../infrastructure/import/hubspot/HubSpotActivityMapper';
import { mapConpeekCall } from '../infrastructure/import/conpeek/ConpeekCallMapper';
import { mapConpeekSms } from '../infrastructure/import/conpeek/ConpeekSmsMapper';
import { mapConpeekCampaignContact } from '../infrastructure/import/conpeek/ConpeekCampaignMapper';
import { mapSmsApiMessage } from '../infrastructure/import/smsapi/SmsApiMessageMapper';
import { parseCallsCsv, parseSmsCsv, parseCampaignCsv } from '../infrastructure/import/conpeek/ConpeekClient';
import type { HubSpotContact, HubSpotCompany, HubSpotDeal, HubSpotProduct, HubSpotEngagement } from '../infrastructure/import/hubspot/HubSpotClient';

const OWNER_ID = createUserId('staff-001');

// ---------------------------------------------------------------------------
// HubSpot mappers
// ---------------------------------------------------------------------------

describe('HubSpot mappers', () => {
  describe('mapHubSpotContact', () => {
    it('maps basic contact fields', () => {
      const hs: HubSpotContact = {
        id: 'hs-c1',
        properties: {
          hs_object_id: 'hs-c1',
          firstname: 'Jan',
          lastname: 'Kowalski',
          email: 'jan@example.com',
          phone: '+48601234567',
          jobtitle: 'Farmer',
        },
      };
      const cmd = mapHubSpotContact(hs, OWNER_ID, () => null);

      expect(cmd.firstName).toBe('Jan');
      expect(cmd.lastName).toBe('Kowalski');
      expect(cmd.email).toBe('jan@example.com');
      expect(cmd.phone).toBe('+48601234567');
      expect(cmd.position).toBe('Farmer');
      expect(cmd.contactRole).toBe('other');
      expect(cmd.tags).toContain('hubspot-import');
      expect(cmd.ownerId).toBe(OWNER_ID);
    });

    it('defaults to Unknown when names are missing', () => {
      const hs: HubSpotContact = { id: 'hs-c2', properties: { hs_object_id: 'hs-c2' } };
      const cmd = mapHubSpotContact(hs, OWNER_ID, () => null);

      expect(cmd.firstName).toBe('Unknown');
      expect(cmd.lastName).toBe('Unknown');
    });

    it('links companyId via lookup function', () => {
      const hs: HubSpotContact = {
        id: 'hs-c3',
        properties: { hs_object_id: 'hs-c3', firstname: 'A', lastname: 'B', associatedcompanyid: 'hs-comp-1' },
      };
      const cmd = mapHubSpotContact(hs, OWNER_ID, (id) => id === 'hs-comp-1' ? 'crm-comp-1' : null);

      expect(cmd.companyId).toBe('crm-comp-1');
    });
  });

  describe('mapHubSpotCompany', () => {
    it('maps company fields', () => {
      const hs: HubSpotCompany = {
        id: 'hs-comp-1',
        properties: {
          hs_object_id: 'hs-comp-1',
          name: 'FarmCo',
          domain: 'farmco.pl',
          city: 'Radom',
          zip: '26-600',
          address: 'Polna 12',
          state: 'Mazowieckie',
        },
      };
      const cmd = mapHubSpotCompany(hs, OWNER_ID);

      expect(cmd.name).toBe('FarmCo');
      expect(cmd.website).toBe('farmco.pl');
      expect(cmd.address.city).toBe('Radom');
      expect(cmd.address.postalCode).toBe('26-600');
      expect(cmd.address.street).toBe('Polna 12');
      expect(cmd.tags).toContain('hubspot-import');
    });
  });

  describe('mapHubSpotDeal', () => {
    it('returns null when company or contact lookup fails', () => {
      const hs: HubSpotDeal = {
        id: 'hs-d1',
        properties: { hs_object_id: 'hs-d1', dealname: 'Deal 1', amount: '5000' },
      };
      const cmd = mapHubSpotDeal(hs, OWNER_ID, 'pipe-1', 'stage-1', () => null, () => null);
      expect(cmd).toBeNull();
    });

    it('maps deal fields when lookups succeed', () => {
      const hs: HubSpotDeal = {
        id: 'hs-d2',
        properties: { hs_object_id: 'hs-d2', dealname: 'Big Deal', amount: '15000', closedate: '2026-06-01' },
        associations: {
          companies: { results: [{ id: 'hs-comp-1' }] },
          contacts: { results: [{ id: 'hs-c1' }] },
        },
      };
      const cmd = mapHubSpotDeal(
        hs, OWNER_ID, 'pipe-1', 'stage-1',
        () => 'crm-comp-1',
        () => 'crm-c1',
      );

      expect(cmd).not.toBeNull();
      expect(cmd!.name).toBe('Big Deal');
      expect(cmd!.companyId).toBe('crm-comp-1');
      expect(cmd!.contactId).toBe('crm-c1');
      expect(cmd!.pipelineId).toBe('pipe-1');
      expect(cmd!.stageId).toBe('stage-1');
      expect(cmd!.lineItems).toHaveLength(1);
      expect(cmd!.lineItems![0].totalNet).toBe(15000);
    });
  });

  describe('mapHubSpotProduct', () => {
    it('maps product fields', () => {
      const hs: HubSpotProduct = {
        id: 'hs-p1',
        properties: { hs_object_id: 'hs-p1', name: 'Monitoring', price: '45.50', description: 'Satellite monitoring' },
      };
      const cmd = mapHubSpotProduct(hs);

      expect(cmd.name).toBe('Monitoring');
      expect(cmd.basePrice).toBe(45.5);
      expect(cmd.description).toBe('Satellite monitoring');
      expect(cmd.category).toBe('consulting');
      expect(cmd.pricingModel).toBe('flat');
    });
  });

  describe('mapHubSpotEngagement', () => {
    it('maps a CALL engagement', () => {
      const hs: HubSpotEngagement = {
        id: 'hs-e1',
        properties: {
          hs_object_id: 'hs-e1',
          hs_engagement_type: 'CALL',
          hs_body_preview: 'Called about deal',
          hs_call_duration: '180',
          hs_call_direction: 'OUTBOUND',
        },
        associations: { contacts: { results: [{ id: 'hs-c1' }] } },
      };
      const cmd = mapHubSpotEngagement(hs, OWNER_ID, () => 'crm-c1', () => null);

      expect(cmd.type).toBe('call');
      expect(cmd.callDuration).toBe(180);
      expect(cmd.callDirection).toBe('outbound');
      expect(cmd.contactId).toBe('crm-c1');
      expect(cmd.source).toBe('system');
    });

    it('maps an EMAIL engagement', () => {
      const hs: HubSpotEngagement = {
        id: 'hs-e2',
        properties: {
          hs_object_id: 'hs-e2',
          hs_engagement_type: 'EMAIL',
          hs_email_subject: 'Follow up',
          hs_body_preview: 'Hello...',
        },
      };
      const cmd = mapHubSpotEngagement(hs, OWNER_ID, () => null, () => null);

      expect(cmd.type).toBe('email');
      expect(cmd.subject).toBe('Follow up');
    });

    it('defaults unknown types to note', () => {
      const hs: HubSpotEngagement = {
        id: 'hs-e3',
        properties: { hs_object_id: 'hs-e3', hs_engagement_type: 'UNKNOWN' },
      };
      const cmd = mapHubSpotEngagement(hs, OWNER_ID, () => null, () => null);

      expect(cmd.type).toBe('note');
    });
  });
});

// ---------------------------------------------------------------------------
// Conpeek mappers
// ---------------------------------------------------------------------------

describe('Conpeek mappers', () => {
  describe('mapConpeekCall', () => {
    it('maps a call recording to voice_call activity', () => {
      const rec = {
        id: 'cp-call-1',
        phone: '+48601234567',
        direction: 'inbound' as const,
        duration: 245,
        recordingUrl: 'https://conpeek.com/rec/123',
        timestamp: '2026-01-15T10:30:00Z',
        agentName: 'Ania',
      };
      const cmd = mapConpeekCall(rec, OWNER_ID, () => 'crm-c1');

      expect(cmd.type).toBe('voice_call');
      expect(cmd.callDuration).toBe(245);
      expect(cmd.callDirection).toBe('inbound');
      expect(cmd.contactId).toBe('crm-c1');
      expect(cmd.body).toContain('Ania');
    });
  });

  describe('mapConpeekSms', () => {
    it('maps an SMS record to sms_conversation activity', () => {
      const rec = {
        id: 'cp-sms-1',
        phone: '+48601234567',
        direction: 'outbound' as const,
        message: 'Dzien dobry, zapraszamy...',
        timestamp: '2026-01-15T12:00:00Z',
      };
      const cmd = mapConpeekSms(rec, OWNER_ID, () => null);

      expect(cmd.type).toBe('sms_conversation');
      expect(cmd.body).toBe('Dzien dobry, zapraszamy...');
      expect(cmd.contactId).toBeNull();
    });
  });

  describe('mapConpeekCampaignContact', () => {
    it('maps a campaign contact to lead', () => {
      const contact = {
        id: 'cp-camp-1',
        phone: '+48601234567',
        firstName: 'Tomek',
        lastName: 'Nowak',
        campaignName: 'spring-2026',
        tags: ['wheat'],
      };
      const cmd = mapConpeekCampaignContact(contact, OWNER_ID);

      expect(cmd.phoneNumber).toBe('+48601234567');
      expect(cmd.firstName).toBe('Tomek');
      expect(cmd.source).toBe('campaign');
      expect(cmd.tags).toContain('conpeek-import');
      expect(cmd.tags).toContain('spring-2026');
      expect(cmd.tags).toContain('wheat');
    });
  });

  describe('CSV parsers', () => {
    it('parseCallsCsv parses a valid CSV', () => {
      const csv = `id,phone,direction,duration,recording_url,timestamp
c1,+48601234567,inbound,120,https://rec.com/1,2026-01-01T10:00:00Z
c2,+48601234568,outbound,60,https://rec.com/2,2026-01-01T11:00:00Z`;
      const result = parseCallsCsv(csv);

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('c1');
      expect(result[0].direction).toBe('inbound');
      expect(result[0].duration).toBe(120);
      expect(result[1].direction).toBe('outbound');
    });

    it('parseSmsCsv parses SMS rows', () => {
      const csv = `id,phone,direction,message,timestamp
s1,+48601234567,inbound,Dzien dobry,2026-01-01T10:00:00Z`;
      const result = parseSmsCsv(csv);

      expect(result).toHaveLength(1);
      expect(result[0].message).toBe('Dzien dobry');
    });

    it('parseCampaignCsv parses campaign contacts', () => {
      const csv = `id,phone,first_name,last_name,campaign,tags
p1,+48601234567,Jan,Kowalski,spring-2026,vip;wheat`;
      const result = parseCampaignCsv(csv);

      expect(result).toHaveLength(1);
      expect(result[0].firstName).toBe('Jan');
      expect(result[0].campaignName).toBe('spring-2026');
      expect(result[0].tags).toEqual(['vip', 'wheat']);
    });
  });
});

// ---------------------------------------------------------------------------
// SMSAPI mapper
// ---------------------------------------------------------------------------

describe('SMSAPI mapper', () => {
  describe('mapSmsApiMessage', () => {
    it('maps a sent SMS', () => {
      const msg = {
        id: 'sa-1',
        content: 'Zapraszamy do wspolpracy',
        phoneNumber: '+48601234567',
        direction: 'sent' as const,
        date: '2026-01-15T14:00:00Z',
        status: 'delivered',
      };
      const cmd = mapSmsApiMessage(msg, OWNER_ID, () => 'crm-c1');

      expect(cmd.type).toBe('sms_conversation');
      expect(cmd.subject).toContain('outbound');
      expect(cmd.body).toBe('Zapraszamy do wspolpracy');
      expect(cmd.contactId).toBe('crm-c1');
    });

    it('maps a received SMS', () => {
      const msg = {
        id: 'sa-2',
        content: 'Dziekuje za oferte',
        phoneNumber: '+48601234567',
        direction: 'received' as const,
        date: '2026-01-16T09:00:00Z',
        status: 'delivered',
      };
      const cmd = mapSmsApiMessage(msg, OWNER_ID, () => null);

      expect(cmd.subject).toContain('inbound');
      expect(cmd.contactId).toBeNull();
    });
  });
});
