import type { DocumentChunk } from './chunker.js';

export interface EmbeddingService {
  embed(text: string): Promise<number[]>;
  dimensions: number;
}

export interface StoredChunk extends DocumentChunk {
  id: string;
  embedding: number[];
}

export interface RetrievalResult extends DocumentChunk {
  similarity: number;
}

export interface RetrievalQuery {
  clientId: string;
  queryText: string;
  topK: number;
}

export interface KnowledgeStore {
  ingest(chunk: DocumentChunk): Promise<void>;
  ingestBatch(chunks: DocumentChunk[]): Promise<void>;
  retrieve(query: RetrievalQuery): Promise<RetrievalResult[]>;
}

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

let idCounter = 0;

export function createInMemoryKnowledgeStore(embeddingService: EmbeddingService): KnowledgeStore {
  const chunks: StoredChunk[] = [];

  return {
    async ingest(chunk) {
      const embedding = await embeddingService.embed(chunk.chunkText);
      chunks.push({
        ...chunk,
        id: `chunk-${++idCounter}`,
        embedding,
      });
    },

    async ingestBatch(batch) {
      for (const chunk of batch) {
        await this.ingest(chunk);
      }
    },

    async retrieve(query) {
      const queryEmbedding = await embeddingService.embed(query.queryText);

      // Client isolation: only return chunks for this client + global (null clientId)
      const filtered = chunks.filter(
        (c) => c.clientId === query.clientId || c.clientId === null,
      );

      const scored = filtered.map((c) => ({
        clientId: c.clientId,
        documentType: c.documentType,
        sourceFile: c.sourceFile,
        sectionHeading: c.sectionHeading,
        chunkText: c.chunkText,
        similarity: cosineSimilarity(queryEmbedding, c.embedding),
      }));

      scored.sort((a, b) => b.similarity - a.similarity);

      return scored.slice(0, query.topK);
    },
  };
}
