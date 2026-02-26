import type { AgentStatusRepository } from '../../domain/ports/driven';

export interface AgentStatusQueryDto {
  userId: string;
  status: string;
  currentCallSessionId: string | null;
  dailyCallCount: number;
  dailyTalkTimeSeconds: number;
  lastActivityAt: unknown;
}

export interface ListAgentStatusesResult {
  agents: AgentStatusQueryDto[];
}

export class ListAgentStatusesHandler {
  constructor(private readonly agentStatusRepo: AgentStatusRepository) {}

  async execute(): Promise<ListAgentStatusesResult> {
    const agents = await this.agentStatusRepo.listOnline();

    return {
      agents: agents.map((a) => ({
        userId: a.id as string,
        status: a.status,
        currentCallSessionId: a.currentCallSessionId as string | null,
        dailyCallCount: a.dailyCallCount,
        dailyTalkTimeSeconds: a.dailyTalkTimeSeconds,
        lastActivityAt: a.lastActivityAt,
      })),
    };
  }
}
