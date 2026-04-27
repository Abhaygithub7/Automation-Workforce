import { describe, it, expect } from 'vitest';
import { runPipeline, type PipelineResult } from '../../src/orchestration/run-pipeline.js';
import { createFakeLLMProvider } from '../../src/agents/fake-llm-provider.js';
import { createBlogSession } from '../../src/session/blog-session.js';

describe('runPipeline', () => {
  it('runs all 13 phases for a new_blog session', async () => {
    const provider = createFakeLLMProvider({ defaultResponse: 'ok' });
    const session = createBlogSession({ clientId: 'client-1' });

    const result = await runPipeline(session, provider);

    expect(result.session.status).toBe('completed');
    expect(result.phaseOutputs).toHaveLength(14);
    expect(result.session.phaseLog).toHaveLength(14);
  });

  it('runs all 8 phases for a content_refresh session', async () => {
    const provider = createFakeLLMProvider({ defaultResponse: 'ok' });
    const session = createBlogSession({
      clientId: 'client-1',
      executionMode: 'content_refresh',
    });

    const result = await runPipeline(session, provider);

    expect(result.session.status).toBe('completed');
    expect(result.phaseOutputs).toHaveLength(8);
  });

  it('returns phase outputs in order with correct names', async () => {
    const provider = createFakeLLMProvider({ defaultResponse: 'ok' });
    const session = createBlogSession({ clientId: 'client-1' });

    const result = await runPipeline(session, provider);

    expect(result.phaseOutputs[0].phaseName).toBe('Session Initialization');
    expect(result.phaseOutputs[1].phaseName).toBe('Knowledge Retrieval');
    expect(result.phaseOutputs[2].phaseName).toBe('Keyword Selection & Intent Definition');
    expect(result.phaseOutputs[12].phaseName).toBe('JSON Export & Session Closure');
  });

  it('includes debate results for debate phases', async () => {
    const provider = createFakeLLMProvider({
      defaultResponse: 'ok',
      agentResponses: {
        simon: 'Resolution: approved.',
      },
    });
    const session = createBlogSession({ clientId: 'client-1' });

    const result = await runPipeline(session, provider);

    // Phase 2 (Keyword Selection) is a debate phase
    expect(result.phaseOutputs[2].debate).toBeDefined();
    expect(result.phaseOutputs[2].debate!.resolution.agentId).toBe('simon');

    // Phase 0 (Init) is procedural
    expect(result.phaseOutputs[0].debate).toBeUndefined();
  });

  it('fails the session if a phase throws an error', async () => {
    let callCount = 0;
    const provider = createFakeLLMProvider({ defaultResponse: 'ok' });
    // Override complete to throw on 5th call (mid-debate in phase 2)
    const originalComplete = provider.complete.bind(provider);
    provider.complete = async (req) => {
      callCount++;
      if (callCount === 5) {
        throw new Error('LLM API rate limit exceeded');
      }
      return originalComplete(req);
    };

    const session = createBlogSession({ clientId: 'client-1' });
    const result = await runPipeline(session, provider);

    expect(result.session.status).toBe('failed');
    expect(result.session.failureReason).toContain('LLM API rate limit exceeded');
  });

  it('stops executing phases after a failure', async () => {
    const provider = createFakeLLMProvider({ defaultResponse: 'ok' });
    const originalComplete = provider.complete.bind(provider);
    provider.complete = async (req) => {
      throw new Error('Immediate failure');
    };

    const session = createBlogSession({ clientId: 'client-1' });
    const result = await runPipeline(session, provider);

    expect(result.session.status).toBe('failed');
    // Phase 0 is procedural (no LLM calls), phase 1 is procedural (no LLM calls)
    // Phase 2 is debate (LLM calls), should fail there
    expect(result.phaseOutputs.length).toBeLessThan(13);
  });

  it('invokes onPhaseComplete callback after each phase', async () => {
    const provider = createFakeLLMProvider({ defaultResponse: 'ok' });
    const session = createBlogSession({ clientId: 'client-1' });
    const completedPhases: string[] = [];

    await runPipeline(session, provider, {
      onPhaseComplete: (output) => {
        completedPhases.push(output.phaseName);
      },
    });

    expect(completedPhases[0]).toBe('Session Initialization');
    expect(completedPhases.length).toBe(14);
  });
});
