import { describe, it, expect } from 'vitest';
import { runSerpIntelligence } from '../../src/serp/run-serp-intelligence.js';
import { createFakeSerpSearchClient } from '../../src/serp/serp-search-client.js';
import { createFakeFirecrawlClient } from '../../src/serp/firecrawl-client.js';
import { createInMemoryRepository } from '../../src/database/repository.js';
import { hashKeywordCluster } from '../../src/serp/serp-cache.js';
import type { KeywordCluster } from '../../src/session/session-context.js';
import type { SerpSourceRecord, SerpAnalysisRecord } from '../../src/database/repository.js';

const KEYWORD_CLUSTER: KeywordCluster = {
  primary: 'AI content marketing tools',
  secondary: ['content automation', 'AI writing'],
  intent: 'informational',
};

function setupClients() {
  let searchCallCount = 0;
  let scrapeCallCount = 0;

  const searchClient = createFakeSerpSearchClient([
    { url: 'https://blog.example.com/ai-tools', title: 'Best AI Tools', snippet: 'Top tools', domain: 'blog.example.com', position: 1 },
  ]);

  // Wrap to track calls
  const originalSearch = searchClient.search.bind(searchClient);
  searchClient.search = async (...args) => {
    searchCallCount++;
    return originalSearch(...args);
  };

  const firecrawlClient = createFakeFirecrawlClient({
    'https://blog.example.com/ai-tools': {
      url: 'https://blog.example.com/ai-tools',
      title: 'Best AI Tools',
      metaDescription: 'Top AI tools.',
      markdownContent: '# Best AI Tools\n\n## Introduction\n\nAI is transforming content.\n\n## FAQ\n\nQ: Worth it?\nA: Yes.',
      scrapedAt: new Date('2026-02-17'),
    },
  });

  const originalScrape = firecrawlClient.scrape.bind(firecrawlClient);
  firecrawlClient.scrape = async (...args) => {
    scrapeCallCount++;
    return originalScrape(...args);
  };

  return {
    searchClient,
    firecrawlClient,
    getSearchCallCount: () => searchCallCount,
    getScrapeCallCount: () => scrapeCallCount,
  };
}

