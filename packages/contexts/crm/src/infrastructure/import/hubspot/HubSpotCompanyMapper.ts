import type { UserId } from '@meteotrack/shared-kernel';
import type { CreateCompanyCommand } from '../../../application/commands/CreateCompanyHandler';
import type { HubSpotCompany } from './HubSpotClient';

/**
 * Maps a HubSpot Company to a CRM CreateCompanyCommand.
 */
export function mapHubSpotCompany(
  hs: HubSpotCompany,
  defaultOwnerId: UserId,
): CreateCompanyCommand {
  const p = hs.properties;

  return {
    name: p.name || 'Unnamed Company',
    nip: null,
    legalEntityType: 'other',
    address: {
      street: p.address || null,
      city: p.city || 'Unknown',
      postalCode: p.zip || null,
      voivodeship: p.state || null,
      powiat: null,
      gmina: null,
    },
    totalHectares: null,
    mainCrops: [],
    farmCount: undefined,
    website: p.domain || null,
    notes: null,
    tags: ['hubspot-import'],
    ownerId: defaultOwnerId,
  };
}
