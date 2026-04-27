# Pipeline Wiring Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Wire all built modules (knowledge retrieval, SERP intelligence, image generation, URL validation, Webflow publish) into the procedural phase execution pipeline so `generateBlog()` actually produces output.

**Architecture:** A `PipelineServices` bag is threaded from `generateBlog()` → `runPipeline()` → `runPhase()` → `runProceduralPhase()`. Each procedural phase gets a dedicated handler function that calls the appropriate module and writes results to `SessionContext`. Required phases throw on missing services; optional phases skip gracefully.

**Tech Stack:** TypeScript, Vitest, existing module APIs (retrieve-knowledge, run-serp-intelligence, generate-images, run-validation, url-validator, json-export, publish-to-webflow)

---

## Task 1: PipelineServices Interface + Service Validation

**Files:**
- Create: `src/orchestration/pipeline-services.ts`
- Test: `tests/orchestration/pipeline-services.test.ts`

**Step 1: Write the failing tests**

```typescript
// tests/orchestration/pipeline-services.test.ts
import { describe, it, expect } from 'vitest';
import type { PipelineServices } from '../../src/orchestration/pipeline-services.js';
import { validateRequiredServices } from '../../src/orchestration/pipeline-services.js';

describe('PipelineServices', () => {
  it('passes validation when no services are required', () => {
    const services: PipelineServices = {};
    expect(() => validateRequiredServices(services, [])).not.toThrow();
  });

  it('passes validation when required services are present', () => {
    const services: PipelineServices = {
      knowledgeStore: {} as any,
      embeddingService: {} as any,
    };
    expect(() => validateRequiredServices(services, ['knowledgeStore', 'embeddingService'])).not.toThrow();
  });

  it('throws when a required service is missing', () => {
    const services: PipelineServices = {};
    expect(() => validateRequiredServices(services, ['knowledgeStore'])).toThrow(
      'Missing required service: knowledgeStore'
    );
  });

  it('reports the first missing service in error message', () => {
    const services: PipelineServices = { knowledgeStore: {} as any };
    expect(() => validateRequiredServices(services, ['knowledgeStore', 'serpSearchClient'])).toThrow(
      'Missing required service: serpSearchClient'
    );
  });
});
```

**Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/orchestration/pipeline-services.test.ts`
Expected: FAIL — module not found

**Step 3: Write minimal implementation**

```typescript
// src/orchestration/pipeline-services.ts
import type { KnowledgeStore, EmbeddingService } from '../knowledge/knowledge-store.js';
import type { SerpSearchClient } from '../serp/serp-search-client.js';
import type { FirecrawlClient } from '../serp/firecrawl-client.js';
import type { GeminiImageClient } from '../image/gemini-client.js';
import type { UrlStore } from '../url/url-store.js';
import type { WebflowClient } from '../export/webflow-client.js';
import type { WebflowConfig } from '../export/webflow-types.js';
import type { DatabaseRepository } from '../database/repository.js';
import type { LLMProvider } from '../agents/llm-provider.js';

