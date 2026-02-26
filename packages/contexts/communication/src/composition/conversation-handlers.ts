import type { DependencyContainer } from 'tsyringe';
import { TOKENS } from './tokens';
import type { ConversationRepository, MessageRepository, MessagingGateway } from '../domain/ports/driven';
import type { FirestoreEventPublisher } from '../infrastructure/messaging/FirestoreEventPublisher';
import { CreateConversationHandler } from '../application/commands/CreateConversationHandler';
import { SendMessageHandler } from '../application/commands/SendMessageHandler';
import { ArchiveConversationHandler } from '../application/commands/ArchiveConversationHandler';
import { ListConversationsHandler } from '../application/queries/ListConversationsHandler';
import { GetConversationHandler } from '../application/queries/GetConversationHandler';

export class ConversationHandlersFactory {
  constructor(private readonly container: DependencyContainer) {}

  createConversationHandler(): CreateConversationHandler {
    return new CreateConversationHandler(
      this.container.resolve<ConversationRepository>(TOKENS.ConversationRepository),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  sendMessageHandler(): SendMessageHandler {
    return new SendMessageHandler(
      this.container.resolve<ConversationRepository>(TOKENS.ConversationRepository),
      this.container.resolve<MessageRepository>(TOKENS.MessageRepository),
      this.container.resolve<MessagingGateway>(TOKENS.MessagingGateway),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  archiveConversationHandler(): ArchiveConversationHandler {
    return new ArchiveConversationHandler(
      this.container.resolve<ConversationRepository>(TOKENS.ConversationRepository),
      this.container.resolve<FirestoreEventPublisher>(TOKENS.EventPublisher),
    );
  }

  listConversationsHandler(): ListConversationsHandler {
    return new ListConversationsHandler(
      this.container.resolve<ConversationRepository>(TOKENS.ConversationRepository),
    );
  }

  getConversationHandler(): GetConversationHandler {
    return new GetConversationHandler(
      this.container.resolve<ConversationRepository>(TOKENS.ConversationRepository),
      this.container.resolve<MessageRepository>(TOKENS.MessageRepository),
    );
  }
}
