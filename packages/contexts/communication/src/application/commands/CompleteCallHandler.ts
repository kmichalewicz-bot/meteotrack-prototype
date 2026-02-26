import type { CallSessionId } from '@meteotrack/shared-kernel';
import type { CallSessionRepository, AgentStatusRepository } from '../../domain/ports/driven';
import { CallSessionNotFoundError } from '../../domain/errors';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';

export interface CompleteCallCommand {
  callSessionId: string;
  durationSeconds: number;
  recordingUrl?: string | null;
}

export class CompleteCallHandler {
  constructor(
    private readonly callSessionRepo: CallSessionRepository,
    private readonly agentStatusRepo: AgentStatusRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: CompleteCallCommand): Promise<void> {
    const session = await this.callSessionRepo.findById(cmd.callSessionId as unknown as CallSessionId);
    if (!session) {
      throw new CallSessionNotFoundError(cmd.callSessionId);
    }

    session.complete(cmd.recordingUrl ?? null, cmd.durationSeconds);

    // Update agent status
    const agentStatus = await this.agentStatusRepo.findByUserId(session.assignedTo);
    if (agentStatus) {
      agentStatus.recordCallCompleted(cmd.durationSeconds);
      agentStatus.goAvailable();
      await this.agentStatusRepo.save(agentStatus);
      await this.eventPublisher.publishMany(agentStatus.clearDomainEvents());
    }

    await this.callSessionRepo.save(session);
    await this.eventPublisher.publishMany(session.clearDomainEvents());
  }
}
