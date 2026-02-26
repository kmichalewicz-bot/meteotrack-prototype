import { z } from 'zod';
import type { GetDashboardRequestDto } from '../dtos/DashboardQueryDto';
import { parseWithZod } from '../../validators/zodHelper';

const GetDashboardSchema = z.object({
  // Empty for now - no filters
});

export function validateGetDashboardInput(data: any): GetDashboardRequestDto {
  return parseWithZod(GetDashboardSchema, data);
}
