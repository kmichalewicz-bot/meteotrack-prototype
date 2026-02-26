import type { UserId } from '@meteotrack/shared-kernel';
import type { CreateActivityCommand } from '../../../application/commands/CreateActivityHandler';
import type { ActivityType } from '../../../domain/entities/Activity';
import type { HubSpotEngagement } from './HubSpotClient';

function engagementTypeToActivityType(hsType?: string): ActivityType {
  switch (hsType?.toUpperCase()) {
    case 'CALL': return 'call';
    case 'EMAIL': return 'email';
    case 'MEETING': return 'meeting';
    case 'NOTE': return 'note';
    case 'TASK': return 'task';
    default: return 'note';
  }
}

/**
 * Maps a HubSpot Engagement to a CRM CreateActivityCommand.
 */
export function mapHubSpotEngagement(
  hs: HubSpotEngagement,
  defaultOwnerId: UserId,
  contactIdLookup: (hsId: string) => string | null,
  dealIdLookup: (hsId: string) => string | null,
): CreateActivityCommand {
  const p = hs.properties;
  const type = engagementTypeToActivityType(p.hs_engagement_type);

  const hsContactId = hs.associations?.contacts?.results?.[0]?.id;
  const hsDealId = hs.associations?.deals?.results?.[0]?.id;

  const callDuration = p.hs_call_duration ? parseInt(p.hs_call_duration, 10) : null;
  const callDirection =
    type === 'call' && p.hs_call_direction
      ? (p.hs_call_direction.toLowerCase() === 'inbound' ? 'inbound' as const : 'outbound' as const)
      : null;

  return {
    type,
    subject: p.hs_email_subject || `${type} (HubSpot import)`,
    body: p.hs_body_preview || '',
    contactId: hsContactId ? contactIdLookup(hsContactId) : null,
    companyId: null,
    dealId: hsDealId ? dealIdLookup(hsDealId) : null,
    quoteId: null,
    callDuration: isNaN(callDuration as number) ? null : callDuration,
    callDirection,
    createdBy: defaultOwnerId,
    assignedTo: null,
    dueDate: null,
    source: 'system',
  };
}
