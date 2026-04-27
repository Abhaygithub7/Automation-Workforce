import { describe, it, expect } from 'vitest';
import { runPhase } from '../../src/orchestration/run-phase.js';
import { createFakeLLMProvider } from '../../src/agents/fake-llm-provider.js';
import { createBlogSession } from '../../src/session/blog-session.js';

describe('Phase execution populates session context', () => {
  it('Phase 2 debate resolution populates keywordCluster on session', async () => {
    const provider = createFakeLLMProvider({
      defaultResponse: 'ok',
      agentResponses: {
        simon: JSON.stringify({
          keywordCluster: {
            primary: 'ai blog generation',
            secondary: ['blog ai tool'],
            intent: 'informational',
          },
        }),
      },
    });
    // Start at phase 2
    let session = createBlogSession({ clientId: 'client-1' });
    session = { ...session, currentPhase: 2 };

    const result = await runPhase(session, provider);

    expect(result.session.context.keywordCluster).toBeDefined();
    expect(result.session.context.keywordCluster!.primary).toBe('ai blog generation');
  });

  it('Phase 4 debate resolution populates differentiationAngle and readabilityTarget', async () => {
    const provider = createFakeLLMProvider({
      defaultResponse: 'ok',
      agentResponses: {
        simon: JSON.stringify({
          differentiationAngle: 'Proprietary structured debate model',
          readabilityTarget: {
            gradeLevel: { min: 8, max: 12 },
            toneRegister: 'authoritative',
            sentenceStructure: 'detailed',
            vocabularyTolerance: 'domain-specific',
          },
          icpStyleBrief: {
            icpId: 'icp-1',
            icpName: 'CTOs',
            awarenessLevel: 'solution-aware',
            writingGuidelines: 'Precise and technical.',
          },
        }),
      },
    });
    let session = createBlogSession({ clientId: 'client-1' });
    session = { ...session, currentPhase: 4 };

    const result = await runPhase(session, provider);

    expect(result.session.context.differentiationAngle).toBe(
      'Proprietary structured debate model'
    );
    expect(result.session.context.readabilityTarget!.toneRegister).toBe('authoritative');
    expect(result.session.context.icpStyleBrief!.icpName).toBe('CTOs');
  });

  it('procedural phases do not modify context', async () => {
    const provider = createFakeLLMProvider({ defaultResponse: 'ok' });
    const session = createBlogSession({ clientId: 'client-1' });

    const result = await runPhase(session, provider);

    // Phase 0 is procedural — context should remain empty
    expect(result.session.context.keywordCluster).toBeUndefined();
    expect(result.session.context.differentiationAngle).toBeUndefined();
  });

  it('context persists across consecutive phase runs', async () => {
    const provider = createFakeLLMProvider({
      defaultResponse: 'ok',
      agentResponses: {
        simon: JSON.stringify({
          keywordCluster: {
            primary: 'test keyword',
            secondary: [],
            intent: 'informational',
          },
        }),
      },
    });

    let session = createBlogSession({ clientId: 'client-1' });

    // Run phases 0 and 1 (procedural)
    const r0 = await runPhase(session, provider);
    const r1 = await runPhase(r0.session, provider);

    // Run phase 2 (debate — populates keyword)
    const r2 = await runPhase(r1.session, provider);
    expect(r2.session.context.keywordCluster!.primary).toBe('test keyword');

    // Run phase 3 (procedural — context should persist)
    const r3 = await runPhase(r2.session, provider);
    expect(r3.session.context.keywordCluster!.primary).toBe('test keyword');
  });
});
