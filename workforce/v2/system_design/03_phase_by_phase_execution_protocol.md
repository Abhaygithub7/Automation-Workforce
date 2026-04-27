# AI Blog Workforce System
## File 03 — Phase-by-Phase Execution Protocol

---

# 1. Execution Philosophy

The system follows a deterministic, phase-based workflow.

Each blog run:

- Operates within a controlled session
- Logs state after every major phase
- Uses structured collaboration
- Enforces hard loop limits
- Prevents uncontrolled agent drift
- Terminates safely on repeated failure

No phase is skipped.
No agent bypasses Simon.

---

# 2. High-Level Phase Overview

## New Blog Generation Pipeline

Phase 0 — Session Initialization
Phase 1 — Knowledge Retrieval
Phase 2 — Keyword Selection & Intent Definition
Phase 3 — SERP & GEO Intelligence Collection
Phase 4 — Strategic Roundtable (includes differentiation angle and ICP readability targets)
Phase 5 — Outline Construction
Phase 6 — SEO & GEO Blueprint Finalization
Phase 7 — Image Opportunity & Concept Approval
Phase 8 — Draft Creation
Phase 9 — Image Prompt Finalization & Generation
Phase 10 — Optimization Round
Phase 11 — Validation Phase
Phase 12 — JSON Export & Session Closure

## Content Refresh Pipeline

Phase R0 — Refresh Session Initialization (load existing blog + decay signals)
Phase R1 — Knowledge Retrieval (updated brand/ICP context)
Phase R2 — SERP & GEO Intelligence Collection (current competitive landscape)
Phase R3 — Refresh Strategic Roundtable (what changed, what to update)
Phase R4 — Targeted Draft Revision
Phase R5 — Optimization Round
Phase R6 — Validation Phase
Phase R7 — JSON Export & Session Closure

Each phase logs a snapshot to `blog_session_phases`.

---

# 3. Phase 0 — Session Initialization

## Objective
Create a clean execution environment.

## Actions

- Generate sessionId
- Bind clientId
- Create initial BlogSessionState
- Set status = running
- Initialize empty phase logs

## Output

Initial workspace state persisted.

---

# 4. Phase 1 — Knowledge Retrieval

## Objective
Load only relevant ROM knowledge into session.

## Retrieval Sources

- brand.md
- icps.md
- positioning.md
- published_blogs_index
- internal URL inventory
- global best practices

## Mechanism

- Vector similarity search
- Context snippet extraction
- No full document injection

## Output

retrievedKnowledge stored in BlogSessionState.

---

# 5. Phase 2 — Keyword Selection & Intent Definition

## Keyword Input Pipeline

Keywords originate from two sources:

### Source 1 — Client-Managed Keyword Queue
The client maintains a master keyword list stored in the `keyword_queue` table. Each entry includes:
- keyword or keyword cluster
- priority (high, medium, low)
- target ICP
- optional notes or strategic context

The client manages this queue directly. The system selects from it based on priority and what has not yet been covered.

### Source 2 — Google Search Console Insights
GSC data is periodically synced into the `gsc_keyword_insights` table. This provides:
- Keywords the client's site already ranks for (positions 5–30 = optimization opportunities)
- Impression-rich keywords with low CTR (title/content gap opportunities)
- Declining keywords (content decay signals)

The Keyword Strategist uses both sources to recommend the primary keyword.

## Agents Involved

- Keyword Strategist
- SEO Team Manager
- Data Intelligence Agent (provides GSC context)
- Simon

## Process

1. Keyword Strategist selects candidate keyword from keyword_queue (priority-weighted).
2. Cross-references against GSC data for opportunity validation.
3. Cross-references against published_blogs_index for cannibalization risk.
4. Maps search intent.
5. SEO Manager synthesizes recommendation.
6. Simon approves or revises.

## Hard Rule

No SERP scraping before keyword approval.

## Output

Approved keywordCluster + intent stored. Keyword marked as `in_progress` in keyword_queue.

---

