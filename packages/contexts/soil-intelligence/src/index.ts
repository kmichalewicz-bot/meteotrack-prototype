/**
 * @meteotrack/ctx-soil-intelligence
 *
 * CEC analysis, nutrient maps, Digital Agronomist, scenarios bounded context.
 * This is the CORE DOMAIN of the Meteotrack system.
 *
 * This context follows DDD hexagonal architecture:
 * - domain/     Pure business logic, entities, value objects, ports
 * - application/ Use cases (command & query handlers)
 * - infrastructure/ Adapters (Firestore, external APIs, Cloud Functions)
 */

// Domain - Value Objects
export {
  CationSaturation,
  CecClassification,
  DeviationFromIdeal,
  SoilHealthScore,
  FinancialImpact,
} from './domain/value-objects';

export type {
  AnalysisFramework,
  CecClass,
  CationParameter,
  DeviationSeverity,
  HealthGrade,
} from './domain/value-objects';

// Domain - Entities
export {
  SoilAnalysis,
  SamplePoint,
  CecZone,
  DegradationWarning,
  RecoveryPlan,
  OptimizationScenario,
  NarrativeInsight,
} from './domain/entities';

export type {
  AnalysisStatus,
  NutrientClass,
  SoilAnalysisProps,
  SamplePointProps,
  DosageStrategy,
  CecZoneProps,
  DegradationType,
  WarningSeverity,
  DegradationWarningProps,
  RecoveryPlanStep,
  RecoveryPlanProduct,
  RecoveryPlanProps,
  ScenarioStrategy,
  RiskLevel,
  ScenarioProduct,
  OptimizationScenarioProps,
  NarrativeTier,
  NarrativeInsightProps,
} from './domain/entities';

// Domain - Events
export {
  SoilIntelligenceEvents,
} from './domain/events';

export type {
  CecManagementZoneType,
  AnalysisCreatedEvent,
  AnalysisReadyEvent,
  AnalysisOutdatedEvent,
  ScoreComputedEvent,
  ScoreChangedEvent,
  WarningDetectedEvent,
  WarningAcknowledgedEvent,
  ZonesComputedEvent,
  NarrativeGeneratedEvent,
  ScenarioComputedEvent,
  RecoveryPlanCreatedEvent,
  VraMapRequestedEvent,
  ProductBasketRequestedEvent,
  SoilIntelligenceDomainEvent,
} from './domain/events';
