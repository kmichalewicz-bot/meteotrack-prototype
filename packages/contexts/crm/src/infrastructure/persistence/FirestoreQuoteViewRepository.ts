import type { Firestore } from 'firebase-admin/firestore';
import type { QuoteId, Timestamp } from '@meteotrack/shared-kernel';
import { createQuoteId } from '@meteotrack/shared-kernel';
import { QuoteView } from '../../domain/entities/QuoteView';
import type { QuoteViewProps, DeviceType } from '../../domain/entities/QuoteView';
import { quoteViewsTopCol } from './collections';

interface QuoteViewDocument {
  quoteId: string;
  viewedAt: { seconds: number; nanoseconds: number };
  ipAddress: string | null;
  userAgent: string | null;
  deviceType: string | null;
  referrer: string | null;
}

function toDocument(view: QuoteView): QuoteViewDocument {
  return {
    quoteId: view.quoteId as string,
    viewedAt: view.viewedAt as { seconds: number; nanoseconds: number },
    ipAddress: view.ipAddress,
    userAgent: view.userAgent,
    deviceType: view.deviceType,
    referrer: view.referrer,
  };
}

function toDomain(id: string, data: QuoteViewDocument): QuoteView {
  const props: QuoteViewProps = {
    quoteId: createQuoteId(data.quoteId),
    viewedAt: data.viewedAt as Timestamp,
    ipAddress: data.ipAddress ?? null,
    userAgent: data.userAgent ?? null,
    deviceType: (data.deviceType ?? null) as DeviceType | null,
    referrer: data.referrer ?? null,
  };
  return QuoteView.reconstitute(id, props);
}

export class FirestoreQuoteViewRepository {
  constructor(private readonly db: Firestore) {}

  async save(view: QuoteView): Promise<void> {
    const col = quoteViewsTopCol(this.db);
    await col.doc(view.id).set(toDocument(view));
  }

  async listByQuote(quoteId: QuoteId): Promise<QuoteView[]> {
    const snap = await quoteViewsTopCol(this.db)
      .where('quoteId', '==', quoteId as string)
      .orderBy('viewedAt', 'desc')
      .get();
    return snap.docs.map((d) => toDomain(d.id, d.data() as QuoteViewDocument));
  }

  async countByQuote(quoteId: QuoteId): Promise<number> {
    const snap = await quoteViewsTopCol(this.db)
      .where('quoteId', '==', quoteId as string)
      .count()
      .get();
    return snap.data().count;
  }
}
