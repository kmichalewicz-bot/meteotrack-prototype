import type { UserId } from '@meteotrack/shared-kernel';
import type { CreateContactCommand } from '../../../application/commands/CreateContactHandler';
import type { HubSpotContact } from './HubSpotClient';

/**
 * Maps a HubSpot Contact to a CRM CreateContactCommand.
 */
export function mapHubSpotContact(
  hs: HubSpotContact,
  defaultOwnerId: UserId,
  companyIdLookup: (hsCompanyId: string) => string | null,
): CreateContactCommand {
  const p = hs.properties;
  const hsCompanyId = p.associatedcompanyid;
  const crmCompanyId = hsCompanyId ? companyIdLookup(hsCompanyId) : null;

  return {
    firstName: p.firstname || 'Unknown',
    lastName: p.lastname || 'Unknown',
    email: p.email || null,
    phone: p.phone || null,
    position: p.jobtitle || null,
    contactRole: 'other',
    preferredContactMethod: p.email ? 'email' : 'phone',
    companyId: crmCompanyId,
    notes: null,
    tags: ['hubspot-import'],
    ownerId: defaultOwnerId,
  };
}
