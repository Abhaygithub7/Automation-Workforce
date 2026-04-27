# Pipeline Wiring Design

**Date**: 2026-02-17
**Status**: Approved

## Problem

All modules are built (knowledge retrieval, SERP intelligence, image generation, URL validation, Webflow publish, JSON export) but procedural phases in `runPhase()` are no-ops — they just advance the phase counter. The pipeline produces no real output.

## Design Decisions

1. **Dependency injection via services bag** — A `PipelineServices` object is passed through `runPipeline()` → `runPhase()`. Each service is optional at the type level.
2. **Configurable per-phase behavior on missing services** — Required phases (1, 3, 11) throw if their service is missing. Optional phases (9, 13) skip gracefully with a warning.
3. **Phase 13 added for Webflow publish** — JSON export (Phase 12) and Webflow publish (Phase 13) are separate phases. Phase 13 is the new final phase for `NEW_BLOG_PHASES`.

## PipelineServices Interface

```typescript
interface PipelineServices {
  // Phase 1 — Knowledge Retrieval (REQUIRED)
  knowledgeStore?: KnowledgeStore;
  embeddingService?: EmbeddingService;

  // Phase 3 — SERP Intelligence (REQUIRED)
  serpSearchClient?: SerpSearchClient;
  firecrawlClient?: FirecrawlClient;

  // Phase 9 — Image Generation (OPTIONAL)
  geminiClient?: GeminiImageClient;

  // Phase 11 — Validation (REQUIRED)
  urlStore?: UrlStore;

  // Phase 13 — Webflow Publish (OPTIONAL)
  webflowClient?: WebflowClient;
  webflowConfig?: WebflowConfig;

  // Shared
  repository?: DatabaseRepository;
}
```

## Procedural Phase Handlers

| Phase | Name | Services | Required? | Context Output |
|-------|------|----------|-----------|----------------|
| 0 | Session Init | none | always | validates session |
| 1 | Knowledge Retrieval | knowledgeStore, embeddingService | required | `retrievedKnowledge` |
| 3 | SERP Intelligence | serpSearchClient, firecrawlClient | required | `serpInsights` |
| 9 | Image Generation | geminiClient | optional | `generatedImages` |
| 11 | Validation | urlStore | required | `validationResult` |
| 12 | JSON Export | none | always | `blogJson` |
| 13 | Webflow Publish | webflowClient, webflowConfig | optional | `publishResult` |

Each handler is a pure function: `(session, services) → Partial<SessionContext>`.

## Files Modified

- `src/session/phases.ts` — Add Phase 13 to `NEW_BLOG_PHASES`
- `src/orchestration/run-phase.ts` — Dispatch procedural phases to handler functions
- `src/orchestration/run-pipeline.ts` — Accept and thread `services`
- `src/index.ts` — Add `services` to `GenerateBlogInput`

## New Files

- `src/orchestration/pipeline-services.ts` — `PipelineServices` interface, `validateRequiredServices()`
- `src/orchestration/procedural-phases.ts` — All 7 procedural handlers + `runProceduralPhase()` dispatcher

## Sprint Breakdown

### Sprint 42 — PipelineServices + Procedural Dispatcher (~12 tests)
- PipelineServices interface + validateRequiredServices()
- runProceduralPhase() dispatcher + Phase 0 handler
- Update run-phase.ts and run-pipeline.ts to thread services

### Sprint 43 — Knowledge + SERP Phases (~10 tests)
- Phase 1 handler (knowledge retrieval)
- Phase 3 handler (SERP intelligence)

### Sprint 44 — Image + Validation Phases (~10 tests)
- Phase 9 handler (image generation, optional skip)
- Phase 11 handler (validation + URL validation)

### Sprint 45 — Export + Publish + Phase 13 (~10 tests)
- Phase 12 handler (JSON export)
- Phase 13 handler (Webflow publish, optional skip)
- Add Phase 13 to NEW_BLOG_PHASES
- Update src/index.ts
