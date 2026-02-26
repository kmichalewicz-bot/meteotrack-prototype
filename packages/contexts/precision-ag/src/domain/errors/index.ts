import { DomainError } from '@meteotrack/shared-kernel';

export class InvalidSoilSampleError extends DomainError {
  constructor(message: string) {
    super(message, 'INVALID_SOIL_SAMPLE');
    this.name = 'InvalidSoilSampleError';
  }
}

export class UnsupportedCropError extends DomainError {
  constructor(cropId: string) {
    super(`Crop '${cropId}' is not supported`, 'UNSUPPORTED_CROP');
    this.name = 'UnsupportedCropError';
  }
}

export class UnsupportedLabMethodError extends DomainError {
  constructor(method: string) {
    super(`Lab method '${method}' is not supported`, 'UNSUPPORTED_LAB_METHOD');
    this.name = 'UnsupportedLabMethodError';
  }
}

export class PlanNotFoundError extends DomainError {
  constructor(planId: string) {
    super(`Fertilization plan '${planId}' not found`, 'PLAN_NOT_FOUND');
    this.name = 'PlanNotFoundError';
  }
}

export class PlanNotDraftError extends DomainError {
  constructor(planId: string) {
    super(`Plan '${planId}' is not in draft/calculated state`, 'PLAN_NOT_DRAFT');
    this.name = 'PlanNotDraftError';
  }
}
