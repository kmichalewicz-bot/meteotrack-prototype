import type { UserId } from '@meteotrack/shared-kernel';
import type { CreateActivityCommand } from '../../../application/commands/CreateActivityHandler';
import type { SmsApiMessage } from './SmsApiClient';

/**
 * Maps an SMSAPI message to a CRM Activity (sms_conversation).
 */
export function mapSmsApiMessage(
  msg: SmsApiMessage,
  defaultOwnerId: UserId,
  contactIdByPhone: (phone: string) => string | null,
): CreateActivityCommand {
  const dir = msg.direction === 'received' ? 'inbound' : 'outbound';

  return {
    type: 'sms_conversation',
    subject: `SMS ${dir} (SMSAPI)`,
    body: msg.content,
    contactId: contactIdByPhone(msg.phoneNumber),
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
