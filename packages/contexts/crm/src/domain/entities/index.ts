export { Contact } from './Contact';
export type { ContactProps, ContactStatus, PreferredContactMethod } from './Contact';
export type { ContactRoleType } from './Contact';

export { Company } from './Company';
export type { CompanyProps, CompanyStatus, LegalEntityType, AddressProps } from './Company';

export { Deal } from './Deal';
export type { DealProps, DealStatus, DealLineItemProps } from './Deal';

export { Pipeline } from './Pipeline';
export type { PipelineProps, PipelineStageProps, PipelineStageType } from './Pipeline';

export { CrmProduct } from './CrmProduct';
export type {
  CrmProductProps,
  CrmProductCategory,
  PricingModel,
  CostComponentType,
  CostComponentProps,
  SeasonAvailability,
  PriceTierProps,
} from './CrmProduct';

export { Quote } from './Quote';
export type { QuoteProps, QuoteStatus, QuoteLineItemProps } from './Quote';

export { Activity } from './Activity';
export type { ActivityProps, ActivityType, ActivitySource } from './Activity';

export { Lead } from './Lead';
export type { LeadProps, LeadSource, LeadPipelineStatus, ConversationRef, LeadConversionResult } from './Lead';
