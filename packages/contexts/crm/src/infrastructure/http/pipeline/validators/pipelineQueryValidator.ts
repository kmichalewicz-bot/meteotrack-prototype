import { z } from 'zod';
import type {
  GetPipelineRequestDto,
  ListPipelinesRequestDto,
} from '../dtos/PipelineQueryDto';
import { parseWithZod } from '../../validators/zodHelper';

const GetPipelineSchema = z.object({
  pipelineId: z.string().trim().min(1),
});

const ListPipelinesSchema = z.object({
  // Empty for now - no filters
});

export function validateGetPipelineInput(data: any): GetPipelineRequestDto {
  return parseWithZod(GetPipelineSchema, data);
}

export function validateListPipelinesInput(data: any): ListPipelinesRequestDto {
  return parseWithZod(ListPipelinesSchema, data);
}
