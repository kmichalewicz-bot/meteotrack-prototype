import { onCall } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { requireAuth, resolveAccountId, getDb, mapDomainError, requireFarmPermission } from './helpers';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';

/** Convert all Firestore Timestamp fields in a doc to ISO strings */
function serializeTimestamps(obj: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val instanceof Timestamp) {
      result[key] = val.toDate().toISOString();
    } else if (val && typeof val === 'object' && '_seconds' in (val as Record<string, unknown>)) {
      const s = (val as Record<string, unknown>)._seconds as number;
      result[key] = new Date(s * 1000).toISOString();
    } else {
      result[key] = val;
    }
  }
  return result;
}

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

function farmBase(accountId: string, farmId: string) {
  return `accounts/${accountId}/farms/${farmId}`;
}

// ---------------------------------------------------------------------------
// createInvoice — saves an OCR/manual invoice to Firestore
// ---------------------------------------------------------------------------

export const createInvoice = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as {
        farm_id: string;
        invoice_number: string;
        invoice_date: string;
        supplier_name: string;
        supplier_nip: string;
        total_net: number;
        total_vat: number;
        total_gross: number;
        source: string;
        ocr_confidence?: number;
        items: Array<{
          product_name: string;
          quantity: number;
          unit: string;
          unit_price_net: number;
          total_net: number;
          vat_rate: string;
          total_gross: number;
          guessed_category: string;
          status: string;
          match_confidence: number;
        }>;
      };

      requireFarmPermission(request, data.farm_id, 'farm.inventory.create');

      const base = farmBase(accountId as string, data.farm_id);
      const now = FieldValue.serverTimestamp();

      const invoiceRef = db.collection(`${base}/invoices`).doc();
      await invoiceRef.set({
        invoice_number: data.invoice_number,
        invoice_date: data.invoice_date,
        supplier_name: data.supplier_name,
        supplier_nip: data.supplier_nip || null,
        total_net: data.total_net,
        total_vat: data.total_vat,
        total_gross: data.total_gross,
        source: data.source || 'ocr',
        status: 'pending_review',
        ocr_confidence: data.ocr_confidence ?? null,
        items: data.items.map((item) => ({
          product_name: item.product_name,
          quantity: item.quantity || 0,
          unit: item.unit || 'szt',
          unit_price: item.unit_price_net || 0,
          total_net: item.total_net || 0,
          vat_rate: item.vat_rate || '23%',
          total_gross: item.total_gross || 0,
          category: item.guessed_category || 'other',
          status: item.status || 'review',
          match_confidence: item.match_confidence || 0,
        })),
        created_at: now,
        updated_at: now,
      });

      return { success: true, invoice_id: invoiceRef.id };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// getInvoices
// ---------------------------------------------------------------------------

export const getInvoices = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as { farm_id: string; status?: string };

      requireFarmPermission(request, data.farm_id, 'farm.inventory.read');

      const base = farmBase(accountId as string, data.farm_id);

      let query = db
        .collection(`${base}/invoices`)
        .orderBy('invoice_date', 'desc') as FirebaseFirestore.Query;

      if (data.status) {
        query = query.where('status', '==', data.status);
      }

      const snap = await query.get();
      const invoices = snap.docs.map((d) => ({ id: d.id, ...serializeTimestamps(d.data()) }));

      return { invoices };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// approveInvoice — approves invoice and adds matched items to stock
// ---------------------------------------------------------------------------

export const approveInvoice = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as { farm_id: string; invoice_id: string };

      requireFarmPermission(request, data.farm_id, 'farm.inventory.update');

      const base = farmBase(accountId as string, data.farm_id);
      const invoiceRef = db.doc(`${base}/invoices/${data.invoice_id}`);
      const invoiceSnap = await invoiceRef.get();

      if (!invoiceSnap.exists) {
        throw new Error(`Invoice ${data.invoice_id} not found`);
      }

      const invoiceData = invoiceSnap.data()!;
      const items = invoiceData.items as Array<{
        product_name: string;
        matched_product_name?: string;
        quantity: number;
        unit: string;
        unit_price: number;
        total_gross: number;
        status: string;
        category?: string;
      }>;

      const now = FieldValue.serverTimestamp();
      const batch = db.batch();

      const addedItemIds: string[] = [];

      for (const item of items) {
        if (item.status === 'rejected') continue;

        const productName = item.matched_product_name || item.product_name;
        const category = item.category || 'other';
        const totalValue = item.quantity * item.unit_price;

        const itemRef = db.collection(`${base}/inventory_items`).doc();
        const movRef = db.collection(`${base}/stock_movements`).doc();

        batch.set(itemRef, {
          product_name: productName,
          category,
          quantity: item.quantity,
          unit: item.unit,
          unit_cost: item.unit_price,
          total_value: totalValue,
          storage_location_id: null,
          supplier_name: invoiceData.supplier_name ?? null,
          batch_number: null,
          expiry_date: null,
          low_stock_threshold: null,
          notes: `Z faktury ${invoiceData.invoice_number}`,
          created_at: now,
          updated_at: now,
        });

        batch.set(movRef, {
          inventory_item_id: itemRef.id,
          product_name: productName,
          category,
          direction: 'in',
          quantity: item.quantity,
          unit: item.unit,
          unit_cost: item.unit_price,
          total_cost: totalValue,
          source_type: 'invoice',
          invoice_number: invoiceData.invoice_number ?? null,
          supplier_name: invoiceData.supplier_name ?? null,
          notes: `Zatwierdzone z faktury ${invoiceData.invoice_number}`,
          created_at: now,
        });

        addedItemIds.push(itemRef.id);
      }

      batch.update(invoiceRef, {
        status: 'approved',
        approved_at: now,
        updated_at: now,
      });

      await batch.commit();

      return { success: true, itemsAdded: addedItemIds.length, itemIds: addedItemIds };
    } catch (err) {
      mapDomainError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// rejectInvoice
// ---------------------------------------------------------------------------

export const rejectInvoice = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireAuth(request);
      const accountId = resolveAccountId(request);
      const db = getDb();

      const data = request.data as { farm_id: string; invoice_id: string; reason?: string };

      requireFarmPermission(request, data.farm_id, 'farm.inventory.update');

      const base = farmBase(accountId as string, data.farm_id);
      const now = FieldValue.serverTimestamp();

      await db.doc(`${base}/invoices/${data.invoice_id}`).update({
        status: 'rejected',
        rejection_reason: data.reason ?? null,
        updated_at: now,
      });

      return { success: true };
    } catch (err) {
      mapDomainError(err);
    }
  },
);
