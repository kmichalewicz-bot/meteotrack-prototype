import { AggregateRoot, createTimestamp } from '@meteotrack/shared-kernel';
import type { UserId, CallSessionId, Timestamp } from '@meteotrack/shared-kernel';
import type { AgentAvailability } from '../value-objects';
import { AGENT_STATUS_CHANGED } from '../events';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface AgentStatusProps {
  readonly status: AgentAvailability;
  readonly currentCallSessionId: CallSessionId | null;
  readonly dailyCallCount: number;
  readonly dailyTalkTimeSeconds: number;
  readonly lastActivityAt: Timestamp;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeEventBase(eventType: string, aggregateId: string) {
  const now = new Date();
  return {
    eventId: crypto.randomUUID(),
    eventType,
    aggregateId,
    aggregateType: 'AgentStatus',
    occurredOn: now.toISOString(),
    occurredAt: createTimestamp(now),
    version: 1,
  };
}

// ---------------------------------------------------------------------------
// Aggregate Root (keyed by UserId)
// ---------------------------------------------------------------------------

export class AgentStatus extends AggregateRoot<UserId> {
  private props: AgentStatusProps;

  private constructor(id: UserId, props: AgentStatusProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new aggregate -------------------------------------------------

  static create(userId: UserId): AgentStatus {
    const now = createTimestamp();

    const props: AgentStatusProps = {
      status: 'offline',
      currentCallSessionId: null,
      dailyCallCount: 0,
      dailyTalkTimeSeconds: 0,
      lastActivityAt: now,
    };

    const agent = new AgentStatus(userId, props);

    agent.addDomainEvent({
      ...makeEventBase(AGENT_STATUS_CHANGED, userId as string),
      newStatus: 'offline',
    });

    return agent;
  }

  // -- Factory: reconstitute from persistence ---------------------------------

  static reconstitute(id: UserId, props: AgentStatusProps): AgentStatus {
    return new AgentStatus(id, props);
  }

  // -- Getters ----------------------------------------------------------------

  get status(): AgentAvailability { return this.props.status; }
  get currentCallSessionId(): CallSessionId | null { return this.props.currentCallSessionId; }
  get dailyCallCount(): number { return this.props.dailyCallCount; }
  get dailyTalkTimeSeconds(): number { return this.props.dailyTalkTimeSeconds; }
  get lastActivityAt(): Timestamp { return this.props.lastActivityAt; }

  // -- Commands ---------------------------------------------------------------

  goAvailable(): void {
    this.props = {
      ...this.props,
      status: 'available',
      currentCallSessionId: null,
      lastActivityAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase(AGENT_STATUS_CHANGED, this.id as string),
      newStatus: 'available',
    });
  }

  goBusy(callSessionId: CallSessionId): void {
    this.props = {
      ...this.props,
      status: 'busy',
      currentCallSessionId: callSessionId,
      lastActivityAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase(AGENT_STATUS_CHANGED, this.id as string),
      newStatus: 'busy',
      callSessionId,
    });
  }

  goAway(): void {
    this.props = {
      ...this.props,
      status: 'away',
      currentCallSessionId: null,
      lastActivityAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase(AGENT_STATUS_CHANGED, this.id as string),
      newStatus: 'away',
    });
  }

  goOffline(): void {
    this.props = {
      ...this.props,
      status: 'offline',
      currentCallSessionId: null,
      lastActivityAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase(AGENT_STATUS_CHANGED, this.id as string),
      newStatus: 'offline',
    });
  }

  recordCallCompleted(durationSeconds: number): void {
    this.props = {
      ...this.props,
      dailyCallCount: this.props.dailyCallCount + 1,
      dailyTalkTimeSeconds: this.props.dailyTalkTimeSeconds + durationSeconds,
      lastActivityAt: createTimestamp(),
    };
  }
}
