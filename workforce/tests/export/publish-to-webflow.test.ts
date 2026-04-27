import { describe, it, expect } from 'vitest';
import { buildFieldData, publishToWebflow } from '../../src/export/publish-to-webflow.js';
import { createFakeWebflowClient } from '../../src/export/webflow-client.js';
import { DEFAULT_FIELD_MAP } from '../../src/export/webflow-types.js';
import type { BlogJson } from '../../src/export/json-export.js';
import type { FieldMap } from '../../src/export/webflow-types.js';

function makeBlogJson(overrides?: Partial<BlogJson>): BlogJson {
  return {
    title: 'How AI Agents Generate Blog Content',
    slug: 'ai-agents-blog-content',
    meta_title: 'AI Agents Blog Content | Acme',
    meta_description: 'Learn how AI agents generate high-quality blog content.',
    banner_image: { url: 'https://cdn.example.com/banner.png', alt: 'Banner', caption: 'A banner image', title: 'Banner Title', visual_type: 'concept' },
    content_markdown: '# How AI Agents Generate Blog Content\n\n## Introduction\n\nGreat content starts here.',
    inline_image: { url: 'https://cdn.example.com/inline.png', alt: 'Inline', caption: 'An inline image', title: 'Inline Title', visual_type: 'process', placement_after_heading: 'Introduction' },
    faq: [{ question: 'What are AI agents?', answer: 'Software entities that reason.' }],
    schema: { '@context': 'https://schema.org', '@type': 'Article', headline: 'How AI Agents Generate Blog Content' },
    internal_links: [{ url: '/blog/ai-strategy', anchor_text: 'AI strategy' }],
    external_links: [{ url: 'https://research.example.com/study', anchor_text: 'research study' }],
    ...overrides,
  };
}

describe('buildFieldData', () => {
  it('maps BlogJson fields to Webflow slugs using fieldMap', () => {
    const blogJson = makeBlogJson();

    const { fieldData } = buildFieldData(blogJson, DEFAULT_FIELD_MAP);

    expect(fieldData.name).toBe('How AI Agents Generate Blog Content');
    expect(fieldData.slug).toBe('ai-agents-blog-content');
    expect(fieldData['post-summary']).toBe('Learn how AI agents generate high-quality blog content.');
    expect(fieldData['post-body']).toBeDefined();
  });

  it('skips fields mapped to null', () => {
    const blogJson = makeBlogJson();

    const { fieldData } = buildFieldData(blogJson, DEFAULT_FIELD_MAP);

    // meta_title is mapped to null in DEFAULT_FIELD_MAP
    expect(fieldData['meta_title']).toBeUndefined();
  });

  it('produces warnings for skipped fields', () => {
    const blogJson = makeBlogJson();

    const { warnings } = buildFieldData(blogJson, DEFAULT_FIELD_MAP);

    expect(warnings.some((w) => w.includes('meta_title'))).toBe(true);
  });

  it('stores unmapped fields in metadata field when configured', () => {
    const blogJson = makeBlogJson();

    const { fieldData } = buildFieldData(blogJson, DEFAULT_FIELD_MAP, 'post-metadata');

    expect(fieldData['post-metadata']).toBeDefined();
    const metadata = JSON.parse(fieldData['post-metadata'] as string);
    expect(metadata.meta_title).toBe('AI Agents Blog Content | Acme');
  });

  it('works with a custom field map', () => {
    const blogJson = makeBlogJson();
    const customMap: FieldMap = {
      title: 'blog-title',
      slug: 'slug',
      content_markdown: 'body-html',
    };

    const { fieldData } = buildFieldData(blogJson, customMap);

    expect(fieldData['blog-title']).toBe('How AI Agents Generate Blog Content');
    expect(fieldData['body-html']).toBeDefined();
  });
});

describe('publishToWebflow', () => {
  it('publishes in live mode via client', async () => {
    const client = createFakeWebflowClient();
    const blogJson = makeBlogJson();

    const result = await publishToWebflow({
      blogJson,
      collectionId: 'col-123',
      fieldMap: DEFAULT_FIELD_MAP,
      client,
      mode: 'live',
    });

    expect(result.success).toBe(true);
    expect(result.mode).toBe('live');
    expect(client.getPublishedItems()).toHaveLength(1);
  });

  it('publishes in draft mode', async () => {
    const client = createFakeWebflowClient();
    const blogJson = makeBlogJson();

    const result = await publishToWebflow({
      blogJson,
      collectionId: 'col-123',
      fieldMap: DEFAULT_FIELD_MAP,
      client,
      mode: 'draft',
    });

    expect(result.success).toBe(true);
    expect(result.mode).toBe('draft');
  });

  it('dry-run validates but does not call client.publish', async () => {
    const client = createFakeWebflowClient();
    const blogJson = makeBlogJson();

    const result = await publishToWebflow({
      blogJson,
      collectionId: 'col-123',
      fieldMap: DEFAULT_FIELD_MAP,
      client,
      mode: 'dry-run',
    });

    expect(result.success).toBe(true);
    expect(result.mode).toBe('dry-run');
    expect(client.getPublishedItems()).toHaveLength(0);
  });

  it('passes metadata field through to buildFieldData', async () => {
    const client = createFakeWebflowClient();
    const blogJson = makeBlogJson();

    await publishToWebflow({
      blogJson,
      collectionId: 'col-123',
      fieldMap: DEFAULT_FIELD_MAP,
      client,
      mode: 'live',
      metadataField: 'post-metadata',
    });

    const items = client.getPublishedItems();
    expect(items[0].fieldData['post-metadata']).toBeDefined();
  });
});
