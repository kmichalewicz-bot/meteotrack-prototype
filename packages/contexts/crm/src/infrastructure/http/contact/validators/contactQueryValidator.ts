import { z } from 'zod';
import type { ListContactsRequestDto, GetContactRequestDto, DeleteContactRequestDto } from '../dtos/ContactQueryDto';
import { parseWithZod } from '../../validators/zodHelper';

const ListContactsSchema = z.object({
  query: z.string().optional(),
  status: z.enum(['active', 'archived']).optional(),
  ownerId: z.string().optional(),
  companyId: z.string().optional(),
  tags: z.array(z.string()).optional(),
  limit: z.number().int().positive().max(100).optional().default(25),
  offset: z.number().int().nonnegative().optional().default(0),
});

const GetContactSchema = z.object({
  contactId: z.string().trim().min(1, 'contactId is required'),
});

const DeleteContactSchema = z.object({
  contactId: z.string().trim().min(1, 'contactId is required'),
});

export function validateListContactsInput(data: any): ListContactsRequestDto {
  return parseWithZod(ListContactsSchema, data);
}

export function validateGetContactInput(data: any): GetContactRequestDto {
  return parseWithZod(GetContactSchema, data);
}

export function validateDeleteContactInput(data: any): DeleteContactRequestDto {
  return parseWithZod(DeleteContactSchema, data);
}
