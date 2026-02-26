import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { getFirestore } from 'firebase-admin/firestore';
import { createRequestContainer } from '../../../composition/container';
import { CallHandlersFactory } from '../../../composition/call-handlers';

/**
 * Auto-chain: when a call completes with a recording, trigger transcription.
 * Listens to domain_events collection for communication.call.completed events.
 */
export const onCallCompleted = onDocumentCreated(
  { document: 'domain_events/{eventId}', region: 'europe-west1' },
  async (event) => {
    const data = event.data?.data();
    if (!data) return;

    if (data._context !== 'communication') return;
    if (data.eventType !== 'communication.call.completed') return;

    const callSessionId = data.aggregateId as string | undefined;
    const recordingUrl = data.recordingUrl as string | undefined;

    if (!callSessionId) return;
    if (!recordingUrl) {
      console.log('[onCallCompleted] No recording URL, skipping transcription');
      return;
    }

    try {
      const db = getFirestore();
      const container = createRequestContainer(db);
      const factory = new CallHandlersFactory(container);
      const handler = factory.transcribeCallHandler();
      await handler.execute({ callSessionId });
      console.log(`[onCallCompleted] Transcription triggered for session ${callSessionId}`);
    } catch (err) {
      console.error('[onCallCompleted] Error triggering transcription:', err);
    }
  },
);
