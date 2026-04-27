import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';
import { createInMemoryRepository } from '../../src/database/repository.js';
import type { PerformanceSnapshotRecord, ContentRefreshQueueRecord, KnowledgeEmbeddingRecord } from '../../src/database/repository.js';

// --- Migration tests ---

describe('006_lifecycle_knowledge_tables migration', () => {
  const sql = readFileSync(join(__dirname, '../../migrations/006_lifecycle_knowledge_tables.sql'), 'utf-8');

  it('creates blog_performance_snapshots table', () => {
    expect(sql).toContain('CREATE TABLE');
    expect(sql).toContain('blog_performance_snapshots');
  });

  it('creates content_refresh_queue table', () => {
    expect(sql).toContain('content_refresh_queue');
  });

  it('creates knowledge_embeddings table', () => {
    expect(sql).toContain('knowledge_embeddings');
  });

  it('enables pgvector extension', () => {
    expect(sql).toContain('CREATE EXTENSION');
    expect(sql).toContain('vector');
  });

  it('includes VECTOR(1536) column for embeddings', () => {
    expect(sql).toContain('VECTOR(1536)');
  });
});

// --- Repository tests ---

describe('Performance Snapshots Repository', () => {
  it('saves and lists snapshots by client', async () => {
    const repo = createInMemoryRepository();

    await repo.savePerformanceSnapshot({
      clientId: 'client-1',
      blogUrl: 'https://example.com/blog/post-1',
      primaryKeyword: 'ai tools',
      impressions: 5000,
      clicks: 250,
      ctr: 0.05,
      avgPosition: 8.3,
      snapshotDate: new Date('2026-02-01'),
    });

    const snapshots = await repo.listPerformanceSnapshots('client-1');
    expect(snapshots).toHaveLength(1);
    expect(snapshots[0].blogUrl).toBe('https://example.com/blog/post-1');
  });

  it('filters snapshots by blog URL', async () => {
    const repo = createInMemoryRepository();

    await repo.savePerformanceSnapshot({ clientId: 'c1', blogUrl: '/blog/a', primaryKeyword: 'a', impressions: 100, clicks: 10, ctr: 0.1, avgPosition: 5, snapshotDate: new Date() });
    await repo.savePerformanceSnapshot({ clientId: 'c1', blogUrl: '/blog/b', primaryKeyword: 'b', impressions: 200, clicks: 20, ctr: 0.1, avgPosition: 3, snapshotDate: new Date() });

    const filtered = await repo.listPerformanceSnapshots('c1', '/blog/a');
    expect(filtered).toHaveLength(1);
  });
});

describe('Content Refresh Queue Repository', () => {
  it('saves and lists refresh entries', async () => {
    const repo = createInMemoryRepository();

    await repo.saveRefreshEntry({
      clientId: 'client-1',
      blogUrl: 'https://example.com/blog/old-post',
      publishedBlogId: 'pb-1',
      triggerType: 'position_drop',
      triggerSeverity: 'hard',
      triggerDetails: 'Position dropped from 5 to 15',
      recommendedAction: 'refresh',
      status: 'pending',
    });

    const entries = await repo.listRefreshQueue('client-1');
    expect(entries).toHaveLength(1);
    expect(entries[0].triggerType).toBe('position_drop');
  });

  it('filters refresh queue by status', async () => {
    const repo = createInMemoryRepository();

    await repo.saveRefreshEntry({ clientId: 'c1', blogUrl: '/a', triggerType: 'position_drop', triggerSeverity: 'hard', triggerDetails: '', recommendedAction: 'refresh', status: 'pending' });
    await repo.saveRefreshEntry({ clientId: 'c1', blogUrl: '/b', triggerType: 'stagnation', triggerSeverity: 'soft', triggerDetails: '', recommendedAction: 'refresh', status: 'completed' });

    const pending = await repo.listRefreshQueue('c1', 'pending');
    expect(pending).toHaveLength(1);
  });

  it('updates refresh entry status', async () => {
    const repo = createInMemoryRepository();

    const saved = await repo.saveRefreshEntry({ clientId: 'c1', blogUrl: '/a', triggerType: 'ctr_collapse', triggerSeverity: 'hard', triggerDetails: '', recommendedAction: 'refresh', status: 'pending' });

    const updated = await repo.updateRefreshEntry(saved.id, { status: 'in_progress', assignedSessionId: 's-1' });
    expect(updated.status).toBe('in_progress');
    expect(updated.assignedSessionId).toBe('s-1');
  });
});

describe('Knowledge Embeddings Repository', () => {
  it('saves and retrieves embeddings by client', async () => {
    const repo = createInMemoryRepository();

    await repo.saveKnowledgeEmbedding({
      clientId: 'client-1',
      documentType: 'brand',
      sourceFile: 'brand.md',
      sectionHeading: 'Mission',
      chunkText: 'We help companies scale content.',
      embedding: new Array(1536).fill(0.1),
    });

    const embeddings = await repo.listKnowledgeEmbeddings('client-1');
    expect(embeddings).toHaveLength(1);
    expect(embeddings[0].documentType).toBe('brand');
  });

  it('filters embeddings by document type', async () => {
    const repo = createInMemoryRepository();

    await repo.saveKnowledgeEmbedding({ clientId: 'c1', documentType: 'brand', sourceFile: 'brand.md', sectionHeading: 'Mission', chunkText: 'text', embedding: new Array(1536).fill(0) });
    await repo.saveKnowledgeEmbedding({ clientId: 'c1', documentType: 'icp', sourceFile: 'icps.md', sectionHeading: 'ICP 1', chunkText: 'text', embedding: new Array(1536).fill(0) });

    const brand = await repo.listKnowledgeEmbeddings('c1', 'brand');
    expect(brand).toHaveLength(1);
  });

  it('supports null clientId for global knowledge', async () => {
    const repo = createInMemoryRepository();

    await repo.saveKnowledgeEmbedding({ clientId: undefined, documentType: 'global_pattern', sourceFile: 'patterns.md', sectionHeading: 'SEO Patterns', chunkText: 'text', embedding: new Array(1536).fill(0) });

    const global = await repo.listKnowledgeEmbeddings(undefined);
    expect(global).toHaveLength(1);
  });
});
