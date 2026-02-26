import type { MessagingGateway, SendMessageRequest, SendMessageResult } from '../../domain/ports/driven';

/**
 * Vonage Messages API v1 adapter for WhatsApp + SMS.
 * Requires VONAGE_API_KEY, VONAGE_API_SECRET.
 */
export class VonageMessagesAdapter implements MessagingGateway {
  constructor(
    private readonly apiKey: string,
    private readonly apiSecret: string,
    private readonly fromWhatsApp: string,
    private readonly fromSms: string,
  ) {}

  async send(request: SendMessageRequest): Promise<SendMessageResult> {
    const from = request.channel === 'whatsapp' ? this.fromWhatsApp : this.fromSms;
    const messageType = request.channel === 'whatsapp' ? 'whatsapp' : 'sms';

    const response = await fetch('https://api.nexmo.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${Buffer.from(`${this.apiKey}:${this.apiSecret}`).toString('base64')}`,
      },
      body: JSON.stringify({
        message_type: 'text',
        channel: messageType,
        from,
        to: request.to,
        text: request.body,
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      console.error(`[VonageMessagesAdapter] Error: ${response.status} ${body}`);
      return { externalMessageId: '', success: false };
    }

    const data = await response.json() as { message_uuid: string };
    return { externalMessageId: data.message_uuid, success: true };
  }
}
