import { describe, it, expect, beforeEach } from 'vitest';
import {
  createInMemoryKnowledgeStore,
  type KnowledgeStore,
  type EmbeddingService,
  type StoredChunk,
  type RetrievalQuery,
} from '../../src/knowledge/knowledge-store.js';

// Fake embedding: returns a simple normalized vector based on text length and char codes
function createFakeEmbeddingService(): EmbeddingService {
  return {
    async embed(text: string): Promise<number[]> {
      // Create a deterministic 4-dim vector for testing (real would be 1536-dim)
      const hash = Array.from(text).reduce((acc, c) => acc + c.charCodeAt(0), 0);
      const base = [hash % 100, (hash * 7) % 100, (hash * 13) % 100, (hash * 19) % 100];
      const norm = Math.sqrt(base.reduce((s, v) => s + v * v, 0));
      return base.map((v) => v / norm);
    },
    dimensions: 4,
  };
}

describe('KnowledgeStore', () => {
  let store: KnowledgeStore;
  let embedder: EmbeddingService;

  beforeEach(() => {
    embedder = createFakeEmbeddingService();
    store = createInMemoryKnowledgeStore(embedder);
  });

  describe('ingest', () => {
    it('stores a chunk with its embedding', async () => {
      await store.ingest({
        clientId: 'client-1',
        documentType: 'brand',
        sourceFile: 'brand.md',
        sectionHeading: 'Mission',
        chunkText: 'To build the best widgets in the world.',
      });

      const results = await store.retrieve({
        clientId: 'client-1',
        queryText: 'widgets',
        topK: 5,
      });

      expect(results.length).toBeGreaterThanOrEqual(1);
      expect(results[0].chunkText).toContain('widgets');
    });

    it('stores multiple chunks', async () => {
      await store.ingest({
        clientId: 'client-1',
        documentType: 'brand',
        sourceFile: 'brand.md',
        sectionHeading: 'Mission',
        chunkText: 'Build great widgets.',
      });
      await store.ingest({
        clientId: 'client-1',
        documentType: 'icps',
        sourceFile: 'icps.md',
        sectionHeading: 'Developer ICP',
        chunkText: 'Technical audience who values precision.',
      });

      const results = await store.retrieve({
        clientId: 'client-1',
        queryText: 'technical',
        topK: 10,
      });

      expect(results).toHaveLength(2);
    });
  });

  describe('client isolation', () => {
    it('only returns chunks for the queried client', async () => {
      await store.ingest({
        clientId: 'client-1',
        documentType: 'brand',
        sourceFile: 'brand.md',
        sectionHeading: 'Brand',
        chunkText: 'Client 1 brand identity.',
      });
      await store.ingest({
        clientId: 'client-2',
        documentType: 'brand',
        sourceFile: 'brand.md',
        sectionHeading: 'Brand',
        chunkText: 'Client 2 brand identity.',
      });

      const results = await store.retrieve({
        clientId: 'client-1',
        queryText: 'brand',
        topK: 10,
      });

      expect(results).toHaveLength(1);
      expect(results[0].chunkText).toContain('Client 1');
    });

    it('includes global knowledge (null client_id) in results', async () => {
      await store.ingest({
        clientId: null,
        documentType: 'global_pattern',
        sourceFile: 'high_ctr_patterns.md',
        sectionHeading: 'Patterns',
        chunkText: 'Use numbers in titles for higher CTR.',
      });
      await store.ingest({
        clientId: 'client-1',
        documentType: 'brand',
        sourceFile: 'brand.md',
        sectionHeading: 'Brand',
        chunkText: 'We are Acme Corp.',
      });

      const results = await store.retrieve({
        clientId: 'client-1',
        queryText: 'content',
        topK: 10,
      });

      expect(results).toHaveLength(2);
      const types = results.map((r) => r.documentType);
      expect(types).toContain('global_pattern');
      expect(types).toContain('brand');
    });
  });

  describe('retrieval', () => {
    it('respects topK limit', async () => {
      for (let i = 0; i < 10; i++) {
        await store.ingest({
          clientId: 'client-1',
          documentType: 'brand',
          sourceFile: 'brand.md',
          sectionHeading: `Section ${i}`,
          chunkText: `Content chunk number ${i} about widgets.`,
        });
      }

      const results = await store.retrieve({
        clientId: 'client-1',
        queryText: 'widgets',
        topK: 3,
      });

      expect(results).toHaveLength(3);
    });

    it('returns results sorted by similarity (highest first)', async () => {
      await store.ingest({
        clientId: 'client-1',
        documentType: 'brand',
        sourceFile: 'brand.md',
        sectionHeading: 'A',
        chunkText: 'Completely unrelated content about cats.',
      });
      await store.ingest({
        clientId: 'client-1',
        documentType: 'brand',
        sourceFile: 'brand.md',
        sectionHeading: 'B',
        chunkText: 'Widgets are our core product.',
      });

      const results = await store.retrieve({
        clientId: 'client-1',
        queryText: 'Widgets are the best product.',
        topK: 2,
      });

      // Results should be ordered by similarity
      expect(results).toHaveLength(2);
      expect(results[0].similarity).toBeGreaterThanOrEqual(results[1].similarity);
    });

    it('includes similarity score in results', async () => {
      await store.ingest({
        clientId: 'client-1',
        documentType: 'brand',
        sourceFile: 'brand.md',
        sectionHeading: 'Brand',
        chunkText: 'We build widgets.',
      });

      const results = await store.retrieve({
        clientId: 'client-1',
        queryText: 'widgets',
        topK: 5,
      });

      expect(results[0].similarity).toBeGreaterThan(0);
      expect(results[0].similarity).toBeLessThanOrEqual(1);
    });
  });

  describe('bulk ingest', () => {
    it('ingests multiple chunks at once', async () => {
      await store.ingestBatch([
        { clientId: 'client-1', documentType: 'brand', sourceFile: 'brand.md', sectionHeading: 'A', chunkText: 'First chunk.' },
        { clientId: 'client-1', documentType: 'brand', sourceFile: 'brand.md', sectionHeading: 'B', chunkText: 'Second chunk.' },
        { clientId: 'client-1', documentType: 'brand', sourceFile: 'brand.md', sectionHeading: 'C', chunkText: 'Third chunk.' },
      ]);

      const results = await store.retrieve({
        clientId: 'client-1',
        queryText: 'chunk',
        topK: 10,
      });

      expect(results).toHaveLength(3);
    });
  });
});
