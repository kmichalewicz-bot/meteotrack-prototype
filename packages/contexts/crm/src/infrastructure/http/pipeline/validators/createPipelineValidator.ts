import { z } from 'zod';
import type { CreatePipelineRequestDto } from '../dtos/CreatePipelineDto';
import { parseWithZod } from '../../validators/zodHelper';

const PipelineStageSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1).max(100),
  probability: z.number().min(0).max(100),
  rottingDays: z.number().int().positive().nullable(),
  color: z.string().trim().min(1).max(50),
  sortOrder: z.number().int().min(0),
  type: z.enum(['open', 'won', 'lost', 'hold']),
});

const CreatePipelineSchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().max(1000).nullable().optional(),
  isDefault: z.boolean().optional(),
  stages: z.array(PipelineStageSchema).optional(),
});

export function validateCreatePipelineInput(data: any): CreatePipelineRequestDto {
  return parseWithZod(CreatePipelineSchema, data);
}
