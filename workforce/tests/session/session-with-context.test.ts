import { describe, it, expect } from 'vitest';
import { createBlogSession } from '../../src/session/blog-session.js';
import { updateSessionContext } from '../../src/session/session-context.js';

describe('BlogSession with context', () => {
  it('initializes with an empty session context', () => {
    const session = createBlogSession({ clientId: 'client-1' });

    expect(session.context).toBeDefined();
    expect(session.context.keywordCluster).toBeUndefined();
    expect(session.context.retrievedKnowledge).toBeUndefined();
  });

  it('allows context to be updated immutably via updateSessionContext', () => {
    const session = createBlogSession({ clientId: 'client-1' });

    const updatedContext = updateSessionContext(session.context, {
      differentiationAngle: 'Proprietary multi-agent orchestration',
    });

    const updatedSession = { ...session, context: updatedContext };

    expect(updatedSession.context.differentiationAngle).toBe(
      'Proprietary multi-agent orchestration'
    );
    // Original session untouched
    expect(session.context.differentiationAngle).toBeUndefined();
  });

  it('context accumulates across multiple updates', () => {
    const session = createBlogSession({ clientId: 'client-1' });
    let ctx = session.context;

    ctx = updateSessionContext(ctx, {
      retrievedKnowledge: {
        brand: { name: 'TestCo', positioning: 'Best in class' },
        icps: [{ id: 'icp-1', name: 'CTOs' }],
      },
    });
    ctx = updateSessionContext(ctx, {
      keywordCluster: {
        primary: 'ai content',
        secondary: ['ai writing'],
        intent: 'informational',
      },
    });
    ctx = updateSessionContext(ctx, {
      differentiationAngle: 'Only provider with structured debate model',
    });

    expect(ctx.retrievedKnowledge!.brand.name).toBe('TestCo');
    expect(ctx.keywordCluster!.primary).toBe('ai content');
    expect(ctx.differentiationAngle).toContain('structured debate');
  });
});