describe('runSerpIntelligence with caching', () => {
  it('uses cached sources when fresh, skipping search and scrape', async () => {
    const { searchClient, firecrawlClient, getSearchCallCount, getScrapeCallCount } = setupClients();
    const repo = createInMemoryRepository();

    // Pre-populate cache with fresh sources
    const cachedSources: SerpSourceRecord[] = [
      {
        id: 'cached-1',
        primaryKeyword: 'AI content marketing tools',
        url: 'https://cached.com/article',
        title: 'Cached Article',
        domain: 'cached.com',
        metaDescription: 'From cache.',
        markdownContent: '# Cached Content\n\n## Overview\n\nThis is cached content about AI tools.',
        wordCount: 10,
        scrapedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
      },
    ];
    await repo.saveSerpSources('AI content marketing tools', cachedSources);

    const result = await runSerpIntelligence({
      keywordCluster: KEYWORD_CLUSTER,
      clientDomain: 'acme.com',
      serpSearchClient: searchClient,
      firecrawlClient,
      repository: repo,
    });

    expect(getSearchCallCount()).toBe(0);
    expect(getScrapeCallCount()).toBe(0);
    expect(result.sources[0].url).toBe('https://cached.com/article');
  });

  it('re-fetches when cached sources are expired', async () => {
    const { searchClient, firecrawlClient, getSearchCallCount, getScrapeCallCount } = setupClients();
    const repo = createInMemoryRepository();

    // Pre-populate cache with STALE sources (15 days old)
    const staleSources: SerpSourceRecord[] = [
      {
        id: 'stale-1',
        primaryKeyword: 'AI content marketing tools',
        url: 'https://stale.com/old',
        title: 'Stale Article',
        domain: 'stale.com',
        metaDescription: 'Old data.',
        markdownContent: '# Old Content',
        wordCount: 2,
        scrapedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000), // 15 days ago
      },
    ];
    await repo.saveSerpSources('AI content marketing tools', staleSources);

    const result = await runSerpIntelligence({
      keywordCluster: KEYWORD_CLUSTER,
      clientDomain: 'acme.com',
      serpSearchClient: searchClient,
      firecrawlClient,
      repository: repo,
    });

    expect(getSearchCallCount()).toBe(1);
    expect(getScrapeCallCount()).toBe(1);
    expect(result.sources[0].url).toBe('https://blog.example.com/ai-tools');
  });

  it('saves fetched results to cache for future use', async () => {
    const { searchClient, firecrawlClient } = setupClients();
    const repo = createInMemoryRepository();

    // No cache — will fetch fresh
    await runSerpIntelligence({
      keywordCluster: KEYWORD_CLUSTER,
      clientDomain: 'acme.com',
      serpSearchClient: searchClient,
      firecrawlClient,
      repository: repo,
    });

    // Verify sources were cached
    const cachedSources = await repo.getSerpSources('AI content marketing tools');
    expect(cachedSources.length).toBeGreaterThan(0);
    expect(cachedSources[0].url).toBe('https://blog.example.com/ai-tools');

    // Verify analysis was cached
    const clusterHash = hashKeywordCluster(KEYWORD_CLUSTER);
    const cachedAnalysis = await repo.getSerpAnalysis(clusterHash);
    expect(cachedAnalysis).not.toBeNull();
    expect(cachedAnalysis!.averageWordCount).toBeGreaterThan(0);
  });

  it('uses cached analysis when fresh, skipping re-analysis', async () => {
    const { searchClient, firecrawlClient } = setupClients();
    const repo = createInMemoryRepository();

    // Pre-populate source cache (fresh)
    const cachedSources: SerpSourceRecord[] = [
      {
        id: 'src-1',
        primaryKeyword: 'AI content marketing tools',
        url: 'https://cached.com/article',
        title: 'Cached Article',
        domain: 'cached.com',
        metaDescription: 'From cache.',
        markdownContent: '# Cached\n\n## Heading\n\nSome words here.',
        wordCount: 5,
        scrapedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      },
    ];
    await repo.saveSerpSources('AI content marketing tools', cachedSources);

    // Pre-populate analysis cache (fresh)
    const clusterHash = hashKeywordCluster(KEYWORD_CLUSTER);
    const cachedAnalysis: SerpAnalysisRecord = {
      id: 'ana-1',
      keywordClusterHash: clusterHash,
      primaryKeyword: 'AI content marketing tools',
      averageWordCount: 9999,
      headingPatterns: [],
      faqPresence: true,
      schemaTypesDetected: ['FAQ'],
      competitors: [],
      llmSynthesis: { topicalThemes: ['cached theme'] },
      createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    };
    await repo.saveSerpAnalysis(cachedAnalysis);

    const result = await runSerpIntelligence({
      keywordCluster: KEYWORD_CLUSTER,
      clientDomain: 'acme.com',
      serpSearchClient: searchClient,
      firecrawlClient,
      repository: repo,
    });

    // Should use cached analysis values
    expect(result.analysis.averageWordCount).toBe(9999);
    expect(result.analysis.faqPresence).toBe(true);
    expect(result.llmSynthesis).toEqual({ topicalThemes: ['cached theme'] });
  });

  it('works without repository (no caching, backward compatible)', async () => {
    const { searchClient, firecrawlClient, getSearchCallCount } = setupClients();

    const result = await runSerpIntelligence({
      keywordCluster: KEYWORD_CLUSTER,
      clientDomain: 'acme.com',
      serpSearchClient: searchClient,
      firecrawlClient,
      // no repository
    });

    expect(getSearchCallCount()).toBe(1);
    expect(result.sources.length).toBeGreaterThan(0);
  });
});
