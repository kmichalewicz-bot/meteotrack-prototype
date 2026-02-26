import { createTimestamp } from '@meteotrack/shared-kernel';
import type { QuoteId, Timestamp } from '@meteotrack/shared-kernel';

export type DeviceType = 'desktop' | 'mobile' | 'tablet';

export interface QuoteViewProps {
  readonly quoteId: QuoteId;
  readonly viewedAt: Timestamp;
  readonly ipAddress: string | null;
  readonly userAgent: string | null;
  readonly deviceType: DeviceType | null;
  readonly referrer: string | null;
}

function detectDevice(ua: string | null): DeviceType | null {
  if (!ua) return null;
  if (/tablet|ipad/i.test(ua)) return 'tablet';
  if (/mobile|android|iphone/i.test(ua)) return 'mobile';
  return 'desktop';
}

export class QuoteView {
  private constructor(
    readonly id: string,
    private readonly props: QuoteViewProps,
  ) {}

  static create(params: {
    quoteId: QuoteId;
    ipAddress?: string | null;
    userAgent?: string | null;
    referrer?: string | null;
  }): QuoteView {
    const ua = params.userAgent ?? null;
    return new QuoteView(crypto.randomUUID(), {
      quoteId: params.quoteId,
      viewedAt: createTimestamp(),
      ipAddress: params.ipAddress ?? null,
      userAgent: ua,
      deviceType: detectDevice(ua),
      referrer: params.referrer ?? null,
    });
  }

  static reconstitute(id: string, props: QuoteViewProps): QuoteView {
    return new QuoteView(id, props);
  }

  get quoteId(): QuoteId { return this.props.quoteId; }
  get viewedAt(): Timestamp { return this.props.viewedAt; }
  get ipAddress(): string | null { return this.props.ipAddress; }
  get userAgent(): string | null { return this.props.userAgent; }
  get deviceType(): DeviceType | null { return this.props.deviceType; }
  get referrer(): string | null { return this.props.referrer; }
}
