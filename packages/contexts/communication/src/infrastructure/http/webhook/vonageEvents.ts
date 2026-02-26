import { onRequest } from 'firebase-functions/v2/https';
import { getFirestore } from 'firebase-admin/firestore';
import { createRequestContainer } from '../../../composition/container';
import { TOKENS } from '../../../composition/tokens';
import type { CallSessionRepository } from '../../../domain/ports/driven';
import type { FirestoreEventPublisher } from '../../messaging/FirestoreEventPublisher';

interface VonageEvent {
  uuid?: string;
  status?: string;
  direction?: string;
  duration?: string;
  recording_url?: string;
  type?: string;
  timestamp?: string;
}

async function processVonageEvent(event: VonageEvent): Promise<void> {
  if (!event.uuid) return;

  const db = getFirestore();
  const container = createRequestContainer(db);

  const callSessionRepo = container.resolve<CallSessionRepository>(TOKENS.CallSessionRepository);
  const eventPublisher = container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher);

  const session = await callSessionRepo.findByVonageSessionId(event.uuid);
  if (!session) {
    console.warn(`[VonageWebhook] No CallSession found for vonageSessionId=${event.uuid}`);
    return;
  }

  switch (event.status) {
    case 'answered':
      session.start();
      break;
    case 'completed':
      session.complete(event.recording_url ?? null, parseInt(event.duration ?? '0', 10));
      break;
    case 'failed':
    case 'busy':
    case 'cancelled':
    case 'rejected':
      session.fail();
      break;
    case 'timeout':
    case 'unanswered':
      session.miss();
      break;
    default:
      console.log(`[VonageWebhook] Unknown status "${event.status}" for uuid=${event.uuid}`);
      return;
  }

  await callSessionRepo.save(session);
  await eventPublisher.publishMany(session.clearDomainEvents());
}

export const vonageWebhook = onRequest(
  {
    cors: false,
    region: 'europe-west1',
    secrets: ['VONAGE_API_KEY', 'VONAGE_API_SECRET', 'VONAGE_APPLICATION_ID', 'VONAGE_FROM_NUMBER'],
  },
  async (req, res) => {
    const event = req.body as VonageEvent;

    console.log(`[VonageWebhook] Received event:`, JSON.stringify(event));

    res.status(200).json({ received: true });

    processVonageEvent(event).catch((err) => {
      console.error('[VonageWebhook] Processing error:', err);
    });
  },
);
