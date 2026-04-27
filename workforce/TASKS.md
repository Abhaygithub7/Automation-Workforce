# TASKS.md

Progress tracker for the AI Blog Workforce System. Updated after each TDD sprint.

**Test runner**: `npx vitest run`
**Total tests passing**: 477
**Source files**: 63
**Test files**: 52

---

## Completed Sprints

### Sprint 1 — Session State Machine (13 tests)
- [x] `src/session/blog-session.ts` — `createBlogSession()`, `completeSession()`, `failSession()`
- [x] `tests/session/blog-session.test.ts`

### Sprint 2 — Phase Definitions + Phase Advancement (17 tests)
- [x] `src/session/phases.ts` — `NEW_BLOG_PHASES` (13), `CONTENT_REFRESH_PHASES` (8), `getPhasesForMode()`
- [x] `src/session/advance-phase.ts` — `advancePhase()`, `logFinalPhase()`
- [x] `tests/session/phases.test.ts`
- [x] `tests/session/advance-phase.test.ts`

### Sprint 3 — Agent Registry + LLM Provider (15 tests)
- [x] `src/agents/agent-registry.ts` — 26 agents, 7 teams, 3 tiers
- [x] `src/agents/llm-provider.ts` — `LLMProvider` interface
- [x] `src/agents/fake-llm-provider.ts` — `createFakeLLMProvider()` test double
- [x] `tests/agents/agent-registry.test.ts`
- [x] `tests/agents/llm-provider.test.ts`

### Sprint 4 — Agent Invoker (7 tests)
- [x] `src/agents/invoke-agent.ts` — `invokeAgent()` agent-to-LLM bridge
- [x] `tests/agents/invoke-agent.test.ts`

### Sprint 5 — Structured Debate Engine (8 tests)
- [x] `src/orchestration/debate-round.ts` — `runDebateRound()` (propose → synthesize → critique → resolve)
- [x] `tests/orchestration/debate-round.test.ts`

### Sprint 6 — Phase Handler Registry + Phase Executor (15 tests)
- [x] `src/orchestration/phase-handler.ts` — phase-to-agent mapping for both pipelines
- [x] `src/orchestration/run-phase.ts` — `runPhase()` single phase executor
- [x] `tests/orchestration/phase-handler.test.ts`
- [x] `tests/orchestration/run-phase.test.ts`

### Sprint 7 — Pipeline Runner (7 tests)
- [x] `src/orchestration/run-pipeline.ts` — `runPipeline()` full phase loop
- [x] `tests/orchestration/run-pipeline.test.ts`

### Sprint 8 — Session Context / RAM (13 tests)
- [x] `src/session/session-context.ts` — all domain types + `createSessionContext()`, `updateSessionContext()`
- [x] `tests/session/session-context.test.ts`
- [x] `tests/session/session-with-context.test.ts`

### Sprint 9 — Context-Aware Phase Execution (11 tests)
- [x] `src/orchestration/context-extraction.ts` — debate resolution → typed context slots
- [x] Updated `run-phase.ts` to wire context extraction
- [x] `tests/orchestration/context-extraction.test.ts`
- [x] `tests/orchestration/phase-context-integration.test.ts`

### Sprint 10 — Validation Engine (22 tests)
- [x] `src/validation/auditors.ts` — 4 auditors (structural, SEO/GEO, instruction compliance, visual compliance)
- [x] `src/validation/run-validation.ts` — `runValidation()` aggregate pass/fail
- [x] `tests/validation/auditors.test.ts`
- [x] `tests/validation/run-validation.test.ts`

### Sprint 11 — JSON Export (14 tests)
- [x] `src/export/json-export.ts` — `generateBlogJson()` Webflow CMS format
- [x] `tests/export/json-export.test.ts`

### Sprint 12 — Public API + E2E Integration (5 tests)
- [x] `src/index.ts` — `generateBlog()` entry point, re-exports all types
- [x] `tests/e2e/generate-blog.test.ts`

