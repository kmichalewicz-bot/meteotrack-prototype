import type { ConversationId } from '@meteotrack/shared-kernel';
import type { ConversationRepository } from '../../domain/ports/driven';
import { ConversationNotFoundError } from '../../domain/errors';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';

export interface ArchiveConversationCommand {
  conversationId: string;
}

export class ArchiveConversationHandler {
  constructor(
    private readonly conversationRepo: ConversationRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: ArchiveConversationCommand): Promise<void> {
    const conversation = await this.conversationRepo.findById(cmd.conversationId as unknown as ConversationId);
    if (!conversation) {
      throw new ConversationNotFoundError(cmd.conversationId);
    }

    conversation.archive();

    await this.conversationRepo.save(conversation);
    await this.eventPublisher.publishMany(conversation.clearDomainEvents());
  }
}
