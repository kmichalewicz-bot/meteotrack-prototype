/**
 * Dependency Injection Tokens for Communication Context
 */
export const TOKENS = {
  // Repositories
  ConversationRepository: Symbol.for('ConversationRepository'),
  MessageRepository: Symbol.for('MessageRepository'),
  TemplateRepository: Symbol.for('TemplateRepository'),

  CallSessionRepository: Symbol.for('CallSessionRepository'),
  AgentStatusRepository: Symbol.for('AgentStatusRepository'),

  // Gateways
  MessagingGateway: Symbol.for('MessagingGateway'),
  VoiceGateway: Symbol.for('VoiceGateway'),
  SttProvider: Symbol.for('SttProvider'),
  TtsProvider: Symbol.for('TtsProvider'),
  SentimentAnalyzer: Symbol.for('SentimentAnalyzer'),

  // Messaging
  EventPublisher: Symbol.for('EventPublisher'),

  // Infrastructure
  Database: Symbol.for('Database'),
} as const;
