import type { ComplianceStatus } from './types';

export const mockCompliance: ComplianceStatus = {
  ekoschema_eligible: true,
  ekoschema_enrolled: ['Rolnictwo weglowe - ekstensywne uzytkowanie TUZ', 'Biologiczna ochrona roslin', 'Retencjonowanie wody na TUZ'],
  ekoschema_available: ['Obszary z roslinami miododajnymi', 'Zroznicowana struktura upraw'],
  nitrogen_limit_kg_ha: 170, nitrogen_applied_kg_ha: 122, nitrogen_remaining_kg_ha: 48,
  cross_compliance_status: 'compliant', green_deal_readiness_pct: 72,
  next_deadline: { name: 'Wniosek ekoschema ARiMR', date: '2026-03-15', days_remaining: 40 },
};
