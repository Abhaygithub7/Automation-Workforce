# MCP-Based Blog Pipeline — Design Document

> **Date:** 2026-02-24 (Updated 2026-02-27)
> **Status:** Draft — Awaiting Approval
> **Goal:** Build a testable multi-agent debate pipeline that validates two things:
> 1. Google Search via BrightData MCP Server
> 2. Multi-agent debate (the real SIMON → REMA → COCR hierarchy with sub-agents)

---

## 1. What We're Building

A **standalone module** inside `workforce/src/mcp-pipeline/` that:
- Connects to **BrightData SERP API** via MCP to perform Google searches
- Uses **Firecrawl** for competitive research and backlink analysis
- Translates MCP tool schemas for the **OpenRouter API** (StepFun free model)
- Runs the **real agent hierarchy** (SIMON orchestrating REMA + COCR teams) with debate
- Produces a **text-only blog draft** as output (no images, no HTML, no Webflow)
- Logs every agent action with **Markdown-formatted plain-text logs** (token-efficient)

This lives alongside v1 as an independent proof-of-concept.

---

## 2. Architecture Overview

```
┌──────────────────────────────────────────────────────────────────┐
│                  SIMON (Orchestrator)                            │
│           Directs phases, QA gate, final approval                │
│                                                                  │
│   PHASE 1: Research ──────────────────────────────────────────┐  │
│   │                                                           │  │
│   │  REMA (Research Manager)                                  │  │
│   │  ├── TORA ── Topic research (uses BrightData MCP)         │  │
│   │  ├── PUBLO ── Cannibalization check (internal links)      │  │
│   │  ├── KERA ── Keyword intelligence                         │  │
│   │  └── CORA ── Competitor analysis (uses Firecrawl MCP)     │  │
│   │                                                           │  │
│   └───────────────────────────────────────────────────────────┘  │
│                          ▼                                       │
│   PHASE 2-3: Content Creation ────────────────────────────────┐  │
│   │                                                           │  │
│   │  COCR (Content Creation Manager)                          │  │
│   │  ├── DRAFTR ── Initial 600-800 word skeleton              │  │
│   │  └── (BLOCO/HUGO skipped — text-only for MEP)             │  │
│   │                                                           │  │
│   └───────────────────────────────────────────────────────────┘  │
│                          ▼                                       │
│   PHASE 4: SIMON QA Gate ─────────────────────────────────────┐  │
│   │  Simon reviews draft against QA checklist                 │  │
│   │  PASS → output final blog    FAIL → send back to COCR    │  │
│   └───────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────┘
```

---

## 3. The Agents (MEP Scope)

**9 agents** from the actual prompt files, organized in the real hierarchy:

| Agent | Role | Reports To | MCP Tools | LLM Tier |
|-------|------|-----------|-----------|----------|
| **SIMON** | Orchestrator & QA gate | — | None | Tier 1 |
| **REMA** | Research Manager | SIMON | None (delegates) | Tier 1 |
| **TORA** | Topic Research | REMA | BrightData (Google Search) | Tier 2 |
| **PUBLO** | Cannibalization Guard | REMA | None (reads CSV) | Tier 3 |
| **KERA** | Keyword Intelligence | REMA | BrightData (Google Search) | Tier 2 |
| **CORA** | Competitor Research | REMA | Firecrawl (scrape + backlinks) | Tier 2 |
| **COCR** | Content Creation Manager | SIMON | None (delegates) | Tier 1 |
| **DRAFTR** | Initial Drafter | COCR | None | Tier 2 |
| **HUGO** | SEO/Structure (future) | COCR | None | Tier 3 |

> **MEP scope:** HUGO is defined but skipped for text-only output. BLOCO/VICO/FICO are future additions.

---

## 4. MCP Server Configuration

### 4a. BrightData SERP MCP (Google Search)

Used by **TORA** and **KERA** to search Google for topics and keywords.

```
Server: BrightData SERP API
Auth: BRIGHTDATA_API_KEY (from .env)
Zone: BRIGHTDATA_SERP_ZONE (from .env)
Tools exposed:
  - search_engine: Google SERP results (titles, snippets, URLs, positions)
```

### 4b. Firecrawl MCP (Competitive Research & Backlinks)

Used by **CORA** to scrape competitor pages and analyze their structure.

```
Server: Firecrawl
Auth: FIRECRAWL_API_KEY (from .env)
Tools exposed:
  - firecrawl_scrape: Scrape a single URL → structured content
  - firecrawl_search: Search and scrape multiple URLs
```

---

## 5. File Structure

