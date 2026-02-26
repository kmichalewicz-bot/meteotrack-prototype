import { DomainError } from '@meteotrack/shared-kernel';

export class CommunicationError extends DomainError {
  constructor(message: string, code: string) {
    super(message, code);
    this.name = 'CommunicationError';
  }
}

export class ConversationNotFoundError extends CommunicationError {
  constructor(id: string) {
    super(`Conversation with id ${id} not found`, 'CONVERSATION_NOT_FOUND');
    this.name = 'ConversationNotFoundError';
  }
}

export class MessageNotFoundError extends CommunicationError {
  constructor(id: string) {
    super(`Message with id ${id} not found`, 'MESSAGE_NOT_FOUND');
    this.name = 'MessageNotFoundError';
  }
}

export class TemplateNotFoundError extends CommunicationError {
  constructor(id: string) {
    super(`Template with id ${id} not found`, 'TEMPLATE_NOT_FOUND');
    this.name = 'TemplateNotFoundError';
  }
}

export class ChannelUnavailableError extends CommunicationError {
  constructor(channel: string) {
    super(`Channel ${channel} is currently unavailable`, 'CHANNEL_UNAVAILABLE');
    this.name = 'ChannelUnavailableError';
  }
}

export class ConversationClosedError extends CommunicationError {
  constructor(id: string) {
    super(`Conversation ${id} is closed and cannot receive messages`, 'CONVERSATION_CLOSED');
    this.name = 'ConversationClosedError';
  }
}

export class CallSessionNotFoundError extends CommunicationError {
  constructor(id: string) {
    super(`Call session with id ${id} not found`, 'CALL_SESSION_NOT_FOUND');
    this.name = 'CallSessionNotFoundError';
  }
}

export class CallAlreadyInProgressError extends CommunicationError {
  constructor(agentId: string) {
    super(`Agent ${agentId} already has a call in progress`, 'CALL_ALREADY_IN_PROGRESS');
    this.name = 'CallAlreadyInProgressError';
  }
}

export class AgentNotAvailableError extends CommunicationError {
  constructor(agentId: string) {
    super(`Agent ${agentId} is not available`, 'AGENT_NOT_AVAILABLE');
    this.name = 'AgentNotAvailableError';
  }
}

export class VoiceGatewayError extends CommunicationError {
  constructor(message: string) {
    super(message, 'VOICE_GATEWAY_ERROR');
    this.name = 'VoiceGatewayError';
  }
}
