import { z } from 'zod';
import type { ListProductsRequestDto } from '../dtos/ProductQueryDto';
import { parseWithZod } from '../../validators/zodHelper';

const ListProductsSchema = z.object({
  // Empty for now - no filters
});

export function validateListProductsInput(data: any): ListProductsRequestDto {
  return parseWithZod(ListProductsSchema, data);
}
