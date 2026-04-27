// src/mcp-pipeline/mcp-clients.ts
//
// Unified Firecrawl client for search + scrape.
// Uses Firecrawl /search for Google results (replaces BrightData)
// and /scrape for competitor page analysis.

// --- Types ---

export interface SearchResult {
    title: string;
    url: string;
    snippet: string;
    position: number;
}

export interface ScrapeResult {
    url: string;
    title: string;
    content: string;
    headings?: string[];
    wordCount?: number;
}

export interface McpClient {
    name: string;
    search?(query: string): Promise<SearchResult[]>;
    scrape?(url: string): Promise<ScrapeResult>;
}

// =============================================================================
// FAKE CLIENT (for testing)
// =============================================================================

export function createFakeFirecrawlClient(): McpClient & {
    search: (query: string) => Promise<SearchResult[]>;
    scrape: (url: string) => Promise<ScrapeResult>;
} {
    return {
        name: 'firecrawl',
        async search(query: string): Promise<SearchResult[]> {
            return [
                { title: `Top result for ${query}`, url: `https://example.com/1`, snippet: `Comprehensive guide about ${query} with latest data.`, position: 1 },
                { title: `${query} - Expert Analysis`, url: `https://example.com/2`, snippet: `In-depth analysis of ${query} trends and strategies.`, position: 2 },
                { title: `Understanding ${query}`, url: `https://example.com/3`, snippet: `Everything you need to know about ${query} in 2026.`, position: 3 },
            ];
        },
        async scrape(url: string): Promise<ScrapeResult> {
            return {
                url,
                title: `Content from ${url}`,
                content: `This is a comprehensive article found at ${url}. It covers key topics including market trends, best practices, and strategic insights for B2B decision-makers. The content is approximately 1500 words and includes multiple sections with data-backed claims.`,
                headings: ['Introduction', 'Key Trends', 'Best Practices', 'Conclusion'],
                wordCount: 1500,
            };
        },
    };
}

// =============================================================================
// REAL FIRECRAWL CLIENT (search + scrape)
// =============================================================================

/**
 * Unified Firecrawl client — handles both web search and page scraping.
 *
 * Search: POST https://api.firecrawl.dev/v1/search
 * Scrape: POST https://api.firecrawl.dev/v1/scrape
 *
 * Docs: https://docs.firecrawl.dev/api-reference/endpoint/search
 * Docs: https://docs.firecrawl.dev/api-reference/endpoint/scrape
 */
export function createRealFirecrawlClient(config: {
    apiKey: string;
}): McpClient & {
    search: (query: string) => Promise<SearchResult[]>;
    scrape: (url: string) => Promise<ScrapeResult>;
} {
    const headers = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
    };

    return {
        name: 'firecrawl',

        // ---- SEARCH (replaces BrightData) ----
        async search(query: string): Promise<SearchResult[]> {
            const response = await fetch('https://api.firecrawl.dev/v1/search', {
                method: 'POST',
                headers,
                body: JSON.stringify({
                    query,
                    limit: 10,
                    lang: 'en',
                    country: 'us',
                    scrapeOptions: { formats: ['markdown'] },
                }),
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Firecrawl Search API error (${response.status}): ${errorText}`);
            }

            const result = await response.json() as Record<string, any>;

            // Firecrawl search returns { success, data: [ { url, title, description, markdown, position } ] }
            const items = result?.data ?? [];
            if (!Array.isArray(items)) return [];

            return items.slice(0, 10).map((item: Record<string, unknown>, idx: number) => ({
                title: (item.title as string) ?? '',
                url: (item.url as string) ?? '',
                snippet: (item.description as string) ?? '',
                position: (item.position as number) ?? idx + 1,
            }));
        },

        // ---- SCRAPE (same as before) ----
        async scrape(url: string): Promise<ScrapeResult> {
            const response = await fetch('https://api.firecrawl.dev/v1/scrape', {
                method: 'POST',
                headers,
                body: JSON.stringify({
                    url,
                    formats: ['markdown'],
                }),
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Firecrawl Scrape API error (${response.status}): ${errorText}`);
            }

            const result = await response.json() as Record<string, any>;
            const data = result?.data ?? {};
            const metadata = data?.metadata ?? {};
            const markdown: string = data?.markdown ?? '';

            // Extract headings from markdown
            const headings = markdown
                .split('\n')
                .filter((line: string) => line.startsWith('#'))
                .map((line: string) => line.replace(/^#+\s*/, '').trim());

            // Estimate word count
            const wordCount = markdown.split(/\s+/).filter(Boolean).length;

            return {
                url,
                title: metadata.title ?? '',
                content: markdown,
                headings: headings.length > 0 ? headings : undefined,
                wordCount,
            };
        },
    };
}
