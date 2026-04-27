import { describe, it, expect } from 'vitest';
import { createFakeGeminiClient } from '../../src/image/gemini-client.js';
import type { ImagePrompt } from '../../src/image/types.js';

function makePrompt(overrides?: Partial<ImagePrompt>): ImagePrompt {
  return {
    mainPrompt: 'Professional visualization of data pipeline.',
    negativePrompt: 'no humans, no faces',
    layoutGuidance: 'Ample negative space.',
    styleGuidance: 'Professional, modern.',
    dimensions: { width: 1200, height: 630 },
    ...overrides,
  };
}

describe('createFakeGeminiClient', () => {
  it('returns an image URL for a given prompt', async () => {
    const client = createFakeGeminiClient();
    const prompt = makePrompt();

    const result = await client.generate(prompt);

    expect(result.imageUrl).toBeTruthy();
    expect(result.imageUrl).toContain('https://');
  });

  it('returns deterministic URLs for the same prompt', async () => {
    const client = createFakeGeminiClient();
    const prompt = makePrompt();

    const result1 = await client.generate(prompt);
    const result2 = await client.generate(prompt);

    expect(result1.imageUrl).toBe(result2.imageUrl);
  });

  it('returns different URLs for different prompts', async () => {
    const client = createFakeGeminiClient();

    const result1 = await client.generate(makePrompt({ mainPrompt: 'Data pipeline visualization' }));
    const result2 = await client.generate(makePrompt({ mainPrompt: 'Workflow automation chart' }));

    expect(result1.imageUrl).not.toBe(result2.imageUrl);
  });
});
