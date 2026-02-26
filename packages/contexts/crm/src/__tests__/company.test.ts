import { describe, it, expect } from 'vitest';
import { createTimestamp } from '@meteotrack/shared-kernel';
import { Company } from '../domain/entities/Company';
import {
  TEST_COMPANY_ID,
  TEST_OWNER_ID,
  makeCompanyParams,
} from './fixtures';

describe('Company', () => {
  // -------------------------------------------------------------------------
  // create()
  // -------------------------------------------------------------------------

  describe('create()', () => {
    it('sets all defaults and emits crm.company.created event', () => {
      const company = Company.create({
        id: TEST_COMPANY_ID,
        name: 'Rolnictwo Nowak',
        legalEntityType: 'sole_proprietor',
        address: { street: null, city: 'Kielce', postalCode: null, voivodeship: null, powiat: null, gmina: null },
        ownerId: TEST_OWNER_ID,
      });

      expect(company.id).toBe(TEST_COMPANY_ID);
      expect(company.name).toBe('Rolnictwo Nowak');
      expect(company.nip).toBeNull();
      expect(company.legalEntityType).toBe('sole_proprietor');
      expect(company.totalHectares).toBeNull();
      expect(company.mainCrops).toEqual([]);
      expect(company.farmCount).toBe(0);
      expect(company.website).toBeNull();
      expect(company.notes).toBeNull();
      expect(company.tags).toEqual([]);
      expect(company.meteotrackAccountId).toBeNull();
      expect(company.status).toBe('active');
      expect(company.createdAt).toBeDefined();
      expect(company.updatedAt).toBeDefined();

      expect(company.domainEvents).toHaveLength(1);
      expect(company.domainEvents[0]).toMatchObject({
        eventType: 'crm.company.created',
        companyId: TEST_COMPANY_ID,
        name: 'Rolnictwo Nowak',
        ownerId: TEST_OWNER_ID,
      });
    });

    it('creates with all params provided', () => {
      const params = makeCompanyParams();
      const company = Company.create(params);

      expect(company.name).toBe('Gospodarstwo Kowalski Sp. z o.o.');
      expect(company.nip).toBe('1234567890');
      expect(company.legalEntityType).toBe('sp_z_oo');
      expect(company.address).toEqual({
        street: 'Polna 12',
        city: 'Radom',
        postalCode: '26-600',
        voivodeship: 'mazowieckie',
        powiat: 'radomski',
        gmina: 'Radom',
      });
      expect(company.totalHectares).toBe(500);
      expect(company.mainCrops).toEqual(['pszenica', 'rzepak', 'kukurydza']);
      expect(company.farmCount).toBe(3);
      expect(company.website).toBe('https://kowalski-rolnictwo.pl');
      expect(company.notes).toBe('Klient premium');
      expect(company.tags).toEqual(['premium']);
      expect(company.ownerId).toBe(TEST_OWNER_ID);
      expect(company.status).toBe('active');
      expect(company.domainEvents).toHaveLength(1);
    });
  });

  // -------------------------------------------------------------------------
  // updateDetails()
  // -------------------------------------------------------------------------

  describe('updateDetails()', () => {
    it('changes name, nip, address and emits crm.company.updated event', () => {
      const company = Company.create(makeCompanyParams());
      company.clearDomainEvents();

      company.updateDetails({
        name: 'Agro-Nowak Sp. z o.o.',
        nip: '9876543210',
        address: { street: 'Leśna 5', city: 'Lublin', postalCode: '20-001', voivodeship: 'lubelskie', powiat: 'lubelski', gmina: 'Lublin' },
      });

      expect(company.name).toBe('Agro-Nowak Sp. z o.o.');
      expect(company.nip).toBe('9876543210');
      expect(company.address.city).toBe('Lublin');

      expect(company.domainEvents).toHaveLength(1);
      expect(company.domainEvents[0]).toMatchObject({
        eventType: 'crm.company.updated',
        companyId: TEST_COMPANY_ID,
      });
    });

    it('partial update only changes specified fields, leaving others unchanged', () => {
      const company = Company.create(makeCompanyParams());
      company.clearDomainEvents();

      company.updateDetails({ totalHectares: 800 });

      expect(company.totalHectares).toBe(800);
      expect(company.name).toBe('Gospodarstwo Kowalski Sp. z o.o.');
      expect(company.nip).toBe('1234567890');
      expect(company.farmCount).toBe(3);
      expect(company.website).toBe('https://kowalski-rolnictwo.pl');
    });
  });

  // -------------------------------------------------------------------------
  // archive()
  // -------------------------------------------------------------------------

  describe('archive()', () => {
    it('sets status to archived and emits crm.company.archived event', () => {
      const company = Company.create(makeCompanyParams());
      company.clearDomainEvents();

      company.archive();

      expect(company.status).toBe('archived');
      expect(company.domainEvents).toHaveLength(1);
      expect(company.domainEvents[0]).toMatchObject({
        eventType: 'crm.company.archived',
        companyId: TEST_COMPANY_ID,
      });
    });
  });

  // -------------------------------------------------------------------------
  // addTag() / removeTag()
  // -------------------------------------------------------------------------

  describe('addTag()', () => {
    it('adds a tag to the tags array', () => {
      const company = Company.create(makeCompanyParams({ tags: [] }));

      company.addTag('klucz');

      expect(company.tags).toEqual(['klucz']);
    });

    it('is idempotent -- adding the same tag twice does not duplicate it', () => {
      const company = Company.create(makeCompanyParams({ tags: ['premium'] }));

      company.addTag('premium');

      expect(company.tags).toEqual(['premium']);
    });
  });

  describe('removeTag()', () => {
    it('removes a tag from the tags array', () => {
      const company = Company.create(makeCompanyParams({ tags: ['premium', 'vip'] }));

      company.removeTag('premium');

      expect(company.tags).toEqual(['vip']);
    });
  });

  // -------------------------------------------------------------------------
  // reconstitute()
  // -------------------------------------------------------------------------

  describe('reconstitute()', () => {
    it('creates entity without emitting domain events', () => {
      const now = createTimestamp();
      const company = Company.reconstitute(TEST_COMPANY_ID, {
        name: 'Gospodarstwo Kowalski Sp. z o.o.',
        nip: '1234567890',
        legalEntityType: 'sp_z_oo',
        address: { street: 'Polna 12', city: 'Radom', postalCode: '26-600', voivodeship: 'mazowieckie', powiat: 'radomski', gmina: 'Radom' },
        totalHectares: 500,
        mainCrops: ['pszenica'],
        farmCount: 3,
        website: null,
        notes: null,
        tags: ['premium'],
        ownerId: TEST_OWNER_ID,
        meteotrackAccountId: null,
        fieldCount: null,
        totalFieldHectares: null,
        soilHealthScore: null,
        lastNdviDate: null,
        activeAlerts: [],
        status: 'active',
        createdAt: now,
        updatedAt: now,
      });

      expect(company.id).toBe(TEST_COMPANY_ID);
      expect(company.name).toBe('Gospodarstwo Kowalski Sp. z o.o.');
      expect(company.domainEvents).toHaveLength(0);
    });
  });
});
