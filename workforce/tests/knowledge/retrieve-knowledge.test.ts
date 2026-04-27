import { describe, it, expect } from 'vitest';
import {
  retrieveKnowledge,
  type RetrieveKnowledgeInput,
} from '../../src/knowledge/retrieve-knowledge.js';
import { createInMemoryKnowledgeStore, type EmbeddingService } from '../../src/knowledge/knowledge-store.js';
import type { RetrievedKnowledge } from '../../src/session/session-context.js';

function createFakeEmbeddingService(): EmbeddingService {
  return {
    async embed(text: string): Promise<number[]> {
      const hash = Array.from(text).reduce((acc, c) => acc + c.charCodeAt(0), 0);
      const base = [hash % 100, (hash * 7) % 100, (hash * 13) % 100, (hash * 19) % 100];
      const norm = Math.sqrt(base.reduce((s, v) => s + v * v, 0));
      return base.map((v) => v / norm);
    },
    dimensions: 4,
  };
}

describe('retrieveKnowledge', () => {
  async function setupStore() {
    const embedder = createFakeEmbeddingService();
    const store = createInMemoryKnowledgeStore(embedder);

    // Ingest brand knowledge
    await store.ingest({
      clientId: 'client-1',
      documentType: 'brand',
      sourceFile: 'brand.md',
      sectionHeading: 'Brand Identity',
      chunkText: 'Acme Corp builds enterprise AI tools for content marketing.',
    });

    // Ingest ICP knowledge
    await store.ingest({
      clientId: 'client-1',
      documentType: 'icps',
      sourceFile: 'icps.md',
      sectionHeading: 'Engineering Leaders',
      chunkText: 'Technical decision-makers who value precision and depth. Solution-aware.',
    });
    await store.ingest({
      clientId: 'client-1',
      documentType: 'icps',
      sourceFile: 'icps.md',
      sectionHeading: 'Marketing Directors',
      chunkText: 'Marketing leaders focused on ROI and content strategy. Problem-aware.',
    });

    // Ingest positioning
    await store.ingest({
      clientId: 'client-1',
      documentType: 'positioning',
      sourceFile: 'positioning.md',
      sectionHeading: 'Positioning',
      chunkText: 'Acme positions as the AI-first content platform for enterprise teams.',
    });

    return store;
  }

  it('returns retrieved knowledge with brand and ICPs', async () => {
    const store = await setupStore();

    const result = await retrieveKnowledge({
      clientId: 'client-1',
      blogObjective: 'Write about AI content generation tools',
      knowledgeStore: store,
      topK: 5,
    });

    expect(result.brand).toBeDefined();
    expect(result.brand.name).toBeTruthy();
    expect(result.icps.length).toBeGreaterThanOrEqual(1);
  });

  it('extracts brand name from brand chunks', async () => {
    const store = await setupStore();

    const result = await retrieveKnowledge({
      clientId: 'client-1',
      blogObjective: 'AI tools for content',
      knowledgeStore: store,
      topK: 5,
    });

    expect(result.brand.positioning).toContain('Acme');
  });

  it('extracts ICP names from ICP chunks', async () => {
    const store = await setupStore();

    const result = await retrieveKnowledge({
      clientId: 'client-1',
      blogObjective: 'AI content marketing',
      knowledgeStore: store,
      topK: 10,
    });

    const icpNames = result.icps.map((i) => i.name);
    expect(icpNames.length).toBeGreaterThanOrEqual(1);
  });

  it('returns empty ICPs if no ICP chunks found', async () => {
    const embedder = createFakeEmbeddingService();
    const store = createInMemoryKnowledgeStore(embedder);

    // Only brand, no ICPs
    await store.ingest({
      clientId: 'client-1',
      documentType: 'brand',
      sourceFile: 'brand.md',
      sectionHeading: 'Brand',
      chunkText: 'We are a tech company.',
    });

    const result = await retrieveKnowledge({
      clientId: 'client-1',
      blogObjective: 'tech stuff',
      knowledgeStore: store,
      topK: 5,
    });

    expect(result.icps).toEqual([]);
  });

  it('includes raw chunks for downstream agents', async () => {
    const store = await setupStore();

    const result = await retrieveKnowledge({
      clientId: 'client-1',
      blogObjective: 'AI content',
      knowledgeStore: store,
      topK: 5,
    });

    expect(result.chunks).toBeDefined();
    expect(result.chunks.length).toBeGreaterThanOrEqual(1);
    expect(result.chunks[0].chunkText).toBeTruthy();
    expect(result.chunks[0].documentType).toBeTruthy();
  });
});
