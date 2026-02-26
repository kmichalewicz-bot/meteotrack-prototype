import { z } from 'zod';
import type { CreateActivityRequestDto } from '../dtos/CreateActivityDto';
import { parseWithZod } from '../../validators/zodHelper';

const CreateActivitySchema = z.object({
  type: z.enum(['call', 'email', 'meeting', 'visit', 'note', 'task', 'system']),
  subject: z.string().trim().min(1).max(500),
  body: z.string().trim().max(5000),
  contactId: z.string().trim().min(1).nullable().optional(),
  companyId: z.string().trim().min(1).nullable().optional(),
  dealId: z.string().trim().min(1).nullable().optional(),
  quoteId: z.string().trim().min(1).nullable().optional(),
  callDuration: z.number().int().positive().nullable().optional(),
  callDirection: z.enum(['inbound', 'outbound']).nullable().optional(),
  assignedTo: z.string().trim().min(1).nullable().optional(),
  dueDate: z.any().nullable().optional(), // Timestamp from client
  source: z.enum(['manual', 'system', 'automation']).optional(),
});

export function validateCreateActivityInput(data: any): CreateActivityRequestDto {
  return parseWithZod(CreateActivitySchema, data);
}