### Sprint 13 — Agent Prompt Templates (21 tests)
- [x] `src/prompts/types.ts` — `PromptTemplate` interface, shared output formats, step prompt builders
- [x] `src/prompts/orchestration-prompts.ts` — Simon (1 agent)
- [x] `src/prompts/seo-prompts.ts` — SEO team (4 agents)
- [x] `src/prompts/editorial-prompts.ts` — Editorial team (4 agents)
- [x] `src/prompts/marketing-prompts.ts` — Marketing team (6 agents)
- [x] `src/prompts/image-prompts.ts` — Image team (5 agents)
- [x] `src/prompts/validation-prompts.ts` — Validation team (5 agents)
- [x] `src/prompts/data-intelligence-prompts.ts` — Data Intelligence (1 agent)
- [x] `src/prompts/prompt-registry.ts` — `getPromptTemplate()`, `getAllPromptTemplates()`
- [x] `tests/prompts/prompt-registry.test.ts`

### Sprint 14 — Prompt Template Wiring (7 tests)
- [x] Updated `src/agents/invoke-agent.ts` — uses `getPromptTemplate()` for rich system prompts
- [x] Updated `src/orchestration/debate-round.ts` — uses `stepPrompts` for debate steps
- [x] Updated `src/prompts/types.ts` — `buildResolvePrompt` includes original task
- [x] `tests/prompts/prompt-wiring.test.ts`

### Sprint 15 — Anthropic LLM Provider + Retry Logic (18 tests)
- [x] Updated `src/agents/llm-provider.ts` — added `TokenUsage` to `LLMResponse`
- [x] `src/agents/anthropic-provider.ts` — `createAnthropicProvider()`, tier-based model routing, token tracking
- [x] `src/agents/retry-provider.ts` — `withRetry()` exponential backoff decorator
- [x] `tests/agents/anthropic-provider.test.ts`
- [x] `tests/agents/retry-provider.test.ts`

### Sprint 16 — Database Schema + Repository Layer (20 tests)
- [x] `src/database/repository.ts` — `DatabaseRepository` interface + `createInMemoryRepository()`
- [x] `src/database/migrations.ts` — `getMigrationSQL()` loader
- [x] `migrations/001_core_tables.sql` — clients, blog_sessions, blog_session_phases, agent_logs
- [x] `tests/database/repository.test.ts`
- [x] `tests/database/migration.test.ts`

### Sprint 17 — Knowledge Document Chunker (11 tests)
- [x] `src/knowledge/chunker.ts` — `chunkDocument()` splits markdown by headings into metadata-tagged chunks
- [x] `tests/knowledge/chunker.test.ts`

### Sprint 18 — Knowledge Store + Embedding Service (8 tests)
- [x] `src/knowledge/knowledge-store.ts` — `EmbeddingService` interface, `createInMemoryKnowledgeStore()`, cosine similarity, client isolation
- [x] `tests/knowledge/knowledge-store.test.ts`

### Sprint 19 — Knowledge Retrieval Orchestrator (5 tests)
- [x] `src/knowledge/retrieve-knowledge.ts` — `retrieveKnowledge()` extracts brand/ICP/chunks from knowledge store
- [x] `tests/knowledge/retrieve-knowledge.test.ts`

### Sprint 20 — SERP Types + Domain Validator (10 tests)
- [x] `src/serp/types.ts` — shared types (SearchResult, ScrapedPage, StructuralAnalysis, SerpSource, AggregatedAnalysis, SerpIntelligenceResult)
- [x] `src/serp/domain-validator.ts` — `validateDomain()` pure URL/domain validation and normalization
- [x] `tests/serp/domain-validator.test.ts`

### Sprint 21 — SerpAPI Search Client (8 tests)
- [x] `src/serp/serp-search-client.ts` — `SerpSearchClient` interface, `createFakeSerpSearchClient()`, `parseSerpApiResponse()`
- [x] `tests/serp/serp-search-client.test.ts`

### Sprint 22 — Firecrawl Client (8 tests)
- [x] `src/serp/firecrawl-client.ts` — `FirecrawlClient` interface, `createFakeFirecrawlClient()`, `parseFirecrawlResponse()`
- [x] `tests/serp/firecrawl-client.test.ts`

