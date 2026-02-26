import { AggregateRoot, createTimestamp } from '@meteotrack/shared-kernel';
import type {
  DomainEvent,
  SoilAnalysisId,
  FieldId,
  FarmId,
  AccountId,
  LabOrderId,
  Timestamp,
} from '@meteotrack/shared-kernel';
import type { CecClassification } from '../value-objects/CecClassification';
import type { CationSaturation, AnalysisFramework } from '../value-objects/CationSaturation';
import type { DeviationFromIdeal } from '../value-objects/DeviationFromIdeal';
import type { SoilHealthScore } from '../value-objects/SoilHealthScore';
import type { FinancialImpact } from '../value-objects/FinancialImpact';
import type { DegradationWarning } from './DegradationWarning';
import type { NarrativeInsight } from './NarrativeInsight';
import { SoilIntelligenceEvents } from '../events';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type AnalysisStatus = 'pending_lab' | 'processing' | 'ready' | 'outdated';

export type NutrientClass = 'very_low' | 'low' | 'medium' | 'high' | 'very_high';

export interface SoilAnalysisProps {
  // -- Ownership
  readonly fieldId: FieldId;
  readonly farmId: FarmId;
  readonly accountId: AccountId;
  readonly labOrderId: LabOrderId;
  readonly labName: string;
  readonly sampledAt: Timestamp;
  readonly receivedAt: Timestamp;
  readonly status: AnalysisStatus;
  readonly framework: AnalysisFramework;

  // -- Raw soil data
  readonly phKcl: number;
  readonly phKclClass: NutrientClass;
  readonly phosphorusMg: number;
  readonly phosphorusClass: NutrientClass;
  readonly potassiumMg: number;
  readonly potassiumClass: NutrientClass;
  readonly magnesiumMg: number;
  readonly magnesiumClass: NutrientClass;
  readonly organicMatterPct: number;
  readonly organicMatterClass: NutrientClass;

  // -- CEC data
  readonly cecMePer100g: number;
  readonly cecClassification: CecClassification;
  readonly cationSaturation: CationSaturation;
  readonly deviationsFromIdeal: ReadonlyArray<DeviationFromIdeal>;

  // -- Computed intelligence
  readonly soilHealthScore: SoilHealthScore | null;
  readonly degradationWarnings: ReadonlyArray<DegradationWarning>;
  readonly narrativeInsight: NarrativeInsight | null;
  readonly financialImpactTotal: FinancialImpact | null;

  // -- Metadata
  readonly createdAt: Timestamp;
  readonly updatedAt: Timestamp;
  readonly version: number;
}

// ---------------------------------------------------------------------------
// Aggregate Root
// ---------------------------------------------------------------------------

export class SoilAnalysis extends AggregateRoot<SoilAnalysisId> {
  private props: SoilAnalysisProps;

