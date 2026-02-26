import { AggregateRoot, createTimestamp } from '@meteotrack/shared-kernel';
import type {
  QuoteId,
  DealId,
  CompanyId,
  ContactId,
  CrmProductId,
  UserId,
  Timestamp,
} from '@meteotrack/shared-kernel';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type QuoteStatus =
  | 'draft'
  | 'sent'
  | 'viewed'
  | 'accepted'
  | 'rejected'
  | 'expired'
  | 'superseded';

export interface QuoteLineItemProps {
  readonly id: string;
  readonly productId: CrmProductId;
  readonly productName: string;
  readonly description: string;
  readonly farmName: string | null;
  readonly quantity: number;
  readonly quantityUnit: string;
  readonly unitPriceNet: number;
  readonly unitCost: number | null;
  readonly discountPercent: number;
  readonly discountAmount: number;
  readonly totalNet: number;
  readonly totalCost: number | null;
  readonly marginNet: number | null;
  readonly vatRate: number;
  readonly vatAmount: number;
  readonly totalGross: number;
  readonly sortOrder: number;
}

export interface QuoteZoneProductProps {
  readonly productId: CrmProductId;
  readonly productName: string;
  readonly serviceType: string | null;
  readonly quantity: number;
  readonly unit: string;
  readonly unitPrice: number;
  readonly isPerHa: boolean;
  readonly discountType: 'percentage' | 'fixed' | 'none';
  readonly discountValue: number;
  readonly discountPercent: number;
  readonly discountAmount: number;
  readonly vatRate: number;
  readonly lineNet: number;
  readonly lineVat: number;
  readonly lineGross: number;
}

export interface QuoteZoneItemProps {
  readonly zoneId: string | null;
  readonly zoneName: string;
  readonly zoneAreaHa: number;
  readonly zoneIndex: number;
  readonly soilType: string | null;
  readonly products: QuoteZoneProductProps[];
}

export interface QuoteFieldScopeProps {
  readonly fieldId: string | null;
  readonly fieldName: string;
  readonly areaHa: number;
  readonly zones: QuoteZoneItemProps[];
  readonly subtotalNet: number;
  readonly subtotalVat: number;
  readonly subtotalGross: number;
}

export interface PaymentInstallmentProps {
  readonly name: string;
  readonly dueDate: Timestamp;
  readonly amount: number;
  readonly sortOrder: number;
}

