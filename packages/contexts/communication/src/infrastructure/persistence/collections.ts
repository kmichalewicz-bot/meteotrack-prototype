/**
 * Firestore collection path helpers for the Communication bounded context.
 *
 * Layout:
 *   communication/data/conversations/{conversationId}
 *   communication/data/conversations/{conversationId}/messages/{messageId}
 *   communication/data/templates/{templateId}
 */

import type { Firestore } from 'firebase-admin/firestore';

const COMM_ROOT = 'communication';

// ---------------------------------------------------------------------------
// Conversations
// ---------------------------------------------------------------------------

export function conversationsCol(db: Firestore) {
  return db.collection(`${COMM_ROOT}/data/conversations`);
}

export function conversationDoc(db: Firestore, conversationId: string) {
  return conversationsCol(db).doc(conversationId);
}

// ---------------------------------------------------------------------------
// Messages (subcollection under conversation)
// ---------------------------------------------------------------------------

export function messagesCol(db: Firestore, conversationId: string) {
  return conversationDoc(db, conversationId).collection('messages');
}

export function messageDoc(db: Firestore, conversationId: string, messageId: string) {
  return messagesCol(db, conversationId).doc(messageId);
}

// ---------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------

export function templatesCol(db: Firestore) {
  return db.collection(`${COMM_ROOT}/data/templates`);
}

export function templateDoc(db: Firestore, templateId: string) {
  return templatesCol(db).doc(templateId);
}

// ---------------------------------------------------------------------------
// Domain Events (shared collection)
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Call Sessions
// ---------------------------------------------------------------------------

export function callSessionsCol(db: Firestore) {
  return db.collection(`${COMM_ROOT}/data/call_sessions`);
}

export function callSessionDoc(db: Firestore, callSessionId: string) {
  return callSessionsCol(db).doc(callSessionId);
}

// ---------------------------------------------------------------------------
// Agent Statuses
// ---------------------------------------------------------------------------

export function agentStatusesCol(db: Firestore) {
  return db.collection(`${COMM_ROOT}/data/agent_statuses`);
}

export function agentStatusDoc(db: Firestore, userId: string) {
  return agentStatusesCol(db).doc(userId);
}

// ---------------------------------------------------------------------------
// Domain Events (shared collection)
// ---------------------------------------------------------------------------

export function domainEventsCol(db: Firestore) {
  return db.collection('domain_events');
}
