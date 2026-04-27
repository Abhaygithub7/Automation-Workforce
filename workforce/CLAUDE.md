# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is the **AI Blog Workforce System** — a multi-agent orchestration engine that generates SEO and GEO (Generative Engine Optimization) optimized blog posts for clients. Each client has Ideal Customer Profiles (ICPs), and the system acts as a personalized content workforce to produce blogs that rank on traditional SERP and in AI search engines (Google AI Overviews, Perplexity, ChatGPT search).

**Status**: Core orchestration engine built (147 tests passing). See `TASKS.md` for completed sprints and remaining work.

## Technology Stack (Specified in Design)

- **Backend**: Node.js + TypeScript
- **Database**: PostgreSQL + pgvector extension (vector embeddings for knowledge retrieval)
- **Image Generation**: Gemini 2.5 Flash Image API
- **SERP Scraping**: Firecrawl API or markdown.new
- **CMS Output**: Webflow (JSON export)
- **Embedding Model**: OpenAI text-embedding-3-small (1536 dimensions)

## Architecture

### Core Pattern: Custom Orchestrated Multi-Agent Loop Engine

Not a prebuilt agent framework. Agents are structured reasoning roles invoked by a central controller ("Simon"). The execution model is deterministic and phase-based.

### Agent Hierarchy

- **Simon** (Strategic Orchestrator) — central authority, resolves conflicts, locks decisions
- **6 Teams**: SEO, Editorial, Marketing, Image, Validation, Data Intelligence
- **~23 agents total** across teams, each with narrow domain scope
- **3 LLM Tiers**: Tier 1 (Strategic — managers/Simon), Tier 2 (Specialist — domain experts), Tier 3 (Execution — rule-based agents)

### Collaboration Model (Structured Debate)

Every phase follows: Sub-agents propose → Team managers synthesize → Cross-team critique (1-3 risks + 1-3 opportunities) → Simon resolves → Phase advances. No waterfall handoffs, no direct agent-to-agent communication.

### Execution Pipelines

- **New Blog**: 13 phases (Phase 0-12) — init, knowledge retrieval, keyword selection, SERP/GEO intelligence, strategic roundtable, outline, SEO/GEO blueprint, image concept, draft, image generation, optimization, validation, JSON export
- **Content Refresh**: 8 phases (R0-R7) — abbreviated pipeline for decaying content

### Hard Loop Limits

- Strategic rounds: max 2
- Outline revisions: max 2
- Draft optimization: max 3
- Validation retries: max 1

### Memory Architecture (ROM/RAM)

- **ROM**: Long-term knowledge base — Markdown docs (`brand.md`, `icps.md`, `positioning.md`) embedded in pgvector, retrieved via semantic similarity
- **RAM**: Ephemeral `BlogSessionState` per blog run, snapshotted to `blog_session_phases` at each phase

### Key Design Constraints

- **URL Governance**: Zero hallucinated links. All URLs must exist in `client_urls` or `external_authority_urls` tables
- **SERP Data Isolation**: Drafting agents never see raw competitor content, only structural insights
- **Client Isolation**: pgvector queries must filter by `client_id` — no cross-client leakage
- **Dynamic Readability**: ICP profile defines readability targets, tone, vocabulary tolerance (not a fixed grade level)
- **Content Differentiation**: Each blog must have a unique angle locked by Simon in Phase 4
- **Image Rules**: Exactly 2 images per blog (1 banner + 1 in-article), strict constraints (no humans, faces, icons, emojis, max 2 visual elements)

## System Design Files

All in `v2/system_design/`:

| File | Content |
|------|---------|
| `01_system_architecture_foundation.md` | Project objective, tech stack, execution model, LLM tiers, session state, database overview |
| `02_workforce_hierarchy_and_agent_specifications.md` | All ~23 agent definitions with responsibilities, skills, model tier assignments |
| `03_phase_by_phase_execution_protocol.md` | 13-phase new blog pipeline + 8-phase refresh pipeline + content decay framework |
| `04_collaboration_and_structured_debate_mechanics.md` | Structured debate model, domain boundaries, conflict resolution |
| `05_serp_intelligence_system_specification.md` | SERP scraping, GEO signal extraction, data exposure rules |
| `06_image_governance_and_gemini_integration_specification.md` | Image generation rules, Gemini integration, visual compliance |
| `07_validation_system_full_qc_checklist.md` | 4-auditor validation gate with detailed checklists including GEO compliance |
| `08_database_schema_specification.md` | All PostgreSQL tables, indexes, constraints (15+ tables including pgvector) |
| `09_knowledge_base_and_memory_retrieval_architecture.md` | ROM/RAM architecture, vector retrieval, chunking strategy, client isolation |
| `10_json_output_contract_specification.md` | JSON output structure for Webflow CMS |

## Database Tables (Key)

- `clients`, `blog_sessions`, `blog_session_phases`, `agent_logs`
- `client_urls`, `external_authority_urls` (URL governance)
- `published_blogs_index` (cannibalization detection, lifecycle status)
- `serp_sources`, `serp_structural_analysis` (SERP/GEO intelligence)
- `blog_images` (image metadata with compliance tracking)
- `keyword_queue` (client-managed keywords), `gsc_keyword_insights` (GSC sync)
- `blog_performance_snapshots`, `content_refresh_queue` (content lifecycle)
- `knowledge_embeddings` (pgvector — HNSW index, 1536-dim vectors)

## Development Principles

- **TDD is mandatory** — see `v2/claude_skills/test-driven-development/SKILL.md`. Write failing test first, then minimal code to pass.
- **Deterministic orchestration first** — ML/reward modeling is Phase 2. Phase 1 focus is stable orchestration.
- **Agent call consolidation** — independent agents in the same phase can share a single LLM call to reduce cost.
- **Soft deletion** — no cascading deletes without audit logging.

## Task Tracking

Refer to **`TASKS.md`** for the full progress tracker. Keep it updated after each TDD sprint:
- Mark completed items with `[x]`
- Update test count and file counts at the top
- Add new files to the relevant sprint section
- When starting a new layer, move it from "Remaining Work" into "Completed Sprints" as tasks finish