export interface QuoteProps {
  readonly quoteNumber: string;
  readonly version: number;
  readonly dealId: DealId;
  readonly companyId: CompanyId;
  readonly contactId: ContactId;
  readonly ownerId: UserId;
  readonly title: string;
  readonly season: string;
  readonly lineItems: QuoteLineItemProps[];
  readonly fieldScopes: QuoteFieldScopeProps[];
  readonly paymentSchedule: PaymentInstallmentProps[];
  readonly subtotalNet: number;
  readonly discountType: 'percentage' | 'fixed' | 'none';
  readonly discountValue: number;
  readonly discountAmount: number;
  readonly totalNet: number;
  readonly vatAmount: number;
  readonly totalGross: number;
  readonly validUntil: Timestamp;
  readonly paymentTerms: string;
  readonly notes: string | null;
  readonly status: QuoteStatus;
  readonly sentAt: Timestamp | null;
  readonly viewedAt: Timestamp | null;
  readonly acceptedAt: Timestamp | null;
  readonly rejectedAt: Timestamp | null;
  readonly pdfUrl: string | null;
  readonly shareToken: string | null;
  readonly templateId: string;
  readonly createdAt: Timestamp;
  readonly updatedAt: Timestamp;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeEventBase(eventType: string, aggregateId: string) {
  const now = new Date();
  return {
    eventId: crypto.randomUUID(),
    eventType,
    aggregateId,
    aggregateType: 'Quote',
    occurredOn: now.toISOString(),
    occurredAt: createTimestamp(now),
    version: 1,
  };
}

function computeFieldScopeSubtotals(
  zones: QuoteZoneItemProps[],
): { subtotalNet: number; subtotalVat: number; subtotalGross: number } {
  const subtotalNet = zones.reduce(
    (sum, z) => sum + z.products.reduce((ps, p) => ps + p.lineNet, 0),
    0,
  );
  const subtotalVat = zones.reduce(
    (sum, z) => sum + z.products.reduce((ps, p) => ps + p.lineVat, 0),
    0,
  );
  return { subtotalNet, subtotalVat, subtotalGross: subtotalNet + subtotalVat };
}

/**
 * Pure helper: compute line values for a single zone product.
 * isPerHa=true → lineNet = zoneAreaHa * unitPrice; else quantity * unitPrice.
 * Then apply discount (percentage or fixed).
 */
export function computeZoneProductLine(params: {
  isPerHa: boolean;
  zoneAreaHa: number;
  quantity: number;
  unitPrice: number;
  discountType: 'percentage' | 'fixed' | 'none';
  discountValue: number;
  vatRate: number;
}): { lineNet: number; lineVat: number; lineGross: number; discountAmount: number } {
  const rawNet = params.isPerHa
    ? params.zoneAreaHa * params.unitPrice
    : params.quantity * params.unitPrice;

  let discountAmount = 0;
  if (params.discountType === 'percentage') {
    discountAmount = rawNet * (params.discountValue / 100);
  } else if (params.discountType === 'fixed') {
    discountAmount = params.discountValue;
  }

  const lineNet = rawNet - discountAmount;
  const lineVat = lineNet * params.vatRate;
  return { lineNet, lineVat, lineGross: lineNet + lineVat, discountAmount };
}

function computeTotals(
  lineItems: QuoteLineItemProps[],
  fieldScopes: QuoteFieldScopeProps[],
  discountType: 'percentage' | 'fixed' | 'none',
  discountValue: number,
) {
  const lineItemsNet = lineItems.reduce((sum, li) => sum + li.totalNet, 0);
  const fieldScopesNet = fieldScopes.reduce((sum, fs) => sum + fs.subtotalNet, 0);
  const subtotalNet = lineItemsNet + fieldScopesNet;

  let discountAmount = 0;
  if (discountType === 'percentage') {
    discountAmount = subtotalNet * (discountValue / 100);
  } else if (discountType === 'fixed') {
    discountAmount = discountValue;
  }

  const totalNet = subtotalNet - discountAmount;
  const lineItemsVat = lineItems.reduce((sum, li) => sum + li.vatAmount, 0);
  const fieldScopesVat = fieldScopes.reduce((sum, fs) => sum + fs.subtotalVat, 0);
  const vatAmount = lineItemsVat + fieldScopesVat;
  const totalGross = totalNet + vatAmount;

  return { subtotalNet, discountAmount, totalNet, vatAmount, totalGross };
}

// ---------------------------------------------------------------------------
// Aggregate Root
// ---------------------------------------------------------------------------

export class Quote extends AggregateRoot<QuoteId> {
  private props: QuoteProps;

  private constructor(id: QuoteId, props: QuoteProps) {
    super(id);
    this.props = props;
  }

  // -- Factory: new aggregate ---------------------------------------------

  static create(params: {
    id: QuoteId;
    quoteNumber: string;
    dealId: DealId;
    companyId: CompanyId;
    contactId: ContactId;
    ownerId: UserId;
    title: string;
    season: string;
    lineItems?: QuoteLineItemProps[];
    fieldScopes?: QuoteFieldScopeProps[];
    paymentSchedule?: PaymentInstallmentProps[];
    discountType?: 'percentage' | 'fixed' | 'none';
    discountValue?: number;
    validUntil: Timestamp;
    paymentTerms: string;
    notes?: string | null;
    templateId: string;
  }): Quote {
    const now = createTimestamp();
    const items = params.lineItems ?? [];
    const scopes = params.fieldScopes ?? [];
    const schedule = params.paymentSchedule ?? [];
    const dType = params.discountType ?? 'none';
    const dValue = params.discountValue ?? 0;
    const totals = computeTotals(items, scopes, dType, dValue);

    const props: QuoteProps = {
      quoteNumber: params.quoteNumber,
      version: 1,
      dealId: params.dealId,
      companyId: params.companyId,
      contactId: params.contactId,
      ownerId: params.ownerId,
      title: params.title,
      season: params.season,
      lineItems: items,
      fieldScopes: scopes,
      paymentSchedule: schedule,
      subtotalNet: totals.subtotalNet,
      discountType: dType,
      discountValue: dValue,
      discountAmount: totals.discountAmount,
      totalNet: totals.totalNet,
      vatAmount: totals.vatAmount,
      totalGross: totals.totalGross,
      validUntil: params.validUntil,
      paymentTerms: params.paymentTerms,
      notes: params.notes ?? null,
      status: 'draft',
      sentAt: null,
      viewedAt: null,
      acceptedAt: null,
      rejectedAt: null,
      pdfUrl: null,
      shareToken: null,
      templateId: params.templateId,
      createdAt: now,
      updatedAt: now,
    };

    const quote = new Quote(params.id, props);

    quote.addDomainEvent({
      ...makeEventBase('crm.quote.created', params.id as string),
      quoteId: params.id,
      quoteNumber: params.quoteNumber,
      dealId: params.dealId,
      companyId: params.companyId,
      totalGross: totals.totalGross,
    });

    return quote;
  }