### Sprint 23 — Structural Analyzer (17 tests)
- [x] `src/serp/structural-analyzer.ts` — `analyzeStructure()` deterministic extraction (word count, headings, FAQ, tables, lists, schema hints)
- [x] `tests/serp/structural-analyzer.test.ts`

### Sprint 24 — SERP Intelligence Orchestrator (9 tests)
- [x] `src/serp/run-serp-intelligence.ts` — `runSerpIntelligence()` chains search → filter → scrape → analyze → aggregate
- [x] `tests/serp/run-serp-intelligence.test.ts`

### Sprint 25 — LLM Synthesis + Orchestrator Wiring (12 tests)
- [x] `src/serp/llm-synthesis.ts` — `buildSynthesisPrompt()`, `parseSynthesisResponse()`, `synthesizeWithLlm()` using serp-optimization-analyst
- [x] Updated `src/serp/types.ts` — added `LlmSynthesis` to `SerpIntelligenceResult`
- [x] Updated `src/serp/run-serp-intelligence.ts` — optional LLM step when `llmProvider` provided
- [x] `tests/serp/llm-synthesis.test.ts`
- [x] Updated `tests/serp/run-serp-intelligence.test.ts` — 2 new integration tests

### Sprint 26 — SERP Cache Records + Repository (12 tests)
- [x] `src/serp/serp-cache.ts` — `hashKeywordCluster()` (SHA-256, sorted secondaries), `isSerpCacheFresh()` (14-day TTL)
- [x] Updated `src/database/repository.ts` — `SerpSourceRecord`, `SerpAnalysisRecord` types, 4 new methods, in-memory impl
- [x] `migrations/002_serp_tables.sql` — `serp_sources` + `serp_structural_analysis` tables with indexes
- [x] `tests/serp/serp-cache.test.ts`

### Sprint 27 — Orchestrator Cache Integration (5 tests)
- [x] Updated `src/serp/run-serp-intelligence.ts` — optional `repository` param, two-layer cache (sources by primary keyword, analysis by cluster hash)
- [x] `tests/serp/serp-cache-integration.test.ts`

### Sprint 28 — Image Types + Prompt Builder (8 tests)
- [x] `src/image/types.ts` — `ImageConcept`, `ImagePrompt`, `GeneratedImage`, `ComplianceResult`
- [x] `src/image/prompt-builder.ts` — `buildImagePrompt()` with mandatory positives, banned negatives, dimensions by type
- [x] `tests/image/prompt-builder.test.ts`

### Sprint 29 — Compliance Validator (11 tests)
- [x] `src/image/compliance.ts` — `validateImagePrompt()` (banned words, empty negative), `validateImageSet()` (count, types, alt text, caption)
- [x] `tests/image/compliance.test.ts`

### Sprint 30 — Gemini Client + Orchestrator (8 tests)
- [x] `src/image/gemini-client.ts` — `GeminiImageClient` interface, `createFakeGeminiClient()` (deterministic URLs)
- [x] `src/image/generate-images.ts` — `generateImages()` orchestrator (concept → prompt → validate → generate → validate set)
- [x] `tests/image/gemini-client.test.ts`
- [x] `tests/image/generate-images.test.ts`

### Sprint 31 — Refresh Types + Decay Detector (11 tests)
- [x] `src/refresh/types.ts` — `PerformanceSnapshot`, `DecaySignal`, `RefreshCandidate`, `RefreshQueueEntry`
- [x] `src/refresh/decay-detector.ts` — `detectDecay()` with 3 hard triggers (position-drop, ctr-collapse, impression-loss) + 2 soft triggers (stagnation, content-age)
- [x] `tests/refresh/decay-detector.test.ts`

### Sprint 32 — Refresh Queue (10 tests)
- [x] `src/refresh/refresh-queue.ts` — `RefreshQueue` interface, `computePriority()`, `createInMemoryRefreshQueue()` (enqueue, dequeue by priority, complete, retire, listPending)
- [x] `tests/refresh/refresh-queue.test.ts`

