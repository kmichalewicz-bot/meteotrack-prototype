import { DomainError, EntityNotFoundError } from '@meteotrack/shared-kernel';

// ---- Field Errors ----

export class FieldNotFoundError extends EntityNotFoundError {
  constructor(id: string) {
    super('Field', id);
    this.name = 'FieldNotFoundError';
  }
}

export class InvalidBoundaryError extends DomainError {
  constructor(reason: string) {
    super(`Invalid field boundary: ${reason}`, 'INVALID_BOUNDARY');
    this.name = 'InvalidBoundaryError';
  }
}

export class FreemiumLimitError extends DomainError {
  readonly currentFieldCount: number;
  readonly currentTotalHa: number;
  readonly maxFields: number;
  readonly maxHa: number;

  constructor(opts: {
    currentFieldCount: number;
    currentTotalHa: number;
    maxFields: number;
    maxHa: number;
  }) {
    const msg =
      opts.currentFieldCount >= opts.maxFields
        ? `Limit darmowego planu: maksymalnie ${opts.maxFields} pol (obecnie: ${opts.currentFieldCount})`
        : `Limit darmowego planu: maksymalnie ${opts.maxHa} ha (obecnie: ${opts.currentTotalHa.toFixed(2)} ha)`;
    super(msg, 'FREEMIUM_LIMIT');
    this.name = 'FreemiumLimitError';
    this.currentFieldCount = opts.currentFieldCount;
    this.currentTotalHa = opts.currentTotalHa;
    this.maxFields = opts.maxFields;
    this.maxHa = opts.maxHa;
  }
}

export class FieldAlreadyExistsError extends DomainError {
  constructor(name: string, farmId: string) {
    super(
      `Field "${name}" already exists in farm ${farmId}`,
      'FIELD_ALREADY_EXISTS',
    );
    this.name = 'FieldAlreadyExistsError';
  }
}

// ---- Farm Errors ----

export class FarmNotFoundError extends EntityNotFoundError {
  constructor(id: string) {
    super('Farm', id);
    this.name = 'FarmNotFoundError';
  }
}

export class InvalidProducerCodeError extends DomainError {
  constructor(code: string) {
    super(
      `Invalid ARiMR producer code: "${code}". Must be 9 digits.`,
      'INVALID_PRODUCER_CODE',
    );
    this.name = 'InvalidProducerCodeError';
  }
}

// ---- Cadastral Parcel Errors ----

export class CadastralParcelNotFoundError extends EntityNotFoundError {
  constructor(id: string) {
    super('CadastralParcel', id);
    this.name = 'CadastralParcelNotFoundError';
  }
}

export class CadastralParcelConflictError extends DomainError {
  constructor(parcelNumber: string, reason: string) {
    super(
      `Cadastral parcel ${parcelNumber} conflict: ${reason}`,
      'CADASTRAL_PARCEL_CONFLICT',
    );
    this.name = 'CadastralParcelConflictError';
  }
}

// ---- Import Errors ----

export class GmlParseError extends DomainError {
  constructor(reason: string) {
    super(`GML parsing failed: ${reason}`, 'GML_PARSE_ERROR');
    this.name = 'GmlParseError';
  }
}

export class FileImportError extends DomainError {
  constructor(filename: string, reason: string) {
    super(`Failed to import "${filename}": ${reason}`, 'FILE_IMPORT_ERROR');
    this.name = 'FileImportError';
  }
}

export class CoordinateConversionError extends DomainError {
  constructor(fromSrs: string, toSrs: string, reason: string) {
    super(
      `Coordinate conversion ${fromSrs} \u2192 ${toSrs} failed: ${reason}`,
      'COORDINATE_CONVERSION_ERROR',
    );
    this.name = 'CoordinateConversionError';
  }
}

// ---- Season Plan Errors ----

export class SeasonPlanNotFoundError extends EntityNotFoundError {
  constructor(id: string) {
    super('SeasonPlan', id);
    this.name = 'SeasonPlanNotFoundError';
  }
}

export class InvalidSeasonPlanTransitionError extends DomainError {
  constructor(from: string, to: string) {
    super(
      `Cannot transition season plan from '${from}' to '${to}'`,
      'INVALID_PLAN_TRANSITION',
    );
    this.name = 'InvalidSeasonPlanTransitionError';
  }
}

