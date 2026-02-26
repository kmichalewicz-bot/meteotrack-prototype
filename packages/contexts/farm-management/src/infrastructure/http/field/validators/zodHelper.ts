/**
 * Zod validation helper to eliminate duplication
 *
 * This helper provides a centralized way to parse data with Zod schemas
 * and convert ZodErrors to domain-specific InputValidationErrors.
 */

import { z } from 'zod';
import { InputValidationError } from '../../../../domain/errors';

/**
 * Parses data with a Zod schema and converts errors to InputValidationError
 *
 * @param schema - Zod schema to validate against
 * @param data - Raw data to validate
 * @returns Validated and typed data
 * @throws InputValidationError if validation fails
 *
 * @example
 * const schema = z.object({ name: z.string().min(1) });
 * const validated = parseWithZod(schema, rawData);
 */
export function parseWithZod<T extends z.ZodTypeAny>(
  schema: T,
  data: unknown,
): z.infer<T> {
  try {
    return schema.parse(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const violations = error.issues.map((issue) => ({
        field: issue.path.join('.') || 'unknown',
        reason: issue.message,
      }));
      throw InputValidationError.forFields(violations);
    }
    throw error;
  }
}
