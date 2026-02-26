/**
 * Communication Context — Value Objects
 */

export type Channel = 'whatsapp' | 'sms' | 'email';
export type MessageDirection = 'inbound' | 'outbound';
export type SenderType = 'staff' | 'contact' | 'system';
export type ConversationStatus = 'active' | 'archived' | 'closed';
export type MessageStatus = 'pending' | 'sent' | 'delivered' | 'read' | 'failed';
export type TemplateCategory = 'follow_up' | 'welcome' | 'appointment' | 'custom';

// Phase 2: Voice Calls
export type CallDirection = 'inbound' | 'outbound';
export type CallStatus = 'ringing' | 'in_progress' | 'completed' | 'failed' | 'missed';
export type SentimentLabel = 'positive' | 'neutral' | 'negative';
export type AgentAvailability = 'available' | 'busy' | 'away' | 'offline';
