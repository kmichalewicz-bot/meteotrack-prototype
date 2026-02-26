import type { CallSessionId } from '@meteotrack/shared-kernel';
import type { CallSessionRepository, SttProvider } from '../../domain/ports/driven';
import { CallSessionNotFoundError } from '../../domain/errors';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';

export interface TranscribeCallCommand {
  callSessionId: string;
}

export class TranscribeCallHandler {
  constructor(
    private readonly callSessionRepo: CallSessionRepository,
    private readonly sttProvider: SttProvider,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: TranscribeCallCommand): Promise<void> {
    const session = await this.callSessionRepo.findById(cmd.callSessionId as unknown as CallSessionId);
    if (!session) {
      throw new CallSessionNotFoundError(cmd.callSessionId);
    }

    const audioUrl = session.recordingUrl;
    if (!audioUrl) {
      throw new Error('No recording available for transcription');
    }

    const transcript = await this.sttProvider.transcribe(audioUrl, 'pl');
    session.transcribe(transcript);

    await this.callSessionRepo.save(session);
    await this.eventPublisher.publishMany(session.clearDomainEvents());
  }
}
