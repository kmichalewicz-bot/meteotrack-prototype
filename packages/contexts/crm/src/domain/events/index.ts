export {
  ContactCreated,
  ContactUpdated,
  ContactArchived,
} from './ContactEvents';
export type {
  ContactCreatedPayload,
  ContactUpdatedPayload,
  ContactArchivedPayload,
} from './ContactEvents';

export {
  CompanyCreated,
  CompanyUpdated,
  CompanyArchived,
} from './CompanyEvents';
export type {
  CompanyCreatedPayload,
  CompanyUpdatedPayload,
  CompanyArchivedPayload,
} from './CompanyEvents';

export {
  DealCreated,
  DealUpdated,
  DealStageMoved,
  DealWon,
  DealLost,
  DealSeasonalHold,
} from './DealEvents';
export type {
  DealCreatedPayload,
  DealUpdatedPayload,
  DealStageMovedPayload,
  DealWonPayload,
  DealLostPayload,
  DealSeasonalHoldPayload,
} from './DealEvents';

export {
  QuoteCreated,
  QuoteUpdated,
  QuoteSent,
  QuoteViewed,
  QuoteAccepted,
  QuoteRejected,
} from './QuoteEvents';
export type {
  QuoteCreatedPayload,
  QuoteUpdatedPayload,
  QuoteSentPayload,
  QuoteViewedPayload,
  QuoteAcceptedPayload,
  QuoteRejectedPayload,
} from './QuoteEvents';

export { ActivityCreated } from './ActivityEvents';
export type { ActivityType, ActivityCreatedPayload } from './ActivityEvents';

export {
  LeadCreated,
  LeadUpdated,
  LeadQualified,
  LeadRejected,
  LeadConverted,
} from './LeadEvents';
export type {
  LeadCreatedPayload,
  LeadUpdatedPayload,
  LeadQualifiedPayload,
  LeadRejectedPayload,
  LeadConvertedPayload,
} from './LeadEvents';

// ---------------------------------------------------------------------------
// Union type — import classes locally so they're in scope for the type alias
// (re-exports alone don't bring names into local scope with isolatedModules)
// ---------------------------------------------------------------------------

import type { ContactCreated } from './ContactEvents';
import type { ContactUpdated } from './ContactEvents';
import type { ContactArchived } from './ContactEvents';
import type { CompanyCreated } from './CompanyEvents';
import type { CompanyUpdated } from './CompanyEvents';
import type { CompanyArchived } from './CompanyEvents';
import type { DealCreated } from './DealEvents';
import type { DealUpdated } from './DealEvents';
import type { DealStageMoved } from './DealEvents';
import type { DealWon } from './DealEvents';
import type { DealLost } from './DealEvents';
import type { DealSeasonalHold } from './DealEvents';
import type { QuoteCreated } from './QuoteEvents';
import type { QuoteUpdated } from './QuoteEvents';
import type { QuoteSent } from './QuoteEvents';
import type { QuoteViewed } from './QuoteEvents';
import type { QuoteAccepted } from './QuoteEvents';
import type { QuoteRejected } from './QuoteEvents';
import type { ActivityCreated } from './ActivityEvents';
import type { LeadCreated } from './LeadEvents';
import type { LeadUpdated } from './LeadEvents';
import type { LeadQualified } from './LeadEvents';
import type { LeadRejected } from './LeadEvents';
import type { LeadConverted } from './LeadEvents';

/** Union type of all CRM domain event classes. */
export type CrmDomainEvent =
  | ContactCreated
  | ContactUpdated
  | ContactArchived
  | CompanyCreated
  | CompanyUpdated
  | CompanyArchived
  | DealCreated
  | DealUpdated
  | DealStageMoved
  | DealWon
  | DealLost
  | DealSeasonalHold
  | QuoteCreated
  | QuoteUpdated
  | QuoteSent
  | QuoteViewed
  | QuoteAccepted
  | QuoteRejected
  | ActivityCreated
  | LeadCreated
  | LeadUpdated
  | LeadQualified
  | LeadRejected
  | LeadConverted;