### Sprint 33 — URL Types + Store (11 tests)
- [x] `src/url/types.ts` — `ClientUrl`, `ExternalAuthorityUrl`, `UrlValidationResult`
- [x] `src/url/url-store.ts` — `UrlStore` interface, `createInMemoryUrlStore()` (client isolation, external lookup, `isApproved` gate)
- [x] `tests/url/url-store.test.ts`

### Sprint 34 — URL Validator + Migration (14 tests)
- [x] `src/url/url-validator.ts` — `extractUrls()` regex extraction (markdown, HTML, bare), `validateUrls()` zero-hallucination enforcement
- [x] `migrations/003_url_tables.sql` — `client_urls` + `external_authority_urls` tables with indexes
- [x] `tests/url/url-validator.test.ts`
- [x] `tests/url/url-migration.test.ts`

### Sprint 35 — Pipeline Dashboard (0 tests)
- [x] `dashboard/server.ts` — Express server with SSE streaming, fake/real LLM toggle
- [x] `dashboard/public/index.html` — Pipeline visualization UI (phase progress, context panel)
- Run with: `npm run dashboard` → `http://localhost:3000`

### Sprint 36 — Webflow Types + Fake Client (11 tests)
- [x] `src/export/webflow-types.ts` — `WebflowConfig`, `FieldMap`, `WebflowPublishResult`, `DEFAULT_FIELD_MAP`
- [x] `src/export/webflow-client.ts` — `WebflowClient` interface, `createFakeWebflowClient()` with publish validation and item tracking
- [x] `tests/export/webflow-client.test.ts`

### Sprint 37 — Publish Orchestrator (9 tests)
- [x] `src/export/publish-to-webflow.ts` — `buildFieldData()` field mapping, `publishToWebflow()` live/draft/dry-run modes, metadata field support
- [x] `tests/export/publish-to-webflow.test.ts`

### Sprint 38 — Real Webflow HTTP Client (7 tests)
- [x] `src/export/webflow-http-client.ts` — `createWebflowClient()` real HTTP client, Webflow CMS API v2, Bearer auth, live/draft endpoints
- [x] `tests/export/webflow-http-client.test.ts`

### Sprint 39 — Content Tables Migration + Repository (10 tests)
- [x] `migrations/004_content_tables.sql` — `published_blogs_index` + `blog_images` tables
- [x] Updated `src/database/repository.ts` — `PublishedBlogRecord`, `BlogImageRecord` types with save/get/list methods
- [x] `tests/database/content-tables.test.ts`

### Sprint 40 — Keyword Pipeline Migration + Repository (10 tests)
- [x] `migrations/005_keyword_tables.sql` — `keyword_queue` + `gsc_keyword_insights` tables
- [x] Updated `src/database/repository.ts` — `KeywordQueueRecord`, `GscKeywordInsightRecord` types with save/list/update methods
- [x] `tests/database/keyword-tables.test.ts`

### Sprint 41 — Lifecycle + Knowledge Migration + Repository (13 tests)
- [x] `migrations/006_lifecycle_knowledge_tables.sql` — `blog_performance_snapshots`, `content_refresh_queue`, `knowledge_embeddings` (pgvector)
- [x] Updated `src/database/repository.ts` — `PerformanceSnapshotRecord`, `ContentRefreshQueueRecord`, `KnowledgeEmbeddingRecord` types
- [x] `tests/database/lifecycle-knowledge-tables.test.ts`

