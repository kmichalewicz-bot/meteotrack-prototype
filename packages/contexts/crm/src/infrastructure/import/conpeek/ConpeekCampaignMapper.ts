import type { UserId } from '@meteotrack/shared-kernel';
import type { CreateLeadCommand } from '../../../application/commands/CreateLeadHandler';
import type { ConpeekCampaignContact } from './ConpeekClient';

/**
 * Maps a Conpeek campaign contact to a CRM Lead.
 */
export function mapConpeekCampaignContact(
  contact: ConpeekCampaignContact,
  defaultOwnerId: UserId,
): CreateLeadCommand {
  return {
    phoneNumber: contact.phone,
    firstName: contact.firstName || null,
    lastName: contact.lastName || null,
    regionId: null,
    estimatedHectares: null,
    estimatedCropTypes: [],
    source: 'campaign',
    assignedTo: null,
    campaignId: null,
    notes: `Campaign: ${contact.campaignName}`,
    tags: [
      'conpeek-import',
      contact.campaignName,
      ...(contact.tags ?? []),
    ],
    ownerId: defaultOwnerId,
  };
}
