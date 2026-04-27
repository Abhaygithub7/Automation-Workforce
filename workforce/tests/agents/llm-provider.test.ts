import { describe, it, expect } from 'vitest';
import type { LLMProvider, LLMRequest, LLMResponse } from '../../src/agents/llm-provider.js';
import { createFakeLLMProvider } from '../../src/agents/fake-llm-provider.js';

describe('LLMProvider', () => {
  describe('FakeLLMProvider', () => {
    it('returns a canned response for any request', async () => {
      const provider = createFakeLLMProvider({
        defaultResponse: 'This is a fake response',
      });

      const response = await provider.complete({
        agentId: 'simon',
        tier: 1,
        systemPrompt: 'You are Simon.',
        userPrompt: 'Define the blog objective.',
      });

      expect(response.content).toBe('This is a fake response');
    });

    it('tracks all requests made', async () => {
      const provider = createFakeLLMProvider({
        defaultResponse: 'ok',
      });

      await provider.complete({
        agentId: 'simon',
        tier: 1,
        systemPrompt: 'You are Simon.',
        userPrompt: 'First request.',
      });
      await provider.complete({
        agentId: 'keyword-strategist',
        tier: 2,
        systemPrompt: 'You are the Keyword Strategist.',
        userPrompt: 'Second request.',
      });

      expect(provider.requests).toHaveLength(2);
      expect(provider.requests[0].agentId).toBe('simon');
      expect(provider.requests[1].agentId).toBe('keyword-strategist');
    });

    it('allows setting per-agent responses', async () => {
      const provider = createFakeLLMProvider({
        defaultResponse: 'default',
        agentResponses: {
          simon: 'I am Simon, the orchestrator.',
          'keyword-strategist': 'Primary keyword: "blog workforce"',
        },
      });

      const simonResponse = await provider.complete({
        agentId: 'simon',
        tier: 1,
        systemPrompt: '',
        userPrompt: '',
      });
      const kwResponse = await provider.complete({
        agentId: 'keyword-strategist',
        tier: 2,
        systemPrompt: '',
        userPrompt: '',
      });
      const otherResponse = await provider.complete({
        agentId: 'flow-editor',
        tier: 3,
        systemPrompt: '',
        userPrompt: '',
      });

      expect(simonResponse.content).toBe('I am Simon, the orchestrator.');
      expect(kwResponse.content).toBe('Primary keyword: "blog workforce"');
      expect(otherResponse.content).toBe('default');
    });

    it('includes the tier in the response metadata', async () => {
      const provider = createFakeLLMProvider({
        defaultResponse: 'ok',
      });

      const response = await provider.complete({
        agentId: 'simon',
        tier: 1,
        systemPrompt: '',
        userPrompt: '',
      });

      expect(response.tier).toBe(1);
    });
  });
});
