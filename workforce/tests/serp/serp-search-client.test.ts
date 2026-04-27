import { describe, it, expect } from 'vitest';
import {
  createFakeSerpSearchClient,
  createSerpSearchClient,
  parseSerpApiResponse,
  type SerpSearchClient,
} from '../../src/serp/serp-search-client.js';

describe('SerpSearchClient', () => {
  describe('createFakeSerpSearchClient', () => {
    it('returns canned results for a query', async () => {
      const client = createFakeSerpSearchClient([
        { url: 'https://example.com/article', title: 'Example Article', snippet: 'A great article', domain: 'example.com', position: 1 },
        { url: 'https://other.com/post', title: 'Other Post', snippet: 'Another post', domain: 'other.com', position: 2 },
      ]);

      const results = await client.search('AI content tools');

      expect(results).toHaveLength(2);
      expect(results[0].url).toBe('https://example.com/article');
      expect(results[1].position).toBe(2);
    });

    it('filters out excluded domains', async () => {
      const client = createFakeSerpSearchClient([
        { url: 'https://example.com/article', title: 'Example', snippet: 'Snippet', domain: 'example.com', position: 1 },
        { url: 'https://competitor.com/post', title: 'Competitor', snippet: 'Snippet', domain: 'competitor.com', position: 2 },
        { url: 'https://youtube.com/watch', title: 'Video', snippet: 'Snippet', domain: 'youtube.com', position: 3 },
      ]);

      const results = await client.search('query', { excludeDomains: ['youtube.com', 'example.com'] });

      expect(results).toHaveLength(1);
      expect(results[0].domain).toBe('competitor.com');
    });

    it('returns empty array when all results are excluded', async () => {
      const client = createFakeSerpSearchClient([
        { url: 'https://youtube.com/watch', title: 'Video', snippet: 'Snippet', domain: 'youtube.com', position: 1 },
      ]);

      const results = await client.search('query', { excludeDomains: ['youtube.com'] });

      expect(results).toEqual([]);
    });

    it('returns empty array when no canned results', async () => {
      const client = createFakeSerpSearchClient([]);

      const results = await client.search('anything');

      expect(results).toEqual([]);
    });
  });

  describe('parseSerpApiResponse', () => {
    it('extracts organic results from SerpAPI response', () => {
      const apiResponse = {
        organic_results: [
          {
            position: 1,
            title: 'Best AI Tools for Content',
            link: 'https://example.com/ai-tools',
            snippet: 'A comprehensive guide to AI tools.',
            displayed_link: 'example.com/ai-tools',
          },
          {
            position: 2,
            title: 'Content Marketing Guide',
            link: 'https://blog.other.com/guide',
            snippet: 'Learn content marketing.',
            displayed_link: 'blog.other.com/guide',
          },
        ],
      };

      const results = parseSerpApiResponse(apiResponse);

      expect(results).toHaveLength(2);
      expect(results[0]).toEqual({
        url: 'https://example.com/ai-tools',
        title: 'Best AI Tools for Content',
        snippet: 'A comprehensive guide to AI tools.',
        domain: 'example.com',
        position: 1,
      });
      expect(results[1].domain).toBe('blog.other.com');
    });

    it('returns empty array when no organic_results', () => {
      const results = parseSerpApiResponse({});

      expect(results).toEqual([]);
    });

    it('extracts domain from URL correctly', () => {
      const apiResponse = {
        organic_results: [
          {
            position: 1,
            title: 'Test',
            link: 'https://www.example.com/path/to/page',
            snippet: 'Test snippet',
            displayed_link: 'www.example.com',
          },
        ],
      };

      const results = parseSerpApiResponse(apiResponse);

      expect(results[0].domain).toBe('example.com');
    });

    it('handles missing fields gracefully', () => {
      const apiResponse = {
        organic_results: [
          {
            position: 1,
            link: 'https://example.com/page',
          },
        ],
      };

      const results = parseSerpApiResponse(apiResponse);

      expect(results).toHaveLength(1);
      expect(results[0].title).toBe('');
      expect(results[0].snippet).toBe('');
    });
  });
});
