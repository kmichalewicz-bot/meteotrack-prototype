/**
 * Runtime validators for field update operations using Zod
 */

import { z } from 'zod';
import type {
  UpdateFieldBoundaryRequestDto,
  UpdateFieldDetailsRequestDto,
} from '../dtos/UpdateFieldDto';
import { parseWithZod } from './zodHelper';

const UpdateFieldBoundarySchema = z.object({
  fieldId: z.string().trim().min(1, 'fieldId is required and cannot be empty'),
  boundary: z.any().refine((val) => val !== undefined, {
    message: 'boundary is required',
  }),
  source: z.any().refine((val) => val !== undefined, {
    message: 'boundary source is required',
  }),
  areaHectares: z
    .number()
    .positive('areaHectares must be a positive number'),
  centroid: z.any().refine((val) => val !== undefined, {
    message: 'centroid is required',
  }),
  reason: z.string().trim().optional(),
});

const UpdateFieldDetailsSchema = z.object({
  fieldId: z.string().trim().min(1, 'fieldId is required and cannot be empty'),
  name: z
    .string()
    .trim()
    .min(1, 'name cannot be empty')
    .max(200, 'name must not exceed 200 characters')
    .nullish(),
  displayColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, 'displayColor must be a valid hex color')
    .nullish(),
  soilCategory: z.any().optional(),
});

export function validateUpdateFieldBoundaryInput(
  data: any,
): UpdateFieldBoundaryRequestDto {
  return parseWithZod(UpdateFieldBoundarySchema, data);
}

export function validateUpdateFieldDetailsInput(
  data: any,
): UpdateFieldDetailsRequestDto {
  return parseWithZod(UpdateFieldDetailsSchema, data);
}
