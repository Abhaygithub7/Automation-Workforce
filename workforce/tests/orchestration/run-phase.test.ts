import { describe, it, expect } from 'vitest';
import { runPhase, type PhaseOutput } from '../../src/orchestration/run-phase.js';
import { createFakeLLMProvider } from '../../src/agents/fake-llm-provider.js';
import { createBlogSession } from '../../src/session/blog-session.js';
import type { PipelineServices } from '../../src/orchestration/pipeline-services.js';

describe('runPhase', () => {
  it('executes the current phase and advances the session', async () => {
    const provider = createFakeLLMProvider({ defaultResponse: 'ok' });
    const session = createBlogSession({ clientId: 'client-1' });
    expect(session.currentPhase).toBe(0);

    const result = await runPhase(session, provider);

    expect(result.session.currentPhase).toBe(1);
    expect(result.session.phaseLog).toHaveLength(1);
    expect(result.session.phaseLog[0].name).toBe('Session Initialization');
  });

  it('returns the phase output with the phase name', async () => {
    const provider = createFakeLLMProvider({ defaultResponse: 'ok' });
    const session = createBlogSession({ clientId: 'client-1' });

    const result = await runPhase(session, provider);

    expect(result.phaseName).toBe('Session Initialization');
    expect(result.phaseNumber).toBe(0);
  });

  it('runs a debate round for debate-type phases', async () => {
    const provider = createFakeLLMProvider({
      defaultResponse: 'ok',
      agentResponses: {
        simon: 'Resolution: keyword approved.',
      },
    });
    // Start at phase 2 (keyword selection - a debate phase)
    let session = createBlogSession({ clientId: 'client-1' });
    session = { ...session, currentPhase: 2 };

    const result = await runPhase(session, provider);

    expect(result.phaseNumber).toBe(2);
    expect(result.phaseName).toBe('Keyword Selection & Intent Definition');
    expect(result.debate).toBeDefined();
    expect(result.debate!.resolution.agentId).toBe('simon');
    expect(result.session.currentPhase).toBe(3);
  });

  it('does not include debate result for procedural phases', async () => {
    const provider = createFakeLLMProvider({ defaultResponse: 'ok' });
    const session = createBlogSession({ clientId: 'client-1' });

    const result = await runPhase(session, provider);

    expect(result.debate).toBeUndefined();
  });

  it('throws if session is not running', async () => {
    const provider = createFakeLLMProvider({ defaultResponse: 'ok' });
    const session = createBlogSession({ clientId: 'client-1' });
    const failed = { ...session, status: 'failed' as const };

    await expect(runPhase(failed, provider)).rejects.toThrow(
      'Cannot run phase: session status is failed'
    );
  });

  it('accepts optional services parameter for procedural phases', async () => {
    const provider = createFakeLLMProvider({ defaultResponse: 'ok' });
    const session = createBlogSession({ clientId: 'client-1' });
    const services: PipelineServices = {};

    const result = await runPhase(session, provider, services);

    expect(result.session.currentPhase).toBe(1);
    expect(result.phaseName).toBe('Session Initialization');
  });

  it('runs consecutive phases correctly', async () => {
    const provider = createFakeLLMProvider({ defaultResponse: 'ok' });
    let session = createBlogSession({ clientId: 'client-1' });

    // Run phases 0, 1, 2
    const result0 = await runPhase(session, provider);
    const result1 = await runPhase(result0.session, provider);
    const result2 = await runPhase(result1.session, provider);

    expect(result0.phaseName).toBe('Session Initialization');
    expect(result1.phaseName).toBe('Knowledge Retrieval');
    expect(result2.phaseName).toBe('Keyword Selection & Intent Definition');
    expect(result2.session.currentPhase).toBe(3);
    expect(result2.session.phaseLog).toHaveLength(3);
  });
});
