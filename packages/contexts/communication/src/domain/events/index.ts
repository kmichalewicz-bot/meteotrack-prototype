/**
 * Communication Context — Domain Events
 *
 * Events emitted by communication aggregates.
 * Published to shared `domain_events` collection with `_context: 'communication'`.
 */

// ---------------------------------------------------------------------------
// Conversation Events
// ---------------------------------------------------------------------------

export const CONVERSATION_CREATED = 'communication.conversation.created';
export const CONVERSATION_CLOSED = 'communication.conversation.closed';
export const CONVERSATION_ARCHIVED = 'communication.conversation.archived';

// ---------------------------------------------------------------------------
// Message Events
// ---------------------------------------------------------------------------

export const MESSAGE_SENT = 'communication.message.sent';
export const MESSAGE_RECEIVED = 'communication.message.received';
export const MESSAGE_DELIVERED = 'communication.message.delivered';
export const MESSAGE_READ = 'communication.message.read';
export const MESSAGE_FAILED = 'communication.message.failed';

// ---------------------------------------------------------------------------
// Call Session Events
// ---------------------------------------------------------------------------

export const CALL_INITIATED = 'communication.call.initiated';
export const CALL_STARTED = 'communication.call.started';
export const CALL_COMPLETED = 'communication.call.completed';
export const CALL_FAILED = 'communication.call.failed';
export const CALL_MISSED = 'communication.call.missed';
export const CALL_TRANSCRIBED = 'communication.call.transcribed';
export const CALL_SENTIMENT_ANALYZED = 'communication.call.sentiment_analyzed';

// ---------------------------------------------------------------------------
// Agent Status Events
// ---------------------------------------------------------------------------

export const AGENT_STATUS_CHANGED = 'communication.agent.status_changed';