export interface PipelineServices {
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

export function validateRequiredServices(
  services: PipelineServices,
  required: (keyof PipelineServices)[],
): void {
  for (const key of required) {
    if (!services[key]) {
      throw new Error(`Missing required service: ${key}`);
    }
  }
}
```

**Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/orchestration/pipeline-services.test.ts`
Expected: 4 PASS

**Step 5: Commit**

```bash
git add src/orchestration/pipeline-services.ts tests/orchestration/pipeline-services.test.ts
git commit -m "feat: add PipelineServices interface and validation (Sprint 42)"
```

---

## Task 2: SessionContext Extensions

New context slots needed by procedural phases: `generatedImages`, `blogJson`, `publishResult`.

**Files:**
- Modify: `src/session/session-context.ts`
- Test: `tests/session/session-context.test.ts` (existing — add new assertions)

**Step 1: Write the failing tests**

Add to `tests/session/session-context.test.ts`:

```typescript
it('stores generatedImages in context', () => {
  const ctx = createSessionContext();
  const updated = updateSessionContext(ctx, {
    generatedImages: {
      images: [
        { imageUrl: 'https://img.test/1.png', imageType: 'banner', altText: 'Banner', caption: 'Cap', title: 'Title', placementHeading: '', promptUsed: { positive: 'test', negative: 'none', dimensions: { width: 1200, height: 630 } } },
      ],
      compliance: { passed: true, violations: [] },
    },
  });
  expect(updated.generatedImages!.images).toHaveLength(1);
  expect(updated.generatedImages!.compliance.passed).toBe(true);
});

it('stores blogJson in context', () => {
  const ctx = createSessionContext();
  const updated = updateSessionContext(ctx, {
    blogJson: { title: 'Test', slug: 'test' } as any,
  });
  expect(updated.blogJson!.title).toBe('Test');
});

it('stores publishResult in context', () => {
  const ctx = createSessionContext();
  const updated = updateSessionContext(ctx, {
    publishResult: { success: true, slug: 'test', errors: [], warnings: [], mode: 'draft' as const },
  });
  expect(updated.publishResult!.success).toBe(true);
});
```

**Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/session/session-context.test.ts`
Expected: FAIL — `generatedImages`, `blogJson`, `publishResult` don't exist on `SessionContext`

**Step 3: Modify `src/session/session-context.ts`**

Add imports at top:

```typescript
import type { GenerateImagesResult } from '../image/generate-images.js';
import type { BlogJson } from '../export/json-export.js';
import type { WebflowPublishResult } from '../export/webflow-types.js';
```

Add to `SessionContext` interface (after `validationResult?`):

```typescript
  generatedImages?: GenerateImagesResult;
  blogJson?: BlogJson;
  publishResult?: WebflowPublishResult;
```

**Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/session/session-context.test.ts`
Expected: ALL PASS

**Step 5: Commit**

```bash
git add src/session/session-context.ts tests/session/session-context.test.ts
git commit -m "feat: add generatedImages, blogJson, publishResult to SessionContext (Sprint 42)"
```

---

## Task 3: Procedural Phase Dispatcher + Phase 0

**Files:**
- Create: `src/orchestration/procedural-phases.ts`
- Test: `tests/orchestration/procedural-phases.test.ts`

**Step 1: Write the failing tests**

```typescript
// tests/orchestration/procedural-phases.test.ts
import { describe, it, expect } from 'vitest';
import { runProceduralPhase } from '../../src/orchestration/procedural-phases.js';
import { createBlogSession } from '../../src/session/blog-session.js';
import type { PipelineServices } from '../../src/orchestration/pipeline-services.js';

describe('runProceduralPhase', () => {
  it('returns empty context updates for Phase 0 (session init)', async () => {
    const session = createBlogSession({ clientId: 'client-1' });
    const services: PipelineServices = {};

    const updates = await runProceduralPhase(0, 'new_blog', session, services);

    expect(updates).toEqual({});
  });

  it('throws for unknown procedural phase', async () => {
    const session = createBlogSession({ clientId: 'client-1' });
    const services: PipelineServices = {};

    await expect(runProceduralPhase(99, 'new_blog', session, services)).rejects.toThrow(
      'No procedural handler for phase 99'
    );
  });
});
```

**Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/orchestration/procedural-phases.test.ts`
Expected: FAIL — module not found

**Step 3: Write minimal implementation**

```typescript
// src/orchestration/procedural-phases.ts
import type { BlogSession, ExecutionMode } from '../session/blog-session.js';
import type { SessionContext } from '../session/session-context.js';
import type { PipelineServices } from './pipeline-services.js';

type ProceduralHandler = (
  session: BlogSession,
  services: PipelineServices,
) => Promise<Partial<SessionContext>>;

async function handlePhase0(): Promise<Partial<SessionContext>> {
  return {};
}

const NEW_BLOG_PROCEDURAL: Record<number, ProceduralHandler> = {
  0: handlePhase0,
};

const REFRESH_PROCEDURAL: Record<number, ProceduralHandler> = {
  0: handlePhase0,
};

export async function runProceduralPhase(
  phase: number,
  executionMode: ExecutionMode,
  session: BlogSession,
  services: PipelineServices,
): Promise<Partial<SessionContext>> {
  const handlers = executionMode === 'content_refresh' ? REFRESH_PROCEDURAL : NEW_BLOG_PROCEDURAL;
  const handler = handlers[phase];

  if (!handler) {
    throw new Error(`No procedural handler for phase ${phase}`);
  }

  return handler(session, services);
}
```

**Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/orchestration/procedural-phases.test.ts`
Expected: 2 PASS

**Step 5: Commit**

```bash
git add src/orchestration/procedural-phases.ts tests/orchestration/procedural-phases.test.ts
git commit -m "feat: add procedural phase dispatcher with Phase 0 handler (Sprint 42)"
```

---

## Task 4: Wire Services into runPhase + runPipeline

**Files:**
- Modify: `src/orchestration/run-phase.ts`
- Modify: `src/orchestration/run-pipeline.ts`
- Modify: `src/index.ts`
- Test: `tests/orchestration/run-phase.test.ts` (existing — add new test)

**Step 1: Write the failing test**

Add to `tests/orchestration/run-phase.test.ts`:

```typescript
import type { PipelineServices } from '../../src/orchestration/pipeline-services.js';

// ... add after existing tests:

it('accepts optional services parameter for procedural phases', async () => {
  const provider = createFakeLLMProvider({ defaultResponse: 'ok' });
  const session = createBlogSession({ clientId: 'client-1' });
  const services: PipelineServices = {};

  const result = await runPhase(session, provider, services);

  expect(result.session.currentPhase).toBe(1);
  expect(result.phaseName).toBe('Session Initialization');
});
```

**Step 2: Run tests to verify it fails**

Run: `npx vitest run tests/orchestration/run-phase.test.ts`
Expected: FAIL — `runPhase` doesn't accept 3rd argument (TypeScript error or runtime)

**Step 3: Modify `src/orchestration/run-phase.ts`**

Full updated file:

```typescript
import type { BlogSession } from '../session/blog-session.js';
import type { LLMProvider } from '../agents/llm-provider.js';
import type { DebateResult } from './debate-round.js';
import type { PipelineServices } from './pipeline-services.js';
import { runDebateRound } from './debate-round.js';
import { getPhaseHandler } from './phase-handler.js';
import { advancePhase, logFinalPhase } from '../session/advance-phase.js';
import { getPhasesForMode } from '../session/phases.js';
import { updateSessionContext } from '../session/session-context.js';
import { extractPhaseContext } from './context-extraction.js';
import { runProceduralPhase } from './procedural-phases.js';

export interface PhaseOutput {
  session: BlogSession;
  phaseNumber: number;
  phaseName: string;
  debate?: DebateResult;
}

export async function runPhase(
  session: BlogSession,
  llmProvider: LLMProvider,
  services?: PipelineServices,
): Promise<PhaseOutput> {
  if (session.status !== 'running') {
    throw new Error(`Cannot run phase: session status is ${session.status}`);
  }

  const handler = getPhaseHandler(session.currentPhase, session.executionMode);
  let debate: DebateResult | undefined;
  let sessionWithContext = session;

  if (handler.type === 'debate') {
    debate = await runDebateRound(
      {
        task: handler.name,
        proposers: handler.proposers,
        managers: handler.managers,
        sessionContext: session.context as unknown as Record<string, unknown>,
      },
      session,
      llmProvider,
    );

    const contextUpdates = extractPhaseContext({
      phase: handler.phase,
      executionMode: session.executionMode,
      resolutionContent: debate.resolution.content,
    });

    if (Object.keys(contextUpdates).length > 0) {
      sessionWithContext = {
        ...session,
        context: updateSessionContext(session.context, contextUpdates),
      };
    }
  } else {
    const contextUpdates = await runProceduralPhase(
      handler.phase,
      session.executionMode,
      session,
      services ?? {},
    );

    if (Object.keys(contextUpdates).length > 0) {
      sessionWithContext = {
        ...session,
        context: updateSessionContext(session.context, contextUpdates),
      };
    }
  }

  const phases = getPhasesForMode(sessionWithContext.executionMode);
  const finalPhase = phases[phases.length - 1].phase;
  const isFinalPhase = sessionWithContext.currentPhase >= finalPhase;

  const advancedSession = isFinalPhase
    ? logFinalPhase(sessionWithContext)
    : advancePhase(sessionWithContext);

  return {
    session: advancedSession,
    phaseNumber: handler.phase,
    phaseName: handler.name,
    debate,
  };
}
```

**Step 4: Modify `src/orchestration/run-pipeline.ts`**

```typescript
import type { BlogSession } from '../session/blog-session.js';
import type { LLMProvider } from '../agents/llm-provider.js';
import type { PipelineServices } from './pipeline-services.js';
import { completeSession, failSession } from '../session/blog-session.js';
import { getPhasesForMode } from '../session/phases.js';
import { runPhase, type PhaseOutput } from './run-phase.js';

export interface PipelineOptions {
  onPhaseComplete?: (output: PhaseOutput) => void;
  services?: PipelineServices;
}

export interface PipelineResult {
  session: BlogSession;
  phaseOutputs: PhaseOutput[];
}

export async function runPipeline(
  session: BlogSession,
  llmProvider: LLMProvider,
  options?: PipelineOptions,
): Promise<PipelineResult> {
  const phases = getPhasesForMode(session.executionMode);
  const phaseOutputs: PhaseOutput[] = [];
  let currentSession = session;

  for (let i = 0; i < phases.length; i++) {
    try {
      const output = await runPhase(currentSession, llmProvider, options?.services);
      phaseOutputs.push(output);
      currentSession = output.session;
      options?.onPhaseComplete?.(output);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      currentSession = failSession(currentSession, `Phase ${i} failed: ${message}`);
      return { session: currentSession, phaseOutputs };
    }
  }

  currentSession = completeSession(currentSession);
  return { session: currentSession, phaseOutputs };
}
```

**Step 5: Modify `src/index.ts`**

Add `services` to `GenerateBlogInput` and thread it:

```typescript
import type { LLMProvider } from './agents/llm-provider.js';
import type { ExecutionMode, BlogSession } from './session/blog-session.js';
import type { PhaseOutput } from './orchestration/run-phase.js';
import type { PipelineServices } from './orchestration/pipeline-services.js';
import { createBlogSession } from './session/blog-session.js';
import { runPipeline } from './orchestration/run-pipeline.js';

export interface GenerateBlogInput {
  clientId: string;
  executionMode?: ExecutionMode;
  llmProvider: LLMProvider;
  services?: PipelineServices;
  onPhaseComplete?: (output: PhaseOutput) => void;
}

export interface GenerateBlogResult {
  session: BlogSession;
  phaseOutputs: PhaseOutput[];
}

export async function generateBlog(input: GenerateBlogInput): Promise<GenerateBlogResult> {
  const session = createBlogSession({
    clientId: input.clientId,
    executionMode: input.executionMode,
  });

  const result = await runPipeline(session, input.llmProvider, {
    onPhaseComplete: input.onPhaseComplete,
    services: input.services,
  });

  return {
    session: result.session,
    phaseOutputs: result.phaseOutputs,
  };
}

// Re-export key types and utilities for consumers
export type { LLMProvider, LLMRequest, LLMResponse } from './agents/llm-provider.js';
export type { BlogSession, SessionStatus, ExecutionMode } from './session/blog-session.js';
export type { SessionContext } from './session/session-context.js';
export type { PhaseOutput } from './orchestration/run-phase.js';
export type { DebateResult } from './orchestration/debate-round.js';
export type { BlogJson } from './export/json-export.js';
export type { ValidationResult, AuditResult } from './session/session-context.js';
export type { PipelineServices } from './orchestration/pipeline-services.js';
export { createFakeLLMProvider } from './agents/fake-llm-provider.js';
export { generateBlogJson } from './export/json-export.js';
export { runValidation } from './validation/run-validation.js';
```

**Step 6: Run tests to verify they pass**

Run: `npx vitest run tests/orchestration/run-phase.test.ts`
Expected: ALL PASS (existing + new)

Run: `npx vitest run`
Expected: ALL 451 tests pass (backward compatible — services is optional)

**Step 7: Commit**

```bash
git add src/orchestration/run-phase.ts src/orchestration/run-pipeline.ts src/index.ts tests/orchestration/run-phase.test.ts
git commit -m "feat: wire PipelineServices through runPhase/runPipeline/generateBlog (Sprint 42)"
```

---

## Task 5: Phase 1 — Knowledge Retrieval Handler

**Files:**
- Modify: `src/orchestration/procedural-phases.ts`
- Test: `tests/orchestration/procedural-phases.test.ts` (add tests)

**Context:** `retrieveKnowledge()` in `src/knowledge/retrieve-knowledge.ts` takes `{ clientId, blogObjective, knowledgeStore, topK }` and returns `{ brand, icps, chunks }`. The session context slot is `retrievedKnowledge` with shape `{ brand: { name, positioning }, icps: [{ id, name }] }`.

**Step 1: Write the failing tests**

Add to `tests/orchestration/procedural-phases.test.ts`:

```typescript
import { createInMemoryKnowledgeStore } from '../../src/knowledge/knowledge-store.js';
import type { EmbeddingService } from '../../src/knowledge/knowledge-store.js';

const fakeEmbeddingService: EmbeddingService = {
  dimensions: 1536,
  embed: async () => new Array(1536).fill(0.1),
};

describe('Phase 1 — Knowledge Retrieval', () => {
  it('retrieves knowledge and writes to context', async () => {
    const knowledgeStore = createInMemoryKnowledgeStore(fakeEmbeddingService);
    await knowledgeStore.ingest({
      clientId: 'client-1',
      documentType: 'brand',
      sourceFile: 'brand.md',
      sectionHeading: 'Acme Corp',
      chunkText: 'Acme Corp builds enterprise AI tools.',
    });

    const session = createBlogSession({ clientId: 'client-1' });
    const services: PipelineServices = { knowledgeStore, embeddingService: fakeEmbeddingService };

    const updates = await runProceduralPhase(1, 'new_blog', session, services);

    expect(updates.retrievedKnowledge).toBeDefined();
    expect(updates.retrievedKnowledge!.brand.name).toBeTruthy();
  });

  it('throws when knowledgeStore is missing', async () => {
    const session = createBlogSession({ clientId: 'client-1' });
    const services: PipelineServices = {};

    await expect(runProceduralPhase(1, 'new_blog', session, services)).rejects.toThrow(
      'Missing required service: knowledgeStore'
    );
  });
});
```

**Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/orchestration/procedural-phases.test.ts`
Expected: FAIL — no handler for phase 1

**Step 3: Add Phase 1 handler to `src/orchestration/procedural-phases.ts`**

Add import:

```typescript
import { retrieveKnowledge } from '../knowledge/retrieve-knowledge.js';
import { validateRequiredServices } from './pipeline-services.js';
```

Add handler function:

```typescript
async function handlePhase1(
  session: BlogSession,
  services: PipelineServices,
): Promise<Partial<SessionContext>> {
  validateRequiredServices(services, ['knowledgeStore']);

  const result = await retrieveKnowledge({
    clientId: session.clientId,
    blogObjective: 'Generate blog content',
    knowledgeStore: services.knowledgeStore!,
    topK: 10,
  });

  return {
    retrievedKnowledge: {
      brand: result.brand,
      icps: result.icps,
    },
  };
}
```

Register in `NEW_BLOG_PROCEDURAL`:

```typescript
const NEW_BLOG_PROCEDURAL: Record<number, ProceduralHandler> = {
  0: handlePhase0,
  1: handlePhase1,
};

const REFRESH_PROCEDURAL: Record<number, ProceduralHandler> = {
  0: handlePhase0,
  1: handlePhase1,
};
```

**Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/orchestration/procedural-phases.test.ts`
Expected: ALL PASS

**Step 5: Commit**

```bash
git add src/orchestration/procedural-phases.ts tests/orchestration/procedural-phases.test.ts
git commit -m "feat: wire Phase 1 knowledge retrieval into procedural handler (Sprint 43)"
```

---

## Task 6: Phase 3 — SERP Intelligence Handler

**Files:**
- Modify: `src/orchestration/procedural-phases.ts`
- Test: `tests/orchestration/procedural-phases.test.ts` (add tests)

**Context:** `runSerpIntelligence()` in `src/serp/run-serp-intelligence.ts` takes `{ keywordCluster, clientDomain, serpSearchClient, firecrawlClient, llmProvider?, repository? }`. The session context must have `keywordCluster` populated (from Phase 2 debate). Returns `{ sources, analysis, llmSynthesis? }`. The session context slot `serpInsights` has a different shape — we need to map the `analysis.competitors` field.

**Step 1: Write the failing tests**

Add to `tests/orchestration/procedural-phases.test.ts`:

```typescript
import { createFakeSerpSearchClient } from '../../src/serp/serp-search-client.js';
import { createFakeFirecrawlClient } from '../../src/serp/firecrawl-client.js';
import { updateSessionContext } from '../../src/session/session-context.js';

describe('Phase 3 — SERP Intelligence', () => {
  it('runs SERP intelligence and writes serpInsights to context', async () => {
    const serpSearchClient = createFakeSerpSearchClient([
      { url: 'https://example.com/post', title: 'Post', domain: 'example.com', snippet: 'A post' },
    ]);
    const firecrawlClient = createFakeFirecrawlClient({
      'https://example.com/post': '# Post\n\nSome content about AI tools for enterprise.',
    });

    let session = createBlogSession({ clientId: 'client-1' });
    session = {
      ...session,
      context: updateSessionContext(session.context, {
        keywordCluster: { primary: 'ai tools', secondary: ['enterprise ai'], intent: 'informational' },
      }),
    };
    const services: PipelineServices = { serpSearchClient, firecrawlClient };

    const updates = await runProceduralPhase(3, 'new_blog', session, services);

    expect(updates.serpInsights).toBeDefined();
    expect(updates.serpInsights!.competitors.length).toBeGreaterThan(0);
  });

  it('throws when serpSearchClient is missing', async () => {
    let session = createBlogSession({ clientId: 'client-1' });
    session = {
      ...session,
      context: updateSessionContext(session.context, {
        keywordCluster: { primary: 'ai tools', secondary: [], intent: 'informational' },
      }),
    };
    const services: PipelineServices = {};

    await expect(runProceduralPhase(3, 'new_blog', session, services)).rejects.toThrow(
      'Missing required service: serpSearchClient'
    );
  });

  it('throws when session has no keywordCluster', async () => {
    const serpSearchClient = createFakeSerpSearchClient([]);
    const firecrawlClient = createFakeFirecrawlClient({});
    const session = createBlogSession({ clientId: 'client-1' });
    const services: PipelineServices = { serpSearchClient, firecrawlClient };

    await expect(runProceduralPhase(3, 'new_blog', session, services)).rejects.toThrow(
      'Phase 3 requires keywordCluster in session context'
    );
  });
});
```

**Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/orchestration/procedural-phases.test.ts`
Expected: FAIL — no handler for phase 3

**Step 3: Add Phase 3 handler**

Add import:

```typescript
import { runSerpIntelligence } from '../serp/run-serp-intelligence.js';
```

Add handler:

```typescript
async function handlePhase3(
  session: BlogSession,
  services: PipelineServices,
): Promise<Partial<SessionContext>> {
  validateRequiredServices(services, ['serpSearchClient', 'firecrawlClient']);

  if (!session.context.keywordCluster) {
    throw new Error('Phase 3 requires keywordCluster in session context');
  }

  const result = await runSerpIntelligence({
    keywordCluster: session.context.keywordCluster,
    clientDomain: session.clientId,
    serpSearchClient: services.serpSearchClient!,
    firecrawlClient: services.firecrawlClient!,
    repository: services.repository,
  });

  return {
    serpInsights: {
      competitors: result.analysis.competitors,
      geoSignals: {
        entityDensityAvg: 0,
        citationPatterns: [],
        definitionPatterns: [],
      },
    },
  };
}
```

Register in both handler maps:

```typescript
const NEW_BLOG_PROCEDURAL: Record<number, ProceduralHandler> = {
  0: handlePhase0,
  1: handlePhase1,
  3: handlePhase3,
};

const REFRESH_PROCEDURAL: Record<number, ProceduralHandler> = {
  0: handlePhase0,
  1: handlePhase1,
  2: handlePhase3, // In refresh pipeline, SERP is Phase 2
};
```

**Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/orchestration/procedural-phases.test.ts`
Expected: ALL PASS

**Step 5: Commit**

```bash
git add src/orchestration/procedural-phases.ts tests/orchestration/procedural-phases.test.ts
git commit -m "feat: wire Phase 3 SERP intelligence into procedural handler (Sprint 43)"
```

---

## Task 7: Phase 9 — Image Generation Handler (Optional)

**Files:**
- Modify: `src/orchestration/procedural-phases.ts`
- Test: `tests/orchestration/procedural-phases.test.ts`

**Context:** `generateImages()` in `src/image/generate-images.ts` takes `{ concepts, metadata, geminiClient }`. Image concepts come from Phase 7 debate (stored in context). This phase is OPTIONAL — skips gracefully when no `geminiClient`. We need image concepts in context, so we'll read them from the debate resolution of Phase 7. For now, since concepts come from debate output, we'll add an `imageConcepts` field to SessionContext.

**Step 1: Add `imageConcepts` to SessionContext first**

In `src/session/session-context.ts`, add import:

```typescript
import type { ImageConcept } from '../image/types.js';
import type { ImageMetadata } from '../image/generate-images.js';
```

Add to `SessionContext` interface (after `seoBlueprint?`):

```typescript
  imageConcepts?: { concepts: ImageConcept[]; metadata: ImageMetadata[] };
```

**Step 2: Write the failing tests**

Add to `tests/orchestration/procedural-phases.test.ts`:

```typescript
import { createFakeGeminiClient } from '../../src/image/gemini-client.js';

describe('Phase 9 — Image Generation (optional)', () => {
  it('skips gracefully when geminiClient is not provided', async () => {
    const session = createBlogSession({ clientId: 'client-1' });
    const services: PipelineServices = {};

    const updates = await runProceduralPhase(9, 'new_blog', session, services);

    expect(updates).toEqual({});
  });

  it('generates images when geminiClient is provided', async () => {
    const geminiClient = createFakeGeminiClient();

    let session = createBlogSession({ clientId: 'client-1' });
    session = {
      ...session,
      context: updateSessionContext(session.context, {
        imageConcepts: {
          concepts: [
            { imageType: 'banner', description: 'Abstract data visualization', placementHeading: '', style: 'modern', colorPalette: ['blue', 'white'] },
            { imageType: 'in-article', description: 'Workflow diagram', placementHeading: 'How It Works', style: 'clean', colorPalette: ['gray', 'blue'] },
          ],
          metadata: [
            { altText: 'Data visualization banner', caption: 'AI-powered insights', title: 'Banner' },
            { altText: 'Workflow diagram', caption: 'Process overview', title: 'Workflow' },
          ],
        },
      }),
    };
    const services: PipelineServices = { geminiClient };

    const updates = await runProceduralPhase(9, 'new_blog', session, services);

    expect(updates.generatedImages).toBeDefined();
    expect(updates.generatedImages!.images).toHaveLength(2);
  });

  it('returns empty when no imageConcepts in context', async () => {
    const geminiClient = createFakeGeminiClient();
    const session = createBlogSession({ clientId: 'client-1' });
    const services: PipelineServices = { geminiClient };

    const updates = await runProceduralPhase(9, 'new_blog', session, services);

    expect(updates).toEqual({});
  });
});
```

**Step 3: Run tests to verify they fail**

Run: `npx vitest run tests/orchestration/procedural-phases.test.ts`
Expected: FAIL — no handler for phase 9

**Step 4: Add Phase 9 handler**

Add import:

```typescript
import { generateImages } from '../image/generate-images.js';
```

Add handler:

```typescript
async function handlePhase9(
  session: BlogSession,
  services: PipelineServices,
): Promise<Partial<SessionContext>> {
  if (!services.geminiClient) {
    return {};
  }

  if (!session.context.imageConcepts) {
    return {};
  }

  const result = await generateImages({
    concepts: session.context.imageConcepts.concepts,
    metadata: session.context.imageConcepts.metadata,
    geminiClient: services.geminiClient,
  });

  return { generatedImages: result };
}
```

Register: `9: handlePhase9` in `NEW_BLOG_PROCEDURAL`.

**Step 5: Run tests to verify they pass**

Run: `npx vitest run tests/orchestration/procedural-phases.test.ts`
Expected: ALL PASS

**Step 6: Commit**

```bash
git add src/orchestration/procedural-phases.ts src/session/session-context.ts tests/orchestration/procedural-phases.test.ts
git commit -m "feat: wire Phase 9 image generation (optional skip) into procedural handler (Sprint 44)"
```

---

## Task 8: Phase 11 — Validation Handler

**Files:**
- Modify: `src/orchestration/procedural-phases.ts`
- Test: `tests/orchestration/procedural-phases.test.ts`

**Context:** `runValidation()` in `src/validation/run-validation.ts` takes `AuditInput` (defined in `src/validation/auditors.ts`): `{ draft, keywordCluster, seoBlueprint, readabilityTarget, differentiationAngle, images }`. `validateUrls()` in `src/url/url-validator.ts` takes `{ text, clientId, urlStore }`. Phase 11 is REQUIRED — throws if `urlStore` is missing.

**Step 1: Write the failing tests**

Add to `tests/orchestration/procedural-phases.test.ts`:

```typescript
import { createInMemoryUrlStore } from '../../src/url/url-store.js';

describe('Phase 11 — Validation', () => {
  function buildSessionWithDraft() {
    let session = createBlogSession({ clientId: 'client-1' });
    session = {
      ...session,
      context: updateSessionContext(session.context, {
        draft: { markdown: '# Test Post\n\nSome content about AI tools.', wordCount: 1500 },
        keywordCluster: { primary: 'ai tools', secondary: ['ml'], intent: 'informational' },
        seoBlueprint: {
          metaTitle: 'AI Tools Guide',
          metaDescription: 'Learn about AI tools',
          schemaType: 'Article',
          faqRequired: false,
          internalLinks: [],
          externalLinks: [],
          geoRequirements: { entityDensityTarget: 0.02, keyEntities: ['AI'], quotableStatementTargets: 3 },
        },
        readabilityTarget: { gradeLevel: { min: 8, max: 12 }, toneRegister: 'conversational', sentenceStructure: 'short', vocabularyTolerance: 'plain-language' },
        differentiationAngle: 'practical-focus',
      }),
    };
    return session;
  }

  it('runs validation and URL check, writes validationResult', async () => {
    const urlStore = createInMemoryUrlStore();
    const session = buildSessionWithDraft();
    const services: PipelineServices = { urlStore };

    const updates = await runProceduralPhase(11, 'new_blog', session, services);

    expect(updates.validationResult).toBeDefined();
    expect(updates.validationResult!.audits.length).toBeGreaterThan(0);
  });

  it('throws when urlStore is missing', async () => {
    const session = buildSessionWithDraft();
    const services: PipelineServices = {};

    await expect(runProceduralPhase(11, 'new_blog', session, services)).rejects.toThrow(
      'Missing required service: urlStore'
    );
  });

  it('throws when draft is missing from context', async () => {
    const urlStore = createInMemoryUrlStore();
    const session = createBlogSession({ clientId: 'client-1' });
    const services: PipelineServices = { urlStore };

    await expect(runProceduralPhase(11, 'new_blog', session, services)).rejects.toThrow(
      'Phase 11 requires draft in session context'
    );
  });
});
```

**Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/orchestration/procedural-phases.test.ts`
Expected: FAIL — no handler for phase 11

**Step 3: Add Phase 11 handler**

Add imports:

```typescript
import { runValidation } from '../validation/run-validation.js';
import { validateUrls } from '../url/url-validator.js';
```

Add handler:

```typescript
async function handlePhase11(
  session: BlogSession,
  services: PipelineServices,
): Promise<Partial<SessionContext>> {
  validateRequiredServices(services, ['urlStore']);

  const ctx = session.context;
  if (!ctx.draft) {
    throw new Error('Phase 11 requires draft in session context');
  }

  // Run structural/SEO/compliance validation
  const validationResult = runValidation({
    draft: ctx.draft,
    keywordCluster: ctx.keywordCluster ?? { primary: '', secondary: [], intent: 'informational' },
    seoBlueprint: ctx.seoBlueprint ?? { metaTitle: '', metaDescription: '', schemaType: 'Article', faqRequired: false, internalLinks: [], externalLinks: [], geoRequirements: { entityDensityTarget: 0, keyEntities: [], quotableStatementTargets: 0 } },
    readabilityTarget: ctx.readabilityTarget ?? { gradeLevel: { min: 8, max: 12 }, toneRegister: 'conversational', sentenceStructure: 'short', vocabularyTolerance: 'plain-language' },
    differentiationAngle: ctx.differentiationAngle ?? '',
    images: [],
  });

  // Run URL governance check
  const urlResult = await validateUrls({
    text: ctx.draft.markdown,
    clientId: session.clientId,
    urlStore: services.urlStore!,
  });

  // Merge URL validation into audit results
  const urlAudit = {
    auditor: 'url-governance',
    passed: urlResult.passed,
    issues: urlResult.unapprovedUrls.map((url) => `Unapproved URL: ${url}`),
  };

  return {
    validationResult: {
      passed: validationResult.passed && urlResult.passed,
      audits: [...validationResult.audits, urlAudit],
    },
  };
}
```

Register: `11: handlePhase11` in `NEW_BLOG_PROCEDURAL`, `6: handlePhase11` in `REFRESH_PROCEDURAL`.

**Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/orchestration/procedural-phases.test.ts`
Expected: ALL PASS

**Step 5: Commit**

```bash
git add src/orchestration/procedural-phases.ts tests/orchestration/procedural-phases.test.ts
git commit -m "feat: wire Phase 11 validation + URL governance into procedural handler (Sprint 44)"
```

---

## Task 9: Phase 12 — JSON Export Handler

**Files:**
- Modify: `src/orchestration/procedural-phases.ts`
- Test: `tests/orchestration/procedural-phases.test.ts`

**Context:** `generateBlogJson()` in `src/export/json-export.ts` takes `BlogJsonInput`: `{ draft, keywordCluster, seoBlueprint, bannerImage, inlineImage, faq }`. Requires draft, keywordCluster, seoBlueprint in session context. Images come from `generatedImages` or fall back to placeholder data.

**Step 1: Write the failing tests**

Add to `tests/orchestration/procedural-phases.test.ts`:

```typescript
describe('Phase 12 — JSON Export', () => {
  function buildSessionForExport() {
    let session = createBlogSession({ clientId: 'client-1' });
    session = {
      ...session,
      context: updateSessionContext(session.context, {
        draft: { markdown: '# AI Tools Guide\n\nContent here.', wordCount: 1500 },
        keywordCluster: { primary: 'ai tools', secondary: ['ml'], intent: 'informational' },
        seoBlueprint: {
          metaTitle: 'AI Tools Guide',
          metaDescription: 'Learn about AI tools',
          schemaType: 'Article',
          faqRequired: false,
          internalLinks: [],
          externalLinks: [],
          geoRequirements: { entityDensityTarget: 0.02, keyEntities: ['AI'], quotableStatementTargets: 3 },
        },
      }),
    };
    return session;
  }

  it('generates blogJson from session context', async () => {
    const session = buildSessionForExport();
    const services: PipelineServices = {};

    const updates = await runProceduralPhase(12, 'new_blog', session, services);

    expect(updates.blogJson).toBeDefined();
    expect(updates.blogJson!.title).toBe('AI Tools Guide');
    expect(updates.blogJson!.slug).toBe('ai-tools');
  });

  it('throws when draft is missing', async () => {
    const session = createBlogSession({ clientId: 'client-1' });
    const services: PipelineServices = {};

    await expect(runProceduralPhase(12, 'new_blog', session, services)).rejects.toThrow(
      'Phase 12 requires draft in session context'
    );
  });
});
```

**Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/orchestration/procedural-phases.test.ts`
Expected: FAIL — no handler for phase 12

**Step 3: Add Phase 12 handler**

Add import:

```typescript
import { generateBlogJson } from '../export/json-export.js';
```

Add handler:

```typescript
async function handlePhase12(
  session: BlogSession,
  services: PipelineServices,
): Promise<Partial<SessionContext>> {
  const ctx = session.context;
  if (!ctx.draft) {
    throw new Error('Phase 12 requires draft in session context');
  }

  const images = ctx.generatedImages?.images ?? [];
  const banner = images.find((i) => i.imageType === 'banner');
  const inline = images.find((i) => i.imageType === 'in-article');

  const placeholderImage = { url: '', alt: '', caption: '', title: '', visualType: 'placeholder' };

  const blogJson = generateBlogJson({
    draft: ctx.draft,
    keywordCluster: ctx.keywordCluster ?? { primary: '', secondary: [], intent: 'informational' },
    seoBlueprint: ctx.seoBlueprint ?? { metaTitle: '', metaDescription: '', schemaType: 'Article', faqRequired: false, internalLinks: [], externalLinks: [], geoRequirements: { entityDensityTarget: 0, keyEntities: [], quotableStatementTargets: 0 } },
    bannerImage: banner
      ? { url: banner.imageUrl, alt: banner.altText, caption: banner.caption, title: banner.title, visualType: 'banner' }
      : placeholderImage,
    inlineImage: inline
      ? { url: inline.imageUrl, alt: inline.altText, caption: inline.caption, title: inline.title, visualType: 'in-article', placementAfterHeading: inline.placementHeading }
      : { ...placeholderImage, placementAfterHeading: '' },
    faq: [],
  });

  return { blogJson };
}
```

Register: `12: handlePhase12` in `NEW_BLOG_PROCEDURAL`, `7: handlePhase12` in `REFRESH_PROCEDURAL`.

**Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/orchestration/procedural-phases.test.ts`
Expected: ALL PASS

**Step 5: Commit**

```bash
git add src/orchestration/procedural-phases.ts tests/orchestration/procedural-phases.test.ts
git commit -m "feat: wire Phase 12 JSON export into procedural handler (Sprint 45)"
```

---

## Task 10: Phase 13 — Webflow Publish + Phase Registration

**Files:**
- Modify: `src/orchestration/procedural-phases.ts`
- Modify: `src/session/phases.ts` — add Phase 13
- Modify: `src/orchestration/phase-handler.ts` — add Phase 13 handler
- Modify: `src/orchestration/context-extraction.ts` — remove phase 11 from debate map (now procedural)
- Test: `tests/orchestration/procedural-phases.test.ts`
- Modify: `tests/session/phases.test.ts` (update phase count assertion)
- Modify: `tests/orchestration/phase-handler.test.ts` (update handler count assertion)

**Step 1: Write the failing tests**

Add to `tests/orchestration/procedural-phases.test.ts`:

```typescript
import { createFakeWebflowClient } from '../../src/export/webflow-client.js';
import { DEFAULT_FIELD_MAP } from '../../src/export/webflow-types.js';

describe('Phase 13 — Webflow Publish (optional)', () => {
  function buildSessionWithBlogJson() {
    let session = createBlogSession({ clientId: 'client-1' });
    session = {
      ...session,
      context: updateSessionContext(session.context, {
        blogJson: {
          title: 'AI Tools Guide',
          slug: 'ai-tools',
          meta_title: 'AI Tools',
          meta_description: 'Learn about AI',
          banner_image: { url: 'https://img.test/banner.png', alt: 'Banner', caption: '', title: '', visual_type: 'banner' },
          content_markdown: '# AI Tools\n\nContent.',
          inline_image: { url: 'https://img.test/inline.png', alt: 'Inline', caption: '', title: '', visual_type: 'in-article', placement_after_heading: 'How It Works' },
          faq: [],
          schema: {},
          internal_links: [],
          external_links: [],
        },
      }),
    };
    return session;
  }

  it('skips gracefully when webflowClient is not provided', async () => {
    const session = buildSessionWithBlogJson();
    const services: PipelineServices = {};

    const updates = await runProceduralPhase(13, 'new_blog', session, services);

    expect(updates).toEqual({});
  });

  it('publishes to Webflow when client is provided', async () => {
    const webflowClient = createFakeWebflowClient();
    const session = buildSessionWithBlogJson();
    const services: PipelineServices = {
      webflowClient,
      webflowConfig: {
        apiToken: 'test-token',
        siteId: 'site-1',
        collectionId: 'col-1',
        fieldMap: DEFAULT_FIELD_MAP,
      },
    };

    const updates = await runProceduralPhase(13, 'new_blog', session, services);

    expect(updates.publishResult).toBeDefined();
    expect(updates.publishResult!.success).toBe(true);
  });

  it('returns empty when no blogJson in context', async () => {
    const webflowClient = createFakeWebflowClient();
    const session = createBlogSession({ clientId: 'client-1' });
    const services: PipelineServices = {
      webflowClient,
      webflowConfig: {
        apiToken: 'test-token',
        siteId: 'site-1',
        collectionId: 'col-1',
        fieldMap: DEFAULT_FIELD_MAP,
      },
    };

    const updates = await runProceduralPhase(13, 'new_blog', session, services);

    expect(updates).toEqual({});
  });
});
```

**Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/orchestration/procedural-phases.test.ts`
Expected: FAIL — no handler for phase 13

**Step 3: Add Phase 13 handler**

Add import:

```typescript
import { publishToWebflow } from '../export/publish-to-webflow.js';
```

Add handler:

```typescript
async function handlePhase13(
  session: BlogSession,
  services: PipelineServices,
): Promise<Partial<SessionContext>> {
  if (!services.webflowClient || !services.webflowConfig) {
    return {};
  }

  if (!session.context.blogJson) {
    return {};
  }

  const result = await publishToWebflow({
    blogJson: session.context.blogJson,
    collectionId: services.webflowConfig.collectionId,
    fieldMap: services.webflowConfig.fieldMap,
    client: services.webflowClient,
    mode: 'draft',
    metadataField: services.webflowConfig.metadataField,
  });

  return { publishResult: result };
}
```

Register: `13: handlePhase13` in `NEW_BLOG_PROCEDURAL`.

**Step 4: Update `src/session/phases.ts`**

Add Phase 13 to `NEW_BLOG_PHASES`:

```typescript
  { phase: 13, name: 'Webflow Publish' },
```

**Step 5: Update `src/orchestration/phase-handler.ts`**

Add Phase 13 to `NEW_BLOG_HANDLERS`:

```typescript
  // Phase 13 — Webflow Publish
  { phase: 13, name: 'Webflow Publish', type: 'procedural' },
```

**Step 6: Update `src/orchestration/context-extraction.ts`**

Remove phase 11 from `CONTEXT_PHASES_NEW_BLOG` (it's now a procedural phase that writes context directly, not via debate extraction):

```typescript
const CONTEXT_PHASES_NEW_BLOG: Record<number, string[]> = {
  2: ['keywordCluster'],
  4: ['differentiationAngle', 'readabilityTarget', 'icpStyleBrief'],
  5: ['outline'],
  6: ['seoBlueprint'],
  8: ['draft'],
  10: ['draft'],
};
```

**Step 7: Run tests to verify they pass**

Run: `npx vitest run tests/orchestration/procedural-phases.test.ts`
Expected: ALL PASS

Now fix any broken tests from the phase count change:

Run: `npx vitest run`
Expected: Check for failures in phases.test.ts or phase-handler.test.ts — update assertions for 14 phases (0-13) instead of 13 phases (0-12).

**Step 8: Fix phase count assertions**

In `tests/session/phases.test.ts`, update the NEW_BLOG_PHASES length assertion from 13 to 14.

In `tests/orchestration/phase-handler.test.ts`, update any assertions that reference phase 12 as final phase to phase 13.

**Step 9: Run full test suite**

Run: `npx vitest run`
Expected: ALL PASS

**Step 10: Commit**

```bash
git add src/orchestration/procedural-phases.ts src/session/phases.ts src/orchestration/phase-handler.ts src/orchestration/context-extraction.ts tests/orchestration/procedural-phases.test.ts tests/session/phases.test.ts tests/orchestration/phase-handler.test.ts
git commit -m "feat: wire Phase 13 Webflow publish, update phase definitions (Sprint 45)"
```

---

## Task 11: Update TASKS.md

**Files:**
- Modify: `TASKS.md`

Update the test count, file counts, and add Sprint 42-45 entries under Completed Sprints. Move pipeline wiring items from Remaining Work.

**Step 1: Update TASKS.md with new sprint entries**

**Step 2: Commit**

```bash
git add TASKS.md
git commit -m "docs: update TASKS.md — pipeline wiring complete (Sprints 42-45)"
```

---

## Summary

| Task | Sprint | What | Tests |
|------|--------|------|-------|
| 1 | 42 | PipelineServices interface + validation | 4 |
| 2 | 42 | SessionContext extensions | 3 |
| 3 | 42 | Procedural dispatcher + Phase 0 | 2 |
| 4 | 42 | Wire services into runPhase/runPipeline/index | 1 |
| 5 | 43 | Phase 1 — Knowledge Retrieval | 2 |
| 6 | 43 | Phase 3 — SERP Intelligence | 3 |
| 7 | 44 | Phase 9 — Image Generation (optional) | 3 |
| 8 | 44 | Phase 11 — Validation + URL governance | 3 |
| 9 | 45 | Phase 12 — JSON Export | 2 |
| 10 | 45 | Phase 13 — Webflow Publish + phase registration | 3 |
| 11 | — | Update TASKS.md | 0 |

**Total new tests: ~26**
**New files: 2** (`pipeline-services.ts`, `procedural-phases.ts`)
**Modified files: 7** (`session-context.ts`, `run-phase.ts`, `run-pipeline.ts`, `index.ts`, `phases.ts`, `phase-handler.ts`, `context-extraction.ts`)
