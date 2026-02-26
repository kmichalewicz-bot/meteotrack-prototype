import { DomainError } from '@meteotrack/shared-kernel';

export class CrmError extends DomainError {
  constructor(message: string, code: string) {
    super(message, code);
    this.name = 'CrmError';
  }
}

export class ContactNotFoundError extends CrmError {
  constructor(id: string) {
    super(`Contact with id ${id} not found`, 'CONTACT_NOT_FOUND');
    this.name = 'ContactNotFoundError';
  }
}

export class CompanyNotFoundError extends CrmError {
  constructor(id: string) {
    super(`Company with id ${id} not found`, 'COMPANY_NOT_FOUND');
    this.name = 'CompanyNotFoundError';
  }
}

export class DealNotFoundError extends CrmError {
  constructor(id: string) {
    super(`Deal with id ${id} not found`, 'DEAL_NOT_FOUND');
    this.name = 'DealNotFoundError';
  }
}

export class CrmProductNotFoundError extends CrmError {
  constructor(id: string) {
    super(`CRM product with id ${id} not found`, 'CRM_PRODUCT_NOT_FOUND');
    this.name = 'CrmProductNotFoundError';
  }
}

export class QuoteNotFoundError extends CrmError {
  constructor(id: string) {
    super(`Quote with id ${id} not found`, 'QUOTE_NOT_FOUND');
    this.name = 'QuoteNotFoundError';
  }
}

export class PipelineNotFoundError extends CrmError {
  constructor(id: string) {
    super(`Pipeline with id ${id} not found`, 'PIPELINE_NOT_FOUND');
    this.name = 'PipelineNotFoundError';
  }
}

export class InvalidDealStageTransitionError extends CrmError {
  constructor(from: string, to: string) {
    super(
      `Invalid deal stage transition from "${from}" to "${to}"`,
      'INVALID_DEAL_STAGE_TRANSITION',
    );
    this.name = 'InvalidDealStageTransitionError';
  }
}

export class QuoteAlreadySentError extends CrmError {
  constructor(quoteId: string) {
    super(
      `Quote ${quoteId} has already been sent and cannot be modified`,
      'QUOTE_ALREADY_SENT',
    );
    this.name = 'QuoteAlreadySentError';
  }
}

export class DuplicateQuoteNumberError extends CrmError {
  constructor(number: string) {
    super(`Quote number ${number} already exists`, 'DUPLICATE_QUOTE_NUMBER');
    this.name = 'DuplicateQuoteNumberError';
  }
}

export class InvalidPipelineStageError extends CrmError {
  constructor(message: string) {
    super(message, 'INVALID_PIPELINE_STAGE');
    this.name = 'InvalidPipelineStageError';
  }
}

export class LeadNotFoundError extends CrmError {
  constructor(id: string) {
    super(`Lead with id ${id} not found`, 'LEAD_NOT_FOUND');
    this.name = 'LeadNotFoundError';
  }
}

export class InvalidLeadStatusTransitionError extends CrmError {
  constructor(from: string, to: string) {
    super(
      `Invalid lead status transition from "${from}" to "${to}"`,
      'INVALID_LEAD_STATUS_TRANSITION',
    );
    this.name = 'InvalidLeadStatusTransitionError';
  }
}
