// tests/mcp-pipeline/mcp-clients.test.ts
import { describe, it, expect } from 'vitest';
import {
    createFakeFirecrawlClient,
    type McpClient,
    type SearchResult,
    type ScrapeResult,
} from '../../src/mcp-pipeline/mcp-clients.js';

describe('FakeFirecrawlClient', () => {
    it('implements the McpClient interface with search + scrape', () => {
        const client = createFakeFirecrawlClient();
        expect(client.name).toBe('firecrawl');
        expect(typeof client.search).toBe('function');
        expect(typeof client.scrape).toBe('function');
    });

    it('returns mock search results for a query', async () => {
        const client = createFakeFirecrawlClient();
        const results = await client.search('AI video commerce');

        expect(results).toHaveLength(3);
        expect(results[0].title).toBeDefined();
        expect(results[0].url).toBeDefined();
        expect(results[0].snippet).toBeDefined();
        expect(results[0].position).toBe(1);
    });

    it('returns different results for different queries', async () => {
        const client = createFakeFirecrawlClient();
        const r1 = await client.search('topic A');
        const r2 = await client.search('topic B');

        expect(r1[0].snippet).toContain('topic A');
        expect(r2[0].snippet).toContain('topic B');
    });

    it('returns scraped content for a URL', async () => {
        const client = createFakeFirecrawlClient();
        const result = await client.scrape('https://example.com/blog');

        expect(result.url).toBe('https://example.com/blog');
        expect(result.title).toBeDefined();
        expect(result.content).toBeDefined();
        expect(result.content.length).toBeGreaterThan(0);
    });

    it('returns structured content with headings', async () => {
        const client = createFakeFirecrawlClient();
        const result = await client.scrape('https://competitor.com/article');

        expect(result.headings).toBeDefined();
        expect(result.headings!.length).toBeGreaterThan(0);
    });

    it('has a wordCount estimate', async () => {
        const client = createFakeFirecrawlClient();
        const result = await client.scrape('https://example.com');
        expect(result.wordCount).toBeGreaterThan(0);
    });
});
