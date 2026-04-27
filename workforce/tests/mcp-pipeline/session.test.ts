// tests/mcp-pipeline/session.test.ts
import { describe, it, expect } from 'vitest';
import {
  createDebateSession,
  transitionStatus,
  appendCritique,
  type DebateSession,
} from '../../src/mcp-pipeline/session.js';

describe('createDebateSession', () => {
  it('creates a session with default values', () => {
    const session = createDebateSession({
      topic: 'AI video commerce',
      targetIcp: 'CMOs',
    });

    expect(session.id).toBeDefined();
    expect(session.id.length).toBeGreaterThan(0);
    expect(session.topic).toBe('AI video commerce');
    expect(session.targetIcp).toBe('CMOs');
    expect(session.researchPackage).toBeUndefined();
    expect(session.currentDraft).toBeUndefined();
    expect(session.critiqueLog).toEqual([]);
    expect(session.iterationCount).toBe(0);
    expect(session.status).toBe('discovering');
  });

  it('generates unique IDs per session', () => {
    const s1 = createDebateSession({ topic: 'a', targetIcp: 'b' });
    const s2 = createDebateSession({ topic: 'a', targetIcp: 'b' });
    expect(s1.id).not.toBe(s2.id);
  });
});

describe('transitionStatus', () => {
  it('transitions from researching to creating', () => {
    const session = createDebateSession({ topic: 't', targetIcp: 'i' });
    const updated = transitionStatus(session, 'creating');
    expect(updated.status).toBe('creating');
    expect(updated.id).toBe(session.id); // immutable identity
  });

  it('transitions from creating to reviewing', () => {
    const session = transitionStatus(
      createDebateSession({ topic: 't', targetIcp: 'i' }),
      'creating',
    );
    const updated = transitionStatus(session, 'reviewing');
    expect(updated.status).toBe('reviewing');
  });

  it('transitions from reviewing to approved', () => {
    const session = transitionStatus(
      transitionStatus(
        createDebateSession({ topic: 't', targetIcp: 'i' }),
        'creating',
      ),
      'reviewing',
    );
    const updated = transitionStatus(session, 'approved');
    expect(updated.status).toBe('approved');
  });

  it('transitions from reviewing to failed', () => {
    const session = transitionStatus(
      transitionStatus(
        createDebateSession({ topic: 't', targetIcp: 'i' }),
        'creating',
      ),
      'reviewing',
    );
    const updated = transitionStatus(session, 'failed');
    expect(updated.status).toBe('failed');
  });

  it('does not mutate the original session', () => {
    const original = createDebateSession({ topic: 't', targetIcp: 'i' });
    const updated = transitionStatus(original, 'creating');
    expect(original.status).toBe('discovering');
    expect(updated.status).toBe('creating');
  });
});

describe('appendCritique', () => {
  it('appends a critique entry and increments iteration count', () => {
    const session = createDebateSession({ topic: 't', targetIcp: 'i' });
    const updated = appendCritique(session, {
      passed: false,
      reasons: ['Missing PLG angle', 'No product mention in section 2'],
    });

    expect(updated.critiqueLog).toHaveLength(1);
    expect(updated.critiqueLog[0].passed).toBe(false);
    expect(updated.critiqueLog[0].reasons).toEqual([
      'Missing PLG angle',
      'No product mention in section 2',
    ]);
    expect(updated.critiqueLog[0].iteration).toBe(1);
    expect(updated.critiqueLog[0].timestamp).toBeGreaterThan(0);
    expect(updated.iterationCount).toBe(1);
  });

  it('accumulates multiple critiques', () => {
    let session = createDebateSession({ topic: 't', targetIcp: 'i' });
    session = appendCritique(session, { passed: false, reasons: ['Issue A'] });
    session = appendCritique(session, { passed: false, reasons: ['Issue B'] });
    session = appendCritique(session, { passed: true, reasons: [] });

    expect(session.critiqueLog).toHaveLength(3);
    expect(session.iterationCount).toBe(3);
    expect(session.critiqueLog[0].iteration).toBe(1);
    expect(session.critiqueLog[1].iteration).toBe(2);
    expect(session.critiqueLog[2].iteration).toBe(3);
    expect(session.critiqueLog[2].passed).toBe(true);
  });

  it('does not mutate the original session', () => {
    const original = createDebateSession({ topic: 't', targetIcp: 'i' });
    const updated = appendCritique(original, { passed: false, reasons: ['x'] });
    expect(original.critiqueLog).toHaveLength(0);
    expect(original.iterationCount).toBe(0);
    expect(updated.critiqueLog).toHaveLength(1);
  });
});
