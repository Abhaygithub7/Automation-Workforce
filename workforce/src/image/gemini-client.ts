import { createHash } from 'crypto';
import type { ImagePrompt } from './types.js';

export interface GeminiImageClient {
  generate(prompt: ImagePrompt): Promise<{ imageUrl: string }>;
}

export function createFakeGeminiClient(): GeminiImageClient {
  return {
    async generate(prompt: ImagePrompt) {
      const hash = createHash('sha256')
        .update(prompt.mainPrompt)
        .digest('hex')
        .slice(0, 12);
      return { imageUrl: `https://fake-gemini.test/generated-${hash}.png` };
    },
  };
}

export function createGeminiClient(_apiKey: string): GeminiImageClient {
  throw new Error('Not implemented');
}
