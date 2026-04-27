import { describe, it, expect } from 'vitest';
import { createBlogSession } from '../../src/session/blog-session.js';
import { advancePhase } from '../../src/session/advance-phase.js';

describe('advancePhase', () => {
  it('increments currentPhase by 1', () => {
    const session = createBlogSession({ clientId: 'client-1' });
    expect(session.currentPhase).toBe(0);

    const advanced = advancePhase(session);
    expect(advanced.currentPhase).toBe(1);
  });

  it('appends a phase log entry for the completed phase', () => {
    const session = createBlogSession({ clientId: 'client-1' });
    const advanced = advancePhase(session);

    expect(advanced.phaseLog).toHaveLength(1);
    expect(advanced.phaseLog[0].phase).toBe(0);
    expect(advanced.phaseLog[0].name).toBe('Session Initialization');
  });

  it('records a timestamp on the phase log entry', () => {
    const session = createBlogSession({ clientId: 'client-1' });
    const before = Date.now();
    const advanced = advancePhase(session);
    const after = Date.now();

    expect(advanced.phaseLog[0].timestamp).toBeGreaterThanOrEqual(before);
    expect(advanced.phaseLog[0].timestamp).toBeLessThanOrEqual(after);
  });

  it('accumulates phase log entries across multiple advances', () => {
    let session = createBlogSession({ clientId: 'client-1' });
    session = advancePhase(session); // 0 → 1
    session = advancePhase(session); // 1 → 2
    session = advancePhase(session); // 2 → 3

    expect(session.currentPhase).toBe(3);
    expect(session.phaseLog).toHaveLength(3);
    expect(session.phaseLog[0].name).toBe('Session Initialization');
    expect(session.phaseLog[1].name).toBe('Knowledge Retrieval');
    expect(session.phaseLog[2].name).toBe('Keyword Selection & Intent Definition');
  });

  it('throws when trying to advance past the final phase (new_blog)', () => {
    let session = createBlogSession({ clientId: 'client-1' });
    // Advance through all 14 phases (0-13)
    for (let i = 0; i < 13; i++) {
      session = advancePhase(session);
    }
    expect(session.currentPhase).toBe(13);

    expect(() => advancePhase(session)).toThrow(
      'Cannot advance past final phase 13'
    );
  });

  it('throws when trying to advance a non-running session', () => {
    const session = createBlogSession({ clientId: 'client-1' });
    const failed = { ...session, status: 'failed' as const };

    expect(() => advancePhase(failed)).toThrow(
      'Cannot advance phase: session status is failed'
    );
  });

  it('uses content refresh phases when execution mode is content_refresh', () => {
    let session = createBlogSession({
      clientId: 'client-1',
      executionMode: 'content_refresh',
    });
    session = advancePhase(session);

    expect(session.phaseLog[0].name).toBe('Refresh Session Initialization');
    expect(session.currentPhase).toBe(1);
  });

  it('throws when advancing past final refresh phase (7)', () => {
    let session = createBlogSession({
      clientId: 'client-1',
      executionMode: 'content_refresh',
    });
    // Advance through all 8 refresh phases (0-7)
    for (let i = 0; i < 7; i++) {
      session = advancePhase(session);
    }
    expect(session.currentPhase).toBe(7);

    expect(() => advancePhase(session)).toThrow(
      'Cannot advance past final phase 7'
    );
  });
});
