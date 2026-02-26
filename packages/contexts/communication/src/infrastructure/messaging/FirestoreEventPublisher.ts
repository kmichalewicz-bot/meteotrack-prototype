import type { Firestore } from 'firebase-admin/firestore';
import type { DomainEvent } from '@meteotrack/shared-kernel';
import { domainEventsCol } from '../persistence/collections';

/**
 * Publishes Communication domain events to the shared `domain_events` collection.
 */
export class FirestoreEventPublisher {
  constructor(private readonly db: Firestore) {}

  async publish(event: DomainEvent): Promise<void> {
    const col = domainEventsCol(this.db);
    await col.add({
      ...event,
      _context: 'communication',
      _publishedAt: new Date().toISOString(),
    });
  }

  async publishMany(events: ReadonlyArray<DomainEvent>): Promise<void> {
    if (events.length === 0) return;

    const batch = this.db.batch();
    const col = domainEventsCol(this.db);
    const publishedAt = new Date().toISOString();

    for (const event of events) {
      const ref = col.doc();
      batch.set(ref, {
        ...event,
        _context: 'communication',
        _publishedAt: publishedAt,
      });
    }

    await batch.commit();
  }
}
