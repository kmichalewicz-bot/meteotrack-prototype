import { AggregateRoot, createTimestamp } from '@meteotrack/shared-kernel';
import type { TemplateId, Timestamp } from '@meteotrack/shared-kernel';
import type { Channel, TemplateCategory } from '../value-objects';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface TemplateProps {
  readonly name: string;
  readonly channel: Channel;
  readonly body: string;
  readonly variables: string[];
  readonly category: TemplateCategory;
  readonly isActive: boolean;
  readonly createdAt: Timestamp;
  readonly updatedAt: Timestamp;
}

// ---------------------------------------------------------------------------
// Aggregate Root
// ---------------------------------------------------------------------------

export class Template extends AggregateRoot<TemplateId> {
  private props: TemplateProps;

  private constructor(id: TemplateId, props: TemplateProps) {
    super(id);
    this.props = props;
  }

  static create(params: {
    id: TemplateId;
    name: string;
    channel: Channel;
    body: string;
    variables?: string[];
    category?: TemplateCategory;
  }): Template {
    const now = createTimestamp();

    const props: TemplateProps = {
      name: params.name,
      channel: params.channel,
      body: params.body,
      variables: params.variables ?? [],
      category: params.category ?? 'custom',
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    return new Template(params.id, props);
  }

  static reconstitute(id: TemplateId, props: TemplateProps): Template {
    return new Template(id, props);
  }

  // -- Getters ----------------------------------------------------------------

  get name(): string { return this.props.name; }
  get channel(): Channel { return this.props.channel; }
  get body(): string { return this.props.body; }
  get variables(): string[] { return this.props.variables; }
  get category(): TemplateCategory { return this.props.category; }
  get isActive(): boolean { return this.props.isActive; }
  get createdAt(): Timestamp { return this.props.createdAt; }
  get updatedAt(): Timestamp { return this.props.updatedAt; }

  // -- Commands ---------------------------------------------------------------

  update(params: {
    name?: string;
    body?: string;
    variables?: string[];
    category?: TemplateCategory;
  }): void {
    this.props = {
      ...this.props,
      name: params.name ?? this.props.name,
      body: params.body ?? this.props.body,
      variables: params.variables ?? this.props.variables,
      category: params.category ?? this.props.category,
      updatedAt: createTimestamp(),
    };
  }

  deactivate(): void {
    this.props = {
      ...this.props,
      isActive: false,
      updatedAt: createTimestamp(),
    };
  }

  activate(): void {
    this.props = {
      ...this.props,
      isActive: true,
      updatedAt: createTimestamp(),
    };
  }
}
