import { onCall } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { requireAuth, resolveAccountId, getDb, mapDomainError, requireFarmPermission } from './helpers';
import { FieldValue } from 'firebase-admin/firestore';
import { KsefClient } from '../external/ksefClient';
import type { KsefConfig, KsefParsedInvoice } from '../external/ksefClient';

function farmBase(accountId: string, farmId: string) {
  return `accounts/${accountId}/farms/${farmId}`;
}

// Simple fuzzy match: check if product name from invoice matches existing inventory
function matchProduct(
  invoiceName: string,
  existingProducts: Array<{ id: string; product_name: string; category: string }>,
): { name: string; confidence: number; category: string } | null {
  const normalized = invoiceName.toLowerCase().trim();

  for (const product of existingProducts) {
    const existing = product.product_name.toLowerCase().trim();
    // Exact match
    if (normalized === existing || normalized.includes(existing) || existing.includes(normalized)) {
      return { name: product.product_name, confidence: 0.95, category: product.category };
    }
    // Check if first significant word matches
    const invoiceWords = normalized.split(/\s+/).filter(w => w.length > 3);
    const existingWords = existing.split(/\s+/).filter(w => w.length > 3);
    const commonWords = invoiceWords.filter(w => existingWords.some(ew => ew.includes(w) || w.includes(ew)));
    if (commonWords.length >= 2) {
      return { name: product.product_name, confidence: 0.8, category: product.category };
    }
    if (commonWords.length === 1 && invoiceWords.length <= 2) {
      return { name: product.product_name, confidence: 0.6, category: product.category };
    }
  }
  return null;
}

// Guess category from product name
function guessCategory(name: string): string {
  const lower = name.toLowerCase();
  if (/diesel|olej nap|on |benzyna|pb95|pb98|lpg|adblue/i.test(lower)) return 'fuel';
  if (/nawoz|polifoska|saletra|mocznik|fosforan|potas/i.test(lower)) return 'fertilizer';
  if (/nasion|pszenica|rzepak|kukurydza|jeczmien|owies|soja/i.test(lower)) return 'seed';
  if (/herbicyd|fungicyd|insektycyd|roundup|atlantis|prosaro|ochrony/i.test(lower)) return 'pesticide';
  if (/filtr|pasek|lozysk|srub|nakr|olej silnik|smar/i.test(lower)) return 'spare_parts';
  return 'other';
}

// ---------------------------------------------------------------------------
// saveKsefConfig — stores KSeF credentials for a farm
// ---------------------------------------------------------------------------

export const saveKsefConfig = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        farm_id: string;
        nip: string;
        token: string;
        environment?: 'test' | 'production';
      };

      requireFarmPermission(request, data.farm_id, 'farm.settings.update');

      const base = farmBase(accountId as string, data.farm_id);
      await db.doc(`${base}/settings/ksef`).set({
        nip: data.nip,
        token: data.token,
        environment: data.environment ?? 'test',
        updated_at: FieldValue.serverTimestamp(),
      }, { merge: true });

      return { success: true };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// getKsefConfig — reads KSeF credentials (masked token)
// ---------------------------------------------------------------------------

export const getKsefConfig = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as { farm_id: string };

      requireFarmPermission(request, data.farm_id, 'farm.settings.read');

      const base = farmBase(accountId as string, data.farm_id);
      const doc = await db.doc(`${base}/settings/ksef`).get();

      if (!doc.exists) {
        return { configured: false, nip: null, environment: null };
      }

      const d = doc.data()!;
      const token = d.token as string;
      return {
        configured: true,
        nip: d.nip,
        environment: d.environment ?? 'test',
        tokenMasked: token ? `${token.substring(0, 8)}...${token.substring(token.length - 4)}` : null,
      };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// syncKsef — connects to KSeF, fetches new invoices, stores them
// ---------------------------------------------------------------------------

