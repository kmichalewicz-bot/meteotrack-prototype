/**
 * @meteotrack/ctx-notifications
 *
 * Email, SMS, push, Google Chat webhooks bounded context (cross-cutting).
 *
 * This context follows DDD hexagonal architecture:
 * - domain/     Pure business logic, entities, value objects, ports
 * - application/ Use cases (command & query handlers)
 * - infrastructure/ Adapters (Firestore, external APIs, Cloud Functions)
 */

// Cloud Function exports will be added here as the context is developed.
export {};
