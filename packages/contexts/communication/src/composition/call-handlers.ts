import type { DependencyContainer } from 'tsyringe';
import { TOKENS } from './tokens';
import type { CallSessionRepository, AgentStatusRepository, VoiceGateway, SttProvider, SentimentAnalyzer } from '../domain/ports/driven';
import type { FirestoreEventPublisher } from '../infrastructure/messaging/FirestoreEventPublisher';
import { InitiateCallHandler } from '../application/commands/InitiateCallHandler';
import { CompleteCallHandler } from '../application/commands/CompleteCallHandler';
import { TranscribeCallHandler } from '../application/commands/TranscribeCallHandler';
import { AnalyzeCallSentimentHandler } from '../application/commands/AnalyzeCallSentimentHandler';
import { UpdateAgentStatusHandler } from '../application/commands/UpdateAgentStatusHandler';
import { ListCallSessionsHandler } from '../application/queries/ListCallSessionsHandler';
import { GetCallSessionHandler } from '../application/queries/GetCallSessionHandler';
import { ListAgentStatusesHandler } from '../application/queries/ListAgentStatusesHandler';

export class CallHandlersFactory {
  constructor(private readonly container: DependencyContainer) {}

  initiateCallHandler(): InitiateCallHandler {
    return new InitiateCallHandler(
      this.container.resolve<CallSessionRepository>(TOKENS.CallSessionRepository),
      this.container.resolve<AgentStatusRepository>(TOKENS.AgentStatusRepository),
      this.container.resolve<VoiceGateway>(TOKENS.VoiceGateway),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  completeCallHandler(): CompleteCallHandler {
    return new CompleteCallHandler(
      this.container.resolve<CallSessionRepository>(TOKENS.CallSessionRepository),
      this.container.resolve<AgentStatusRepository>(TOKENS.AgentStatusRepository),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  transcribeCallHandler(): TranscribeCallHandler {
    return new TranscribeCallHandler(
      this.container.resolve<CallSessionRepository>(TOKENS.CallSessionRepository),
      this.container.resolve<SttProvider>(TOKENS.SttProvider),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  analyzeCallSentimentHandler(): AnalyzeCallSentimentHandler {
    return new AnalyzeCallSentimentHandler(
      this.container.resolve<CallSessionRepository>(TOKENS.CallSessionRepository),
      this.container.resolve<SentimentAnalyzer>(TOKENS.SentimentAnalyzer),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  updateAgentStatusHandler(): UpdateAgentStatusHandler {
    return new UpdateAgentStatusHandler(
      this.container.resolve<AgentStatusRepository>(TOKENS.AgentStatusRepository),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  listCallSessionsHandler(): ListCallSessionsHandler {
    return new ListCallSessionsHandler(
      this.container.resolve<CallSessionRepository>(TOKENS.CallSessionRepository),
    );
  }

  getCallSessionHandler(): GetCallSessionHandler {
    return new GetCallSessionHandler(
      this.container.resolve<CallSessionRepository>(TOKENS.CallSessionRepository),
    );
  }

  listAgentStatusesHandler(): ListAgentStatusesHandler {
    return new ListAgentStatusesHandler(
      this.container.resolve<AgentStatusRepository>(TOKENS.AgentStatusRepository),
    );
  }
}
