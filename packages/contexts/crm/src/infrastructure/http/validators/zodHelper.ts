/**
 * Zod validation helper
 *
 * This helper provides a centralized way to parse data with Zod schemas
 * and convert ZodErrors to HttpsErrors for consistent error responses.
 */

import { z } from 'zod';
import { HttpsError } from 'firebase-functions/v2/https';

/**
 * Parses data with a Zod schema and converts errors to HttpsError
 *
 * @param schema - Zod schema to validate against
 * @param data - Raw data to validate
 * @returns Validated and typed data
 * @throws HttpsError if validation fails
 *
 * @example
 * const schema = z.object({ name: z.string().min(1) });
 * const validated = parseWithZod(schema, rawData);
 */
export function parseWithZod<T>(schema: z.ZodType<T>, data: any): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const errors = result.error.issues
      .map((e: any) => `${e.path.join('.')}: ${e.message}`)
      .join('; ');
    throw new HttpsError('invalid-argument', `Validation failed: ${errors}`);
  }
  return result.data;
}
