import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createWebflowClient } from '../../src/export/webflow-http-client.js';
import { DEFAULT_FIELD_MAP } from '../../src/export/webflow-types.js';
import type { WebflowConfig } from '../../src/export/webflow-types.js';

function makeConfig(overrides?: Partial<WebflowConfig>): WebflowConfig {
  return {
    apiToken: 'test-token-abc123',
    siteId: 'site-001',
    collectionId: 'col-001',
    fieldMap: DEFAULT_FIELD_MAP,
    ...overrides,
  };
}

// Mock global fetch for all tests
const mockFetch = vi.fn();

beforeEach(() => {
  vi.stubGlobal('fetch', mockFetch);
  mockFetch.mockReset();
});

describe('createWebflowClient', () => {
  describe('testConnection', () => {
    it('returns success when API responds 200', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ displayName: 'My Blog Site' }),
      });

      const client = createWebflowClient(makeConfig());
      const result = await client.testConnection();

      expect(result.success).toBe(true);
      expect(result.message).toContain('My Blog Site');
    });

    it('sends correct auth headers', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ displayName: 'Test' }),
      });

      const client = createWebflowClient(makeConfig({ apiToken: 'my-secret-token' }));
      await client.testConnection();

      const [url, options] = mockFetch.mock.calls[0];
      expect(url).toContain('/sites/site-001');
      expect(options.headers.Authorization).toBe('Bearer my-secret-token');
      expect(options.headers['accept-version']).toBe('2.0.0');
    });

    it('returns failure on 401', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({ message: 'Unauthorized' }),
      });

      const client = createWebflowClient(makeConfig());
      const result = await client.testConnection();

      expect(result.success).toBe(false);
      expect(result.message).toContain('401');
    });
  });

  describe('fetchSchema', () => {
    it('fetches and returns field definitions', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          fields: [
            { slug: 'name', displayName: 'Name', type: 'PlainText', isRequired: true, isEditable: true },
            { slug: 'post-body', displayName: 'Post Body', type: 'RichText', isRequired: false, isEditable: true },
          ],
        }),
      });

      const client = createWebflowClient(makeConfig());
      const schema = await client.fetchSchema('col-001');

      expect(schema).toHaveLength(2);
      expect(schema[0].slug).toBe('name');
      expect(schema[1].type).toBe('RichText');
    });
  });

  describe('publish', () => {
    it('posts to /items/live for live mode', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ id: 'item-123', slug: 'test-post', fieldData: {} }),
      });

      const client = createWebflowClient(makeConfig());
      const result = await client.publish({
        collectionId: 'col-001',
        fieldData: { name: 'Test', slug: 'test-post' },
        mode: 'live',
      });

      expect(result.success).toBe(true);
      expect(result.itemId).toBe('item-123');
      const [url] = mockFetch.mock.calls[0];
      expect(url).toContain('/items/live');
    });

    it('posts to /items for draft mode', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ id: 'item-456', slug: 'draft-post', fieldData: {} }),
      });

      const client = createWebflowClient(makeConfig());
      await client.publish({
        collectionId: 'col-001',
        fieldData: { name: 'Draft', slug: 'draft-post' },
        mode: 'draft',
      });

      const [url] = mockFetch.mock.calls[0];
      expect(url).toContain('/collections/col-001/items');
      expect(url).not.toContain('/items/live');
    });

    it('returns error on 422 validation failure', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 422,
        json: async () => ({ message: "Unique value already in database: 'slug'" }),
      });

      const client = createWebflowClient(makeConfig());
      const result = await client.publish({
        collectionId: 'col-001',
        fieldData: { name: 'Dupe', slug: 'existing-slug' },
        mode: 'live',
      });

      expect(result.success).toBe(false);
      expect(result.errors[0]).toContain('slug');
    });
  });
});
