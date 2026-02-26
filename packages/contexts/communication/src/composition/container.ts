/**
 * DI Container Setup for Communication Context
 *
 * Staff-only, no accountId scoping needed (same as CRM).
 */

import 'reflect-metadata';
import { container } from 'tsyringe';
import type { Firestore } from 'firebase-admin/firestore';

import { TOKENS } from './tokens';

import { FirestoreConversationRepository } from '../infrastructure/persistence/FirestoreConversationRepository';
import { FirestoreMessageRepository } from '../infrastructure/persistence/FirestoreMessageRepository';
import { FirestoreTemplateRepository } from '../infrastructure/persistence/FirestoreTemplateRepository';
import { FirestoreCallSessionRepository } from '../infrastructure/persistence/FirestoreCallSessionRepository';
import { FirestoreAgentStatusRepository } from '../infrastructure/persistence/FirestoreAgentStatusRepository';
import { StubMessagingGateway } from '../infrastructure/external/StubMessagingGateway';
import { StubVoiceGateway } from '../infrastructure/external/StubVoiceGateway';
import { StubSttProvider } from '../infrastructure/external/StubSttProvider';
import { StubTtsProvider } from '../infrastructure/external/StubTtsProvider';
import { DeepgramSttAdapter } from '../infrastructure/external/DeepgramSttAdapter';
import { ElevenLabsTtsAdapter } from '../infrastructure/external/ElevenLabsTtsAdapter';
import { StubSentimentAnalyzer } from '../infrastructure/external/StubSentimentAnalyzer';
import { ClaudeSentimentAdapter } from '../infrastructure/external/ClaudeSentimentAdapter';
import { VonageVoiceAdapter } from '../infrastructure/external/VonageVoiceAdapter';
import { VonageMessagesAdapter } from '../infrastructure/external/VonageMessagesAdapter';
import { FirestoreEventPublisher } from '../infrastructure/messaging/FirestoreEventPublisher';

/**
 * Creates a scoped container for Communication context.
 * Called per-request to provide request-scoped dependencies.
 */
export function createRequestContainer(db: Firestore) {
  const requestContainer = container.createChildContainer();

  requestContainer.registerInstance(TOKENS.Database, db);

  requestContainer.register(TOKENS.ConversationRepository, {
    useFactory: (c) => new FirestoreConversationRepository(c.resolve(TOKENS.Database)),
  });

  requestContainer.register(TOKENS.MessageRepository, {
    useFactory: (c) => new FirestoreMessageRepository(c.resolve(TOKENS.Database)),
  });

  requestContainer.register(TOKENS.TemplateRepository, {
    useFactory: (c) => new FirestoreTemplateRepository(c.resolve(TOKENS.Database)),
  });

  requestContainer.register(TOKENS.CallSessionRepository, {
    useFactory: (c) => new FirestoreCallSessionRepository(c.resolve(TOKENS.Database)),
  });

  requestContainer.register(TOKENS.AgentStatusRepository, {
    useFactory: (c) => new FirestoreAgentStatusRepository(c.resolve(TOKENS.Database)),
  });

  // Vonage — use real adapters when secrets are available, otherwise stub
  const vonageKey = process.env.VONAGE_API_KEY;
  const vonageSecret = process.env.VONAGE_API_SECRET;
  const vonageAppId = process.env.VONAGE_APPLICATION_ID;
  const vonageFromNumber = process.env.VONAGE_FROM_NUMBER;
  const vonageFromWhatsApp = process.env.VONAGE_FROM_WHATSAPP ?? vonageFromNumber ?? '';
  const vonageFromSms = process.env.VONAGE_FROM_SMS ?? vonageFromNumber ?? '';

  const hasVonageVoice = !!(vonageKey && vonageSecret && vonageAppId && vonageFromNumber);
  const hasVonageMessages = !!(vonageKey && vonageSecret);

  requestContainer.register(TOKENS.MessagingGateway, {
    useFactory: () =>
      hasVonageMessages
        ? new VonageMessagesAdapter(vonageKey!, vonageSecret!, vonageFromWhatsApp, vonageFromSms)
        : new StubMessagingGateway(),
  });

  requestContainer.register(TOKENS.VoiceGateway, {
    useFactory: () =>
      hasVonageVoice
        ? new VonageVoiceAdapter(vonageKey!, vonageSecret!, vonageAppId!, vonageFromNumber!)
        : new StubVoiceGateway(),
  });

  // STT — use Deepgram when API key available, otherwise stub
  const deepgramKey = process.env.DEEPGRAM_API_KEY;

  requestContainer.register(TOKENS.SttProvider, {
    useFactory: () =>
      deepgramKey
        ? new DeepgramSttAdapter(deepgramKey)
        : new StubSttProvider(),
  });

  // TTS — use ElevenLabs when API key available, otherwise stub
  const elevenLabsKey = process.env.ELEVENLABS_API_KEY;

  requestContainer.register(TOKENS.TtsProvider, {
    useFactory: () =>
      elevenLabsKey
        ? new ElevenLabsTtsAdapter(elevenLabsKey)
        : new StubTtsProvider(),
  });

  // Sentiment Analyzer — use Claude when API key available, otherwise stub
  const anthropicApiKey = process.env.ANTHROPIC_API_KEY;

  requestContainer.register(TOKENS.SentimentAnalyzer, {
    useFactory: () =>
      anthropicApiKey
        ? new ClaudeSentimentAdapter(anthropicApiKey)
        : new StubSentimentAnalyzer(),
  });

  requestContainer.register(TOKENS.EventPublisher, {
    useFactory: (c) => new FirestoreEventPublisher(c.resolve(TOKENS.Database)),
  });

  return requestContainer;
}
