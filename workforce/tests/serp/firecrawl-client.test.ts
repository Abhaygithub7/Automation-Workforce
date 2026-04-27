import { describe, it, expect } from 'vitest';
import {
  createFakeFirecrawlClient,
  parseFirecrawlResponse,
  type FirecrawlClient,
} from '../../src/serp/firecrawl-client.js';

describe('FirecrawlClient', () => {
  describe('createFakeFirecrawlClient', () => {
    it('returns canned page for a matching URL', async () => {
      const client = createFakeFirecrawlClient({
        'https://example.com/article': {
          url: 'https://example.com/article',
          title: 'Example Article',
          metaDescription: 'A great article about AI.',
          markdownContent: '# AI Tools\n\nThis is content about AI tools.',
          scrapedAt: new Date('2026-02-17'),
        },
      });

      const result = await client.scrape('https://example.com/article');

      expect(result.url).toBe('https://example.com/article');
      expect(result.title).toBe('Example Article');
      expect(result.markdownContent).toContain('AI Tools');
    });

    it('throws for unknown URL', async () => {
      const client = createFakeFirecrawlClient({});

      await expect(client.scrape('https://unknown.com')).rejects.toThrow('No fake page');
    });

    it('returns different pages for different URLs', async () => {
      const client = createFakeFirecrawlClient({
        'https://a.com': {
          url: 'https://a.com',
          title: 'Page A',
          metaDescription: 'Desc A',
          markdownContent: 'Content A',
          scrapedAt: new Date('2026-02-17'),
        },
        'https://b.com': {
          url: 'https://b.com',
          title: 'Page B',
          metaDescription: 'Desc B',
          markdownContent: 'Content B',
          scrapedAt: new Date('2026-02-17'),
        },
      });

      const pageA = await client.scrape('https://a.com');
      const pageB = await client.scrape('https://b.com');

      expect(pageA.title).toBe('Page A');
      expect(pageB.title).toBe('Page B');
    });
  });

  describe('parseFirecrawlResponse', () => {
    it('extracts markdown and metadata from Firecrawl API response', () => {
      const apiResponse = {
        success: true,
        data: {
          markdown: '# Hello World\n\nSome content here.',
          metadata: {
            title: 'Hello World Page',
            description: 'A page about hello world.',
            sourceURL: 'https://example.com/hello',
            statusCode: 200,
          },
        },
      };

      const result = parseFirecrawlResponse(apiResponse, 'https://example.com/hello');

      expect(result.url).toBe('https://example.com/hello');
      expect(result.title).toBe('Hello World Page');
      expect(result.metaDescription).toBe('A page about hello world.');
      expect(result.markdownContent).toBe('# Hello World\n\nSome content here.');
      expect(result.scrapedAt).toBeInstanceOf(Date);
    });

    it('handles title as array', () => {
      const apiResponse = {
        success: true,
        data: {
          markdown: 'Content',
          metadata: {
            title: ['First Title', 'Second Title'],
            description: 'Desc',
          },
        },
      };

      const result = parseFirecrawlResponse(apiResponse, 'https://example.com');

      expect(result.title).toBe('First Title');
    });

    it('handles description as array', () => {
      const apiResponse = {
        success: true,
        data: {
          markdown: 'Content',
          metadata: {
            title: 'Title',
            description: ['First desc', 'Second desc'],
          },
        },
      };

      const result = parseFirecrawlResponse(apiResponse, 'https://example.com');

      expect(result.metaDescription).toBe('First desc');
    });

    it('defaults to empty strings when metadata is missing', () => {
      const apiResponse = {
        success: true,
        data: {
          markdown: 'Some content',
          metadata: {},
        },
      };

      const result = parseFirecrawlResponse(apiResponse, 'https://example.com');

      expect(result.title).toBe('');
      expect(result.metaDescription).toBe('');
      expect(result.markdownContent).toBe('Some content');
    });

    it('defaults to empty markdown when data.markdown is missing', () => {
      const apiResponse = {
        success: true,
        data: {
          metadata: { title: 'Title' },
        },
      };

      const result = parseFirecrawlResponse(apiResponse, 'https://example.com');

      expect(result.markdownContent).toBe('');
    });
  });
});
