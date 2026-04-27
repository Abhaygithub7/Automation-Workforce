import { describe, it, expect } from 'vitest';
import { buildImagePrompt } from '../../src/image/prompt-builder.js';
import type { ImageConcept } from '../../src/image/types.js';

const BANNER_CONCEPT: ImageConcept = {
  imageType: 'banner',
  visualElements: ['flowing data stream'],
  description: 'A visual representing data flowing through an AI pipeline',
};

const IN_ARTICLE_CONCEPT: ImageConcept = {
  imageType: 'in-article',
  visualElements: ['gear', 'document'],
  description: 'How automation transforms document processing',
  placementHeading: 'How It Works',
};

describe('buildImagePrompt', () => {
  it('returns banner dimensions (1200x630) for banner concept', () => {
    const prompt = buildImagePrompt(BANNER_CONCEPT);

    expect(prompt.dimensions).toEqual({ width: 1200, height: 630 });
  });

  it('returns in-article dimensions (800x600) for in-article concept', () => {
    const prompt = buildImagePrompt(IN_ARTICLE_CONCEPT);

    expect(prompt.dimensions).toEqual({ width: 800, height: 600 });
  });

  it('includes visual elements in main prompt', () => {
    const prompt = buildImagePrompt(IN_ARTICLE_CONCEPT);

    expect(prompt.mainPrompt).toContain('gear');
    expect(prompt.mainPrompt).toContain('document');
  });

  it('includes concept description in main prompt', () => {
    const prompt = buildImagePrompt(BANNER_CONCEPT);

    expect(prompt.mainPrompt).toContain('data flowing through an AI pipeline');
  });

  it('includes mandatory positive terms in main prompt', () => {
    const prompt = buildImagePrompt(BANNER_CONCEPT);

    expect(prompt.mainPrompt.toLowerCase()).toContain('whitespace');
    expect(prompt.mainPrompt.toLowerCase()).toContain('balanced composition');
    expect(prompt.mainPrompt.toLowerCase()).toContain('minimal design');
  });

  it('includes all banned elements in negative prompt', () => {
    const prompt = buildImagePrompt(BANNER_CONCEPT);

    expect(prompt.negativePrompt.toLowerCase()).toContain('no humans');
    expect(prompt.negativePrompt.toLowerCase()).toContain('no faces');
    expect(prompt.negativePrompt.toLowerCase()).toContain('no icons');
    expect(prompt.negativePrompt.toLowerCase()).toContain('no emojis');
    expect(prompt.negativePrompt.toLowerCase()).toContain('no timeline');
    expect(prompt.negativePrompt.toLowerCase()).toContain('no clutter');
  });

  it('includes layout guidance with negative space', () => {
    const prompt = buildImagePrompt(BANNER_CONCEPT);

    expect(prompt.layoutGuidance.toLowerCase()).toContain('negative space');
    expect(prompt.layoutGuidance.toLowerCase()).toContain('uncluttered');
  });

  it('includes professional style guidance', () => {
    const prompt = buildImagePrompt(BANNER_CONCEPT);

    expect(prompt.styleGuidance.toLowerCase()).toContain('professional');
    expect(prompt.styleGuidance.toLowerCase()).toContain('modern');
    expect(prompt.styleGuidance.toLowerCase()).toContain('minimal');
  });
});
