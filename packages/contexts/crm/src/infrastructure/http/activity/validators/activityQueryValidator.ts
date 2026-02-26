import { z } from 'zod';
import type { ListActivitiesRequestDto } from '../dtos/ActivityQueryDto';
import { parseWithZod } from '../../validators/zodHelper';

const ListActivitiesSchema = z.object({
  contactId: z.string().trim().min(1).optional(),
  companyId: z.string().trim().min(1).optional(),
  dealId: z.string().trim().min(1).optional(),
});

export function validateListActivitiesInput(data: any): ListActivitiesRequestDto {
  return parseWithZod(ListActivitiesSchema, data);
}
