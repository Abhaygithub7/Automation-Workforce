import { describe, it, expect } from 'vitest';
import { invokeAgent, type AgentInvocation } from '../../src/agents/invoke-agent.js';
import { createFakeLLMProvider } from '../../src/agents/fake-llm-provider.js';
import { createBlogSession } from '../../src/session/blog-session.js';

describe('invokeAgent', () => {
  function makeInvocation(overrides?: Partial<AgentInvocation>): AgentInvocation {
    return {
      agentId: 'keyword-strategist',
      task: 'Select primary keyword from the keyword queue.',
      sessionContext: { retrievedKnowledge: { brand: 'Acme Corp' } },
      ...overrides,
    };
  }

  it('calls the LLM provider and returns the response content', async () => {
    const provider = createFakeLLMProvider({
      defaultResponse: 'Primary keyword: "ai blog generation"',
    });
    const session = createBlogSession({ clientId: 'client-1' });

    const result = await invokeAgent(makeInvocation(), session, provider);

    expect(result.content).toBe('Primary keyword: "ai blog generation"');
  });

  it('sends a system prompt that includes the agent name and domain expertise', async () => {
    const provider = createFakeLLMProvider({ defaultResponse: 'ok' });
    const session = createBlogSession({ clientId: 'client-1' });

    await invokeAgent(makeInvocation(), session, provider);

    const request = provider.requests[0];
    expect(request.systemPrompt).toContain('Keyword Strategist');
    expect(request.systemPrompt).toContain('keyword');
  });

  it('sends a user prompt that includes the task description', async () => {
    const provider = createFakeLLMProvider({ defaultResponse: 'ok' });
    const session = createBlogSession({ clientId: 'client-1' });

    await invokeAgent(
      makeInvocation({ task: 'Analyze keyword cannibalization risks.' }),
      session,
      provider,
    );

    const request = provider.requests[0];
    expect(request.userPrompt).toContain('Analyze keyword cannibalization risks.');
  });

  it('includes session context in the user prompt', async () => {
    const provider = createFakeLLMProvider({ defaultResponse: 'ok' });
    const session = createBlogSession({ clientId: 'client-1' });

    await invokeAgent(
      makeInvocation({
        sessionContext: { retrievedKnowledge: { brand: 'Acme Corp' } },
      }),
      session,
      provider,
    );

    const request = provider.requests[0];
    expect(request.userPrompt).toContain('Acme Corp');
  });

  it('passes the correct tier from the agent definition', async () => {
    const provider = createFakeLLMProvider({ defaultResponse: 'ok' });
    const session = createBlogSession({ clientId: 'client-1' });

    // keyword-strategist is Tier 2
    await invokeAgent(makeInvocation(), session, provider);
    expect(provider.requests[0].tier).toBe(2);

    // simon is Tier 1
    await invokeAgent(
      makeInvocation({ agentId: 'simon' }),
      session,
      provider,
    );
    expect(provider.requests[1].tier).toBe(1);
  });

  it('returns an agent log entry with metadata', async () => {
    const provider = createFakeLLMProvider({ defaultResponse: 'ok' });
    const session = createBlogSession({ clientId: 'client-1' });

    const before = Date.now();
    const result = await invokeAgent(makeInvocation(), session, provider);
    const after = Date.now();

    expect(result.log.agentId).toBe('keyword-strategist');
    expect(result.log.sessionId).toBe(session.id);
    expect(result.log.phase).toBe(session.currentPhase);
    expect(result.log.timestamp).toBeGreaterThanOrEqual(before);
    expect(result.log.timestamp).toBeLessThanOrEqual(after);
  });

  it('throws for an unknown agent id', async () => {
    const provider = createFakeLLMProvider({ defaultResponse: 'ok' });
    const session = createBlogSession({ clientId: 'client-1' });

    await expect(
      invokeAgent(makeInvocation({ agentId: 'nonexistent' }), session, provider)
    ).rejects.toThrow('Unknown agent: nonexistent');
  });
});
