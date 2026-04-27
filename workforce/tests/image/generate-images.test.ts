import { describe, it, expect } from 'vitest';
import { generateImages } from '../../src/image/generate-images.js';
import { createFakeGeminiClient } from '../../src/image/gemini-client.js';
import type { ImageConcept } from '../../src/image/types.js';

const BANNER_CONCEPT: ImageConcept = {
  imageType: 'banner',
  visualElements: ['flowing data stream'],
  description: 'Data flowing through an AI content pipeline',
};

const IN_ARTICLE_CONCEPT: ImageConcept = {
  imageType: 'in-article',
  visualElements: ['gear', 'document'],
  description: 'How automation transforms document processing',
  placementHeading: 'How It Works',
};

describe('generateImages', () => {
  it('generates 2 compliant images from valid concepts', async () => {
    const client = createFakeGeminiClient();

    const result = await generateImages({
      concepts: [BANNER_CONCEPT, IN_ARTICLE_CONCEPT],
      metadata: [
        { altText: 'Data flowing through pipeline', caption: 'The AI content pipeline', title: 'Pipeline Banner' },
        { altText: 'Automation workflow diagram', caption: 'How automation works', title: 'Workflow Diagram' },
      ],
      geminiClient: client,
    });

    expect(result.images).toHaveLength(2);
    expect(result.compliance.passed).toBe(true);
    expect(result.images[0].imageType).toBe('banner');
    expect(result.images[1].imageType).toBe('in-article');
    expect(result.images[0].imageUrl).toContain('https://');
    expect(result.images[1].placementHeading).toBe('How It Works');
  });

  it('fails early when not exactly 2 concepts', async () => {
    const client = createFakeGeminiClient();

    const result = await generateImages({
      concepts: [BANNER_CONCEPT],
      metadata: [{ altText: 'Alt', caption: 'Cap', title: 'Title' }],
      geminiClient: client,
    });

    expect(result.compliance.passed).toBe(false);
    expect(result.images).toEqual([]);
    expect(result.compliance.violations[0]).toContain('2 concepts');
  });

  it('fails when both concepts are the same type', async () => {
    const client = createFakeGeminiClient();

    const result = await generateImages({
      concepts: [BANNER_CONCEPT, { ...BANNER_CONCEPT }],
      metadata: [
        { altText: 'Alt 1', caption: 'Cap 1', title: 'T1' },
        { altText: 'Alt 2', caption: 'Cap 2', title: 'T2' },
      ],
      geminiClient: client,
    });

    expect(result.compliance.passed).toBe(false);
    expect(result.images).toEqual([]);
  });

  it('fails when metadata has empty alt text', async () => {
    const client = createFakeGeminiClient();

    const result = await generateImages({
      concepts: [BANNER_CONCEPT, IN_ARTICLE_CONCEPT],
      metadata: [
        { altText: '', caption: 'The pipeline', title: 'Banner' },
        { altText: 'Workflow', caption: 'How it works', title: 'Diagram' },
      ],
      geminiClient: client,
    });

    expect(result.compliance.passed).toBe(false);
    expect(result.compliance.violations.some((v) => v.includes('alt text'))).toBe(true);
  });

  it('attaches correct prompts to generated images', async () => {
    const client = createFakeGeminiClient();

    const result = await generateImages({
      concepts: [BANNER_CONCEPT, IN_ARTICLE_CONCEPT],
      metadata: [
        { altText: 'Pipeline visual', caption: 'Pipeline caption', title: 'Pipeline' },
        { altText: 'Workflow visual', caption: 'Workflow caption', title: 'Workflow' },
      ],
      geminiClient: client,
    });

    expect(result.images[0].promptUsed.dimensions).toEqual({ width: 1200, height: 630 });
    expect(result.images[1].promptUsed.dimensions).toEqual({ width: 800, height: 600 });
    expect(result.images[0].promptUsed.mainPrompt).toContain('data stream');
    expect(result.images[1].promptUsed.mainPrompt).toContain('gear');
  });
});