export class SeasonPlanNotEditableError extends DomainError {
  constructor(status: string) {
    super(
      `Season plan is not editable (status: ${status})`,
      'PLAN_NOT_EDITABLE',
    );
    this.name = 'SeasonPlanNotEditableError';
  }
}

// ---- Inventory Errors ----

export class InventoryItemNotFoundError extends EntityNotFoundError {
  constructor(id: string) {
    super('InventoryItem', id);
    this.name = 'InventoryItemNotFoundError';
  }
}

export class StorageLocationNotFoundError extends EntityNotFoundError {
  constructor(id: string) {
    super('StorageLocation', id);
    this.name = 'StorageLocationNotFoundError';
  }
}

export class InsufficientStockError extends DomainError {
  readonly productName: string;
  readonly requested: number;
  readonly available: number;

  constructor(productName: string, requested: number, available: number) {
    super(
      `Insufficient stock for "${productName}": requested ${requested}, available ${available}`,
      'INSUFFICIENT_STOCK',
    );
    this.name = 'InsufficientStockError';
    this.productName = productName;
    this.requested = requested;
    this.available = available;
  }
}

export class InvalidQuantityError extends DomainError {
  constructor(reason: string) {
    super(`Invalid quantity: ${reason}`, 'INVALID_QUANTITY');
    this.name = 'InvalidQuantityError';
  }
}

export class ProductNotFoundError extends EntityNotFoundError {
  constructor(id: string) {
    super('Product', id);
    this.name = 'ProductNotFoundError';
  }
}

// ---- Treatment Errors ----

export class TreatmentNotFoundError extends EntityNotFoundError {
  constructor(id: string) {
    super('Treatment', id);
    this.name = 'TreatmentNotFoundError';
  }
}

export class InvalidTreatmentTransitionError extends DomainError {
  constructor(from: string, to: string) {
    super(
      `Cannot transition treatment from '${from}' to '${to}'`,
      'INVALID_TREATMENT_TRANSITION',
    );
    this.name = 'InvalidTreatmentTransitionError';
  }
}

export class TreatmentNotEditableError extends DomainError {
  constructor(status: string) {
    super(
      `Treatment is not editable (status: ${status})`,
      'TREATMENT_NOT_EDITABLE',
    );
    this.name = 'TreatmentNotEditableError';
  }
}

export class TreatmentTypeNotFoundError extends EntityNotFoundError {
  constructor(id: string) {
    super('TreatmentType', id);
    this.name = 'TreatmentTypeNotFoundError';
  }
}

export class TreatmentTemplateNotFoundError extends EntityNotFoundError {
  constructor(id: string) {
    super('TreatmentTemplate', id);
    this.name = 'TreatmentTemplateNotFoundError';
  }
}

export class MissingRequiredSorFieldError extends DomainError {
  readonly missingFields: string[];

  constructor(missingFields: string[]) {
    super(
      `Missing required SOR fields: ${missingFields.join(', ')}`,
      'MISSING_SOR_FIELDS',
    );
    this.name = 'MissingRequiredSorFieldError';
    this.missingFields = missingFields;
  }
}

// ---- Input Validation Errors ----

/**
 * Input Validation Error
 *
 * Thrown when HTTP request input fails validation.
 * This is an infrastructure-level error, not a domain error.
 */
export class InputValidationError extends DomainError {
  readonly field?: string;
  readonly violations: ValidationViolation[];

  constructor(message: string, violations: ValidationViolation[] = []) {
    super(message, 'INPUT_VALIDATION_ERROR');
    this.name = 'InputValidationError';
    this.violations = violations;
  }

  static forField(field: string, reason: string): InputValidationError {
    return new InputValidationError(`${field}: ${reason}`, [
      { field, reason },
    ]);
  }

  static forFields(violations: ValidationViolation[]): InputValidationError {
    const message = violations.map((v) => `${v.field}: ${v.reason}`).join('; ');
    return new InputValidationError(message, violations);
  }
}

export interface ValidationViolation {
  field: string;
  reason: string;
}
