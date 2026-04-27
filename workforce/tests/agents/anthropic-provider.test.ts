import { describe, it, expect, vi } from 'vitest';
import {
  createAnthropicProvider,
  type AnthropicProviderConfig,
  TIER_MODEL_MAP,
} from '../../src/agents/anthropic-provider.js';
import type { LLMRequest } from '../../src/agents/llm-provider.js';

describe('TIER_MODEL_MAP', () => {
  it('maps tier 1 to claude-sonnet-4-5', () => {
    expect(TIER_MODEL_MAP[1]).toBe('claude-sonnet-4-5-20250929');
  });

  it('maps tier 2 to claude-sonnet-4-5', () => {
    expect(TIER_MODEL_MAP[2]).toBe('claude-sonnet-4-5-20250929');
  });

  it('maps tier 3 to claude-haiku-4-5', () => {
    expect(TIER_MODEL_MAP[3]).toBe('claude-haiku-4-5-20251001');
  });
});

describe('createAnthropicProvider', () => {
  function makeMockClient() {
    return {
      messages: {
        create: vi.fn().mockResolvedValue({
          content: [{ type: 'text', text: 'Generated response' }],
          usage: { input_tokens: 100, output_tokens: 50 },
        }),
      },
    };
  }

  function makeRequest(overrides?: Partial<LLMRequest>): LLMRequest {
    return {
      agentId: 'keyword-strategist',
      tier: 2,
      systemPrompt: 'You are a keyword strategist.',
      userPrompt: 'Select the primary keyword.',
      ...overrides,
    };
  }

  it('calls anthropic client with correct model for tier', async () => {
    const mockClient = makeMockClient();
    const provider = createAnthropicProvider({
      client: mockClient as any,
    });

    await provider.complete(makeRequest({ tier: 3 }));

    expect(mockClient.messages.create).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'claude-haiku-4-5-20251001',
      }),
    );
  });

  it('passes system prompt and user message correctly', async () => {
    const mockClient = makeMockClient();
    const provider = createAnthropicProvider({
      client: mockClient as any,
    });

    await provider.complete(makeRequest({
      systemPrompt: 'System instructions here.',
      userPrompt: 'User task here.',
    }));

    expect(mockClient.messages.create).toHaveBeenCalledWith(
      expect.objectContaining({
        system: 'System instructions here.',
        messages: [{ role: 'user', content: 'User task here.' }],
      }),
    );
  });

  it('returns content from anthropic response', async () => {
    const mockClient = makeMockClient();
    const provider = createAnthropicProvider({
      client: mockClient as any,
    });

    const response = await provider.complete(makeRequest());
    expect(response.content).toBe('Generated response');
  });

  it('returns tier in response', async () => {
    const mockClient = makeMockClient();
    const provider = createAnthropicProvider({
      client: mockClient as any,
    });

    const response = await provider.complete(makeRequest({ tier: 1 }));
    expect(response.tier).toBe(1);
  });

  it('returns token usage in response', async () => {
    const mockClient = makeMockClient();
    const provider = createAnthropicProvider({
      client: mockClient as any,
    });

    const response = await provider.complete(makeRequest());
    expect(response.usage).toBeDefined();
    expect(response.usage!.inputTokens).toBe(100);
    expect(response.usage!.outputTokens).toBe(50);
  });

  it('sets max_tokens based on tier', async () => {
    const mockClient = makeMockClient();
    const provider = createAnthropicProvider({
      client: mockClient as any,
    });

    await provider.complete(makeRequest({ tier: 1 }));

    expect(mockClient.messages.create).toHaveBeenCalledWith(
      expect.objectContaining({
        max_tokens: 4096,
      }),
    );
  });

  it('uses lower max_tokens for tier 3', async () => {
    const mockClient = makeMockClient();
    const provider = createAnthropicProvider({
      client: mockClient as any,
    });

    await provider.complete(makeRequest({ tier: 3 }));

    expect(mockClient.messages.create).toHaveBeenCalledWith(
      expect.objectContaining({
        max_tokens: 2048,
      }),
    );
  });

  it('allows custom model overrides per tier', async () => {
    const mockClient = makeMockClient();
    const provider = createAnthropicProvider({
      client: mockClient as any,
      modelOverrides: { 1: 'claude-opus-4-6' },
    });

    await provider.complete(makeRequest({ tier: 1 }));

    expect(mockClient.messages.create).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'claude-opus-4-6',
      }),
    );
  });

  it('handles empty content blocks gracefully', async () => {
    const mockClient = {
      messages: {
        create: vi.fn().mockResolvedValue({
          content: [],
          usage: { input_tokens: 10, output_tokens: 0 },
        }),
      },
    };
    const provider = createAnthropicProvider({
      client: mockClient as any,
    });

    const response = await provider.complete(makeRequest());
    expect(response.content).toBe('');
  });
});
