/**
 * Runtime validator for createField operation using Zod
 */

import { z } from 'zod';
import type { CreateFieldRequestDto } from '../dtos/CreateFieldDto';
import { parseWithZod } from './zodHelper';

const CreateFieldSchema = z.object({
  farmId: z.string().trim().min(1, 'farmId is required and cannot be empty'),

  name: z
    .string()
    .trim()
    .min(1, 'name is required and cannot be empty')
    .max(200, 'name must not exceed 200 characters'),

  displayColor: z
    .string()
    .regex(
      /^#[0-9A-Fa-f]{6}$/,
      'displayColor must be a valid hex color (e.g., #FF0000)',
    )
    .optional(),

  boundary: z.any().optional(),
  boundarySource: z.any().optional(),

  areaHectares: z
    .number()
    .positive('areaHectares must be positive')
    .max(100000, 'areaHectares must not exceed 100,000 ha')
    .optional(),

  centroid: z.any().optional(),
  soilCategory: z.any().optional(),
});

export function validateCreateFieldInput(data: any): CreateFieldRequestDto {
  return parseWithZod(CreateFieldSchema, data);
}