### Sprint 42 — PipelineServices + Procedural Dispatcher (10 tests)
- [x] `src/orchestration/pipeline-services.ts` — `PipelineServices` interface, `validateRequiredServices()` helper
- [x] `src/orchestration/procedural-phases.ts` — `runProceduralPhase()` dispatcher, Phase 0 handler
- [x] Updated `src/session/session-context.ts` — added `imageConcepts`, `generatedImages`, `blogJson`, `publishResult` fields
- [x] Updated `src/orchestration/run-phase.ts` — accepts optional `services`, dispatches procedural phases
- [x] Updated `src/orchestration/run-pipeline.ts` — threads `services` through pipeline options
- [x] Updated `src/index.ts` — `GenerateBlogInput.services`, re-exports `PipelineServices`
- [x] `tests/orchestration/pipeline-services.test.ts`
- [x] Updated `tests/session/session-context.test.ts`
- [x] `tests/orchestration/procedural-phases.test.ts`
- [x] Updated `tests/orchestration/run-phase.test.ts`

### Sprint 43 — Knowledge + SERP Phase Wiring (5 tests)
- [x] Phase 1 handler — `retrieveKnowledge()` → `context.retrievedKnowledge`
- [x] Phase 3 handler — `runSerpIntelligence()` → `context.serpInsights`
- [x] Required phases skip gracefully when no services bag provided (backward compat)

### Sprint 44 — Image + Validation Phase Wiring (6 tests)
- [x] Phase 9 handler — `generateImages()` → `context.generatedImages` (optional, skips when no Gemini client)
- [x] Phase 11 handler — `runValidation()` + `validateUrls()` → `context.validationResult` (required)

### Sprint 45 — Export + Publish Phase Wiring (5 tests)
- [x] Phase 12 handler — `generateBlogJson()` → `context.blogJson`
- [x] Phase 13 handler — `publishToWebflow()` → `context.publishResult` (optional, skips when no Webflow client)
- [x] Added Phase 13 (Webflow Publish) to `NEW_BLOG_PHASES` and `NEW_BLOG_HANDLERS`
- [x] Updated phase count assertions across test suite (13 → 14 phases)
- [x] Removed `validationResult` from debate context extraction (now procedural)

---

## Remaining Work

### ~~Layer 1 — Agent Prompt Templates~~ COMPLETE
### ~~Layer 2 — Real LLM Provider~~ COMPLETE
### ~~Layer 3 — Knowledge Retrieval (ROM)~~ COMPLETE
### ~~Layer 4 — Database Persistence~~ COMPLETE (all tables, all migrations, in-memory repository)
### ~~Layer 5 — SERP Intelligence~~ COMPLETE (deterministic extraction + LLM synthesis + DB caching)
### ~~Layer 5c — SERP Database Caching~~ COMPLETE

### ~~Layer 6 — Image Generation~~ COMPLETE (core module: types, prompt builder, compliance, Gemini client + fake, orchestrator)
- Remaining: Real Gemini API client, blog_images DB table, pipeline phase wiring

### ~~Layer 7 — Content Refresh Pipeline~~ COMPLETE (decay detection + refresh queue; execution via existing CONTENT_REFRESH_PHASES)
- Remaining: GSC API client, DB tables for snapshots/queue, pipeline trigger wiring

### ~~Layer 8 — URL Governance~~ COMPLETE (URL store, validator, extraction, migration)
- Remaining: Pipeline phase wiring (validation phase integration)

### ~~Layer 9 — Webflow CMS Integration~~ COMPLETE (types, fake + real client, publish orchestrator, field mapping)
- Remaining: Image upload to Webflow Assets API, collection schema validation before publish

### ~~Layer 10 — Remaining Database Tables~~ COMPLETE (all 15 tables across 6 migrations)
- Remaining: Real PostgreSQL connection adapter (replace in-memory with pg client)

### ~~Layer 11 — Pipeline Wiring~~ COMPLETE (all procedural phases wired to modules)
- Phase 0: Session init (no-op)
- Phase 1: Knowledge retrieval → `retrieveKnowledge()`
- Phase 3: SERP intelligence → `runSerpIntelligence()`
- Phase 9: Image generation → `generateImages()` (optional)
- Phase 11: Validation → `runValidation()` + `validateUrls()`
- Phase 12: JSON export → `generateBlogJson()`
- Phase 13: Webflow publish → `publishToWebflow()` (optional, new phase)
- Remaining: Real API clients (OpenAI embeddings, Firecrawl, Google SERP, Gemini image)
