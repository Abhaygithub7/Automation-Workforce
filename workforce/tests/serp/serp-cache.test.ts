import { describe, it, expect } from 'vitest';
import { hashKeywordCluster, isSerpCacheFresh } from '../../src/serp/serp-cache.js';
import { createInMemoryRepository } from '../../src/database/repository.js';
import type { KeywordCluster } from '../../src/session/session-context.js';
import type { SerpSourceRecord, SerpAnalysisRecord } from '../../src/database/repository.js';

describe('hashKeywordCluster', () => {
  it('produces a deterministic hash for a keyword cluster', () => {
    const cluster: KeywordCluster = {
      primary: 'AI content marketing',
      secondary: ['content automation', 'AI writing'],
      intent: 'informational',
    };

    const hash1 = hashKeywordCluster(cluster);
    const hash2 = hashKeywordCluster(cluster);

    expect(hash1).toBe(hash2);
    expect(typeof hash1).toBe('string');
    expect(hash1.length).toBeGreaterThan(0);
  });

  it('produces the same hash regardless of secondary keyword order', () => {
    const cluster1: KeywordCluster = {
      primary: 'AI tools',
      secondary: ['writing', 'automation'],
      intent: 'informational',
    };
    const cluster2: KeywordCluster = {
      primary: 'AI tools',
      secondary: ['automation', 'writing'],
      intent: 'informational',
    };

    expect(hashKeywordCluster(cluster1)).toBe(hashKeywordCluster(cluster2));
  });

  it('produces different hashes for different clusters', () => {
    const cluster1: KeywordCluster = {
      primary: 'AI tools',
      secondary: ['writing'],
      intent: 'informational',
    };
    const cluster2: KeywordCluster = {
      primary: 'AI tools',
      secondary: ['writing'],
      intent: 'transactional',
    };

    expect(hashKeywordCluster(cluster1)).not.toBe(hashKeywordCluster(cluster2));
  });
});

describe('isSerpCacheFresh', () => {
  it('returns true for a record scraped within 14 days', () => {
    const record = { scrapedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) }; // 5 days ago

    expect(isSerpCacheFresh(record)).toBe(true);
  });

  it('returns false for a record older than 14 days', () => {
    const record = { scrapedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000) }; // 15 days ago

    expect(isSerpCacheFresh(record)).toBe(false);
  });

  it('respects custom maxAgeDays', () => {
    const record = { scrapedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) }; // 5 days ago

    expect(isSerpCacheFresh(record, 3)).toBe(false);
    expect(isSerpCacheFresh(record, 7)).toBe(true);
  });

  it('works with createdAt field', () => {
    const fresh = { createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000) }; // 1 day ago
    const stale = { createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000) }; // 20 days ago

    expect(isSerpCacheFresh(fresh)).toBe(true);
    expect(isSerpCacheFresh(stale)).toBe(false);
  });
});

describe('repository SERP sources', () => {
  it('saves and retrieves SERP sources by primary keyword', async () => {
    const repo = createInMemoryRepository();
    const sources: SerpSourceRecord[] = [
      {
        id: 'src-1',
        primaryKeyword: 'AI tools',
        url: 'https://example.com/ai',
        title: 'AI Tools Guide',
        domain: 'example.com',
        metaDescription: 'A guide to AI tools',
        markdownContent: '# AI Tools\n\nContent here.',
        wordCount: 5,
        scrapedAt: new Date('2026-02-15'),
      },
    ];

    await repo.saveSerpSources('AI tools', sources);
    const retrieved = await repo.getSerpSources('AI tools');

    expect(retrieved).toHaveLength(1);
    expect(retrieved[0].url).toBe('https://example.com/ai');
    expect(retrieved[0].primaryKeyword).toBe('AI tools');
  });

  it('returns empty array for unknown primary keyword', async () => {
    const repo = createInMemoryRepository();

    const retrieved = await repo.getSerpSources('unknown keyword');

    expect(retrieved).toEqual([]);
  });
});

describe('repository SERP analysis', () => {
  it('saves and retrieves SERP analysis by cluster hash', async () => {
    const repo = createInMemoryRepository();
    const analysis: SerpAnalysisRecord = {
      id: 'ana-1',
      keywordClusterHash: 'abc123',
      primaryKeyword: 'AI tools',
      averageWordCount: 1500,
      headingPatterns: [{ level: 2, text: 'Introduction' }],
      faqPresence: true,
      schemaTypesDetected: ['Article', 'FAQ'],
      competitors: [{ url: 'https://example.com', wordCount: 1500, headingCount: 5, hasFaq: true, hasSchema: true }],
      llmSynthesis: { topicalThemes: ['AI'] },
      createdAt: new Date('2026-02-15'),
    };

    await repo.saveSerpAnalysis(analysis);
    const retrieved = await repo.getSerpAnalysis('abc123');

    expect(retrieved).not.toBeNull();
    expect(retrieved!.primaryKeyword).toBe('AI tools');
    expect(retrieved!.faqPresence).toBe(true);
    expect(retrieved!.llmSynthesis).toEqual({ topicalThemes: ['AI'] });
  });

  it('returns null for unknown cluster hash', async () => {
    const repo = createInMemoryRepository();

    const retrieved = await repo.getSerpAnalysis('nonexistent');

    expect(retrieved).toBeNull();
  });

  it('overwrites existing analysis for same cluster hash', async () => {
    const repo = createInMemoryRepository();
    const analysis1: SerpAnalysisRecord = {
      id: 'ana-1',
      keywordClusterHash: 'abc123',
      primaryKeyword: 'AI tools',
      averageWordCount: 1000,
      headingPatterns: [],
      faqPresence: false,
      schemaTypesDetected: [],
      competitors: [],
      createdAt: new Date('2026-02-10'),
    };
    const analysis2: SerpAnalysisRecord = {
      ...analysis1,
      id: 'ana-2',
      averageWordCount: 2000,
      createdAt: new Date('2026-02-15'),
    };

    await repo.saveSerpAnalysis(analysis1);
    await repo.saveSerpAnalysis(analysis2);
    const retrieved = await repo.getSerpAnalysis('abc123');

    expect(retrieved!.averageWordCount).toBe(2000);
    expect(retrieved!.id).toBe('ana-2');
  });
});
