import { createUserId } from '@meteotrack/shared-kernel';
import { AgentStatus } from '../../domain/entities/AgentStatus';
import type { AgentStatusRepository } from '../../domain/ports/driven';
import type { AgentAvailability } from '../../domain/value-objects';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';

export interface UpdateAgentStatusCommand {
  agentId: string;
  status: 'available' | 'away' | 'offline';
}

export class UpdateAgentStatusHandler {
  constructor(
    private readonly agentStatusRepo: AgentStatusRepository,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: UpdateAgentStatusCommand): Promise<void> {
    const userId = createUserId(cmd.agentId);

    let agentStatus = await this.agentStatusRepo.findByUserId(userId);
    if (!agentStatus) {
      agentStatus = AgentStatus.create(userId);
      agentStatus.clearDomainEvents();
    }

    switch (cmd.status) {
      case 'available':
        agentStatus.goAvailable();
        break;
      case 'away':
        agentStatus.goAway();
        break;
      case 'offline':
        agentStatus.goOffline();
        break;
    }

    await this.agentStatusRepo.save(agentStatus);
    await this.eventPublisher.publishMany(agentStatus.clearDomainEvents());
  }
}