# 6. Phase 3 — SERP & GEO Intelligence Collection

## Objective
Understand structural patterns of top 3 ranking pages and identify GEO optimization opportunities.

## Steps

1. Retrieve top 3 ranking URLs.
2. Scrape via Firecrawl or markdown.new.
3. Store raw content in serp_sources.
4. Run Structural Extraction Agent to extract:
   - Traditional SERP signals (heading patterns, word count, FAQ presence, schema)
   - GEO signals (entity density, definition patterns, citation-ready structures, factual claim formatting)
5. Store structured insights in serp_structural_analysis.

## Guardrails

- Drafting agents never see raw competitor markdown.
- Only structural signals shared.

## Output

serpInsights (including GEO signals) injected into session state.

---

# 7. Phase 4 — Strategic Roundtable

## Participants

- SEO Team
- Editorial Team
- Marketing Team (including Differentiation Strategist)
- Image Team

## Structure

### Step 1 — Proposal Phase
Each sub-agent proposes strategic requirements.

Differentiation Strategist must propose:
- The unique angle this blog will take
- What the client can say that competitors cannot
- How brand expertise or positioning creates original value

ICP Specialist must propose:
- Readability target for this blog's ICP (grade level range)
- Tone register (formal, conversational, technical, authoritative)
- Sentence structure preferences (short/direct vs. detailed/explanatory)
- Vocabulary tolerance (plain language vs. domain-specific terminology)

### Step 2 — Team Synthesis
Team Managers consolidate into structured position.

### Step 3 — Cross-Team Critique
Each team provides:
- 1–3 risks
- 1–3 alignment opportunities

### Step 4 — Simon Resolution
Simon:
- Resolves conflicts
- Sets non-negotiables
- Defines success metrics
- Locks differentiation angle
- Locks ICP-derived readability and tone targets for this session

## Output

Approved strategic direction including:
- Differentiation angle
- ICP readability target (stored in session state as `readability_target`)
- Tone and style brief (stored in session state as `icp_style_brief`)

Max strategic loops: 2

---

# 8. Phase 5 — Outline Construction

## Agents

- Structure Architect
- Editorial Team Manager
- SEO Team Manager

## Process

1. Structure Architect drafts outline.
2. SEO verifies intent alignment.
3. Marketing checks positioning.
4. Image Team scans for visual opportunities.
5. Simon approves.

## Constraints

- Word target 1000–1500
- Logical H1–H3 hierarchy
- Intent alignment mandatory

Max outline revisions: 2

---

# 9. Phase 6 — SEO & GEO Blueprint Finalization

## Agents

- Technical SEO Engineer
- SERP Optimization Analyst
- SEO Team Manager

## Outputs Defined

- Meta title structure
- Meta description strategy
- Schema requirements
- FAQ inclusion decision
- Internal link targets
- External authority link candidates
- Accessibility requirements
- GEO requirements:
  - Entity density targets per section
  - Citation-ready structure requirements (clear definitions, attributable claims)
  - Key entities that must appear for AI search visibility
  - Quotable statement targets (concise, factual, standalone sentences AI engines can extract)

SEO and GEO blueprint locked before drafting.

---

# 10. Phase 7 — Image Opportunity & Concept Approval

## Agents

- Visual Opportunity Analyzer
- Visual Concept Designer
- SEO & Editorial review
- Marketing review
- Simon approval

## Outputs

- Banner direction (pain, contrast, concept)
- In-article placement
- 1–2 visual elements per image
- Spacing strategy defined

Images not yet generated.

Concept locked.

---

# 11. Phase 8 — Draft Creation

## Agents

- Editorial Team
- Marketing Team
- SEO oversight

## Process

1. Draft written in Markdown.
2. Clarity Engineer enforces readability.
3. Flow Editor improves transitions.
4. ICP Specialist ensures audience alignment.
5. Conversion Strategist embeds CTAs.
6. Bias Architect refines persuasion.

## Constraints

