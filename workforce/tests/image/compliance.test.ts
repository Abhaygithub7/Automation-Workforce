import { describe, it, expect } from 'vitest';
import { validateImagePrompt, validateImageSet } from '../../src/image/compliance.js';
import type { ImagePrompt, GeneratedImage } from '../../src/image/types.js';

function makeValidPrompt(overrides?: Partial<ImagePrompt>): ImagePrompt {
  return {
    mainPrompt: 'Professional visualization of data pipeline featuring flowing arrows.',
    negativePrompt: 'no humans, no faces, no icons, no emojis',
    layoutGuidance: 'Ample negative space.',
    styleGuidance: 'Professional, modern.',
    dimensions: { width: 1200, height: 630 },
    ...overrides,
  };
}

function makeValidImage(overrides?: Partial<GeneratedImage>): GeneratedImage {
  return {
    imageUrl: 'https://fake.test/image.png',
    imageType: 'banner',
    promptUsed: makeValidPrompt(),
    altText: 'Data flowing through an AI pipeline',
    caption: 'How data moves through the system',
    title: 'Data Pipeline',
    ...overrides,
  };
}

describe('validateImagePrompt', () => {
  it('passes for a clean prompt', () => {
    const result = validateImagePrompt(makeValidPrompt());

    expect(result.passed).toBe(true);
    expect(result.violations).toEqual([]);
  });

  it('fails when main prompt contains banned word "humans"', () => {
    const prompt = makeValidPrompt({
      mainPrompt: 'A team of humans collaborating on a project',
    });

    const result = validateImagePrompt(prompt);

    expect(result.passed).toBe(false);
    expect(result.violations.length).toBeGreaterThan(0);
    expect(result.violations[0]).toContain('humans');
  });

  it('fails when main prompt contains "emoji"', () => {
    const prompt = makeValidPrompt({
      mainPrompt: 'A colorful emoji-style illustration of workflows',
    });

    const result = validateImagePrompt(prompt);

    expect(result.passed).toBe(false);
    expect(result.violations.some((v) => v.includes('emoji'))).toBe(true);
  });

  it('fails when negative prompt is empty', () => {
    const prompt = makeValidPrompt({ negativePrompt: '' });

    const result = validateImagePrompt(prompt);

    expect(result.passed).toBe(false);
    expect(result.violations.some((v) => v.includes('Negative prompt'))).toBe(true);
  });

  it('detects multiple violations at once', () => {
    const prompt = makeValidPrompt({
      mainPrompt: 'A person holding a smartphone with icons',
      negativePrompt: '',
    });

    const result = validateImagePrompt(prompt);

    expect(result.passed).toBe(false);
    expect(result.violations.length).toBeGreaterThan(2);
  });
});

describe('validateImageSet', () => {
  it('passes for a valid set of 2 images (1 banner + 1 in-article)', () => {
    const images = [
      makeValidImage({ imageType: 'banner' }),
      makeValidImage({ imageType: 'in-article', altText: 'Automation workflow diagram', caption: 'The workflow' }),
    ];

    const result = validateImageSet(images);

    expect(result.passed).toBe(true);
    expect(result.violations).toEqual([]);
  });

  it('fails when there are not exactly 2 images', () => {
    const images = [makeValidImage({ imageType: 'banner' })];

    const result = validateImageSet(images);

    expect(result.passed).toBe(false);
    expect(result.violations.some((v) => v.includes('exactly 2'))).toBe(true);
  });

  it('fails when both images are banners', () => {
    const images = [
      makeValidImage({ imageType: 'banner' }),
      makeValidImage({ imageType: 'banner' }),
    ];

    const result = validateImageSet(images);

    expect(result.passed).toBe(false);
    expect(result.violations.some((v) => v.includes('in-article'))).toBe(true);
  });

  it('fails when alt text exceeds 125 characters', () => {
    const images = [
      makeValidImage({ imageType: 'banner', altText: 'A'.repeat(126) }),
      makeValidImage({ imageType: 'in-article' }),
    ];

    const result = validateImageSet(images);

    expect(result.passed).toBe(false);
    expect(result.violations.some((v) => v.includes('125'))).toBe(true);
  });

  it('fails when alt text is empty', () => {
    const images = [
      makeValidImage({ imageType: 'banner', altText: '' }),
      makeValidImage({ imageType: 'in-article' }),
    ];

    const result = validateImageSet(images);

    expect(result.passed).toBe(false);
    expect(result.violations.some((v) => v.includes('alt text'))).toBe(true);
  });

  it('fails when caption is empty', () => {
    const images = [
      makeValidImage({ imageType: 'banner' }),
      makeValidImage({ imageType: 'in-article', caption: '' }),
    ];

    const result = validateImageSet(images);

    expect(result.passed).toBe(false);
    expect(result.violations.some((v) => v.includes('caption'))).toBe(true);
  });
});
