/**
 * Firestore collection path helpers for the CRM bounded context.
 *
 * Layout:
 *   crm/data/contacts/{contactId}
 *   crm/data/companies/{companyId}
 *   crm/data/deals/{dealId}
 *   crm/data/products/{productId}
 *   crm/data/quotes/{quoteId}
 *   crm/data/activities/{activityId}
 *   crm/data/pipelines/{pipelineId}
 *   crm/config                          -- singleton CRM configuration doc
 *
 * All CRM data lives under the `crm` top-level document namespace.
 */

import type { Firestore } from 'firebase-admin/firestore';

const CRM_ROOT = 'crm';

// ---------------------------------------------------------------------------
// Contacts
// ---------------------------------------------------------------------------

export function contactsCol(db: Firestore) {
  return db.collection(`${CRM_ROOT}/data/contacts`);
}

export function contactDoc(db: Firestore, contactId: string) {
  return contactsCol(db).doc(contactId);
}

// ---------------------------------------------------------------------------
// Companies
// ---------------------------------------------------------------------------

export function companiesCol(db: Firestore) {
  return db.collection(`${CRM_ROOT}/data/companies`);
}

export function companyDoc(db: Firestore, companyId: string) {
  return companiesCol(db).doc(companyId);
}

// ---------------------------------------------------------------------------
// Deals
// ---------------------------------------------------------------------------

export function dealsCol(db: Firestore) {
  return db.collection(`${CRM_ROOT}/data/deals`);
}

export function dealDoc(db: Firestore, dealId: string) {
  return dealsCol(db).doc(dealId);
}

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------

export function productsCol(db: Firestore) {
  return db.collection(`${CRM_ROOT}/data/products`);
}

export function productDoc(db: Firestore, productId: string) {
  return productsCol(db).doc(productId);
}

// ---------------------------------------------------------------------------
// Quotes
// ---------------------------------------------------------------------------

export function quotesCol(db: Firestore) {
  return db.collection(`${CRM_ROOT}/data/quotes`);
}

export function quoteDoc(db: Firestore, quoteId: string) {
  return quotesCol(db).doc(quoteId);
}

export function quoteViewsCol(db: Firestore, quoteId: string) {
  return quoteDoc(db, quoteId).collection('views');
}

/** Top-level quote views collection (enables cross-quote queries). */
export function quoteViewsTopCol(db: Firestore) {
  return db.collection(`${CRM_ROOT}/data/quote_views`);
}

// ---------------------------------------------------------------------------
// Activities
// ---------------------------------------------------------------------------

export function activitiesCol(db: Firestore) {
  return db.collection(`${CRM_ROOT}/data/activities`);
}

export function activityDoc(db: Firestore, activityId: string) {
  return activitiesCol(db).doc(activityId);
}

// ---------------------------------------------------------------------------
// Pipelines
// ---------------------------------------------------------------------------

export function pipelinesCol(db: Firestore) {
  return db.collection(`${CRM_ROOT}/data/pipelines`);
}

export function pipelineDoc(db: Firestore, pipelineId: string) {
  return pipelinesCol(db).doc(pipelineId);
}

// ---------------------------------------------------------------------------
// Leads
// ---------------------------------------------------------------------------

export function leadsCol(db: Firestore) {
  return db.collection(`${CRM_ROOT}/data/leads`);
}

export function leadDoc(db: Firestore, leadId: string) {
  return leadsCol(db).doc(leadId);
}

// ---------------------------------------------------------------------------
// CRM Config
// ---------------------------------------------------------------------------

export function crmConfigDoc(db: Firestore) {
  return db.doc(`${CRM_ROOT}/config`);
}

// ---------------------------------------------------------------------------
// Import ID Map (dedup: source + externalId → crmId)
// ---------------------------------------------------------------------------

export function importIdMapCol(db: Firestore) {
  return db.collection(`${CRM_ROOT}/data/_import_id_map`);
}

// ---------------------------------------------------------------------------
// Import Logs (history of import runs)
// ---------------------------------------------------------------------------

export function importLogsCol(db: Firestore) {
  return db.collection(`${CRM_ROOT}/data/_import_logs`);
}

// ---------------------------------------------------------------------------
// Domain Events
// ---------------------------------------------------------------------------

export function domainEventsCol(db: Firestore) {
  return db.collection('domain_events');
}
