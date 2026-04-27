import type { SerpSource, SerpIntelligenceResult, AggregatedAnalysis, HeadingInfo, ScrapedPage } from './types.js';
import type { SerpSearchClient } from './serp-search-client.js';
import type { FirecrawlClient } from './firecrawl-client.js';
import type { KeywordCluster } from '../session/session-context.js';
import type { LLMProvider } from '../agents/llm-provider.js';
import type { DatabaseRepository } from '../database/repository.js';
import { analyzeStructure } from './structural-analyzer.js';
import { synthesizeWithLlm } from './llm-synthesis.js';
import { hashKeywordCluster, isSerpCacheFresh } from './serp-cache.js';

const DEFAULT_EXCLUDED_DOMAINS = ['youtube.com', 'reddit.com', 'quora.com'];

export interface SerpIntelligenceInput {
  keywordCluster: KeywordCluster;
  clientDomain: string;
  serpSearchClient: SerpSearchClient;
  firecrawlClient: FirecrawlClient;
  maxResults?: number;
  llmProvider?: LLMProvider;
  repository?: DatabaseRepository;
}

export async function runSerpIntelligence(
  input: SerpIntelligenceInput,
): Promise<SerpIntelligenceResult> {
  const maxResults = input.maxResults ?? 3;
  const primaryKeyword = input.keywordCluster.primary;

  // 1. Check source cache
  let scrapedPages: ScrapedPage[];
  let sources: SerpSource[];
  const cachedSources = input.repository
    ? await input.repository.getSerpSources(primaryKeyword)
    : [];

  const hasFreshSourceCache = cachedSources.length > 0
    && cachedSources.every((s) => isSerpCacheFresh(s));

  if (hasFreshSourceCache) {
    // Use cached data — rebuild ScrapedPage and SerpSource from cache
    scrapedPages = cachedSources.map((s) => ({
      url: s.url,
      title: s.title,
      metaDescription: s.metaDescription,
      markdownContent: s.markdownContent,
      scrapedAt: s.scrapedAt,
    }));
    sources = cachedSources.map((s) => ({
      url: s.url,
      title: s.title,
      domain: s.domain,
      metaDescription: s.metaDescription,
      wordCount: s.wordCount,
      scrapedAt: s.scrapedAt,
    }));
  } else {
    // Fresh fetch
    const excludeDomains = [...DEFAULT_EXCLUDED_DOMAINS, input.clientDomain];
    const searchResults = await input.serpSearchClient.search(primaryKeyword, { excludeDomains });
    const topResults = searchResults.slice(0, maxResults);

    if (topResults.length === 0) {
      return { sources: [], analysis: emptyAnalysis() };
    }

    scrapedPages = await Promise.all(
      topResults.map((r) => input.firecrawlClient.scrape(r.url)),
    );

    const analyses = scrapedPages.map((page) => analyzeStructure(page.markdownContent));

    sources = scrapedPages.map((page, i) => ({
      url: page.url,
      title: page.title,
      domain: topResults[i].domain,
      metaDescription: page.metaDescription,
      wordCount: analyses[i].wordCount,
      scrapedAt: page.scrapedAt,
    }));

    // Save to cache
    if (input.repository) {
      await input.repository.saveSerpSources(
        primaryKeyword,
        sources.map((s, i) => ({
          id: `serp-src-${Date.now()}-${i}`,
          primaryKeyword,
          ...s,
          markdownContent: scrapedPages[i].markdownContent,
        })),
      );
    }
  }

  // 2. Check analysis cache
  const clusterHash = hashKeywordCluster(input.keywordCluster);
  if (input.repository) {
    const cachedAnalysis = await input.repository.getSerpAnalysis(clusterHash);
    if (cachedAnalysis && isSerpCacheFresh(cachedAnalysis)) {
      return {
        sources,
        analysis: {
          averageWordCount: cachedAnalysis.averageWordCount,
          headingPatterns: cachedAnalysis.headingPatterns as HeadingInfo[],
          faqPresence: cachedAnalysis.faqPresence,
          schemaTypesDetected: cachedAnalysis.schemaTypesDetected,
          competitors: cachedAnalysis.competitors as AggregatedAnalysis['competitors'],
        },
        llmSynthesis: cachedAnalysis.llmSynthesis as SerpIntelligenceResult['llmSynthesis'],
      };
    }
  }

  // 3. Run structural analysis
  const analyses = scrapedPages.map((page) => analyzeStructure(page.markdownContent));
  const analysis = aggregateAnalyses(analyses, sources);

  // 4. Optional LLM synthesis
  let llmSynthesis: SerpIntelligenceResult['llmSynthesis'];
  if (input.llmProvider) {
    const rawMarkdowns = scrapedPages.map((p) => p.markdownContent);
    llmSynthesis = await synthesizeWithLlm({
      structuralAnalyses: analyses,
      rawMarkdowns,
      keywordCluster: input.keywordCluster,
      llmProvider: input.llmProvider,
    });
  }

  // 5. Save analysis to cache
  if (input.repository) {
    await input.repository.saveSerpAnalysis({
      id: `serp-ana-${Date.now()}`,
      keywordClusterHash: clusterHash,
      primaryKeyword,
      averageWordCount: analysis.averageWordCount,
      headingPatterns: analysis.headingPatterns,
      faqPresence: analysis.faqPresence,
      schemaTypesDetected: analysis.schemaTypesDetected,
      competitors: analysis.competitors,
      llmSynthesis,
      createdAt: new Date(),
    });
  }

  return { sources, analysis, llmSynthesis };
}

function aggregateAnalyses(
  analyses: ReturnType<typeof analyzeStructure>[],
  sources: SerpSource[],
): AggregatedAnalysis {
  const totalWords = analyses.reduce((sum, a) => sum + a.wordCount, 0);
  const averageWordCount = Math.round(totalWords / analyses.length);

  const allHeadings: HeadingInfo[] = analyses.flatMap((a) => a.headingStructure.headings);

  const faqPresence = analyses.some((a) => a.faqPresence);

  const schemaTypesDetected = [...new Set(analyses.flatMap((a) => a.schemaHints))];

  const competitors = sources.map((source, i) => ({
    url: source.url,
    wordCount: analyses[i].wordCount,
    headingCount: analyses[i].headingStructure.headings.length,
    hasFaq: analyses[i].faqPresence,
    hasSchema: analyses[i].schemaHints.length > 0,
  }));

  return {
    averageWordCount,
    headingPatterns: allHeadings,
    faqPresence,
    schemaTypesDetected,
    competitors,
  };
}

function emptyAnalysis(): AggregatedAnalysis {
  return {
    averageWordCount: 0,
    headingPatterns: [],
    faqPresence: false,
    schemaTypesDetected: [],
    competitors: [],
  };
}