- 1000–1500 words
- Readability calibrated to ICP target set by Simon in Phase 4
- Tone and sentence structure per ICP style brief
- Differentiation angle must be evident in content
- No hallucinated URLs
- Use only approved URLs
- GEO: Include clear entity definitions, citation-ready statements, and structured factual claims per blueprint

Max draft optimization loops: 3

---

# 12. Phase 9 — Image Prompt Finalization & Generation

## Agents

- Gemini Prompt Engineer
- Accessibility & Metadata Engineer
- Image Team Manager

## Steps

1. Generate compliant Gemini prompts.
2. Enforce spacing and constraints.
3. Call Gemini 2.5 Flash Image API.
4. Store images in blog_images table.
5. Insert references into Markdown.

Validation ready.

---

# 13. Phase 10 — Optimization Round

## Participants

All team managers.

## Objective

Fine tune:

- SEO alignment
- Flow clarity
- Positioning strength
- Image placement logic

Simon reviews final refinement.

---

# 14. Phase 11 — Validation Phase

## Agents

- Structural Auditor
- SEO Compliance Auditor
- Instruction Compliance Auditor
- Visual Compliance Auditor

## Checks

- Word count
- Readability
- SEO compliance
- Schema presence
- ICP alignment
- Image compliance
- Accessibility compliance

Pass → proceed  
Fail → routed to relevant team

Max validation retries: 1

---

# 15. Phase 12 — JSON Export & Session Closure

## Steps

1. Convert Markdown to structured JSON.
2. Include image blocks.
3. Include FAQ and schema.
4. Persist final_json to blog_sessions.
5. Mark status = completed.

---

# 16. Content Refresh & Decay Framework

## Purpose

Published content degrades over time. The system must detect decay and trigger refresh workflows to maintain organic traffic value.

## Content Decay Triggers

The Data Intelligence Agent monitors for the following signals using GSC data synced to `gsc_keyword_insights` and `blog_performance_snapshots`:

### Hard Triggers (automatic refresh recommendation)

- **Position drop**: Average position declined by 5+ positions over 30 days for primary keyword
- **CTR collapse**: CTR dropped below 50% of its 90-day average
- **Impression loss**: Impressions declined by 40%+ over 30 days

### Soft Triggers (flagged for review)

- **Stagnation**: Blog has not improved position in 60+ days despite stable impressions
- **Competitor displacement**: New SERP entrants detected for the keyword cluster (via periodic SERP re-checks)
- **Content age**: Blog older than 12 months without any refresh

## Decay Detection Cadence

- GSC data synced weekly
- Data Intelligence Agent runs decay analysis after each sync
- Flagged blogs stored in `content_refresh_queue` with trigger reason and severity

## Refresh vs. Retire Decision

Simon evaluates flagged content:

- **Refresh**: Content is still strategically relevant. Run Content Refresh Pipeline (Phase R0–R7).
- **Retire**: Keyword intent has shifted or topic is no longer relevant. Blog is marked for depublication or redirect. Status set to `retired` in published_blogs_index.
- **Consolidate**: Two or more blogs cannibalize each other. One is refreshed and expanded, the other redirected.

## Content Refresh Pipeline Behavior

The Content Refresh Pipeline (R0–R7) operates as a shorter variant of the full pipeline:

- Loads the existing published markdown and its original session data
- Runs fresh SERP & GEO intelligence to understand current competitive landscape
- Strategic Roundtable focuses on what changed and what needs updating
- Draft revision targets specific sections rather than full rewrite
- Validation enforces the same standards as new content
- JSON export replaces the existing entry

## Logging

All refresh decisions, trigger reasons, and outcomes are logged in `content_refresh_queue` and `blog_session_phases`.

---

# 17. Failure Handling

If limits exceeded:

- Log failure
- Mark session = failed
- Store full trace
- Notify operator

No silent failures.

---

# 18. Deterministic Loop Limits

- Strategic rounds: max 2
- Outline revisions: max 2
- Draft optimization: max 3
- Validation retries: max 1

Prevents runaway token cost and instability.

---

End of File 03

