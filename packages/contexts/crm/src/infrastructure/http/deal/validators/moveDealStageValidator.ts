import { z } from 'zod';
import type { MoveDealStageRequestDto } from '../dtos/MoveDealStageDto';
import { parseWithZod } from '../../validators/zodHelper';

const MoveDealStageSchema = z.object({
  dealId: z.string().trim().min(1),
  newStageId: z.string().trim().min(1),
});

export function validateMoveDealStageInput(data: any): MoveDealStageRequestDto {
  return parseWithZod(MoveDealStageSchema, data);
}
