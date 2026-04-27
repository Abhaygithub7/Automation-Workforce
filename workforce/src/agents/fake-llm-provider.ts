import type { LLMProvider, LLMRequest, LLMResponse } from './llm-provider.js';

interface FakeLLMProviderOptions {
  defaultResponse: string;
  agentResponses?: Record<string, string>;
}

export interface FakeLLMProvider extends LLMProvider {
  requests: LLMRequest[];
}

export function createFakeLLMProvider(options: FakeLLMProviderOptions): FakeLLMProvider {
  const requests: LLMRequest[] = [];

  return {
    requests,
    async complete(request: LLMRequest): Promise<LLMResponse> {
      requests.push(request);
      const content =
        options.agentResponses?.[request.agentId] ?? options.defaultResponse;
      return { content, tier: request.tier };
    },
  };
}
