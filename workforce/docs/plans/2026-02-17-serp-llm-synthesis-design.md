# SERP LLM Synthesis — Design

## Overview

Extends the SERP Intelligence orchestrator with an optional LLM-assisted synthesis step. When an LLM provider is supplied, the `serp-optimization-analyst` agent analyzes raw scraped markdown to extract themes, content gaps, and GEO signals. Returns structured JSON parsed into an `LlmSynthesis` type.

## Architecture: Extend Orchestrator

Adds an optional LLM step inside `runSerpIntelligence()`. When `llmProvider` is provided in the input, after deterministic analysis, the orchestrator calls `synthesizeWithLlm()` which invokes the `serp-optimization-analyst` agent.

## New Types

```typescript
interface LlmSynthesis {
  topicalThemes: string[];
  recurringSubtopics: string[];
  entityFrequency: Array<{ entity: string; count: number }>;
  contentGaps: string[];
  geoSignals: {
    entityDensityAvg: number;
    citationPatterns: string[];
    definitionPatterns: string[];
  };
}
```

- `SerpIntelligenceResult` gains optional `llmSynthesis?: LlmSynthesis`
- `SerpIntelligenceInput` gains optional `llmProvider?: LLMProvider`

## New Module: `src/serp/llm-synthesis.ts`

- `buildSynthesisPrompt()` — constructs prompt with structural analysis + raw markdown + keyword cluster
- `parseSynthesisResponse()` — validates and parses LLM JSON response into LlmSynthesis
- `synthesizeWithLlm()` — top-level: invokes agent, parses response, returns LlmSynthesis

## Prompt Strategy

- System prompt from `serp-optimization-analyst` prompt template
- User prompt includes keyword cluster, structural summaries, and raw markdown
- Explicit JSON schema in prompt for reliable structured output
- Graceful fallback: if JSON parsing fails, returns empty LlmSynthesis (no crash)

## Data Isolation

Raw markdown is only accessible inside the SERP module. `synthesizeWithLlm()` is called within the orchestrator. The returned `LlmSynthesis` contains only extracted insights — no raw content leaks downstream.

## Agent

Uses existing `serp-optimization-analyst` from the agent registry (Tier 2 specialist).

## Sprint Plan

Sprint 25: LLM Synthesis + Orchestrator Wiring (~8-10 tests)
- `src/serp/llm-synthesis.ts`
- Update `src/serp/types.ts`
- Update `src/serp/run-serp-intelligence.ts`
- `tests/serp/llm-synthesis.test.ts`
