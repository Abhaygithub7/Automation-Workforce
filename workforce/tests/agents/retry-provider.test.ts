import { describe, it, expect, vi } from 'vitest';
import {
  withRetry,
  type RetryConfig,
} from '../../src/agents/retry-provider.js';
import type { LLMProvider, LLMRequest, LLMResponse } from '../../src/agents/llm-provider.js';

describe('withRetry', () => {
  function makeRequest(overrides?: Partial<LLMRequest>): LLMRequest {
    return {
      agentId: 'keyword-strategist',
      tier: 2,
      systemPrompt: 'You are a strategist.',
      userPrompt: 'Select keywords.',
      ...overrides,
    };
  }

  function makeProvider(impl: (req: LLMRequest) => Promise<LLMResponse>): LLMProvider {
    return { complete: impl };
  }

  it('passes through on first success', async () => {
    const inner = makeProvider(async (req) => ({
      content: 'Success',
      tier: req.tier,
    }));
    const provider = withRetry(inner);

    const result = await provider.complete(makeRequest());
    expect(result.content).toBe('Success');
  });

  it('retries on failure and succeeds', async () => {
    let attempts = 0;
    const inner = makeProvider(async (req) => {
      attempts++;
      if (attempts < 3) throw new Error('Rate limited');
      return { content: 'Eventually succeeded', tier: req.tier };
    });
    const provider = withRetry(inner, { maxRetries: 3, baseDelayMs: 0 });

    const result = await provider.complete(makeRequest());
    expect(result.content).toBe('Eventually succeeded');
    expect(attempts).toBe(3);
  });

  it('throws after exhausting all retries', async () => {
    const inner = makeProvider(async () => {
      throw new Error('Persistent failure');
    });
    const provider = withRetry(inner, { maxRetries: 2, baseDelayMs: 0 });

    await expect(provider.complete(makeRequest())).rejects.toThrow('Persistent failure');
  });

  it('defaults to 3 retries', async () => {
    let attempts = 0;
    const inner = makeProvider(async () => {
      attempts++;
      throw new Error('Always fails');
    });
    const provider = withRetry(inner, { baseDelayMs: 0 });

    await expect(provider.complete(makeRequest())).rejects.toThrow();
    expect(attempts).toBe(4); // 1 initial + 3 retries
  });

  it('calls onRetry callback with attempt number and error', async () => {
    let attempts = 0;
    const inner = makeProvider(async (req) => {
      attempts++;
      if (attempts < 2) throw new Error('Transient');
      return { content: 'ok', tier: req.tier };
    });

    const retries: Array<{ attempt: number; error: string }> = [];
    const provider = withRetry(inner, {
      maxRetries: 3,
      baseDelayMs: 0,
      onRetry: (attempt, error) => {
        retries.push({ attempt, error: error.message });
      },
    });

    await provider.complete(makeRequest());
    expect(retries).toEqual([
      { attempt: 1, error: 'Transient' },
    ]);
  });

  it('preserves token usage from successful response', async () => {
    const inner = makeProvider(async (req) => ({
      content: 'ok',
      tier: req.tier,
      usage: { inputTokens: 100, outputTokens: 50 },
    }));
    const provider = withRetry(inner);

    const result = await provider.complete(makeRequest());
    expect(result.usage).toEqual({ inputTokens: 100, outputTokens: 50 });
  });
});
