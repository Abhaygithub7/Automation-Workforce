import { describe, it, expect } from 'vitest';
import { runSerpIntelligence } from '../../src/serp/run-serp-intelligence.js';
import { createFakeSerpSearchClient } from '../../src/serp/serp-search-client.js';
import { createFakeFirecrawlClient } from '../../src/serp/firecrawl-client.js';
import { createFakeLLMProvider } from '../../src/agents/fake-llm-provider.js';
import type { KeywordCluster } from '../../src/session/session-context.js';

const KEYWORD_CLUSTER: KeywordCluster = {
  primary: 'AI content marketing tools',
  secondary: ['content automation', 'AI writing'],
  intent: 'informational',
};

function setupClients() {
  const searchClient = createFakeSerpSearchClient([
    { url: 'https://blog.example.com/ai-tools', title: 'Best AI Tools', snippet: 'Top tools for content', domain: 'blog.example.com', position: 1 },
    { url: 'https://techsite.com/guide', title: 'Content Guide', snippet: 'A guide to content marketing', domain: 'techsite.com', position: 2 },
    { url: 'https://youtube.com/watch?v=123', title: 'Video Tutorial', snippet: 'Watch this', domain: 'youtube.com', position: 3 },
    { url: 'https://reddit.com/r/marketing', title: 'Reddit Thread', snippet: 'Discussion', domain: 'reddit.com', position: 4 },
    { url: 'https://deep.com/article', title: 'Deep Dive', snippet: 'In depth analysis', domain: 'deep.com', position: 5 },
    { url: 'https://acme.com/blog', title: 'Our Blog', snippet: 'Client own domain', domain: 'acme.com', position: 6 },
  ]);

  const firecrawlClient = createFakeFirecrawlClient({
    'https://blog.example.com/ai-tools': {
      url: 'https://blog.example.com/ai-tools',
      title: 'Best AI Tools',
      metaDescription: 'Top AI tools for content marketing.',
      markdownContent: '# Best AI Tools for Content Marketing\n\n## Introduction\n\nAI is transforming content. Here are the best tools.\n\n## Tool 1: WriterBot\n\nWriterBot helps you write faster.\n\n## Tool 2: ContentAI\n\nContentAI optimizes your content.\n\n## FAQ\n\nQ: Are AI tools worth it?\nA: Yes, they save time.',
      scrapedAt: new Date('2026-02-17'),
    },
    'https://techsite.com/guide': {
      url: 'https://techsite.com/guide',
      title: 'Content Guide',
      metaDescription: 'Complete guide to content marketing.',
      markdownContent: '# Content Marketing Guide\n\n## What is Content Marketing?\n\nContent marketing is a strategy.\n\n## How to Get Started\n\n### Step 1: Define Goals\n\nSet clear goals.\n\n### Step 2: Create Content\n\nWrite quality content.\n\n| Tool | Price |\n|------|-------|\n| A | Free |\n| B | $10 |',
      scrapedAt: new Date('2026-02-17'),
    },
    'https://deep.com/article': {
      url: 'https://deep.com/article',
      title: 'Deep Dive',
      metaDescription: 'In-depth analysis of content tools.',
      markdownContent: '# Deep Dive into AI Content\n\n## Overview\n\nThis is a comprehensive analysis of the current landscape.\n\n- Tool A\n- Tool B\n- Tool C\n\nMore text here to pad the word count a bit more for testing purposes.',
      scrapedAt: new Date('2026-02-17'),
    },
  });

  return { searchClient, firecrawlClient };
}