```
workforce/src/mcp-pipeline/
├── session.ts          # DebateSession state (topic, research, draft, critiqueLog, status)
├── agents.ts           # 9 agent definitions (id, role, tier, system prompt loader)
├── adapter.ts          # MCP Tool → OpenAI ChatCompletionTool schema translator
├── logger.ts           # Markdown plain-text logger with trace IDs (token-efficient)
├── simon.ts            # Main orchestration loop (SIMON's 5-phase workflow)
├── openrouter.ts       # OpenRouter LLM provider (StepFun free model)
├── config.ts           # Environment config loader (.env values)
└── mcp-clients.ts      # BrightData + Firecrawl MCP connection managers

workforce/tests/mcp-pipeline/
├── session.test.ts     # Session state transitions
├── adapter.test.ts     # MCP → OpenAI schema translation
├── logger.test.ts      # Log format validation
├── simon.test.ts       # E2E: full pipeline with mock LLM
└── openrouter.test.ts  # OpenRouter provider with mock HTTP
```

---

## 6. Component Details

### 6a. State Management (`session.ts`)

```typescript
interface DebateSession {
  id: string;                       // UUID trace ID
  topic: string;                    // Content seed / keyword
  brandDna: BrandDna;               // Client context (from prompts)
  targetIcp: string;                // Target audience
  researchPackage?: ResearchPackage; // REMA's compiled output
  currentDraft?: string;            // Latest DRAFTR output (plain text/markdown)
  critiqueLog: CritiqueEntry[];     // SIMON's QA feedback per iteration
  iterationCount: number;           // Current QA iteration (max 3)
  status: "researching" | "creating" | "reviewing" | "approved" | "failed";
}

interface ResearchPackage {
  topic: string;           // TORA output
  keywords: string;        // KERA output
  internalLinks: string;   // PUBLO output
  externalLinks: string;   // CORA output
  competitors: string;     // CORA output
  cannibalizationRisk: "HIGH" | "MEDIUM" | "LOW";
}
```

### 6b. Schema Translation (`adapter.ts`)

Reads MCP `Tool` definitions and maps to OpenAI's `ChatCompletionTool` format for OpenRouter:

```
MCP Tool.inputSchema  →  OpenAI function.parameters
MCP Tool.name         →  OpenAI function.name
MCP Tool.description  →  OpenAI function.description
```

### 6c. Logger (`logger.ts`) — Markdown Plain Text

Token-efficient Markdown logs instead of JSON:

```markdown
---
## [2026-02-27 13:30:00] TORA | trace:abc-123 | iter:1
**Status:** Researching topic via BrightData
**Input:** "AI video commerce trends 2026"
**Result:** Found 10 SERP results, extracted 5 key trends
---
## [2026-02-27 13:30:15] SIMON | trace:abc-123 | iter:1
**Status:** ⚠️ QA FAIL — Draft missing PLG angle
**Critique:** "No mention of Vyrill product in sections 2-3"
---
## [2026-02-27 13:31:00] SIMON | trace:abc-123 | iter:2
**Status:** ✅ QA PASS — Draft approved
```

Console color coding (ANSI escape codes):
- 🔵 `\x1b[34m` — Standard agent transitions
- 🟡 `\x1b[33m` — QA FAIL / retry loops
- 🟢 `\x1b[32m` — QA PASS / pipeline complete
- 🔴 `\x1b[31m` — API failures / MCP disconnects

### 6d. Orchestration Loop (`simon.ts`)

Follows SIMON's 5-phase workflow from the prompt:

```
1. RECEIVE inputs (topic, ICP, blog type) or let REMA/TORA decide
2. PHASE 1 — Research (call REMA):
   a. REMA delegates to TORA (topic research via BrightData MCP)
   b. REMA delegates to PUBLO (cannibalization check)
      - If HIGH risk → HALT, suggest content refresh
   c. REMA delegates to KERA (keyword intelligence via BrightData MCP)
   d. REMA delegates to CORA (competitor analysis via Firecrawl MCP)
   e. REMA compiles & validates → ResearchPackage
3. PHASE 2-3 — Content Creation (call COCR):
   a. COCR routes to DRAFTR with research package
   b. DRAFTR writes 600-800 word skeleton with [BLOCO ACTION] placeholders
   c. COCR reviews and returns to SIMON
4. PHASE 4 — SIMON QA Gate (max 3 iterations):
   a. SIMON reviews draft against QA checklist (Brand, SEO, PLG)
   b. PASS → status = "approved", break
   c. FAIL → append critique to critiqueLog, send back to COCR, loop
5. OUTPUT — Final text draft (Markdown)
```

### 6e. OpenRouter Provider (`openrouter.ts`)

