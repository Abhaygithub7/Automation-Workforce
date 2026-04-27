# SERP Database Caching Design

**Date**: 2026-02-17
**Layer**: 5c — SERP Database Caching

## Context

Sprints 20-25 built the SERP Intelligence pipeline: search (SerpAPI) → scrape (Firecrawl) → structural analysis → optional LLM synthesis. All in-memory, no persistence. This layer adds database caching to avoid redundant API calls.

## Decisions

- **Cache scope**: Two-layer caching. Raw SERP data cached by primary keyword (global, since Google rankings are the same for everyone). LLM synthesis cached by full keyword cluster hash (cluster-specific, since different secondary keywords produce different insights).
- **Cache TTL**: 14 days per spec.
- **Approach**: Extend existing `DatabaseRepository` interface with new SERP methods. Consistent with established patterns.

## Database Records

### SerpSourceRecord

Stores scraped competitor pages, cached by primary keyword.

Fields: `id`, `primaryKeyword`, `url`, `title`, `domain`, `metaDescription`, `markdownContent`, `wordCount`, `scrapedAt`.

Lookup key: `primaryKeyword`.

### SerpAnalysisRecord

Stores aggregated structural analysis + LLM synthesis, cached by full keyword cluster hash.

Fields: `id`, `keywordClusterHash`, `primaryKeyword`, `averageWordCount`, `headingPatterns` (JSON), `faqPresence`, `schemaTypesDetected`, `competitors` (JSON), `llmSynthesis` (JSON, nullable), `createdAt`.

Lookup key: `keywordClusterHash`.

### Migration

New file: `002_serp_tables.sql` with both tables and indexes on lookup keys.

## Repository Interface Additions

```typescript
// SERP Sources (cached by primary keyword)
saveSerpSources(primaryKeyword: string, sources: SerpSourceRecord[]): Promise<void>
getSerpSources(primaryKeyword: string): Promise<SerpSourceRecord[]>

// SERP Analysis (cached by keyword cluster hash)
saveSerpAnalysis(analysis: SerpAnalysisRecord): Promise<void>
getSerpAnalysis(keywordClusterHash: string): Promise<SerpAnalysisRecord | null>
```

## Helper Functions

- `hashKeywordCluster(cluster: KeywordCluster): string` — deterministic hash of primary + sorted secondary + intent. Same keywords in different order produce the same hash.
- `isSerpCacheFresh(record, maxAgeDays?): boolean` — pure function, defaults to 14 days.

## Orchestrator Wiring

`runSerpIntelligence()` gets optional `repository?: DatabaseRepository` parameter.

Flow when repository provided:
1. Check source cache by primary keyword. If fresh, skip search + scrape.
2. If miss/expired, search + scrape, then save to cache.
3. Check analysis cache by cluster hash. If fresh, return cached result.
4. If miss/expired, run analysis + optional LLM synthesis, then save to cache.

When repository not provided, behavior unchanged (no caching).

## Sprint Plan

### Sprint 26 — SERP Cache Records + Repository (~12 tests)
- Record types in `repository.ts`
- `hashKeywordCluster()` and `isSerpCacheFresh()` pure functions
- New repository methods + in-memory implementation
- Migration file `002_serp_tables.sql`

### Sprint 27 — Orchestrator Cache Integration (~6 tests)
- Update `runSerpIntelligence()` to accept optional `repository`
- Wire cache-check-first logic for both layers
- Tests for cache hit, cache miss, expiry, and backward compatibility
