import { describe, it, expect } from 'vitest';
import { createMessageId, createConversationId, createUserId } from '@meteotrack/shared-kernel';
import { Message } from '../domain/entities/Message';

describe('Message', () => {
  describe('createOutbound', () => {
    it('creates a pending outbound message', () => {
      const msg = Message.createOutbound({
        id: createMessageId('msg-001'),
        conversationId: createConversationId('conv-001'),
        channel: 'whatsapp',
        body: 'Dzien dobry!',
        senderId: createUserId('staff-001'),
      });

      expect(msg.id).toBe('msg-001');
      expect(msg.conversationId).toBe('conv-001');
      expect(msg.direction).toBe('outbound');
      expect(msg.channel).toBe('whatsapp');
      expect(msg.body).toBe('Dzien dobry!');
      expect(msg.status).toBe('pending');
      expect(msg.senderType).toBe('staff');
      expect(msg.senderId).toBe('staff-001');
      expect(msg.mediaUrl).toBeNull();
      expect(msg.sentAt).toBeNull();
    });

    it('emits MESSAGE_SENT event', () => {
      const msg = Message.createOutbound({
        id: createMessageId('msg-002'),
        conversationId: createConversationId('conv-001'),
        channel: 'sms',
        body: 'Test',
        senderId: createUserId('staff-001'),
      });

      const events = msg.clearDomainEvents();
      expect(events).toHaveLength(1);
      expect(events[0].eventType).toBe('communication.message.sent');
    });

    it('supports mediaUrl', () => {
      const msg = Message.createOutbound({
        id: createMessageId('msg-003'),
        conversationId: createConversationId('conv-001'),
        channel: 'whatsapp',
        body: 'Mapa NDVI',
        mediaUrl: 'https://storage.googleapis.com/map.png',
        senderId: createUserId('staff-001'),
      });

      expect(msg.mediaUrl).toBe('https://storage.googleapis.com/map.png');
    });
  });

  describe('createInbound', () => {
    it('creates a delivered inbound message', () => {
      const msg = Message.createInbound({
        id: createMessageId('msg-004'),
        conversationId: createConversationId('conv-001'),
        channel: 'whatsapp',
        body: 'Potrzebuje pomocy',
        externalMessageId: 'vonage-ext-123',
      });

      expect(msg.direction).toBe('inbound');
      expect(msg.status).toBe('delivered');
      expect(msg.senderType).toBe('contact');
      expect(msg.senderId).toBeNull();
      expect(msg.externalMessageId).toBe('vonage-ext-123');
      expect(msg.sentAt).not.toBeNull();
      expect(msg.deliveredAt).not.toBeNull();
    });

    it('emits MESSAGE_RECEIVED event', () => {
      const msg = Message.createInbound({
        id: createMessageId('msg-005'),
        conversationId: createConversationId('conv-001'),
        channel: 'sms',
        body: 'Odbieram',
      });

      const events = msg.clearDomainEvents();
      expect(events).toHaveLength(1);
      expect(events[0].eventType).toBe('communication.message.received');
    });
  });

  describe('commands', () => {
    it('markSent updates status and sentAt', () => {
      const msg = Message.createOutbound({
        id: createMessageId('msg-006'),
        conversationId: createConversationId('conv-001'),
        channel: 'sms',
        body: 'Hello',
        senderId: createUserId('staff-001'),
      });

      expect(msg.status).toBe('pending');

      msg.markSent('ext-id-456');
      expect(msg.status).toBe('sent');
      expect(msg.sentAt).not.toBeNull();
      expect(msg.externalMessageId).toBe('ext-id-456');
    });

    it('markDelivered updates status and emits event', () => {
      const msg = Message.createOutbound({
        id: createMessageId('msg-007'),
        conversationId: createConversationId('conv-001'),
        channel: 'whatsapp',
        body: 'Test',
        senderId: createUserId('staff-001'),
      });
      msg.markSent();
      msg.clearDomainEvents();

      msg.markDelivered();
      expect(msg.status).toBe('delivered');
      expect(msg.deliveredAt).not.toBeNull();

      const events = msg.clearDomainEvents();
      expect(events).toHaveLength(1);
      expect(events[0].eventType).toBe('communication.message.delivered');
    });

    it('markFailed updates status and emits event', () => {
      const msg = Message.createOutbound({
        id: createMessageId('msg-008'),
        conversationId: createConversationId('conv-001'),
        channel: 'email',
        body: 'Test',
        senderId: createUserId('staff-001'),
      });
      msg.clearDomainEvents();

      msg.markFailed();
      expect(msg.status).toBe('failed');

      const events = msg.clearDomainEvents();
      expect(events).toHaveLength(1);
      expect(events[0].eventType).toBe('communication.message.failed');
    });
  });

  describe('reconstitute', () => {
    it('reconstitutes without emitting events', () => {
      const msg = Message.createOutbound({
        id: createMessageId('msg-009'),
        conversationId: createConversationId('conv-001'),
        channel: 'sms',
        body: 'Original',
        senderId: createUserId('staff-001'),
      });
      msg.markSent();
      msg.clearDomainEvents();

      const reconstituted = Message.reconstitute(msg.id, {
        conversationId: msg.conversationId,
        direction: msg.direction,
        channel: msg.channel,
        body: msg.body,
        mediaUrl: msg.mediaUrl,
        status: msg.status,
        senderType: msg.senderType,
        senderId: msg.senderId,
        externalMessageId: msg.externalMessageId,
        sentAt: msg.sentAt,
        deliveredAt: msg.deliveredAt,
        readAt: msg.readAt,
        createdAt: msg.createdAt,
      });

      expect(reconstituted.clearDomainEvents()).toHaveLength(0);
      expect(reconstituted.body).toBe('Original');
      expect(reconstituted.status).toBe('sent');
    });
  });
});
