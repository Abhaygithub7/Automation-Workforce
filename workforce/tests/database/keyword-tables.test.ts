import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { createInMemoryRepository } from '../../src/database/repository.js';
import type { KeywordQueueRecord, GscKeywordInsightRecord } from '../../src/database/repository.js';

// --- Migration tests ---

describe('005_keyword_tables migration', () => {
  const sql = readFileSync(join(__dirname, '../../migrations/005_keyword_tables.sql'), 'utf-8');

  it('creates keyword_queue table', () => {
    expect(sql).toContain('CREATE TABLE');
    expect(sql).toContain('keyword_queue');
  });

  it('creates gsc_keyword_insights table', () => {
    expect(sql).toContain('gsc_keyword_insights');
  });

  it('includes unique constraint on keyword_queue (client_id, keyword_cluster)', () => {
    expect(sql).toMatch(/UNIQUE.*client_id.*keyword_cluster/s);
  });

  it('includes priority check constraint', () => {
    expect(sql).toContain('high');
    expect(sql).toContain('medium');
    expect(sql).toContain('low');
  });
});

// --- Repository tests ---

function makeKeywordEntry(overrides?: Partial<KeywordQueueRecord>): Omit<KeywordQueueRecord, 'id' | 'createdAt' | 'updatedAt'> {
  return {
    clientId: 'client-1',
    keywordCluster: 'multi-agent blog generation',
    priority: 'high',
    targetIcp: 'engineering-leaders',
    notes: 'Target for Q1',
    status: 'pending',
    assignedSessionId: undefined,
    ...overrides,
  };
}

function makeGscInsight(overrides?: Partial<GscKeywordInsightRecord>): Omit<GscKeywordInsightRecord, 'id' | 'syncedAt'> {
  return {
    clientId: 'client-1',
    keyword: 'ai content generation',
    pageUrl: 'https://example.com/blog/ai-content',
    impressions: 5000,
    clicks: 250,
    ctr: 0.05,
    avgPosition: 8.3,
    dateRangeStart: new Date('2026-01-01'),
    dateRangeEnd: new Date('2026-01-31'),
    ...overrides,
  };
}

describe('Keyword Queue Repository', () => {
  it('saves and retrieves a keyword entry', async () => {
    const repo = createInMemoryRepository();

    const saved = await repo.saveKeywordEntry(makeKeywordEntry());

    expect(saved.id).toBeDefined();
    expect(saved.keywordCluster).toBe('multi-agent blog generation');

    const entries = await repo.listKeywordQueue('client-1');
    expect(entries).toHaveLength(1);
  });

  it('filters keyword queue by status', async () => {
    const repo = createInMemoryRepository();

    await repo.saveKeywordEntry(makeKeywordEntry({ status: 'pending' }));
    await repo.saveKeywordEntry(makeKeywordEntry({ keywordCluster: 'other topic', status: 'completed' }));

    const pending = await repo.listKeywordQueue('client-1', 'pending');
    expect(pending).toHaveLength(1);
    expect(pending[0].status).toBe('pending');
  });

  it('updates keyword entry status', async () => {
    const repo = createInMemoryRepository();

    const saved = await repo.saveKeywordEntry(makeKeywordEntry());
    const updated = await repo.updateKeywordEntry(saved.id, { status: 'in_progress', assignedSessionId: 'session-1' });

    expect(updated.status).toBe('in_progress');
    expect(updated.assignedSessionId).toBe('session-1');
  });

  it('enforces unique client_id + keyword_cluster', async () => {
    const repo = createInMemoryRepository();

    await repo.saveKeywordEntry(makeKeywordEntry());

    await expect(
      repo.saveKeywordEntry(makeKeywordEntry()),
    ).rejects.toThrow();
  });
});

describe('GSC Keyword Insights Repository', () => {
  it('saves and retrieves GSC insights', async () => {
    const repo = createInMemoryRepository();

    const saved = await repo.saveGscInsight(makeGscInsight());

    expect(saved.id).toBeDefined();
    expect(saved.keyword).toBe('ai content generation');

    const insights = await repo.listGscInsights('client-1');
    expect(insights).toHaveLength(1);
  });

  it('filters GSC insights by keyword', async () => {
    const repo = createInMemoryRepository();

    await repo.saveGscInsight(makeGscInsight({ keyword: 'ai content' }));
    await repo.saveGscInsight(makeGscInsight({ keyword: 'ai content' , pageUrl: '/other' }));
    await repo.saveGscInsight(makeGscInsight({ keyword: 'different keyword' }));

    const filtered = await repo.listGscInsights('client-1', 'ai content');
    expect(filtered).toHaveLength(2);
  });
});
