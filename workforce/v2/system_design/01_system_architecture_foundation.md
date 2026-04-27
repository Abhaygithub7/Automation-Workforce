# AI Blog Workforce System
## File 01 — System Architecture Foundation

---

# 1. Project Objective

Design a production-grade, multi-agent orchestration system that generates high-quality, SEO and GEO optimized blog posts (1000–1500 words, ICP-calibrated readability), with:

- Structured collaboration between expert agent teams
- Deterministic orchestration control
- Persistent knowledge storage
- SERP intelligence integration
- GEO (Generative Engine Optimization) for AI search visibility
- Image generation with strict design governance
- Validation enforcement
- JSON export for Webflow CMS
- Content lifecycle management (refresh, decay detection, retirement)
- Long-term learning capability (future phase)

The system must prioritize **orchestration stability in Phase 1** over early ML experimentation.

### Dual Optimization Target

The system optimizes for two complementary discovery surfaces:

1. **Traditional SERP** — Google organic rankings via keyword targeting, structural competitiveness, and technical SEO.
2. **AI Visibility (GEO)** — Generative search engines (Google AI Overviews, Perplexity, ChatGPT search) via entity-rich content, citation-ready formatting, and topical authority signaling.

---

# 2. Core Architectural Decision

## Selected Backend Approach

**Custom Orchestrated Multi-Agent Loop Engine**

Chosen over prebuilt agent frameworks.

### Why

- Allows true collaborative agent behavior (not waterfall handoffs)
- Full deterministic control over execution flow
- Strict validation enforcement
- Easier observability and debugging
- Clear separation between orchestration and future ML layer

Agents are not autonomous background processes.
They are structured reasoning roles invoked by a central controller.

Simon acts as strategic orchestrator with authority.

---

# 3. Technology Stack Decision

## Primary Backend

**Node.js + TypeScript**

### Rationale

The system is:
- API-heavy
- IO-heavy
- Orchestration-heavy
- CMS-integration-heavy
- Multi-agent coordination heavy

Node.js provides:
- Strong async control for multi-agent calls
- Efficient API handling
- Clean concurrency
- Seamless integration with Webflow and other JS ecosystems

TypeScript provides:
- Strong typing for shared workspace state
- Safer agent contract enforcement
- Reduced state mutation errors
- Easier long-term maintainability

## Vector Database

**pgvector (PostgreSQL extension)**

### Rationale

- No additional infrastructure — runs inside the existing PostgreSQL instance
- Native SQL integration for metadata filtering (client_id, document_type)
- Supports cosine similarity, inner product, and L2 distance
- HNSW and IVFFlat indexing for fast approximate nearest-neighbor search
- Sufficient for the knowledge base scale (hundreds to low thousands of documents per client)
- Simplifies deployment, backup, and operations versus a standalone vector database

pgvector is used exclusively for ROM knowledge retrieval (brand docs, ICP profiles, global patterns). SERP data and session state remain in standard relational tables.

### Important Architectural Principle

Deterministic orchestration must remain separate from probabilistic learning.

Future ML modeling (reward system, performance prediction) can be implemented as a **separate Python microservice**.

Phase 1 focus:
Perfect orchestration stability.

---

# 4. Execution Model Overview

Each blog generation run follows a deterministic, phase-based workflow controlled by a central engine.

## BlogGenerationEngine Responsibilities

- Load knowledge
- Initialize session state
- Run strategic round
- Run outline round
- Run draft round
- Run optimization round
- Run image generation phase
- Run validation phase
- Export JSON
- Persist full session logs

Hard limits enforced to prevent infinite loops:

- Max 2 strategic rounds
- Max 2 outline revisions
- Max 3 draft optimization loops
- 1 validation retry

If still failing → controlled termination.

### Execution Modes

The engine supports two modes:

1. **New Blog Generation** — Full 13-phase pipeline for net-new content.
2. **Content Refresh** — Abbreviated pipeline triggered by content decay signals. Loads the existing published blog, runs targeted optimization phases, and re-exports.

---

# 5. LLM Model Tier Strategy & Cost Model

Not every agent requires the most capable model. Agents are assigned to model tiers based on cognitive complexity.

## Model Tiers

### Tier 1 — Strategic (High-capability model)
Used for: Simon, Team Managers, Cross-Team Critique, Strategic Roundtable synthesis.
These roles require cross-domain reasoning, conflict resolution, and nuanced judgment.

### Tier 2 — Specialist (Mid-capability model)
Used for: Keyword Strategist, Structure Architect, ICP Specialist, Conversion Strategist, Persuasion Psychologist, Bias Architect, SERP Optimization Analyst, Visual Opportunity Analyzer, Visual Concept Designer, Differentiation Strategist.
These roles require domain expertise within a bounded scope.

### Tier 3 — Execution (Fast, cost-efficient model)
Used for: Clarity Engineer, Flow Editor, Technical SEO Engineer, Gemini Prompt Engineer, Accessibility & Metadata Engineer, Structural Extraction Agent, all Validation Auditors.
These roles apply well-defined rules and constraints with limited creative judgment.

## Agent Call Consolidation

To reduce cost, agents within the same team and phase may be invoked as composite prompts when their outputs are independent. For example:

- Keyword Strategist + Technical SEO Engineer can run as a single Tier 2 call during Phase 2.
- All four Validation Auditors can run as a single Tier 3 call during Phase 11.
- Visual Opportunity Analyzer + Visual Concept Designer can run as a single Tier 2 call during Phase 7.

Consolidation is permitted only when agents share the same phase and their outputs do not depend on each other.

## Estimated Cost Profile

A typical blog run involves approximately:

- 4–6 Tier 1 calls (strategic rounds, manager syntheses, Simon resolutions)
- 8–12 Tier 2 calls (specialist proposals, outline, draft creation)
- 6–10 Tier 3 calls (validation, technical checks, metadata generation)

Exact cost depends on model pricing and token volumes. The orchestration engine must log token usage per call for ongoing cost tracking.

---

# 6. Shared Workspace State (RAM Model)

Each blog run maintains a structured in-memory state object.

## BlogSessionState

- sessionId
- clientId
- timestamp
- executionMode (new | refresh)
- blogObjective
- keywordCluster
- targetICP
- readabilityTarget (ICP-derived, set by Simon in Phase 4)
- icpStyleBrief (tone, sentence structure, vocabulary tolerance)
- differentiationAngle (locked in Phase 4)
- retrievedKnowledge
- serpInsights (including GEO signals)
- outline
- draftMarkdown
- imagePackages
- optimizationNotes
- qcReport
- agentScores
- finalDecision
- logs

This state is logged into database tables at each phase.

---

# 7. Database Architecture

## Core Tables

### blog_sessions
Stores master record of session.

### blog_session_phases
Stores full workspace state snapshot per phase.

### agent_logs
Logs per-agent invocation with:
- input summary
- output markdown
- token usage
- execution time

### client_urls
Approved internal URLs only.
No hallucinated linking allowed.

### external_authority_urls
Curated trusted external links.
SERP scraped URLs inserted here before being linkable.

### published_blogs_index
Used to detect cannibalization and internal linking opportunities.

### serp_sources
Stores raw scraped competitor markdown content.

### serp_structural_analysis
Stores extracted structural and topical signals from top 3 SERP results.

### blog_images
Stores:
- image_type
- prompt_used
- alt_text
- caption
- title
- visual_type
- placement_heading
- compliance_passed

---

# 8. Knowledge Architecture

## ROM (Long-Term Knowledge Base)

Stored in Markdown files and indexed into a vector database.

### Per Client

- brand.md
- icps.md
- positioning.md
- published blog summaries
- seo history

### Global

- high CTR title patterns
- structural best practices
- persuasion playbook
- SEO systemic patterns

Only relevant snippets retrieved per session.
No full memory dumps.

---

# 9. Workforce Hierarchy

Simon (Strategic Orchestrator)

Reports directly:
- SEO Team Manager
- Editorial Team Manager
- Marketing Team Manager
- Image Team Manager
- Validation Team Manager
- Data Intelligence Agent

Each team contains specialized sub-agents with reduced cognitive scope.

Collaboration structure:

1. Sub-agents propose
2. Team manager synthesizes
3. Cross-team critique (1–3 risks + 1–3 alignment opportunities per agent)
4. Simon resolves conflicts
5. Phase advances

No waterfall handoffs.
Structured debate model.

---

# 10. SERP & GEO Intelligence Layer

For each keyword cluster:

1. Retrieve top 3 ranking URLs
2. Scrape via Firecrawl or markdown.new
3. Store in serp_sources
4. Extract structural signals (heading patterns, entity coverage, content depth)
5. Extract GEO signals (entity density, citation-ready structures, factual claim patterns)
6. Store in serp_structural_analysis
7. Feed insights (not raw content) to SEO Team

Strict rule:
Drafting agents never see raw competitor content.

Purpose:
Learn structural patterns Google values and AI search engines cite, without copying.

---

# 11. URL Governance Model

Agents cannot invent URLs.

They must choose only from:

- client_urls
- external_authority_urls

If missing:
Agent flags requirement.
Simon decides next action.

This eliminates hallucinated links.

---

# 12. Image System Overview

Two images per blog:

1. Banner image
2. One in-article explanatory image

Image Team enforces strict design governance:

- No humans
- No faces
- No generic icons
- No emojis
- No timeline visuals
- Max 2 visual elements
- Ample whitespace required
- Professional modern style
- Text overlay rare and minimal
- US number formatting

Images generated using Gemini 2.5 Flash Image.

Images must include:
- Prompt
- Negative constraints
- Alt text
- Caption
- Title
- Accessibility explanation

Validation hard fails on violations.

---

# 13. Validation Architecture

Validation Team ensures:

- Word count 1000–1500
- ICP-calibrated readability (dynamic per target audience)
- SEO and GEO compliance
- Structure compliance
- Simon instruction compliance
- Image compliance
- Accessibility compliance

Pass → JSON export
Fail → routed back to relevant team

---

# 14. Output Format

Content generated in Markdown.
Converted to JSON only at final stage.

JSON includes:

- title
- slug
- meta_title
- meta_description
- banner_image block
- content_markdown
- inline_image block
- faq
- schema
- internal_links
- external_links

Markdown remains canonical.

---

# 15. Phase 1 Priority

Primary objective:

**Perfect orchestration stability.**

Machine learning reward modeling deferred to later phase.

Deterministic control, logging, and collaboration governance are foundational.

---

End of File 01

