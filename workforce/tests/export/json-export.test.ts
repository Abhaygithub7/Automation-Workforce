import { describe, it, expect } from 'vitest';
import {
  generateBlogJson,
  type BlogJsonInput,
  type BlogJson,
} from '../../src/export/json-export.js';

function makeValidExportInput(): BlogJsonInput {
  return {
    draft: {
      markdown: [
        '# How AI Blog Generation Works in 2026',
        '',
        '## The Multi-Agent Approach',
        '',
        'AI blog generation uses specialized agents.',
        '',
        '## Why Quality Matters',
        '',
        'Content quality drives organic traffic.',
      ].join('\n'),
      wordCount: 1200,
    },
    keywordCluster: {
      primary: 'ai blog generation',
      secondary: ['blog automation'],
      intent: 'informational',
    },
    seoBlueprint: {
      metaTitle: 'How AI Blog Generation Works | Acme',
      metaDescription: 'Learn how multi-agent AI generates better blog content in 2026.',
      schemaType: 'Article',
      faqRequired: false,
      internalLinks: ['/blog/content-strategy', '/blog/seo-guide'],
      externalLinks: ['https://example.com/ai-research'],
      geoRequirements: {
        entityDensityTarget: 0.1,
        keyEntities: ['ai blog generation'],
        quotableStatementTargets: 2,
      },
    },
    bannerImage: {
      url: 'https://cdn.example.com/images/banner-123.png',
      alt: 'Multi-agent AI system generating blog content',
      caption: 'How multiple AI agents collaborate to create content',
      title: 'AI Blog Generation Banner',
      visualType: 'concept',
    },
    inlineImage: {
      url: 'https://cdn.example.com/images/inline-456.png',
      alt: 'Structured debate model diagram',
      caption: 'The structured debate process between AI agents',
      title: 'Debate Model Diagram',
      visualType: 'process',
      placementAfterHeading: 'The Multi-Agent Approach',
    },
    faq: [],
  };
}

describe('generateBlogJson', () => {
  it('extracts title from H1 in markdown', () => {
    const json = generateBlogJson(makeValidExportInput());

    expect(json.title).toBe('How AI Blog Generation Works in 2026');
  });

  it('generates slug from primary keyword', () => {
    const json = generateBlogJson(makeValidExportInput());

    expect(json.slug).toBe('ai-blog-generation');
  });

  it('includes meta title and description from SEO blueprint', () => {
    const json = generateBlogJson(makeValidExportInput());

    expect(json.meta_title).toBe('How AI Blog Generation Works | Acme');
    expect(json.meta_description).toBe(
      'Learn how multi-agent AI generates better blog content in 2026.'
    );
  });

  it('includes banner image block', () => {
    const json = generateBlogJson(makeValidExportInput());

    expect(json.banner_image.url).toContain('banner-123');
    expect(json.banner_image.alt).toContain('Multi-agent');
    expect(json.banner_image.caption).toBeDefined();
    expect(json.banner_image.title).toBeDefined();
    expect(json.banner_image.visual_type).toBe('concept');
  });

  it('includes inline image block with placement', () => {
    const json = generateBlogJson(makeValidExportInput());

    expect(json.inline_image.url).toContain('inline-456');
    expect(json.inline_image.placement_after_heading).toBe('The Multi-Agent Approach');
  });

  it('includes content markdown', () => {
    const json = generateBlogJson(makeValidExportInput());

    expect(json.content_markdown).toContain('## The Multi-Agent Approach');
    expect(json.content_markdown).toContain('## Why Quality Matters');
  });

  it('includes internal links from SEO blueprint', () => {
    const json = generateBlogJson(makeValidExportInput());

    expect(json.internal_links).toHaveLength(2);
    expect(json.internal_links[0].url).toBe('/blog/content-strategy');
  });

  it('includes external links from SEO blueprint', () => {
    const json = generateBlogJson(makeValidExportInput());

    expect(json.external_links).toHaveLength(1);
    expect(json.external_links[0].url).toBe('https://example.com/ai-research');
  });

  it('includes schema object', () => {
    const json = generateBlogJson(makeValidExportInput());

    expect(json.schema['@context']).toBe('https://schema.org');
    expect(json.schema['@type']).toBe('Article');
    expect(json.schema['headline']).toBe('How AI Blog Generation Works in 2026');
  });

  it('returns empty FAQ array when no FAQ provided', () => {
    const json = generateBlogJson(makeValidExportInput());

    expect(json.faq).toEqual([]);
  });

  it('includes FAQ when provided', () => {
    const input = makeValidExportInput();
    input.faq = [
      { question: 'What is AI blog generation?', answer: 'It uses multiple AI agents.' },
      { question: 'How does it work?', answer: 'Through structured debate.' },
    ];

    const json = generateBlogJson(input);

    expect(json.faq).toHaveLength(2);
    expect(json.faq[0].question).toBe('What is AI blog generation?');
    expect(json.faq[1].answer).toBe('Through structured debate.');
  });

  it('generates slug with no special characters', () => {
    const input = makeValidExportInput();
    input.keywordCluster.primary = "AI Blog Generation: The Complete Guide (2026)";

    const json = generateBlogJson(input);

    expect(json.slug).toBe('ai-blog-generation-the-complete-guide-2026');
    expect(json.slug).toMatch(/^[a-z0-9-]+$/);
  });

  it('includes all required top-level keys', () => {
    const json = generateBlogJson(makeValidExportInput());

    const requiredKeys = [
      'title', 'slug', 'meta_title', 'meta_description',
      'banner_image', 'content_markdown', 'inline_image',
      'faq', 'schema', 'internal_links', 'external_links',
    ];
    requiredKeys.forEach((key) => {
      expect(json).toHaveProperty(key);
    });
  });

  it('throws if H1 is missing from markdown', () => {
    const input = makeValidExportInput();
    input.draft.markdown = '## No H1 here\n\nJust content.';

    expect(() => generateBlogJson(input)).toThrow('No H1 heading found in draft');
  });
});
