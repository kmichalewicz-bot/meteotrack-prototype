import {
  createContactId,
  createCompanyId,
  createDealId,
  createCrmProductId,
  createQuoteId,
  createActivityId,
  createPipelineId,
  createLeadId,
  createUserId,
  createTimestamp,
} from '@meteotrack/shared-kernel';
import type {
  ContactId,
  CompanyId,
  DealId,
  CrmProductId,
  QuoteId,
  ActivityId,
  PipelineId,
  PipelineStageId,
  LeadId,
  UserId,
  Timestamp,
} from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Fixed IDs
// ---------------------------------------------------------------------------

export const TEST_CONTACT_ID = createContactId('contact-001');
export const TEST_COMPANY_ID = createCompanyId('company-001');
export const TEST_DEAL_ID = createDealId('deal-001');
export const TEST_PRODUCT_ID = createCrmProductId('product-001');
export const TEST_QUOTE_ID = createQuoteId('quote-001');
export const TEST_ACTIVITY_ID = createActivityId('activity-001');
export const TEST_PIPELINE_ID = createPipelineId('pipeline-001');
export const TEST_LEAD_ID = createLeadId('lead-001');
export const TEST_OWNER_ID = createUserId('user-owner-001');
export const TEST_USER_ID = createUserId('user-001');

export const TEST_STAGE_ID = 'stage-lead' as PipelineStageId;
export const TEST_STAGE_ID_2 = 'stage-contact' as PipelineStageId;
export const TEST_STAGE_ID_WON = 'stage-won' as PipelineStageId;
export const TEST_STAGE_ID_LOST = 'stage-lost' as PipelineStageId;

// ---------------------------------------------------------------------------
// Timestamp helpers
// ---------------------------------------------------------------------------

export const NOW = createTimestamp();

export function futureTimestamp(daysFromNow: number): Timestamp {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return createTimestamp(d);
}

// ---------------------------------------------------------------------------
// Factory helpers
// ---------------------------------------------------------------------------

export function makeContactParams(overrides?: Record<string, unknown>) {
  return {
    id: TEST_CONTACT_ID,
    firstName: 'Jan',
    lastName: 'Kowalski',
    email: 'jan@kowalski.pl',
    phone: '+48600100200',
    position: 'Wlasciciel',
    contactRole: 'decision_maker' as const,
    preferredContactMethod: 'phone' as const,
    companyId: TEST_COMPANY_ID,
    notes: 'Duzy rolnik, 500ha',
    tags: ['vip', 'rzepak'],
    ownerId: TEST_OWNER_ID,
    ...overrides,
  };
}

export function makeCompanyParams(overrides?: Record<string, unknown>) {
  return {
    id: TEST_COMPANY_ID,
    name: 'Gospodarstwo Kowalski Sp. z o.o.',
    nip: '1234567890',
    legalEntityType: 'sp_z_oo' as const,
    address: {
      street: 'Polna 12',
      city: 'Radom',
      postalCode: '26-600',
      voivodeship: 'mazowieckie',
      powiat: 'radomski',
      gmina: 'Radom',
    },
    totalHectares: 500,
    mainCrops: ['pszenica', 'rzepak', 'kukurydza'],
    farmCount: 3,
    website: 'https://kowalski-rolnictwo.pl',
    notes: 'Klient premium',
    tags: ['premium'],
    ownerId: TEST_OWNER_ID,
    ...overrides,
  };
}

export function makePipelineStage(
  id: string,
  name: string,
  probability: number,
  type: 'open' | 'won' | 'lost' | 'hold' = 'open',
  sortOrder = 0,
) {
  return {
    id,
    name,
    probability,
    rottingDays: type === 'open' ? 14 : null,
    color: '#94A3B8',
    sortOrder,
    type,
  };
}

export function makeDealLineItem(overrides?: Record<string, unknown>) {
  return {
    id: 'li-001',
    productId: TEST_PRODUCT_ID,
    productName: 'Monitoring Satelitarny Basic',
    farmName: 'Pole Polne',
    farmHectares: 200,
    quantity: 200,
    quantityUnit: 'ha',
    unitPrice: 45,
    unitCost: 20,
    discountPercent: 0,
    totalNet: 9000,
    totalCost: 4000,
    marginNet: 5000,
    sortOrder: 0,
    ...overrides,
  };
}

export function makeQuoteLineItem(overrides?: Record<string, unknown>) {
  return {
    id: 'qli-001',
    productId: TEST_PRODUCT_ID,
    productName: 'Monitoring Satelitarny Basic',
    description: 'Monitoring NDVI + analiza wegetacji',
    farmName: 'Pole Polne',
    quantity: 200,
    quantityUnit: 'ha',
    unitPriceNet: 45,
    unitCost: 20,
    discountPercent: 0,
    discountAmount: 0,
    totalNet: 9000,
    totalCost: 4000,
    marginNet: 5000,
    vatRate: 0.23,
    vatAmount: 2070,
    totalGross: 11070,
    sortOrder: 0,
    ...overrides,
  };
}

export function makeCostComponent(overrides?: Record<string, unknown>) {
  return {
    type: 'lab' as const,
    name: 'Analiza pH+NPK - Lab X',
    costPerUnit: 25,
    unit: 'probka',
    externalPartnerId: null,
    notes: null,
    ...overrides,
  };
}

export function makeLeadParams(overrides?: Record<string, unknown>) {
  return {
    id: TEST_LEAD_ID,
    phoneNumber: '+48601234567',
    firstName: 'Tomasz',
    lastName: 'Zielinski',
    regionId: 'mazowieckie/radomski',
    estimatedHectares: 300,
    estimatedCropTypes: ['pszenica', 'rzepak'],
    source: 'manual' as const,
    assignedTo: TEST_OWNER_ID,
    notes: 'Potencjalny klient z regionu radomskiego',
    tags: ['cold-call'],
    ...overrides,
  };
}