```typescript
// From .env:
// OPENROUTER_MODEL_TIER1 = stepfun/step-3.5-flash:free
// OPENROUTER_MODEL_TIER2 = stepfun/step-3.5-flash:free
// OPENROUTER_MODEL_TIER3 = stepfun/step-3.5-flash:free
//
// Endpoint: https://openrouter.ai/api/v1/chat/completions
// Auth: Bearer $OPENROUTER_API_KEY
// Supports tool_calls in responses for MCP adapter
```

### 6f. Blog Output (Text Only)

Final output is a **plain Markdown file** saved to disk:

```
output/
└── 2026-02-27-ai-video-commerce.md   ← The generated blog draft
```

No HTML, no images, no Webflow. Just the text content.

---

## 7. Agent Communication Protocol

All agents communicate using **Markdown** (matching the prompt files). Each agent:
1. Receives a Markdown-formatted brief from its manager
2. Returns a Markdown-formatted report using its defined output template
3. The manager parses the report and passes relevant sections to the next agent

```
SIMON → REMA: "Content Seed: AI video commerce, ICP: CMOs"
  REMA → TORA: Topic brief → TORA returns Topic Intelligence Report (MD)
  REMA → PUBLO: Topic → PUBLO returns Archive & Link Report (MD)
  REMA → KERA: Topic + angles → KERA returns Keyword Matrix (MD)
  REMA → CORA: Topic + keywords → CORA returns Competitor Report (MD)
  REMA → SIMON: Compiled Research Phase Results (MD)
SIMON → COCR: Research package + Brand DNA
  COCR → DRAFTR: Research + brief → DRAFTR returns Foundation Doc (MD)
  COCR → SIMON: Final Content Execution Report (MD)
SIMON: QA review → PASS/FAIL
```

---

## 8. Test Plan

### Automated Tests (Vitest)

| Test File | What It Tests |
|-----------|--------------|
| `session.test.ts` | Session creation, status transitions (`researching` → `creating` → `reviewing` → `approved`/`failed`), critique log appending, max iteration enforcement |
| `adapter.test.ts` | MCP tool schema → OpenAI tool schema mapping (nested objects, arrays, required fields) |
| `logger.test.ts` | Markdown log entries contain trace_id, agent role, timestamp; ANSI colors applied correctly |
| `openrouter.test.ts` | OpenRouter HTTP format, tier-based model selection, tool_calls response parsing |
| `simon.test.ts` | **Key test:** Full pipeline with mock LLM — assert REMA delegates in correct order, SIMON QA catches flawed draft, critiqueLog is populated, rewrite loop works |

**Run all:** `npx vitest run tests/mcp-pipeline/`

### Manual Verification

After unit tests pass, run the full pipeline:
```bash
npx tsx workforce/src/mcp-pipeline/simon.ts "AI video commerce"
```

Observe:
1. BrightData MCP connects → TORA/KERA get Google search results
2. Firecrawl MCP connects → CORA scrapes competitor pages
3. Console shows Markdown logs with trace IDs and color coding
4. SIMON QA loop runs 1-3 iterations
5. Final blog draft saved to `output/` as Markdown file

---

## 9. Tech Stack Summary

| Component | Technology | Cost |
|-----------|-----------|------|
| LLM | OpenRouter → StepFun step-3.5-flash:free | **$0** |
| Google Search | BrightData SERP API (existing key) | **Existing key** |
| Scraping | Firecrawl (existing key) | **Existing key** |
| Runtime | Node.js + TypeScript | — |
| Tests | Vitest | — |
| Protocol | Model Context Protocol (MCP) | — |
| Logs | Markdown plain text (token-efficient) | — |
| Output | Text-only Markdown blog | — |

---

## 10. What This Proves for Milestone 1

| Validation Goal | How This Proves It |
|----------------|-------------------|
| **MCP tool calling works** | TORA/KERA call BrightData via MCP for Google Search; CORA calls Firecrawl via MCP for scraping |
| **Multi-agent debate works** | 9 agents in a real hierarchy (SIMON → REMA → subs, SIMON → COCR → subs) communicate via Markdown |
| **QA loop works** | SIMON catches flaws, sends critique back to COCR, draft improves across iterations |
| **Observability works** | Every step has Markdown trace-ID logs — no black boxes |
| **OpenRouter works** | All agents run through OpenRouter with free StepFun models |

---

## 11. What This Does NOT Include (Future Work)

- ❌ BLOCO, VICO, FICO agents (content expansion, visuals)
- ❌ HUGO HTML formatting (text-only output for now)
- ❌ Image generation (no Gemini integration)
- ❌ Webflow/CMS publishing
- ❌ PostgreSQL persistence (sessions are in-memory)
- ❌ FLOWY CMS packaging agent
- ❌ Content refresh pipeline
