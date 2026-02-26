import { z } from 'zod';
import type { UpdateContactRequestDto } from '../dtos/UpdateContactDto';
import { parseWithZod } from '../../validators/zodHelper';

const UpdateContactSchema = z.object({
  contactId: z.string().trim().min(1, 'contactId is required'),
  firstName: z.string().trim().min(1).max(100).optional(),
  lastName: z.string().trim().min(1).max(100).optional(),
  email: z.string().email('Invalid email').optional().nullable(),
  phone: z.string().trim().max(50).optional().nullable(),
  position: z.string().trim().max(100).optional().nullable(),
  contactRole: z.enum(['decision_maker', 'technical', 'billing', 'other']).optional(),
  preferredContactMethod: z.enum(['phone', 'email', 'sms', 'whatsapp']).optional(),
  notes: z.string().max(2000).optional().nullable(),
});

export function validateUpdateContactInput(data: any): UpdateContactRequestDto {
  return parseWithZod(UpdateContactSchema, data);
}
