import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { getFirestore } from 'firebase-admin/firestore';
import { createRequestContainer } from '../../../composition/container';
import { CallHandlersFactory } from '../../../composition/call-handlers';

/**
 * Auto-chain: when a call is transcribed, trigger sentiment analysis.
 * Listens to domain_events collection for communication.call.transcribed events.
 */
export const onCallTranscribed = onDocumentCreated(
  { document: 'domain_events/{eventId}', region: 'europe-west1' },
  async (event) => {
    const data = event.data?.data();
    if (!data) return;

    if (data._context !== 'communication') return;
    if (data.eventType !== 'communication.call.transcribed') return;

    const callSessionId = data.aggregateId as string | undefined;
    if (!callSessionId) return;

    try {
      const db = getFirestore();
      const container = createRequestContainer(db);
      const factory = new CallHandlersFactory(container);
      const handler = factory.analyzeCallSentimentHandler();
      await handler.execute({ callSessionId });
      console.log(`[onCallTranscribed] Sentiment analysis triggered for session ${callSessionId}`);
    } catch (err) {
      console.error('[onCallTranscribed] Error triggering sentiment analysis:', err);
    }
  },
);
