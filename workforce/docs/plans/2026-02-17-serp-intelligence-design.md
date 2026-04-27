# SERP Intelligence Layer — Design

## Overview

The SERP Intelligence layer discovers top-ranking content for a keyword cluster, scrapes it, and extracts deterministic structural insights. These insights inform downstream agents without exposing raw competitor content.

## APIs

- **SerpAPI** (`GET https://serpapi.com/search?engine=google`) — discovers top organic results for a keyword
- **Firecrawl** (`POST https://api.firecrawl.dev/v2/scrape`) — scrapes URLs to markdown with `onlyMainContent: true`, `blockAds: true`

## Architecture: Layered Services

```
src/serp/
  types.ts                    — shared types (SerpSource, StructuralAnalysis, etc.)
  domain-validator.ts         — validateDomain() pure function
  serp-search-client.ts       — SerpSearchClient interface + real + fake implementations
  firecrawl-client.ts         — FirecrawlClient interface + real + fake implementations
  structural-analyzer.ts      — analyzeStructure() pure deterministic function
  run-serp-intelligence.ts    — orchestrator chaining search → filter → scrape → analyze
```

## Types

### SerpSearchClient

```typescript
interface SerpSearchClient {
  search(query: string, options?: { excludeDomains?: string[] }): Promise<SearchResult[]>;
}

interface SearchResult {
  url: string;
  title: string;
  snippet: string;
  domain: string;
  position: number;
}
```

- Wraps SerpAPI organic_results
- excludeDomains filters client domain, YouTube, Reddit, Quora

### FirecrawlClient

```typescript
interface FirecrawlClient {
  scrape(url: string): Promise<ScrapedPage>;
}

interface ScrapedPage {
  url: string;
  title: string;
  metaDescription: string;
  markdownContent: string;
  scrapedAt: Date;
}
```

- POST to Firecrawl with formats: ['markdown']
- Maps data.markdown, data.metadata.title, data.metadata.description

### Domain Validator

```typescript
validateDomain(input: string): { valid: boolean; domain: string; url: string; reason?: string }
```

- Pure validation/normalization (no network calls)
- Adds https:// if missing, strips www., validates TLD

### Structural Analyzer

```typescript
interface StructuralAnalysis {
  wordCount: number;
  headingStructure: {
    h1: number; h2: number; h3: number; h4: number;
    headings: Array<{ level: number; text: string }>;
  };
  faqPresence: boolean;
  tableCount: number;
  listCount: number;
  schemaHints: string[];
}

function analyzeStructure(markdown: string): StructuralAnalysis;
```

- Deterministic only (no LLM). LLM synthesis is a follow-up sprint.
- Word count, heading parsing, FAQ detection, table/list counting, schema inference

### Orchestrator

```typescript
interface SerpIntelligenceInput {
  keywordCluster: KeywordCluster;
  clientDomain: string;
  serpSearchClient: SerpSearchClient;
  firecrawlClient: FirecrawlClient;
  maxResults?: number;  // defaults to 3
}

interface SerpIntelligenceResult {
  sources: SerpSource[];          // metadata only, no raw markdown
  analysis: AggregatedAnalysis;
}
```

Data flow: search → filter → scrape top 3 → analyze each → aggregate → return

## Data Isolation

Raw markdownContent is never exposed to downstream agents. Only aggregated structural patterns (average word count, heading patterns, FAQ presence, schema types) flow into SessionContext.SerpInsights.

## Sprint Plan

1. Sprint 20: SERP Types + Domain Validator (~8-10 tests)
2. Sprint 21: SerpAPI Search Client (~8-10 tests)
3. Sprint 22: Firecrawl Client (~6-8 tests)
4. Sprint 23: Structural Analyzer (~10-12 tests)
5. Sprint 24: SERP Intelligence Orchestrator (~6-8 tests)

## Future Work (not in this layer)

- LLM-assisted synthesis (themes, gaps, GEO signals)
- Database caching (serp_sources, serp_structural_analysis tables)
- Client onboarding domain scraping (reuses FirecrawlClient)
