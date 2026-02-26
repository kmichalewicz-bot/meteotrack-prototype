import type { AccountId } from '@meteotrack/shared-kernel';
import type { FieldRepository } from '../domain/ports/driven/FieldRepository';
import { FreemiumLimitError } from '../domain/errors';

/**
 * Freemium tier limits.
 *
 * Free users can manage up to MAX_FIELDS fields with a combined
 * area of at most MAX_HA hectares. These limits are enforced
 * before creating or importing new fields.
 */
const FREEMIUM_MAX_FIELDS = 10;
const FREEMIUM_MAX_HA = 100;

export interface FreemiumLimits {
  maxFields: number;
  maxHa: number;
}

export const DEFAULT_FREEMIUM_LIMITS: FreemiumLimits = {
  maxFields: FREEMIUM_MAX_FIELDS,
  maxHa: FREEMIUM_MAX_HA,
};

export class FreemiumGuard {
  constructor(
    private readonly fieldRepo: FieldRepository,
    private readonly limits: FreemiumLimits = DEFAULT_FREEMIUM_LIMITS,
  ) {}

  /**
   * Check if the account can add `count` new fields totalling `additionalHa`.
   * Throws FreemiumLimitError if limits would be exceeded.
   */
  async assertCanAddFields(
    accountId: AccountId,
    count: number = 1,
    additionalHa: number = 0,
  ): Promise<void> {
    const [currentCount, currentHa] = await Promise.all([
      this.fieldRepo.countByAccountId(accountId),
      this.fieldRepo.totalAreaByAccountId(accountId),
    ]);

    if (currentCount + count > this.limits.maxFields) {
      throw new FreemiumLimitError({
        currentFieldCount: currentCount,
        currentTotalHa: currentHa,
        maxFields: this.limits.maxFields,
        maxHa: this.limits.maxHa,
      });
    }

    if (additionalHa > 0 && currentHa + additionalHa > this.limits.maxHa) {
      throw new FreemiumLimitError({
        currentFieldCount: currentCount,
        currentTotalHa: currentHa,
        maxFields: this.limits.maxFields,
        maxHa: this.limits.maxHa,
      });
    }
  }

  /**
   * Return current usage vs limits (for UI display).
   */
  async getUsage(accountId: AccountId): Promise<{
    fieldCount: number;
    totalHa: number;
    maxFields: number;
    maxHa: number;
    fieldsRemaining: number;
    haRemaining: number;
  }> {
    const [fieldCount, totalHa] = await Promise.all([
      this.fieldRepo.countByAccountId(accountId),
      this.fieldRepo.totalAreaByAccountId(accountId),
    ]);

    return {
      fieldCount,
      totalHa,
      maxFields: this.limits.maxFields,
      maxHa: this.limits.maxHa,
      fieldsRemaining: Math.max(0, this.limits.maxFields - fieldCount),
      haRemaining: Math.max(0, this.limits.maxHa - totalHa),
    };
  }
}
