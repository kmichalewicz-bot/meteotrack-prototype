import { Entity } from '@meteotrack/shared-kernel';
import type {
  NarrativeInsightId,
  FieldId,
  Timestamp,
} from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type NarrativeTier = 'headline' | 'full' | 'crop_specific';

export interface NarrativeInsightProps {
  readonly fieldId: FieldId;
  readonly tier: NarrativeTier;
  readonly headline: string;
  readonly fullNarrative: string | null;
  readonly cropSpecificNarrative: string | null;
  readonly cropName: string | null;
  readonly generatedAt: Timestamp;
  readonly modelVersion: string;
  readonly inputHash: string;
}

// ---------------------------------------------------------------------------
// Entity
// ---------------------------------------------------------------------------

export class NarrativeInsight extends Entity<NarrativeInsightId> {
  private props: NarrativeInsightProps;

  private constructor(id: NarrativeInsightId, props: NarrativeInsightProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new entity --------------------------------------------------

  static create(params: {
    id: NarrativeInsightId;
    fieldId: FieldId;
    tier: NarrativeTier;
    headline: string;
    fullNarrative: string | null;
    cropSpecificNarrative: string | null;
    cropName: string | null;
    generatedAt: Timestamp;
    modelVersion: string;
    inputHash: string;
  }): NarrativeInsight {
    const props: NarrativeInsightProps = {
      fieldId: params.fieldId,
      tier: params.tier,
      headline: params.headline,
      fullNarrative: params.fullNarrative,
      cropSpecificNarrative: params.cropSpecificNarrative,
      cropName: params.cropName,
      generatedAt: params.generatedAt,
      modelVersion: params.modelVersion,
      inputHash: params.inputHash,
    };

    return new NarrativeInsight(params.id, props);
  }

  // -- Factory: reconstitute from persistence -------------------------------

  static reconstitute(
    id: NarrativeInsightId,
    props: NarrativeInsightProps,
  ): NarrativeInsight {
    return new NarrativeInsight(id, props);
  }

  // -- Getters --------------------------------------------------------------

  get fieldId(): FieldId { return this.props.fieldId; }
  get tier(): NarrativeTier { return this.props.tier; }
  get headline(): string { return this.props.headline; }
  get fullNarrative(): string | null { return this.props.fullNarrative; }
  get cropSpecificNarrative(): string | null { return this.props.cropSpecificNarrative; }
  get cropName(): string | null { return this.props.cropName; }
  get generatedAt(): Timestamp { return this.props.generatedAt; }
  get modelVersion(): string { return this.props.modelVersion; }
  get inputHash(): string { return this.props.inputHash; }

  // -- Computed properties --------------------------------------------------

  get hasFullNarrative(): boolean {
    return this.props.fullNarrative !== null;
  }

  get hasCropSpecificNarrative(): boolean {
    return this.props.cropSpecificNarrative !== null;
  }
}