  // -- Factory: reconstitute from persistence -----------------------------

  static reconstitute(id: QuoteId, props: QuoteProps): Quote {
    return new Quote(id, props);
  }

  // -- Getters ------------------------------------------------------------

  get quoteNumber(): string { return this.props.quoteNumber; }
  get version(): number { return this.props.version; }
  get dealId(): DealId { return this.props.dealId; }
  get companyId(): CompanyId { return this.props.companyId; }
  get contactId(): ContactId { return this.props.contactId; }
  get ownerId(): UserId { return this.props.ownerId; }
  get title(): string { return this.props.title; }
  get season(): string { return this.props.season; }
  get lineItems(): QuoteLineItemProps[] { return this.props.lineItems; }
  get subtotalNet(): number { return this.props.subtotalNet; }
  get discountType(): 'percentage' | 'fixed' | 'none' { return this.props.discountType; }
  get discountValue(): number { return this.props.discountValue; }
  get discountAmount(): number { return this.props.discountAmount; }
  get totalNet(): number { return this.props.totalNet; }
  get vatAmount(): number { return this.props.vatAmount; }
  get totalGross(): number { return this.props.totalGross; }
  get validUntil(): Timestamp { return this.props.validUntil; }
  get paymentTerms(): string { return this.props.paymentTerms; }
  get notes(): string | null { return this.props.notes; }
  get status(): QuoteStatus { return this.props.status; }
  get sentAt(): Timestamp | null { return this.props.sentAt; }
  get viewedAt(): Timestamp | null { return this.props.viewedAt; }
  get acceptedAt(): Timestamp | null { return this.props.acceptedAt; }
  get rejectedAt(): Timestamp | null { return this.props.rejectedAt; }
  get pdfUrl(): string | null { return this.props.pdfUrl; }
  get shareToken(): string | null { return this.props.shareToken; }
  get templateId(): string { return this.props.templateId; }
  get createdAt(): Timestamp { return this.props.createdAt; }
  get updatedAt(): Timestamp { return this.props.updatedAt; }
  get fieldScopes(): QuoteFieldScopeProps[] { return this.props.fieldScopes; }
  get paymentSchedule(): PaymentInstallmentProps[] { return this.props.paymentSchedule; }

  // -- Commands -----------------------------------------------------------

  updateDetails(params: {
    title?: string;
    season?: string;
    validUntil?: Timestamp;
    paymentTerms?: string;
    notes?: string | null;
    templateId?: string;
  }): void {
    this.props = {
      ...this.props,
      title: params.title ?? this.props.title,
      season: params.season ?? this.props.season,
      validUntil: params.validUntil ?? this.props.validUntil,
      paymentTerms: params.paymentTerms ?? this.props.paymentTerms,
      notes: params.notes !== undefined ? params.notes : this.props.notes,
      templateId: params.templateId ?? this.props.templateId,
      updatedAt: createTimestamp(),
    };
  }

  addLineItem(item: QuoteLineItemProps): void {
    const newItems = [...this.props.lineItems, item];
    const totals = computeTotals(
      newItems,
      this.props.fieldScopes,
      this.props.discountType,
      this.props.discountValue,
    );

    this.props = {
      ...this.props,
      lineItems: newItems,
      ...totals,
      updatedAt: createTimestamp(),
    };
  }

  removeLineItem(itemId: string): void {
    const newItems = this.props.lineItems.filter((li) => li.id !== itemId);
    const totals = computeTotals(
      newItems,
      this.props.fieldScopes,
      this.props.discountType,
      this.props.discountValue,
    );

    this.props = {
      ...this.props,
      lineItems: newItems,
      ...totals,
      updatedAt: createTimestamp(),
    };
  }

