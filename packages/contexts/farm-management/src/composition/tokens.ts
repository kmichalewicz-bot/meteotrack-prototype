/**
 * Dependency Injection Tokens for Field Operations
 *
 * These tokens identify dependencies in the DI container.
 * Using symbols ensures type safety and prevents naming collisions.
 */
export const TOKENS = {
  // Repositories (Field Operations)
  FieldRepository: Symbol.for('FieldRepository'),
  FarmRepository: Symbol.for('FarmRepository'),
  BoundaryRevisionRepository: Symbol.for('BoundaryRevisionRepository'),
  CropRotationRepository: Symbol.for('CropRotationRepository'),
  CadastralParcelRepository: Symbol.for('CadastralParcelRepository'),

  // Messaging
  EventPublisher: Symbol.for('EventPublisher'),

  // Infrastructure
  Database: Symbol.for('Database'),
  AccountId: Symbol.for('AccountId'),

  // Application Services
  FreemiumGuard: Symbol.for('FreemiumGuard'),
} as const;
