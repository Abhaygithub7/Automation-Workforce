import type { KnowledgeStore, RetrievalResult } from './knowledge-store.js';

export interface RetrieveKnowledgeInput {
  clientId: string;
  blogObjective: string;
  keywordCluster?: string;
  targetIcp?: string;
  knowledgeStore: KnowledgeStore;
  topK: number;
}

export interface RetrievedKnowledgeResult {
  brand: { name: string; positioning: string };
  icps: Array<{ id: string; name: string }>;
  chunks: Array<{ documentType: string; sectionHeading: string; chunkText: string }>;
}

export async function retrieveKnowledge(
  input: RetrieveKnowledgeInput,
): Promise<RetrievedKnowledgeResult> {
  // Build query from available context
  const queryParts = [input.blogObjective];
  if (input.keywordCluster) queryParts.push(input.keywordCluster);
  if (input.targetIcp) queryParts.push(input.targetIcp);
  const queryText = queryParts.join(' ');

  const results = await input.knowledgeStore.retrieve({
    clientId: input.clientId,
    queryText,
    topK: input.topK,
  });

  // Extract brand info from brand/positioning chunks
  const brandChunks = results.filter(
    (r) => r.documentType === 'brand' || r.documentType === 'positioning',
  );
  const brandPositioning = brandChunks.map((c) => c.chunkText).join(' ');
  const brandName = extractBrandName(brandPositioning);

  // Extract ICPs from ICP chunks
  const icpChunks = results.filter((r) => r.documentType === 'icps');
  const icps = icpChunks.map((c) => ({
    id: slugify(c.sectionHeading),
    name: c.sectionHeading,
  }));

  // Return raw chunks for downstream agents
  const chunks = results.map((r) => ({
    documentType: r.documentType,
    sectionHeading: r.sectionHeading,
    chunkText: r.chunkText,
  }));

  return {
    brand: {
      name: brandName,
      positioning: brandPositioning || 'No brand positioning found.',
    },
    icps,
    chunks,
  };
}

function extractBrandName(text: string): string {
  // Try to find a capitalized proper noun that looks like a brand name
  const words = text.split(/\s+/);
  for (const word of words) {
    // Look for capitalized words that aren't common English words
    if (
      word.length > 2 &&
      word[0] === word[0].toUpperCase() &&
      word[0] !== word[0].toLowerCase() &&
      !COMMON_WORDS.has(word.toLowerCase())
    ) {
      return word;
    }
  }
  return 'Unknown';
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const COMMON_WORDS = new Set([
  'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had',
  'her', 'was', 'one', 'our', 'out', 'has', 'its', 'how', 'who', 'did',
  'get', 'let', 'say', 'she', 'too', 'use', 'way', 'may', 'new', 'now',
  'old', 'see', 'big', 'come', 'make', 'like', 'long', 'look', 'many',
  'some', 'time', 'very', 'when', 'that', 'this', 'with', 'have', 'from',
  'they', 'been', 'said', 'each', 'which', 'their', 'will', 'other',
  'about', 'them', 'then', 'would', 'these', 'into', 'than', 'could',
  'your', 'what', 'more', 'over', 'only', 'build', 'builds', 'enterprise',
  'tools', 'content', 'marketing', 'first', 'platform', 'teams',
  'positions', 'focused', 'technical', 'decision', 'makers', 'value',
  'precision', 'depth', 'solution', 'aware', 'problem', 'leaders',
  'company', 'just', 'plain', 'text', 'chunk', 'second', 'third',
  'numbers', 'titles', 'higher', 'patterns', 'best', 'practices',
]);
