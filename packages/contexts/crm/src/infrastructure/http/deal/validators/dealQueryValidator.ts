import { z } from 'zod';
import type {
  ListDealsRequestDto,
  GetDealRequestDto,
  ListDealsByStageRequestDto,
} from '../dtos/DealQueryDto';
import { parseWithZod } from '../../validators/zodHelper';

const ListDealsSchema = z.object({
  ownerId: z.string().trim().optional(),
  companyId: z.string().trim().optional(),
  status: z.enum(['open', 'won', 'lost', 'seasonal_hold']).optional(),
});

const GetDealSchema = z.object({
  dealId: z.string().trim().min(1),
});

const ListDealsByStageSchema = z.object({
  pipelineId: z.string().trim().min(1),
});

export function validateListDealsInput(data: any): ListDealsRequestDto {
  return parseWithZod(ListDealsSchema, data);
}

export function validateGetDealInput(data: any): GetDealRequestDto {
  return parseWithZod(GetDealSchema, data);
}

export function validateListDealsByStageInput(data: any): ListDealsByStageRequestDto {
  return parseWithZod(ListDealsByStageSchema, data);
}
