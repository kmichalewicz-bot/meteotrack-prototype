export interface PlanCreatedEvent {
  readonly eventType: 'precision-ag.plan.created';
  readonly planId: string;
  readonly accountId: string;
  readonly fieldId: string;
  readonly season: string;
  readonly crop: string;
}

export interface PlanCalculatedEvent {
  readonly eventType: 'precision-ag.plan.calculated';
  readonly planId: string;
  readonly fieldSummary: { P2O5: number; K2O: number; MgO: number; CaO: number };
}

export interface PlanApprovedEvent {
  readonly eventType: 'precision-ag.plan.approved';
  readonly planId: string;
  readonly approvedBy: string;
}

export type PrecisionAgEvent = PlanCreatedEvent | PlanCalculatedEvent | PlanApprovedEvent;
