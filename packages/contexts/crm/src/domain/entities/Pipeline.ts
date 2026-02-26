import { AggregateRoot, createTimestamp } from '@meteotrack/shared-kernel';
import type {
  PipelineId,
  Timestamp,
} from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type PipelineStageType = 'open' | 'won' | 'lost' | 'hold';

export interface PipelineStageProps {
  readonly id: string;
  readonly name: string;
  readonly probability: number;
  readonly rottingDays: number | null;
  readonly color: string;
  readonly sortOrder: number;
  readonly type: PipelineStageType;
}

export interface PipelineProps {
  readonly name: string;
  readonly description: string | null;
  readonly isDefault: boolean;
  readonly stages: PipelineStageProps[];
  readonly isActive: boolean;
  readonly createdAt: Timestamp;
  readonly updatedAt: Timestamp;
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
    aggregateType: 'Pipeline',
    occurredOn: now.toISOString(),
    occurredAt: createTimestamp(now),
    version: 1,
  };
}

// ---------------------------------------------------------------------------
// Aggregate Root
// ---------------------------------------------------------------------------

export class Pipeline extends AggregateRoot<PipelineId> {
  private props: PipelineProps;

  private constructor(id: PipelineId, props: PipelineProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new aggregate ---------------------------------------------

  static create(params: {
    id: PipelineId;
    name: string;
    description?: string | null;
    isDefault?: boolean;
    stages?: PipelineStageProps[];
  }): Pipeline {
    const now = createTimestamp();

    const props: PipelineProps = {
      name: params.name,
      description: params.description ?? null,
      isDefault: params.isDefault ?? false,
      stages: params.stages ?? [],
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    const pipeline = new Pipeline(params.id, props);

    pipeline.addDomainEvent({
      ...makeEventBase('crm.pipeline.created', params.id as string),
      pipelineId: params.id,
      name: params.name,
    });

    return pipeline;
  }

  // -- Factory: reconstitute from persistence -----------------------------

  static reconstitute(id: PipelineId, props: PipelineProps): Pipeline {
    return new Pipeline(id, props);
  }

  // -- Getters ------------------------------------------------------------

  get name(): string { return this.props.name; }
  get description(): string | null { return this.props.description; }
  get isDefault(): boolean { return this.props.isDefault; }
  get stages(): PipelineStageProps[] { return this.props.stages; }
  get isActive(): boolean { return this.props.isActive; }
  get createdAt(): Timestamp { return this.props.createdAt; }
  get updatedAt(): Timestamp { return this.props.updatedAt; }

  // -- Commands -----------------------------------------------------------

  updateDetails(params: {
    name?: string;
    description?: string | null;
  }): void {
    this.props = {
      ...this.props,
      name: params.name ?? this.props.name,
      description: params.description !== undefined ? params.description : this.props.description,
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('crm.pipeline.updated', this.id as string),
      pipelineId: this.id,
    });
  }

  addStage(stage: PipelineStageProps): void {
    this.props = {
      ...this.props,
      stages: [...this.props.stages, stage],
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('crm.pipeline.stage_added', this.id as string),
      pipelineId: this.id,
      stageId: stage.id,
      stageName: stage.name,
    });
  }

  removeStage(stageId: string): void {
    this.props = {
      ...this.props,
      stages: this.props.stages.filter((s) => s.id !== stageId),
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('crm.pipeline.stage_removed', this.id as string),
      pipelineId: this.id,
      stageId,
    });
  }

  reorderStages(orderedIds: string[]): void {
    const stageMap = new Map(this.props.stages.map((s) => [s.id, s]));
    const reordered = orderedIds
      .map((id, index) => {
        const stage = stageMap.get(id);
        if (!stage) return null;
        return { ...stage, sortOrder: index };
      })
      .filter((s): s is PipelineStageProps => s !== null);

    this.props = {
      ...this.props,
      stages: reordered,
      updatedAt: createTimestamp(),
    };
  }

  setDefault(): void {
    this.props = {
      ...this.props,
      isDefault: true,
      updatedAt: createTimestamp(),
    };
  }

  deactivate(): void {
    this.props = {
      ...this.props,
      isActive: false,
      updatedAt: createTimestamp(),
    };

    this.addDomainEvent({
      ...makeEventBase('crm.pipeline.deactivated', this.id as string),
      pipelineId: this.id,
    });
  }
}
