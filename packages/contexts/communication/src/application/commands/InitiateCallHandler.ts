import { createCallSessionId, createContactId, createUserId } from '@meteotrack/shared-kernel';
import type { CallSessionId, UserId } from '@meteotrack/shared-kernel';
import { CallSession } from '../../domain/entities/CallSession';
import { AgentStatus } from '../../domain/entities/AgentStatus';
import type { CallSessionRepository, AgentStatusRepository, VoiceGateway } from '../../domain/ports/driven';
import { CallAlreadyInProgressError } from '../../domain/errors';
import type { FirestoreEventPublisher } from '../../infrastructure/messaging/FirestoreEventPublisher';

export interface InitiateCallCommand {
  contactId: string;
  contactName: string;
  contactPhone: string;
  callbackBaseUrl: string;
  agentId: string;
}

export interface InitiateCallResult {
  callSessionId: CallSessionId;
}

export class InitiateCallHandler {
  constructor(
    private readonly callSessionRepo: CallSessionRepository,
    private readonly agentStatusRepo: AgentStatusRepository,
    private readonly voiceGateway: VoiceGateway,
    private readonly eventPublisher: FirestoreEventPublisher,
  ) {}

  async execute(cmd: InitiateCallCommand): Promise<InitiateCallResult> {
    const agentId = createUserId(cmd.agentId);

    // Check agent availability
    let agentStatus = await this.agentStatusRepo.findByUserId(agentId);
    if (!agentStatus) {
      agentStatus = AgentStatus.create(agentId);
      agentStatus.clearDomainEvents(); // don't publish creation events
    }

    if (agentStatus.status === 'busy') {
      throw new CallAlreadyInProgressError(cmd.agentId);
    }

    // Create call session
    const callSessionId = createCallSessionId(crypto.randomUUID());
    const session = CallSession.create({
      id: callSessionId,
      contactId: createContactId(cmd.contactId),
      contactName: cmd.contactName,
      contactPhone: cmd.contactPhone,
      direction: 'outbound',
      assignedTo: agentId,
    });

    // Initiate via voice gateway
    const result = await this.voiceGateway.initiateCall(
      cmd.contactPhone,
      cmd.agentId,
      cmd.callbackBaseUrl,
    );

    if (result.success) {
      session.setVonageSessionId(result.vonageSessionId);
      session.start();
      agentStatus.goBusy(callSessionId);
    } else {
      session.fail();
    }

    await this.callSessionRepo.save(session);
    await this.agentStatusRepo.save(agentStatus);
    await this.eventPublisher.publishMany([
      ...session.clearDomainEvents(),
      ...agentStatus.clearDomainEvents(),
    ]);

    return { callSessionId };
  }
}
