import type { CallSessionId } from '@meteotrack/shared-kernel';
import type { CallSessionRepository, SentimentAnalyzer } from '../../domain/ports/driven';
import { CallSessionNotFoundError } from '../../domain/errors';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';

export interface AnalyzeCallSentimentCommand {
  callSessionId: string;
}

export class AnalyzeCallSentimentHandler {
  constructor(
    private readonly callSessionRepo: CallSessionRepository,
    private readonly sentimentAnalyzer: SentimentAnalyzer,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: AnalyzeCallSentimentCommand): Promise<void> {
    const session = await this.callSessionRepo.findById(cmd.callSessionId as unknown as CallSessionId);
    if (!session) {
      throw new CallSessionNotFoundError(cmd.callSessionId);
    }

    const transcript = session.transcriptText;
    if (!transcript) {
      throw new Error('No transcript available for sentiment analysis');
    }

    const result = await this.sentimentAnalyzer.analyze(transcript, {
      contactName: session.contactName,
      direction: session.direction,
    });

    session.analyzeSentiment(result.score, result.label, result.coachingNotes);

    await this.callSessionRepo.save(session);
    await this.eventPublisher.publishMany(session.clearDomainEvents());
  }
}
