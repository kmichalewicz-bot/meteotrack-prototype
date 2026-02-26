import type { Conversation } from '../../entities/Conversation';
import type { Message } from '../../entities/Message';
import type { Template } from '../../entities/Template';
import type { ConversationId, MessageId, TemplateId, ContactId } from '@meteotrack/shared-kernel';
import type { Channel, ConversationStatus } from '../../value-objects';

// ---------------------------------------------------------------------------
// Repository Interfaces
// ---------------------------------------------------------------------------

export interface ConversationRepository {
  save(conversation: Conversation): Promise<void>;
  findById(id: ConversationId): Promise<Conversation | null>;
  search(filters: ConversationSearchFilters, limit: number, offset: number): Promise<{
    conversations: Conversation[];
    total: number;
  }>;
  findByContactAndChannel(contactId: ContactId, channel: Channel): Promise<Conversation | null>;
}

export interface ConversationSearchFilters {
  assignedTo?: string | null;
  channel?: Channel | null;
  status?: ConversationStatus | null;
  search?: string | null;
}

export interface MessageRepository {
  save(message: Message): Promise<void>;
  findById(conversationId: ConversationId, messageId: MessageId): Promise<Message | null>;
  listByConversation(conversationId: ConversationId, limit: number, offset: number): Promise<Message[]>;
}

export interface TemplateRepository {
  save(template: Template): Promise<void>;
  findById(id: TemplateId): Promise<Template | null>;
  listByChannel(channel: Channel | null, activeOnly: boolean): Promise<Template[]>;
}

// ---------------------------------------------------------------------------
// Gateway Interfaces (Anti-Corruption Layer)
// ---------------------------------------------------------------------------

export interface SendMessageRequest {
  to: string;
  channel: Channel;
  body: string;
  mediaUrl?: string | null;
}

export interface SendMessageResult {
  externalMessageId: string;
  success: boolean;
}

export interface MessagingGateway {
  send(request: SendMessageRequest): Promise<SendMessageResult>;
}

// ---------------------------------------------------------------------------
// Phase 2: Voice Call Repositories
// ---------------------------------------------------------------------------

import type { CallSession } from '../../entities/CallSession';
import type { AgentStatus } from '../../entities/AgentStatus';
import type { CallSessionId, UserId } from '@meteotrack/shared-kernel';

export interface CallSessionRepository {
  save(session: CallSession): Promise<void>;
  findById(id: CallSessionId): Promise<CallSession | null>;
  findByVonageSessionId(vonageSessionId: string): Promise<CallSession | null>;
  listByContact(contactId: ContactId, limit: number, offset: number): Promise<CallSession[]>;
  listByAgent(agentId: UserId, limit: number, offset: number): Promise<CallSession[]>;
  listRecent(limit: number, offset: number): Promise<{ sessions: CallSession[]; total: number }>;
}

export interface AgentStatusRepository {
  save(agentStatus: AgentStatus): Promise<void>;
  findByUserId(userId: UserId): Promise<AgentStatus | null>;
  listOnline(): Promise<AgentStatus[]>;
}

// ---------------------------------------------------------------------------
// Phase 2: External Gateway Interfaces
// ---------------------------------------------------------------------------

export interface InitiateCallResult {
  vonageSessionId: string;
  success: boolean;
}

export interface VoiceGateway {
  initiateCall(to: string, from: string, callbackUrl: string): Promise<InitiateCallResult>;
  endCall(sessionId: string): Promise<void>;
  getRecordingUrl(sessionId: string): Promise<string | null>;
}

// ---------------------------------------------------------------------------
// Phase 5: Streaming Voice Gateway (Cloud Run WebSocket pipeline)
// ---------------------------------------------------------------------------

export interface StreamingVoiceGateway {
  initiateStreamingCall(
    to: string,
    from: string,
    callbackUrl: string,
    mediaStreamUrl: string,
    mode: 'coaching' | 'voice_agent',
  ): Promise<InitiateCallResult>;
}

export interface SttProvider {
  transcribe(audioUrl: string, language: string): Promise<string>;
}

export interface TtsProvider {
  synthesize(text: string, voiceId: string): Promise<Buffer>;
}

// ---------------------------------------------------------------------------
// Phase 4: AI Sentiment Analysis
// ---------------------------------------------------------------------------

import type { SentimentLabel } from '../../value-objects';

export interface SentimentAnalysisResult {
  score: number;
  label: SentimentLabel;
  coachingNotes: string;
  summary: string;
}

export interface SentimentAnalyzer {
  analyze(transcript: string, context?: { contactName?: string; direction?: string }): Promise<SentimentAnalysisResult>;
}
