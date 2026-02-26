import { Entity } from '@meteotrack/shared-kernel';
import type {
  CropRotationEntryId,
  FieldId,
  Timestamp,
} from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type SeasonType = 'main' | 'cover' | 'catch' | 'stubble';

export interface CropRotationEntryProps {
  readonly fieldId: FieldId;
  readonly seasonYear: number;
  readonly seasonType: SeasonType;
  readonly cropName: string;
  readonly cropVariety: string | null;
  readonly sowingDate: Timestamp | null;
  readonly harvestDate: Timestamp | null;
  readonly yieldTonnesPerHa: number | null;
  readonly capCompliant: boolean;
  readonly notes: string | null;
}

// ---------------------------------------------------------------------------
// Entity
// ---------------------------------------------------------------------------

export class CropRotationEntry extends Entity<CropRotationEntryId> {
  private props: CropRotationEntryProps;

  private constructor(
    id: CropRotationEntryId,
    props: CropRotationEntryProps,
  ) {
    super(id);
    this.props = props;
  }

  // -- Factory: new entity ----------------------------------------------

  static create(params: {
    id: CropRotationEntryId;
    fieldId: FieldId;
    seasonYear: number;
    seasonType: SeasonType;
    cropName: string;
    cropVariety?: string | null;
    sowingDate?: Timestamp | null;
    capCompliant?: boolean;
    notes?: string | null;
  }): CropRotationEntry {
    const props: CropRotationEntryProps = {
      fieldId: params.fieldId,
      seasonYear: params.seasonYear,
      seasonType: params.seasonType,
      cropName: params.cropName,
      cropVariety: params.cropVariety ?? null,
      sowingDate: params.sowingDate ?? null,
      harvestDate: null,
      yieldTonnesPerHa: null,
      capCompliant: params.capCompliant ?? false,
      notes: params.notes ?? null,
    };

    return new CropRotationEntry(params.id, props);
  }

  // -- Factory: reconstitute from persistence ---------------------------

  static reconstitute(
    id: CropRotationEntryId,
    props: CropRotationEntryProps,
  ): CropRotationEntry {
    return new CropRotationEntry(id, props);
  }

  // -- Getters ----------------------------------------------------------

  get fieldId(): FieldId { return this.props.fieldId; }
  get seasonYear(): number { return this.props.seasonYear; }
  get seasonType(): SeasonType { return this.props.seasonType; }
  get cropName(): string { return this.props.cropName; }
  get cropVariety(): string | null { return this.props.cropVariety; }
  get sowingDate(): Timestamp | null { return this.props.sowingDate; }
  get harvestDate(): Timestamp | null { return this.props.harvestDate; }
  get yieldTonnesPerHa(): number | null {
    return this.props.yieldTonnesPerHa;
  }
  get capCompliant(): boolean { return this.props.capCompliant; }
  get notes(): string | null { return this.props.notes; }

  // -- Commands ---------------------------------------------------------

  recordHarvest(date: Timestamp, yieldTonnesPerHa: number): void {
    this.props = {
      ...this.props,
      harvestDate: date,
      yieldTonnesPerHa,
    };
  }

  updateSowingDate(date: Timestamp): void {
    this.props = {
      ...this.props,
      sowingDate: date,
    };
  }
}
