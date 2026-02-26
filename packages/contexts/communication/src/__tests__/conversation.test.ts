import { describe, it, expect } from 'vitest';
import { createConversationId, createContactId, createUserId } from '@meteotrack/shared-kernel';
import { Conversation } from '../domain/entities/Conversation';

describe('Conversation', () => {
  const baseParams = {
    id: createConversationId('conv-001'),
    contactId: createContactId('contact-001'),
    contactName: 'Jan Kowalski',
    contactPhone: '+48601234567',
    channel: 'whatsapp' as const,
  };

  describe('create', () => {
    it('creates a new active conversation', () => {
      const conv = Conversation.create(baseParams);

      expect(conv.id).toBe('conv-001');
      expect(conv.contactId).toBe('contact-001');
      expect(conv.contactName).toBe('Jan Kowalski');
      expect(conv.contactPhone).toBe('+48601234567');
      expect(conv.channel).toBe('whatsapp');
      expect(conv.status).toBe('active');
      expect(conv.unreadCount).toBe(0);
      expect(conv.lastMessageAt).toBeNull();
      expect(conv.lastMessagePreview).toBeNull();
      expect(conv.assignedTo).toBeNull();
      expect(conv.tags).toEqual([]);
    });

    it('emits ConversationCreated event', () => {
      const conv = Conversation.create(baseParams);
      const events = conv.clearDomainEvents();

      expect(events).toHaveLength(1);
      expect(events[0].eventType).toBe('communication.conversation.created');
      expect(events[0].aggregateType).toBe('Conversation');
    });

    it('accepts optional assignedTo and tags', () => {
      const conv = Conversation.create({
        ...baseParams,
        assignedTo: createUserId('staff-001'),
        tags: ['vip', 'spring-2026'],
      });

      expect(conv.assignedTo).toBe('staff-001');
      expect(conv.tags).toEqual(['vip', 'spring-2026']);
    });
  });

  describe('commands', () => {
    it('recordOutboundMessage updates lastMessage fields', () => {
      const conv = Conversation.create(baseParams);
      conv.recordOutboundMessage('Dzien dobry, jak mogę pomóc?');

      expect(conv.lastMessagePreview).toBe('Dzien dobry, jak mogę pomóc?');
      expect(conv.lastMessageAt).not.toBeNull();
      expect(conv.unreadCount).toBe(0); // outbound doesn't increment unread
    });

    it('recordInboundMessage increments unread count', () => {
      const conv = Conversation.create(baseParams);
      conv.recordInboundMessage('Potrzebuję badania gleby');

      expect(conv.lastMessagePreview).toBe('Potrzebuję badania gleby');
      expect(conv.unreadCount).toBe(1);
    });

    it('markRead resets unread count', () => {
      const conv = Conversation.create(baseParams);
      conv.recordInboundMessage('Msg 1');
      conv.recordInboundMessage('Msg 2');
      expect(conv.unreadCount).toBe(2);

      conv.markRead();
      expect(conv.unreadCount).toBe(0);
    });

    it('close changes status and emits event', () => {
      const conv = Conversation.create(baseParams);
      conv.clearDomainEvents();

      conv.close();

      expect(conv.status).toBe('closed');
      const events = conv.clearDomainEvents();
      expect(events).toHaveLength(1);
      expect(events[0].eventType).toBe('communication.conversation.closed');
    });

    it('archive changes status and emits event', () => {
      const conv = Conversation.create(baseParams);
      conv.clearDomainEvents();

      conv.archive();

      expect(conv.status).toBe('archived');
      const events = conv.clearDomainEvents();
      expect(events).toHaveLength(1);
      expect(events[0].eventType).toBe('communication.conversation.archived');
    });

    it('assignTo updates assignedTo', () => {
      const conv = Conversation.create(baseParams);
      conv.assignTo(createUserId('staff-002'));

      expect(conv.assignedTo).toBe('staff-002');
    });

    it('addTag adds unique tags', () => {
      const conv = Conversation.create(baseParams);
      conv.addTag('vip');
      conv.addTag('vip'); // duplicate
      conv.addTag('urgent');

      expect(conv.tags).toEqual(['vip', 'urgent']);
    });
  });

  describe('reconstitute', () => {
    it('reconstitutes from persistence without emitting events', () => {
      const conv = Conversation.create(baseParams);
      const events = conv.clearDomainEvents();
      expect(events.length).toBeGreaterThan(0);

      const reconstituted = Conversation.reconstitute(conv.id, {
        contactId: conv.contactId,
        contactName: conv.contactName,
        contactPhone: conv.contactPhone,
        channel: conv.channel,
        status: conv.status,
        lastMessageAt: conv.lastMessageAt,
        lastMessagePreview: conv.lastMessagePreview,
        unreadCount: conv.unreadCount,
        assignedTo: conv.assignedTo,
        tags: conv.tags,
        createdAt: conv.createdAt,
        updatedAt: conv.updatedAt,
      });

      expect(reconstituted.clearDomainEvents()).toHaveLength(0);
      expect(reconstituted.id).toBe('conv-001');
    });
  });
});
