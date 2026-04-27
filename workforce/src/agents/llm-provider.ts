export interface LLMRequest {
  agentId: string;
  tier: 1 | 2 | 3;
  systemPrompt: string;
  userPrompt: string;
}

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
}

export interface LLMResponse {
  content: string;
  tier: 1 | 2 | 3;
  usage?: TokenUsage;
}

export interface LLMProvider {
  complete(request: LLMRequest): Promise<LLMResponse>;
}