  private constructor(id: SoilAnalysisId, props: SoilAnalysisProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new entity --------------------------------------------------

  static create(params: {
    id: SoilAnalysisId;
    fieldId: FieldId;
    farmId: FarmId;
    accountId: AccountId;
    labOrderId: LabOrderId;
    labName: string;
    sampledAt: Timestamp;
    receivedAt: Timestamp;
    framework: AnalysisFramework;
    phKcl: number;
    phKclClass: NutrientClass;
    phosphorusMg: number;
    phosphorusClass: NutrientClass;
    potassiumMg: number;
    potassiumClass: NutrientClass;
    magnesiumMg: number;
    magnesiumClass: NutrientClass;
    organicMatterPct: number;
    organicMatterClass: NutrientClass;
    cecMePer100g: number;
    cecClassification: CecClassification;
    cationSaturation: CationSaturation;
  }): SoilAnalysis {
    const now = createTimestamp();

    const deviationsFromIdeal = params.cationSaturation.deviationsFromIdeal(
      params.framework,
    );

    const props: SoilAnalysisProps = {
      fieldId: params.fieldId,
      farmId: params.farmId,
      accountId: params.accountId,
      labOrderId: params.labOrderId,
      labName: params.labName,
      sampledAt: params.sampledAt,
      receivedAt: params.receivedAt,
      status: 'pending_lab',
      framework: params.framework,
      phKcl: params.phKcl,
      phKclClass: params.phKclClass,
      phosphorusMg: params.phosphorusMg,
      phosphorusClass: params.phosphorusClass,
      potassiumMg: params.potassiumMg,
      potassiumClass: params.potassiumClass,
      magnesiumMg: params.magnesiumMg,
      magnesiumClass: params.magnesiumClass,
      organicMatterPct: params.organicMatterPct,
      organicMatterClass: params.organicMatterClass,
      cecMePer100g: params.cecMePer100g,
      cecClassification: params.cecClassification,
      cationSaturation: params.cationSaturation,
      deviationsFromIdeal,
      soilHealthScore: null,
      degradationWarnings: [],
      narrativeInsight: null,
      financialImpactTotal: null,
      createdAt: now,
      updatedAt: now,
      version: 1,
    };

    const analysis = new SoilAnalysis(params.id, props);

    analysis.addDomainEvent({
      eventId: crypto.randomUUID(),
      eventType: SoilIntelligenceEvents.ANALYSIS_CREATED,
      aggregateId: params.id as string,
      aggregateType: 'SoilAnalysis',
      occurredOn: new Date().toISOString(),
      version: 1,
      fieldId: params.fieldId as string,
      farmId: params.farmId as string,
    } satisfies DomainEvent);

    return analysis;
  }

  // -- Factory: reconstitute from persistence -------------------------------

  static reconstitute(
    id: SoilAnalysisId,
    props: SoilAnalysisProps,
  ): SoilAnalysis {
    return new SoilAnalysis(id, props);
  }

  // -- Getters: Ownership ---------------------------------------------------

  get fieldId(): FieldId { return this.props.fieldId; }
  get farmId(): FarmId { return this.props.farmId; }
  get accountId(): AccountId { return this.props.accountId; }
  get labOrderId(): LabOrderId { return this.props.labOrderId; }
  get labName(): string { return this.props.labName; }
  get sampledAt(): Timestamp { return this.props.sampledAt; }
  get receivedAt(): Timestamp { return this.props.receivedAt; }
  get status(): AnalysisStatus { return this.props.status; }
  get framework(): AnalysisFramework { return this.props.framework; }

  // -- Getters: Raw soil data -----------------------------------------------

  get phKcl(): number { return this.props.phKcl; }
  get phKclClass(): NutrientClass { return this.props.phKclClass; }
  get phosphorusMg(): number { return this.props.phosphorusMg; }
  get phosphorusClass(): NutrientClass { return this.props.phosphorusClass; }
  get potassiumMg(): number { return this.props.potassiumMg; }
  get potassiumClass(): NutrientClass { return this.props.potassiumClass; }
  get magnesiumMg(): number { return this.props.magnesiumMg; }
  get magnesiumClass(): NutrientClass { return this.props.magnesiumClass; }
  get organicMatterPct(): number { return this.props.organicMatterPct; }
  get organicMatterClass(): NutrientClass { return this.props.organicMatterClass; }

  // -- Getters: CEC data ----------------------------------------------------

  get cecMePer100g(): number { return this.props.cecMePer100g; }
  get cecClassification(): CecClassification { return this.props.cecClassification; }
  get cationSaturation(): CationSaturation { return this.props.cationSaturation; }
  get deviationsFromIdeal(): ReadonlyArray<DeviationFromIdeal> { return this.props.deviationsFromIdeal; }

  // -- Getters: Computed intelligence ---------------------------------------

  get soilHealthScore(): SoilHealthScore | null { return this.props.soilHealthScore; }
  get degradationWarnings(): ReadonlyArray<DegradationWarning> { return this.props.degradationWarnings; }
  get narrativeInsight(): NarrativeInsight | null { return this.props.narrativeInsight; }
  get financialImpactTotal(): FinancialImpact | null { return this.props.financialImpactTotal; }

  // -- Getters: Metadata ----------------------------------------------------

  get createdAt(): Timestamp { return this.props.createdAt; }
  get updatedAt(): Timestamp { return this.props.updatedAt; }
  get version(): number { return this.props.version; }

  // -- Commands: Lifecycle --------------------------------------------------

  startProcessing(): void {
    this.props = {
      ...this.props,
      status: 'processing',
      updatedAt: createTimestamp(),
      version: this.props.version + 1,
    };

    this.addDomainEvent({
      eventId: crypto.randomUUID(),
      eventType: 'soil-intelligence.analysis.processing',
      aggregateId: this.id as string,
      aggregateType: 'SoilAnalysis',
      occurredOn: new Date().toISOString(),
      version: this.props.version,
      fieldId: this.props.fieldId as string,
    } satisfies DomainEvent);
  }

  completeAnalysis(params: {
    soilHealthScore: SoilHealthScore;
    degradationWarnings: ReadonlyArray<DegradationWarning>;
    narrativeInsight: NarrativeInsight | null;
    financialImpactTotal: FinancialImpact | null;
  }): void {
    this.props = {
      ...this.props,
      status: 'ready',
      soilHealthScore: params.soilHealthScore,
      degradationWarnings: params.degradationWarnings,
      narrativeInsight: params.narrativeInsight,
      financialImpactTotal: params.financialImpactTotal,
      updatedAt: createTimestamp(),
      version: this.props.version + 1,
    };

    this.addDomainEvent({
      eventId: crypto.randomUUID(),
      eventType: SoilIntelligenceEvents.ANALYSIS_READY,
      aggregateId: this.id as string,
      aggregateType: 'SoilAnalysis',
      occurredOn: new Date().toISOString(),
      version: this.props.version,
      fieldId: this.props.fieldId as string,
      farmId: this.props.farmId as string,
      numericScore: params.soilHealthScore.numericScore,
      grade: params.soilHealthScore.grade,
      warningCount: params.degradationWarnings.length,
    } satisfies DomainEvent);
  }

  markOutdated(): void {
    this.props = {
      ...this.props,
      status: 'outdated',
      updatedAt: createTimestamp(),
      version: this.props.version + 1,
    };

    this.addDomainEvent({
      eventId: crypto.randomUUID(),
      eventType: SoilIntelligenceEvents.ANALYSIS_OUTDATED,
      aggregateId: this.id as string,
      aggregateType: 'SoilAnalysis',
      occurredOn: new Date().toISOString(),
      version: this.props.version,
      fieldId: this.props.fieldId as string,
      reason: 'Newer analysis available or data stale',
    } satisfies DomainEvent);
  }

  // -- Commands: Framework switching ----------------------------------------

  switchFramework(framework: AnalysisFramework): void {
    const deviationsFromIdeal = this.props.cationSaturation.deviationsFromIdeal(framework);

    this.props = {
      ...this.props,
      framework,
      deviationsFromIdeal,
      updatedAt: createTimestamp(),
      version: this.props.version + 1,
    };
  }
}
