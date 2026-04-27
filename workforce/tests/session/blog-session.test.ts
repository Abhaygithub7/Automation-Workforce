import { describe, it, expect } from 'vitest';
import {
  createBlogSession,
  completeSession,
  failSession,
} from '../../src/session/blog-session.js';

describe('BlogSession', () => {
  describe('createBlogSession', () => {
    it('creates a session with a unique id and bound client', () => {
      const session = createBlogSession({ clientId: 'client-123' });

      expect(session.id).toBeDefined();
      expect(session.id).toMatch(/^session-/);
      expect(session.clientId).toBe('client-123');
    });

    it('initializes with status running', () => {
      const session = createBlogSession({ clientId: 'client-123' });

      expect(session.status).toBe('running');
    });

    it('initializes with new_blog execution mode by default', () => {
      const session = createBlogSession({ clientId: 'client-123' });

      expect(session.executionMode).toBe('new_blog');
    });

    it('accepts content_refresh execution mode', () => {
      const session = createBlogSession({
        clientId: 'client-123',
        executionMode: 'content_refresh',
      });

      expect(session.executionMode).toBe('content_refresh');
    });

    it('initializes with current phase set to 0', () => {
      const session = createBlogSession({ clientId: 'client-123' });

      expect(session.currentPhase).toBe(0);
    });

    it('initializes with empty phase log', () => {
      const session = createBlogSession({ clientId: 'client-123' });

      expect(session.phaseLog).toEqual([]);
    });

    it('generates unique ids for different sessions', () => {
      const session1 = createBlogSession({ clientId: 'client-123' });
      const session2 = createBlogSession({ clientId: 'client-123' });

      expect(session1.id).not.toBe(session2.id);
    });

    it('records creation timestamp', () => {
      const before = Date.now();
      const session = createBlogSession({ clientId: 'client-123' });
      const after = Date.now();

      expect(session.createdAt).toBeGreaterThanOrEqual(before);
      expect(session.createdAt).toBeLessThanOrEqual(after);
    });
  });

  describe('completeSession', () => {
    it('transitions a running session to completed', () => {
      const session = createBlogSession({ clientId: 'client-123' });
      const completed = completeSession(session);

      expect(completed.status).toBe('completed');
    });

    it('preserves all other session fields', () => {
      const session = createBlogSession({ clientId: 'client-123' });
      const completed = completeSession(session);

      expect(completed.id).toBe(session.id);
      expect(completed.clientId).toBe(session.clientId);
      expect(completed.executionMode).toBe(session.executionMode);
    });

    it('throws if session is not running', () => {
      const session = createBlogSession({ clientId: 'client-123' });
      const completed = completeSession(session);

      expect(() => completeSession(completed)).toThrow(
        'Cannot complete session: status is completed'
      );
    });
  });

  describe('failSession', () => {
    it('transitions a running session to failed with a reason', () => {
      const session = createBlogSession({ clientId: 'client-123' });
      const failed = failSession(session, 'Exceeded max validation retries');

      expect(failed.status).toBe('failed');
      expect(failed.failureReason).toBe('Exceeded max validation retries');
    });

    it('throws if session is not running', () => {
      const session = createBlogSession({ clientId: 'client-123' });
      const completed = completeSession(session);

      expect(() => failSession(completed, 'some reason')).toThrow(
        'Cannot fail session: status is completed'
      );
    });
  });
});
