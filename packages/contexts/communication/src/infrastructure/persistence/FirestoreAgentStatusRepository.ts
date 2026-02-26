import type { Firestore } from 'firebase-admin/firestore';
import type { UserId, CallSessionId } from '@meteotrack/shared-kernel';
import { createUserId, createCallSessionId } from '@meteotrack/shared-kernel';
import { AgentStatus } from '../../domain/entities/AgentStatus';
import type { AgentStatusProps } from '../../domain/entities/AgentStatus';
import type { AgentStatusRepository } from '../../domain/ports/driven';
import type { AgentAvailability } from '../../domain/value-objects';
import { agentStatusesCol, agentStatusDoc } from './collections';

interface AgentStatusDocument {
  status: string;
  currentCallSessionId: string | null;
  dailyCallCount: number;
  dailyTalkTimeSeconds: number;
  lastActivityAt: unknown;
}

function toDocument(agent: AgentStatus): AgentStatusDocument {
  return {
    status: agent.status,
    currentCallSessionId: agent.currentCallSessionId as string | null,
    dailyCallCount: agent.dailyCallCount,
    dailyTalkTimeSeconds: agent.dailyTalkTimeSeconds,
    lastActivityAt: agent.lastActivityAt,
  };
}

function fromDocument(id: string, doc: AgentStatusDocument): AgentStatus {
  const props: AgentStatusProps = {
    status: doc.status as AgentAvailability,
    currentCallSessionId: doc.currentCallSessionId
      ? createCallSessionId(doc.currentCallSessionId)
      : null,
    dailyCallCount: doc.dailyCallCount ?? 0,
    dailyTalkTimeSeconds: doc.dailyTalkTimeSeconds ?? 0,
    lastActivityAt: doc.lastActivityAt as AgentStatusProps['lastActivityAt'],
  };
  return AgentStatus.reconstitute(createUserId(id), props);
}

export class FirestoreAgentStatusRepository implements AgentStatusRepository {
  constructor(private readonly db: Firestore) {}

  async save(agentStatus: AgentStatus): Promise<void> {
    const ref = agentStatusDoc(this.db, agentStatus.id as string);
    await ref.set(toDocument(agentStatus), { merge: true });
  }

  async findByUserId(userId: UserId): Promise<AgentStatus | null> {
    const snap = await agentStatusDoc(this.db, userId as string).get();
    if (!snap.exists) return null;
    return fromDocument(snap.id, snap.data() as AgentStatusDocument);
  }

  async listOnline(): Promise<AgentStatus[]> {
    const snap = await agentStatusesCol(this.db)
      .where('status', 'in', ['available', 'busy'])
      .get();

    return snap.docs.map((d) => fromDocument(d.id, d.data() as AgentStatusDocument));
  }
}
