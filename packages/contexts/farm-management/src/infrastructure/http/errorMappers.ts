import { HttpsError } from 'firebase-functions/v2/https';
import { DomainError, EntityNotFoundError } from '@meteotrack/shared-kernel';
import {
  FreemiumLimitError,
  GmlParseError,
  InsufficientStockError,
  TreatmentNotEditableError,
  MissingRequiredSorFieldError,
  InputValidationError,
} from '../../domain/errors';

type ErrorMapper = (err: any) => HttpsError;

const ERROR_MAPPERS: Array<[new (...args: any[]) => any, ErrorMapper]> = [
  [InputValidationError, (err) =>
    new HttpsError('invalid-argument', err.message, {
      code: err.code,
      violations: err.violations,
    })],

  [FreemiumLimitError, (err) =>
    new HttpsError('resource-exhausted', err.message, {
      code: err.code,
      currentFieldCount: err.currentFieldCount,
      currentTotalHa: err.currentTotalHa,
      maxFields: err.maxFields,
      maxHa: err.maxHa,
    })],

  [InsufficientStockError, (err) =>
    new HttpsError('failed-precondition', err.message, {
      code: err.code,
      productName: err.productName,
      requested: err.requested,
      available: err.available,
    })],

  [TreatmentNotEditableError, (err) =>
    new HttpsError('failed-precondition', err.message, { code: err.code })],

  [MissingRequiredSorFieldError, (err) =>
    new HttpsError('invalid-argument', err.message, {
      code: err.code,
      missingFields: err.missingFields,
    })],

  [EntityNotFoundError, (err) =>
    new HttpsError('not-found', err.message, { code: err.code })],

  [GmlParseError, (err) =>
    new HttpsError('invalid-argument', err.message, { code: err.code })],

  [DomainError, (err) =>
    new HttpsError('invalid-argument', err.message, { code: err.code })],

  [Error, (err) =>
    new HttpsError('internal', err.message)],
];

export function mapDomainError(err: unknown): never {
  for (const [ErrorType, mapper] of ERROR_MAPPERS) {
    if (err instanceof ErrorType) {
      throw mapper(err);
    }
  }

  throw new HttpsError('internal', 'Unknown error');
}
