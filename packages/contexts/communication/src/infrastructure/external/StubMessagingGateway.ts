import type { MessagingGateway, SendMessageRequest, SendMessageResult } from '../../domain/ports/driven';

/**
 * Stub implementation of MessagingGateway for Phase 1.
 * Logs messages to console and returns success.
 *
 * Replace with VonageMessagesAdapter in Phase 2 when Vonage API keys are configured.
 */
export class StubMessagingGateway implements MessagingGateway {
  async send(request: SendMessageRequest): Promise<SendMessageResult> {
    console.log(`[StubMessagingGateway] Sending ${request.channel} to ${request.to}: ${request.body.slice(0, 80)}`);

    return {
      externalMessageId: `stub_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      success: true,
    };
  }
}
