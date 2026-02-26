import type { UserId } from '@meteotrack/shared-kernel';
import type { CreateDealCommand } from '../../../application/commands/CreateDealHandler';
import type { HubSpotDeal } from './HubSpotClient';

/**
 * Maps a HubSpot Deal to a CRM CreateDealCommand.
 */
export function mapHubSpotDeal(
  hs: HubSpotDeal,
  defaultOwnerId: UserId,
  pipelineId: string,
  defaultStageId: string,
  companyIdLookup: (hsId: string) => string | null,
  contactIdLookup: (hsId: string) => string | null,
): CreateDealCommand | null {
  const p = hs.properties;

  const hsCompanyId = hs.associations?.companies?.results?.[0]?.id;
  const hsContactId = hs.associations?.contacts?.results?.[0]?.id;

  const crmCompanyId = hsCompanyId ? companyIdLookup(hsCompanyId) : null;
  const crmContactId = hsContactId ? contactIdLookup(hsContactId) : null;

  // Deal requires company + contact — skip if we can't link them
  if (!crmCompanyId || !crmContactId) return null;

  const amount = p.amount ? parseFloat(p.amount) : 0;

  return {
    name: p.dealname || 'Unnamed Deal',
    companyId: crmCompanyId,
    contactId: crmContactId,
    pipelineId,
    stageId: defaultStageId,
    season: new Date().getFullYear().toString(),
    expectedCloseDate: p.closedate
      ? { seconds: Math.floor(new Date(p.closedate).getTime() / 1000), nanoseconds: 0 }
      : null,
    lineItems: amount > 0
      ? [{
          id: crypto.randomUUID(),
          productId: '' as any,
          productName: 'HubSpot Deal Value',
          farmName: null,
          farmHectares: null,
          quantity: 1,
          quantityUnit: 'szt',
          unitPrice: amount,
          unitCost: null,
          discountPercent: 0,
          totalNet: amount,
          totalCost: null,
          marginNet: null,
          sortOrder: 0,
        }]
      : [],
    ownerId: defaultOwnerId,
    notes: null,
    tags: ['hubspot-import'],
  };
}