describe('runSerpIntelligence', () => {
  it('returns sources and aggregated analysis', async () => {
    const { searchClient, firecrawlClient } = setupClients();

    const result = await runSerpIntelligence({
      keywordCluster: KEYWORD_CLUSTER,
      clientDomain: 'acme.com',
      serpSearchClient: searchClient,
      firecrawlClient,
    });

    expect(result.sources.length).toBeGreaterThanOrEqual(1);
    expect(result.analysis).toBeDefined();
    expect(result.analysis.averageWordCount).toBeGreaterThan(0);
  });

  it('excludes client domain, YouTube, and Reddit from results', async () => {
    const { searchClient, firecrawlClient } = setupClients();

    const result = await runSerpIntelligence({
      keywordCluster: KEYWORD_CLUSTER,
      clientDomain: 'acme.com',
      serpSearchClient: searchClient,
      firecrawlClient,
    });

    const domains = result.sources.map((s) => s.domain);
    expect(domains).not.toContain('youtube.com');
    expect(domains).not.toContain('reddit.com');
    expect(domains).not.toContain('acme.com');
  });

  it('limits to top 3 results by default', async () => {
    const { searchClient, firecrawlClient } = setupClients();

    const result = await runSerpIntelligence({
      keywordCluster: KEYWORD_CLUSTER,
      clientDomain: 'acme.com',
      serpSearchClient: searchClient,
      firecrawlClient,
    });

    expect(result.sources.length).toBeLessThanOrEqual(3);
  });

  it('respects custom maxResults', async () => {
    const { searchClient, firecrawlClient } = setupClients();

    const result = await runSerpIntelligence({
      keywordCluster: KEYWORD_CLUSTER,
      clientDomain: 'acme.com',
      serpSearchClient: searchClient,
      firecrawlClient,
      maxResults: 2,
    });

    expect(result.sources.length).toBeLessThanOrEqual(2);
  });

  it('does not include raw markdown in sources', async () => {
    const { searchClient, firecrawlClient } = setupClients();

    const result = await runSerpIntelligence({
      keywordCluster: KEYWORD_CLUSTER,
      clientDomain: 'acme.com',
      serpSearchClient: searchClient,
      firecrawlClient,
    });

    for (const source of result.sources) {
      expect(source).not.toHaveProperty('markdownContent');
    }
  });

  it('aggregates competitor data correctly', async () => {
    const { searchClient, firecrawlClient } = setupClients();

    const result = await runSerpIntelligence({
      keywordCluster: KEYWORD_CLUSTER,
      clientDomain: 'acme.com',
      serpSearchClient: searchClient,
      firecrawlClient,
    });

    expect(result.analysis.competitors.length).toBeGreaterThanOrEqual(1);
    for (const comp of result.analysis.competitors) {
      expect(comp.url).toBeTruthy();
      expect(comp.wordCount).toBeGreaterThan(0);
      expect(typeof comp.headingCount).toBe('number');
      expect(typeof comp.hasFaq).toBe('boolean');
      expect(typeof comp.hasSchema).toBe('boolean');
    }
  });

  it('detects FAQ presence across sources', async () => {
    const { searchClient, firecrawlClient } = setupClients();

    const result = await runSerpIntelligence({
      keywordCluster: KEYWORD_CLUSTER,
      clientDomain: 'acme.com',
      serpSearchClient: searchClient,
      firecrawlClient,
    });

    // First source has FAQ section
    expect(result.analysis.faqPresence).toBe(true);
  });

  it('collects heading patterns across sources', async () => {
    const { searchClient, firecrawlClient } = setupClients();

    const result = await runSerpIntelligence({
      keywordCluster: KEYWORD_CLUSTER,
      clientDomain: 'acme.com',
      serpSearchClient: searchClient,
      firecrawlClient,
    });

    expect(result.analysis.headingPatterns.length).toBeGreaterThan(0);
  });

  it('returns empty result when no search results found', async () => {
    const searchClient = createFakeSerpSearchClient([]);
    const firecrawlClient = createFakeFirecrawlClient({});

    const result = await runSerpIntelligence({
      keywordCluster: KEYWORD_CLUSTER,
      clientDomain: 'acme.com',
      serpSearchClient: searchClient,
      firecrawlClient,
    });

    expect(result.sources).toEqual([]);
    expect(result.analysis.averageWordCount).toBe(0);
    expect(result.analysis.competitors).toEqual([]);
  });

  it('includes llmSynthesis when llmProvider is provided', async () => {
    const { searchClient, firecrawlClient } = setupClients();
    const synthesisJson = JSON.stringify({
      topicalThemes: ['AI tools', 'Content strategy'],
      recurringSubtopics: ['Automation'],
      entityFrequency: [{ entity: 'GPT-4', count: 3 }],
      contentGaps: ['No video content coverage'],
      geoSignals: {
        entityDensityAvg: 2.5,
        citationPatterns: ['According to experts'],
        definitionPatterns: ['X is defined as'],
      },
    });
    const llmProvider = createFakeLLMProvider({ defaultResponse: synthesisJson });

    const result = await runSerpIntelligence({
      keywordCluster: KEYWORD_CLUSTER,
      clientDomain: 'acme.com',
      serpSearchClient: searchClient,
      firecrawlClient,
      llmProvider,
    });

    expect(result.llmSynthesis).toBeDefined();
    expect(result.llmSynthesis!.topicalThemes).toEqual(['AI tools', 'Content strategy']);
    expect(result.llmSynthesis!.geoSignals.entityDensityAvg).toBe(2.5);
  });

  it('does not include llmSynthesis when no llmProvider', async () => {
    const { searchClient, firecrawlClient } = setupClients();

    const result = await runSerpIntelligence({
      keywordCluster: KEYWORD_CLUSTER,
      clientDomain: 'acme.com',
      serpSearchClient: searchClient,
      firecrawlClient,
    });

    expect(result.llmSynthesis).toBeUndefined();
  });
});
