import { onDocumentCreated } from 'firebase-functions/v2/firestore';

const FORWARD_EVENTS = [
  'crm.lead.created',
  'crm.quote.sent',
  'crm.deal.stage_moved',
  'communication.call.completed',
  'communication.call.sentiment_analyzed',
];

export const n8nBridge = onDocumentCreated(
  {
    document: 'domain_events/{eventId}',
    region: 'europe-west1',
    secrets: ['N8N_WEBHOOK_URL'],
  },
  async (event) => {
    const data = event.data?.data();
    if (!data) return;

    const n8nWebhookUrl = process.env.N8N_WEBHOOK_URL;
    if (!n8nWebhookUrl) return;

    const eventType = data.eventType as string | undefined;
    if (!eventType || !FORWARD_EVENTS.includes(eventType)) return;

    console.log(`[n8nBridge] Forwarding event ${eventType} (${event.params.eventId})`);

    try {
      const response = await fetch(n8nWebhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventType,
          payload: data,
          eventId: event.params.eventId,
        }),
      });

      if (!response.ok) {
        console.error(`[n8nBridge] n8n webhook returned ${response.status}: ${await response.text()}`);
      }
    } catch (err) {
      console.error('[n8nBridge] Failed to forward event:', err);
    }
  },
);
