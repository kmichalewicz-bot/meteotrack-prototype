import type { Firestore } from 'firebase-admin/firestore';
import type { FarmManagementDomainEvent } from '../../domain/events';
import type { EventPublisherPort } from '../../domain/ports/driven/EventPublisherPort';
import { domainEventsCol } from '../persistence/collections';

/**
 * Publishes domain events to a Firestore `domain_events` collection.
 *
 * Each event gets its own document so downstream Cloud Functions can be
 * triggered via `onDocumentCreated('domain_events/{eventId}', ...)`.
 */
export class FirestoreEventPublisher implements EventPublisherPort {
  constructor(private readonly db: Firestore) {}

  async publish(event: FarmManagementDomainEvent): Promise<void> {
    const col = domainEventsCol(this.db);
    await col.add({
      ...event,
      _context: 'farm-management',
      _publishedAt: new Date().toISOString(),
    });
  }

  async publishMany(
    events: ReadonlyArray<FarmManagementDomainEvent>,
  ): Promise<void> {
    if (events.length === 0) return;

    const batch = this.db.batch();
    const col = domainEventsCol(this.db);
    const publishedAt = new Date().toISOString();

    for (const event of events) {
      const ref = col.doc();
      batch.set(ref, {
        ...event,
        _context: 'farm-management',
        _publishedAt: publishedAt,
      });
    }

    await batch.commit();
  }
}
