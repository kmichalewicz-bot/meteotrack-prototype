import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { logger } from 'firebase-functions/v2';
import { getFirestore } from 'firebase-admin/firestore';

import { createRequestContainer } from '../../composition/container';
import { TOKENS } from '../../composition/tokens';
import { RecordCallActivityHandler } from '../../application/commands/RecordCallActivityHandler';
import { UpdateActivityTranscriptHandler } from '../../application/commands/UpdateActivityTranscriptHandler';
import { UpdateActivitySentimentHandler } from '../../application/commands/UpdateActivitySentimentHandler';
import type { ActivityRepository, ContactRepository } from '../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../messaging/FirestoreEventPublisher';

/**
 * Cross-context bridge: listens to Communication domain events
 * written to the shared `domain_events` Firestore collection and
 * creates / updates CRM Activities and Contact stats accordingly.
 */
export const onCommunicationEvent = onDocumentCreated(
  { document: 'domain_events/{eventId}', region: 'europe-west1' },
  async (event) => {
    const data = event.data?.data();
    if (!data) return;
    if (data._context !== 'communication') return;

    const eventType = data.eventType as string;
    const db = getFirestore();
    const container = createRequestContainer(db);

    const activityRepo = container.resolve<ActivityRepository>(TOKENS.ActivityRepository);
    const contactRepo = container.resolve<ContactRepository>(TOKENS.ContactRepository);
    const eventPublisher = container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher);

    try {
      switch (eventType) {
        case 'communication.call.completed': {
          const handler = new RecordCallActivityHandler(activityRepo, contactRepo, eventPublisher);
          await handler.execute({
            callSessionId: data.aggregateId as string,
            contactId: data.contactId as string,
            direction: data.direction as 'inbound' | 'outbound',
            durationSeconds: data.durationSeconds as number,
            recordingUrl: (data.recordingUrl as string | null) ?? null,
            assignedTo: data.assignedTo as string,
          });
          logger.info('[onCommunicationEvent] call.completed processed', { eventId: event.params.eventId });
          break;
        }

        case 'communication.call.transcribed': {
          const handler = new UpdateActivityTranscriptHandler(activityRepo, eventPublisher);
          await handler.execute({
            callSessionId: data.aggregateId as string,
            transcriptText: data.transcriptText as string,
          });
          logger.info('[onCommunicationEvent] call.transcribed processed', { eventId: event.params.eventId });
          break;
        }

        case 'communication.call.sentiment_analyzed': {
          const handler = new UpdateActivitySentimentHandler(activityRepo, contactRepo, eventPublisher);
          await handler.execute({
            callSessionId: data.aggregateId as string,
            contactId: data.contactId as string,
            sentimentScore: data.sentimentScore as number,
            sentimentLabel: data.sentimentLabel as string,
            aiCoachingNotes: (data.aiCoachingNotes as string | null) ?? null,
          });
          logger.info('[onCommunicationEvent] call.sentiment_analyzed processed', { eventId: event.params.eventId });
          break;
        }

        case 'communication.message.received': {
          // Phase 4: auto-create WhatsApp/SMS Activity
          logger.info('[onCommunicationEvent] message.received — stub', { eventId: event.params.eventId });
          break;
        }

        default:
          break;
      }
    } catch (err) {
      // Do NOT rethrow — Firestore triggers retry on error, causing infinite loops for non-transient errors
      logger.error('[onCommunicationEvent] Failed to process event', {
        eventType,
        eventId: event.params.eventId,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  },
);
