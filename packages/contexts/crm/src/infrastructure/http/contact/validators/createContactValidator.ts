import { z } from 'zod';
import type { CreateContactRequestDto } from '../dtos/CreateContactDto';
import { parseWithZod } from '../../validators/zodHelper';

const CreateContactSchema = z.object({
  firstName: z.string().trim().min(1, 'firstName is required').max(100, 'firstName too long'),
  lastName: z.string().trim().min(1, 'lastName is required').max(100, 'lastName too long'),
  email: z.string().email('Invalid email').optional().nullable(),
  phone: z.string().trim().max(50, 'phone too long').optional().nullable(),
  position: z.string().trim().max(100, 'position too long').optional().nullable(),
  contactRole: z.enum(['decision_maker', 'technical', 'billing', 'other']),
  preferredContactMethod: z.enum(['phone', 'email', 'sms', 'whatsapp']),
  companyId: z.string().trim().optional().nullable(),
  notes: z.string().max(2000, 'notes too long').optional().nullable(),
  tags: z.array(z.string()).optional(),
});

export function validateCreateContactInput(data: any): CreateContactRequestDto {
  return parseWithZod(CreateContactSchema, data);
}
