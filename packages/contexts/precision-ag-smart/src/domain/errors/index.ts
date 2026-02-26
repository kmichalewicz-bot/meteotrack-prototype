/**
 * Domain errors for the Smart Fertilization Plan module.
 */

export class SmartDomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SmartDomainError';
  }
}

export class UnsupportedCropError extends SmartDomainError {
  constructor(cropId: string) {
    super(`Nieobslugiwana uprawa: ${cropId}`);
    this.name = 'UnsupportedCropError';
  }
}

export class InvalidSampleError extends SmartDomainError {
  constructor(sampleId: string, reason: string) {
    super(`Nieprawidlowa probka ${sampleId}: ${reason}`);
    this.name = 'InvalidSampleError';
  }
}

export class NoSamplesError extends SmartDomainError {
  constructor() {
    super('Plan wymaga co najmniej jednej probki glebowej.');
    this.name = 'NoSamplesError';
  }
}
