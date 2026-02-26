import type { UserId } from '@meteotrack/shared-kernel';
import type { CreateActivityCommand } from '../../../application/commands/CreateActivityHandler';
import type { ConpeekCallRecord } from './ConpeekClient';

/**
 * Maps a Conpeek call recording to a CRM Activity (voice_call).
 */
export function mapConpeekCall(
  rec: ConpeekCallRecord,
  defaultOwnerId: UserId,
  contactIdByPhone: (phone: string) => string | null,
): CreateActivityCommand {
  return {
    type: 'voice_call',
    subject: `Conpeek ${rec.direction} call`,
    body: rec.agentName ? `Agent: ${rec.agentName}` : '',
    contactId: contactIdByPhone(rec.phone),
    companyId: null,
    dealId: null,
    quoteId: null,
    callDuration: rec.duration,
    callDirection: rec.direction,
    createdBy: defaultOwnerId,
    assignedTo: null,
    dueDate: null,
    source: 'system',
  };
}