export const syncKsef = onCall(
  { region: 'europe-west1', timeoutSeconds: 120 },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        farm_id: string;
        date_from?: string;
        date_to?: string;
      };

      requireFarmPermission(request, data.farm_id, 'farm.inventory.create');

      const base = farmBase(accountId as string, data.farm_id);

      // 1. Load KSeF config
      const configDoc = await db.doc(`${base}/settings/ksef`).get();
      if (!configDoc.exists) {
        throw new Error('KSeF nie skonfigurowany. Najpierw podaj NIP i token w ustawieniach.');
      }
      const ksefConfig = configDoc.data() as KsefConfig;

      // 2. Load existing products for matching
      const itemsSnap = await db.collection(`${base}/inventory_items`).get();
      const existingProducts = itemsSnap.docs.map((d) => ({
        id: d.id,
        product_name: d.data().product_name as string,
        category: d.data().category as string,
      }));

      // 3. Load existing invoice KSeF reference numbers to avoid duplicates
      const existingInvoicesSnap = await db.collection(`${base}/invoices`)
        .where('ksef_reference_number', '!=', null)
        .get();
      const existingKsefRefs = new Set(
        existingInvoicesSnap.docs.map((d) => d.data().ksef_reference_number as string),
      );

      // 4. Initialize KSeF session
      const client = new KsefClient(ksefConfig);
      await client.initSession();

      // 5. Query invoices (default: last 30 days)
      const now = new Date();
      const dateFrom = data.date_from ?? new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const dateTo = data.date_to ?? now.toISOString();

      const headers = await client.queryInvoices(dateFrom, dateTo);

      // 6. Filter out already-synced invoices
      const newHeaders = headers.filter((h) => !existingKsefRefs.has(h.ksefReferenceNumber));

      if (newHeaders.length === 0) {
        await client.terminateSession();
        return { synced: 0, total: headers.length, message: 'Brak nowych faktur' };
      }

      // 7. Download and parse each new invoice
      const parsed: KsefParsedInvoice[] = [];
      for (const header of newHeaders.slice(0, 20)) { // limit to 20 per sync
        try {
          const xml = await client.getInvoice(header.ksefReferenceNumber);
          const invoice = client.parseInvoiceXml(xml, header.ksefReferenceNumber);
          parsed.push(invoice);
        } catch {
          // Skip invalid invoices, continue with rest
        }
      }

      // 8. Store in Firestore
      const batch = db.batch();
      const now2 = FieldValue.serverTimestamp();

      for (const invoice of parsed) {
        const invoiceRef = db.collection(`${base}/invoices`).doc();

        const items = invoice.lines.map((line) => {
          const match = matchProduct(line.productName, existingProducts);
          return {
            product_name: line.productName,
            matched_product_name: match?.name ?? null,
            match_confidence: match?.confidence ?? null,
            quantity: line.quantity,
            unit: line.unit,
            unit_price: line.unitPrice,
            total_gross: line.grossValue,
            status: match && match.confidence >= 0.9 ? 'matched' : match ? 'review' : 'review',
            category: match?.category ?? guessCategory(line.productName),
          };
        });

        batch.set(invoiceRef, {
          ksef_reference_number: invoice.ksefReferenceNumber,
          invoice_number: invoice.invoiceNumber,
          supplier_name: invoice.supplierName,
          supplier_nip: invoice.supplierNip,
          invoice_date: invoice.issueDate,
          total_net: invoice.netTotal,
          total_vat: invoice.vatTotal,
          total_gross: invoice.grossTotal,
          currency: invoice.currency,
          source: 'ksef',
          status: 'pending_review',
          items,
          created_at: now2,
          updated_at: now2,
        });
      }

      await batch.commit();

      // 9. Terminate session
      await client.terminateSession();

      return {
        synced: parsed.length,
        total: headers.length,
        skipped: headers.length - newHeaders.length,
        message: `Zsynchronizowano ${parsed.length} nowych faktur z KSeF`,
      };
    } catch (err) {
      mapDomainError(err);
    }
  },
);