  updateLineItem(
    itemId: string,
    updates: Partial<QuoteLineItemProps>,
  ): void {
    const newItems = this.props.lineItems.map((li) =>
      li.id === itemId ? { ...li, ...updates } : li,
    );
    const totals = computeTotals(
      newItems,
      this.props.fieldScopes,
      this.props.discountType,
      this.props.discountValue,
    );

    this.props = {
      ...this.props,
      lineItems: newItems,
      ...totals,
      updatedAt: createTimestamp(),
    };
  }

  recalculate(): void {
    const totals = computeTotals(
      this.props.lineItems,
      this.props.fieldScopes,
      this.props.discountType,
      this.props.discountValue,
    );

    this.props = {
      ...this.props,
      ...totals,
      updatedAt: createTimestamp(),
    };
  }

  markSent(pdfUrl: string, shareToken: string): void {
    const now = createTimestamp();
    this.props = {
      ...this.props,
      status: 'sent',
      sentAt: now,
      pdfUrl,
      shareToken,
      updatedAt: now,
    };

    this.addDomainEvent({
      ...makeEventBase('crm.quote.sent', this.id as string),
      quoteId: this.id,
      quoteNumber: this.props.quoteNumber,
      companyId: this.props.companyId,
      contactId: this.props.contactId,
    });
  }

  markViewed(): void {
    const now = createTimestamp();
    this.props = {
      ...this.props,
      status: 'viewed',
      viewedAt: now,
      updatedAt: now,
    };

    this.addDomainEvent({
      ...makeEventBase('crm.quote.viewed', this.id as string),
      quoteId: this.id,
    });
  }

  markAccepted(): void {
    const now = createTimestamp();
    this.props = {
      ...this.props,
      status: 'accepted',
      acceptedAt: now,
      updatedAt: now,
    };

    this.addDomainEvent({
      ...makeEventBase('crm.quote.accepted', this.id as string),
      quoteId: this.id,
      dealId: this.props.dealId,
      totalGross: this.props.totalGross,
    });
  }

  markRejected(): void {
    const now = createTimestamp();
    this.props = {
      ...this.props,
      status: 'rejected',
      rejectedAt: now,
      updatedAt: now,
    };

    this.addDomainEvent({
      ...makeEventBase('crm.quote.rejected', this.id as string),
      quoteId: this.id,
    });
  }

  markExpired(): void {
    this.props = {
      ...this.props,
      status: 'expired',
      updatedAt: createTimestamp(),
    };
  }

  markSuperseded(): void {
    this.props = {
      ...this.props,
      status: 'superseded',
      updatedAt: createTimestamp(),
    };
  }

  setFieldScopes(scopes: QuoteFieldScopeProps[]): void {
    const recomputedScopes = scopes.map((s) => {
      const sub = computeFieldScopeSubtotals(s.zones);
      return { ...s, ...sub };
    });
    const totals = computeTotals(
      this.props.lineItems,
      recomputedScopes,
      this.props.discountType,
      this.props.discountValue,
    );

    this.props = {
      ...this.props,
      fieldScopes: recomputedScopes,
      ...totals,
      updatedAt: createTimestamp(),
    };
  }

  setPaymentSchedule(schedule: PaymentInstallmentProps[]): void {
    if (schedule.length > 0) {
      const totalPayments = schedule.reduce((s, p) => s + p.amount, 0);
      const diff = Math.abs(totalPayments - this.props.totalGross);
      if (diff > 0.01) {
        throw new Error(
          `crm.quote.payment_schedule_mismatch: Suma rat (${totalPayments.toFixed(2)}) musi byc rowna kwocie brutto (${this.props.totalGross.toFixed(2)})`,
        );
      }
    }

    this.props = {
      ...this.props,
      paymentSchedule: schedule,
      updatedAt: createTimestamp(),
    };
  }

  reassign(newOwnerId: UserId): void {
    this.props = {
      ...this.props,
      ownerId: newOwnerId,
      updatedAt: createTimestamp(),
    };
    this.addDomainEvent({
      ...makeEventBase('crm.quote.reassigned', this.id as string),
      quoteId: this.id,
      newOwnerId,
    });
  }
}
