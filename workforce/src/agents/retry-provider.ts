import type { LLMProvider, LLMRequest, LLMResponse } from './llm-provider.js';

export interface RetryConfig {
  maxRetries?: number;
  baseDelayMs?: number;
  onRetry?: (attempt: number, error: Error) => void;
}

export function withRetry(
  inner: LLMProvider,
  config?: RetryConfig,
): LLMProvider {
  const maxRetries = config?.maxRetries ?? 3;
  const baseDelayMs = config?.baseDelayMs ?? 1000;

  return {
    async complete(request: LLMRequest): Promise<LLMResponse> {
      let lastError: Error | undefined;

      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
          return await inner.complete(request);
        } catch (error) {
          lastError = error instanceof Error ? error : new Error(String(error));

          if (attempt < maxRetries) {
            config?.onRetry?.(attempt + 1, lastError);
            if (baseDelayMs > 0) {
              const delay = baseDelayMs * Math.pow(2, attempt);
              await new Promise((resolve) => setTimeout(resolve, delay));
            }
          }
        }
      }

      throw lastError;
    },
  };
}
