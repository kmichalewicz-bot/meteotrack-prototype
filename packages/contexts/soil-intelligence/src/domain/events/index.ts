import type { Timestamp } from '@meteotrack/shared-kernel';
import type {
  FieldId,
  FarmId,
  SoilAnalysisId,
  DegradationWarningId,
  RecoveryPlanId,
  OptimizationScenarioId,
  NarrativeInsightId,
} from '@meteotrack/shared-kernel';
import type { HealthGrade } from '../value-objects/SoilHealthScore';
import type { DegradationType, WarningSeverity } from '../entities/DegradationWarning';

// ---------------------------------------------------------------------------
// Event type constants
// ---------------------------------------------------------------------------

export const SoilIntelligenceEvents = {
  ANALYSIS_CREATED: 'soil-intelligence.analysis.created',
  ANALYSIS_READY: 'soil-intelligence.analysis.ready',
  ANALYSIS_OUTDATED: 'soil-intelligence.analysis.outdated',
  SCORE_COMPUTED: 'soil-intelligence.score.computed',
  SCORE_CHANGED: 'soil-intelligence.score.changed',
  WARNING_DETECTED: 'soil-intelligence.warning.detected',
  WARNING_ACKNOWLEDGED: 'soil-intelligence.warning.acknowledged',
  ZONES_COMPUTED: 'soil-intelligence.zones.computed',
  NARRATIVE_GENERATED: 'soil-intelligence.narrative.generated',
  SCENARIO_COMPUTED: 'soil-intelligence.scenario.computed',
  RECOVERY_PLAN_CREATED: 'soil-intelligence.recovery-plan.created',
  VRA_MAP_REQUESTED: 'soil-intelligence.vra-map.requested',
  PRODUCT_BASKET_REQUESTED: 'soil-intelligence.product-basket.requested',
} as const;

// ---------------------------------------------------------------------------
// CEC-based Management Zone Type extension
// ---------------------------------------------------------------------------

export type CecManagementZoneType = 'cec_low' | 'cec_medium' | 'cec_high' | 'cec_mosaic';

// ---------------------------------------------------------------------------
// Event payload interfaces
// ---------------------------------------------------------------------------

export interface AnalysisCreatedEvent {
  readonly eventType: typeof SoilIntelligenceEvents.ANALYSIS_CREATED;
  readonly analysisId: SoilAnalysisId;
  readonly fieldId: FieldId;
  readonly farmId: FarmId;
  readonly occurredAt: Timestamp;
}

export interface AnalysisReadyEvent {
  readonly eventType: typeof SoilIntelligenceEvents.ANALYSIS_READY;
  readonly analysisId: SoilAnalysisId;
  readonly fieldId: FieldId;
  readonly farmId: FarmId;
  readonly numericScore: number;
  readonly grade: HealthGrade;
  readonly warningCount: number;
  readonly occurredAt: Timestamp;
}

export interface AnalysisOutdatedEvent {
  readonly eventType: typeof SoilIntelligenceEvents.ANALYSIS_OUTDATED;
  readonly analysisId: SoilAnalysisId;
  readonly fieldId: FieldId;
  readonly reason: string;
  readonly occurredAt: Timestamp;
}

export interface ScoreComputedEvent {
  readonly eventType: typeof SoilIntelligenceEvents.SCORE_COMPUTED;
  readonly analysisId: SoilAnalysisId;
  readonly fieldId: FieldId;
  readonly numericScore: number;
  readonly grade: HealthGrade;
  readonly occurredAt: Timestamp;
}

export interface ScoreChangedEvent {
  readonly eventType: typeof SoilIntelligenceEvents.SCORE_CHANGED;
  readonly analysisId: SoilAnalysisId;
  readonly fieldId: FieldId;
  readonly previousScore: number;
  readonly newScore: number;
  readonly previousGrade: HealthGrade;
  readonly newGrade: HealthGrade;
  readonly occurredAt: Timestamp;
}

export interface WarningDetectedEvent {
  readonly eventType: typeof SoilIntelligenceEvents.WARNING_DETECTED;
  readonly warningId: DegradationWarningId;
  readonly analysisId: SoilAnalysisId;
  readonly fieldId: FieldId;
  readonly degradationType: DegradationType;
  readonly severity: WarningSeverity;
  readonly estimatedCostPlnPerHa: number;
  readonly occurredAt: Timestamp;
}

export interface WarningAcknowledgedEvent {
  readonly eventType: typeof SoilIntelligenceEvents.WARNING_ACKNOWLEDGED;
  readonly warningId: DegradationWarningId;
  readonly fieldId: FieldId;
  readonly occurredAt: Timestamp;
}

export interface ZonesComputedEvent {
  readonly eventType: typeof SoilIntelligenceEvents.ZONES_COMPUTED;
  readonly analysisId: SoilAnalysisId;
  readonly fieldId: FieldId;
  readonly zoneCount: number;
  readonly occurredAt: Timestamp;
}

export interface NarrativeGeneratedEvent {
  readonly eventType: typeof SoilIntelligenceEvents.NARRATIVE_GENERATED;
  readonly insightId: NarrativeInsightId;
  readonly analysisId: SoilAnalysisId;
  readonly fieldId: FieldId;
  readonly tier: string;
  readonly occurredAt: Timestamp;
}

export interface ScenarioComputedEvent {
  readonly eventType: typeof SoilIntelligenceEvents.SCENARIO_COMPUTED;
  readonly scenarioId: OptimizationScenarioId;
  readonly analysisId: SoilAnalysisId;
  readonly fieldId: FieldId;
  readonly strategy: string;
  readonly roiPct: number;
  readonly occurredAt: Timestamp;
}

export interface RecoveryPlanCreatedEvent {
  readonly eventType: typeof SoilIntelligenceEvents.RECOVERY_PLAN_CREATED;
  readonly planId: RecoveryPlanId;
  readonly analysisId: SoilAnalysisId;
  readonly fieldId: FieldId;
  readonly degradationType: DegradationType;
  readonly totalCostPlnPerHa: number;
  readonly occurredAt: Timestamp;
}

export interface VraMapRequestedEvent {
  readonly eventType: typeof SoilIntelligenceEvents.VRA_MAP_REQUESTED;
  readonly analysisId: SoilAnalysisId;
  readonly fieldId: FieldId;
  readonly nutrient: string;
  readonly occurredAt: Timestamp;
}

export interface ProductBasketRequestedEvent {
  readonly eventType: typeof SoilIntelligenceEvents.PRODUCT_BASKET_REQUESTED;
  readonly analysisId: SoilAnalysisId;
  readonly fieldId: FieldId;
  readonly scenarioId: OptimizationScenarioId;
  readonly occurredAt: Timestamp;
}

// ---------------------------------------------------------------------------
// Union type
// ---------------------------------------------------------------------------

export type SoilIntelligenceDomainEvent =
  | AnalysisCreatedEvent
  | AnalysisReadyEvent
  | AnalysisOutdatedEvent
  | ScoreComputedEvent
  | ScoreChangedEvent
  | WarningDetectedEvent
  | WarningAcknowledgedEvent
  | ZonesComputedEvent
  | NarrativeGeneratedEvent
  | ScenarioComputedEvent
  | RecoveryPlanCreatedEvent
  | VraMapRequestedEvent
  | ProductBasketRequestedEvent;
