import type { UserId } from '@meteotrack/shared-kernel';
import type { CreateActivityCommand } from '../../../application/commands/CreateActivityHandler';
import type { ConpeekSmsRecord } from './ConpeekClient';

/**
 * Maps a Conpeek SMS conversation record to a CRM Activity (sms_conversation).
 */
export function mapConpeekSms(
  rec: ConpeekSmsRecord,
  defaultOwnerId: UserId,
  contactIdByPhone: (phone: string) => string | null,
): CreateActivityCommand {
  return {
    type: 'sms_conversation',
    subject: `Conpeek SMS (${rec.direction})`,
    body: rec.message,
    contactId: contactIdByPhone(rec.phone),
    companyId: null,
    dealId: null,
    quoteId: null,
    callDuration: null,
    callDirection: null,
    createdBy: defaultOwnerId,
    assignedTo: null,
    dueDate: null,
    source: 'system',
  };
}
