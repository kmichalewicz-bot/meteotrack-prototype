/**
 * Dependency Injection Tokens for CRM Context
 *
 * These tokens identify dependencies in the DI container.
 * Using symbols ensures type safety and prevents naming collisions.
 */
export const TOKENS = {
  // Repositories
  ContactRepository: Symbol.for('ContactRepository'),
  CompanyRepository: Symbol.for('CompanyRepository'),
  DealRepository: Symbol.for('DealRepository'),
  QuoteRepository: Symbol.for('QuoteRepository'),
  ActivityRepository: Symbol.for('ActivityRepository'),
  PipelineRepository: Symbol.for('PipelineRepository'),
  ProductRepository: Symbol.for('ProductRepository'),
  LeadRepository: Symbol.for('LeadRepository'),

  // Messaging (to be added later)
  EventPublisher: Symbol.for('EventPublisher'),

  QuoteViewRepository: Symbol.for('QuoteViewRepository'),

  // Import infrastructure
  ImportIdMapRepository: Symbol.for('ImportIdMapRepository'),
  ImportLogRepository: Symbol.for('ImportLogRepository'),

  // Infrastructure
  Database: Symbol.for('Database'),
} as const;
