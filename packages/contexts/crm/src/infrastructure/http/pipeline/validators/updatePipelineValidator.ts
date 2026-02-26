import { z } from 'zod';
import type { UpdatePipelineRequestDto } from '../dtos/UpdatePipelineDto';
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

const UpdatePipelineSchema = z.object({
  pipelineId: z.string().trim().min(1),
  // Basic updates
  name: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  // Stage operations
  stages: z.array(PipelineStageSchema).optional(),
  addStage: PipelineStageSchema.optional(),
  removeStageId: z.string().trim().min(1).optional(),
  reorderStageIds: z.array(z.string().trim().min(1)).optional(),
  // Default flag
  setDefault: z.boolean().optional(),
});

export function validateUpdatePipelineInput(data: any): UpdatePipelineRequestDto {
  return parseWithZod(UpdatePipelineSchema, data);
}
