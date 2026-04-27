import type { LLMProvider, LLMRequest, LLMResponse } from './llm-provider.js';

export const TIER_MODEL_MAP: Record<1 | 2 | 3, string> = {
  1: 'claude-sonnet-4-5-20250929',
  2: 'claude-sonnet-4-5-20250929',
  3: 'claude-haiku-4-5-20251001',
};

const TIER_MAX_TOKENS: Record<1 | 2 | 3, number> = {
  1: 4096,
  2: 4096,
  3: 2048,
};

export interface AnthropicProviderConfig {
  client: {
    messages: {
      create(params: {
        model: string;
        max_tokens: number;
        system: string;
        messages: Array<{ role: string; content: string }>;
      }): Promise<{
        content: Array<{ type: string; text?: string }>;
        usage: { input_tokens: number; output_tokens: number };
      }>;
    };
  };
  modelOverrides?: Partial<Record<1 | 2 | 3, string>>;
}

export function createAnthropicProvider(config: AnthropicProviderConfig): LLMProvider {
  return {
    async complete(request: LLMRequest): Promise<LLMResponse> {
      const model =
        config.modelOverrides?.[request.tier] ?? TIER_MODEL_MAP[request.tier];

      const result = await config.client.messages.create({
        model,
        max_tokens: TIER_MAX_TOKENS[request.tier],
        system: request.systemPrompt,
        messages: [{ role: 'user', content: request.userPrompt }],
      });

      const textBlock = result.content.find((b) => b.type === 'text');
      const content = textBlock?.text ?? '';

      return {
        content,
        tier: request.tier,
        usage: {
          inputTokens: result.usage.input_tokens,
          outputTokens: result.usage.output_tokens,
        },
      };
    },
  };
}
