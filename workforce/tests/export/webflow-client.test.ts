import { describe, it, expect } from 'vitest';
import { createFakeWebflowClient } from '../../src/export/webflow-client.js';
import { DEFAULT_FIELD_MAP } from '../../src/export/webflow-types.js';
import type { PublishMode } from '../../src/export/webflow-types.js';

describe('DEFAULT_FIELD_MAP', () => {
  it('maps title to name', () => {
    expect(DEFAULT_FIELD_MAP.title).toBe('name');
  });

  it('maps slug to slug', () => {
    expect(DEFAULT_FIELD_MAP.slug).toBe('slug');
  });

  it('maps content_markdown to post-body', () => {
    expect(DEFAULT_FIELD_MAP.content_markdown).toBe('post-body');
  });

  it('skips meta_title (null)', () => {
    expect(DEFAULT_FIELD_MAP.meta_title).toBeNull();
  });
});

describe('createFakeWebflowClient', () => {
  it('testConnection returns success', async () => {
    const client = createFakeWebflowClient();

    const result = await client.testConnection();

    expect(result.success).toBe(true);
    expect(result.message).toBeDefined();
  });

  it('fetchSchema returns field definitions', async () => {
    const client = createFakeWebflowClient();

    const schema = await client.fetchSchema('col-123');

    expect(schema.length).toBeGreaterThan(0);
    expect(schema[0]).toHaveProperty('slug');
    expect(schema[0]).toHaveProperty('type');
    expect(schema[0]).toHaveProperty('isRequired');
  });

  it('publishes in live mode and returns success', async () => {
    const client = createFakeWebflowClient();
    const fieldData = { name: 'Test Post', slug: 'test-post', 'post-body': '<p>Hello</p>' };

    const result = await client.publish({ collectionId: 'col-123', fieldData, mode: 'live' });

    expect(result.success).toBe(true);
    expect(result.itemId).toBeDefined();
    expect(result.slug).toBe('test-post');
    expect(result.mode).toBe('live');
    expect(result.errors).toHaveLength(0);
  });

  it('publishes in draft mode', async () => {
    const client = createFakeWebflowClient();
    const fieldData = { name: 'Draft Post', slug: 'draft-post' };

    const result = await client.publish({ collectionId: 'col-123', fieldData, mode: 'draft' });

    expect(result.success).toBe(true);
    expect(result.mode).toBe('draft');
  });

  it('tracks published items for assertions', async () => {
    const client = createFakeWebflowClient();

    await client.publish({
      collectionId: 'col-123',
      fieldData: { name: 'Post 1', slug: 'post-1' },
      mode: 'live',
    });
    await client.publish({
      collectionId: 'col-456',
      fieldData: { name: 'Post 2', slug: 'post-2' },
      mode: 'draft',
    });

    const items = client.getPublishedItems();

    expect(items).toHaveLength(2);
    expect(items[0].collectionId).toBe('col-123');
    expect(items[1].mode).toBe('draft');
  });

  it('returns error when required name field is missing', async () => {
    const client = createFakeWebflowClient();

    const result = await client.publish({
      collectionId: 'col-123',
      fieldData: { slug: 'no-name' },
      mode: 'live',
    });

    expect(result.success).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it('returns error when required slug field is missing', async () => {
    const client = createFakeWebflowClient();

    const result = await client.publish({
      collectionId: 'col-123',
      fieldData: { name: 'No Slug' },
      mode: 'live',
    });

    expect(result.success).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
  });
});
