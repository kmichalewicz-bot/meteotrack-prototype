import { describe, it, expect } from 'vitest';
import { createUserId, createCallSessionId } from '@meteotrack/shared-kernel';
import { AgentStatus } from '../domain/entities/AgentStatus';

describe('AgentStatus', () => {
  const userId = createUserId('staff-001');

  describe('create', () => {
    it('creates with offline status', () => {
      const agent = AgentStatus.create(userId);
      expect(agent.id).toBe('staff-001');
      expect(agent.status).toBe('offline');
      expect(agent.currentCallSessionId).toBeNull();
      expect(agent.dailyCallCount).toBe(0);
      expect(agent.dailyTalkTimeSeconds).toBe(0);
    });

    it('emits AGENT_STATUS_CHANGED event', () => {
      const agent = AgentStatus.create(userId);
      const events = agent.clearDomainEvents();
      expect(events).toHaveLength(1);
      expect(events[0].eventType).toBe('communication.agent.status_changed');
    });
  });

  describe('status transitions', () => {
    it('goAvailable() sets status to available', () => {
      const agent = AgentStatus.create(userId);
      agent.clearDomainEvents();

      agent.goAvailable();
      expect(agent.status).toBe('available');
      expect(agent.currentCallSessionId).toBeNull();

      const events = agent.clearDomainEvents();
      expect(events).toHaveLength(1);
      expect(events[0].eventType).toBe('communication.agent.status_changed');
    });

    it('goBusy() sets status and call session', () => {
      const agent = AgentStatus.create(userId);
      agent.goAvailable();
      agent.clearDomainEvents();

      const callId = createCallSessionId('call-001');
      agent.goBusy(callId);
      expect(agent.status).toBe('busy');
      expect(agent.currentCallSessionId).toBe('call-001');

      const events = agent.clearDomainEvents();
      expect(events).toHaveLength(1);
    });

    it('goAway() sets status to away', () => {
      const agent = AgentStatus.create(userId);
      agent.goAvailable();
      agent.clearDomainEvents();

      agent.goAway();
      expect(agent.status).toBe('away');
      expect(agent.currentCallSessionId).toBeNull();
    });

    it('goOffline() sets status to offline', () => {
      const agent = AgentStatus.create(userId);
      agent.goAvailable();
      agent.clearDomainEvents();

      agent.goOffline();
      expect(agent.status).toBe('offline');
      expect(agent.currentCallSessionId).toBeNull();
    });
  });

  describe('recordCallCompleted', () => {
    it('increments call count and talk time', () => {
      const agent = AgentStatus.create(userId);
      agent.goAvailable();

      agent.recordCallCompleted(120);
      expect(agent.dailyCallCount).toBe(1);
      expect(agent.dailyTalkTimeSeconds).toBe(120);

      agent.recordCallCompleted(60);
      expect(agent.dailyCallCount).toBe(2);
      expect(agent.dailyTalkTimeSeconds).toBe(180);
    });
  });

  describe('reconstitute', () => {
    it('reconstitutes without emitting events', () => {
      const agent = AgentStatus.create(userId);
      agent.goAvailable();
      agent.recordCallCompleted(300);
      agent.clearDomainEvents();

      const reconstituted = AgentStatus.reconstitute(userId, {
        status: agent.status,
        currentCallSessionId: agent.currentCallSessionId,
        dailyCallCount: agent.dailyCallCount,
        dailyTalkTimeSeconds: agent.dailyTalkTimeSeconds,
        lastActivityAt: agent.lastActivityAt,
      });

      expect(reconstituted.clearDomainEvents()).toHaveLength(0);
      expect(reconstituted.status).toBe('available');
      expect(reconstituted.dailyCallCount).toBe(1);
      expect(reconstituted.dailyTalkTimeSeconds).toBe(300);
    });
  });
});
