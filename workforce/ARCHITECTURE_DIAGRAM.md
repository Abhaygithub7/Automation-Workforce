# AI Blog Workforce System — Architecture Diagram & Explanation

> A complete visual and written guide to understanding the entire system:
> **What** it is, **Why** it exists, **How** it works, **Where** things live, and **When** each part runs.

---

## 1. WHAT — The Big Picture

This is a **multi-agent AI orchestration engine** that writes SEO-optimized blog posts.
Think of it as a virtual **content team** — with strategists, writers, editors, SEO experts, image creators, and quality checkers — all coordinated by a single boss called **Simon**.

Instead of one AI prompt doing everything, **26 specialized AI agents** across **7 teams** each handle a narrow task, debate with each other, and produce a polished blog that ranks on Google, shows up in AI search engines (like Perplexity, ChatGPT), and converts readers into customers.

```mermaid
graph TB
    subgraph "🏢 AI Blog Workforce System"
        direction TB
        A["📥 Input<br/>Client ID + Keywords"]
        B["🧠 Simon<br/>Strategic Orchestrator"]
        C["📝 Generated Blog<br/>SEO/GEO Optimized"]

        A --> B --> C
    end

    subgraph "🔧 What It Produces"
        C --> D["📄 Blog Markdown"]
        C --> E["🖼️ 2 Images<br/>Banner + In-Article"]
        C --> F["📊 JSON for Webflow CMS"]
        C --> G["📈 SEO Metadata<br/>Title, Description, Schema"]
    end

    style B fill:#6366f1,stroke:#4338ca,color:#fff
    style C fill:#10b981,stroke:#059669,color:#fff
```

---

## 2. WHY — The Problem It Solves

| Problem | How This System Solves It |
|---------|--------------------------|
| Generic AI content doesn't rank | 26 agents collaborate, each expert in their domain (SEO, readability, persuasion) |
| AI hallucinates URLs | **URL Governance** — zero-tolerance policy. Every link must exist in an approved database |
| Content gets stale over time | **Content Refresh Pipeline** — detects decay in rankings, CTR, and impressions, then auto-refreshes |
| One prompt = unpredictable quality | **Structured Debate** — agents propose, managers synthesize, Simon resolves. Deterministic, repeatable |
| AI search (GEO) is different from Google | Dedicated **GEO optimization** — entity density, quotable statements, citation patterns for AI search engines |
| Images are an afterthought | Dedicated **Image Team** — concept design, prompt engineering, compliance validation, all with strict rules |

---

## 3. HOW — The Execution Flow

### 3a. The 13-Phase New Blog Pipeline

Every new blog goes through 14 phases (numbered 0–13). Some phases are simple procedural steps, others are **structured debates** where agents argue and Simon resolves.

```mermaid
flowchart TD
    P0["⚙️ Phase 0<br/>Session Init<br/><i>procedural</i>"]
    P1["📚 Phase 1<br/>Knowledge Retrieval<br/><i>procedural</i>"]
    P2["🔑 Phase 2<br/>Keyword Selection<br/><i>debate</i>"]
    P3["🔍 Phase 3<br/>SERP & GEO Intel<br/><i>procedural</i>"]
    P4["🤝 Phase 4<br/>Strategic Roundtable<br/><i>debate — biggest phase</i>"]
    P5["📋 Phase 5<br/>Outline Construction<br/><i>debate</i>"]
    P6["🔧 Phase 6<br/>SEO/GEO Blueprint<br/><i>debate</i>"]
    P7["🖼️ Phase 7<br/>Image Concepts<br/><i>debate</i>"]
    P8["✍️ Phase 8<br/>Draft Creation<br/><i>debate — 5 agents write</i>"]
    P9["🎨 Phase 9<br/>Image Generation<br/><i>procedural</i>"]
    P10["🔄 Phase 10<br/>Optimization Round<br/><i>debate</i>"]
    P11["✅ Phase 11<br/>Validation Gate<br/><i>procedural — 4 auditors</i>"]
    P12["📤 Phase 12<br/>JSON Export<br/><i>procedural</i>"]
    P13["🚀 Phase 13<br/>Webflow Publish<br/><i>procedural</i>"]

    P0 --> P1 --> P2 --> P3 --> P4 --> P5 --> P6 --> P7 --> P8 --> P9 --> P10 --> P11 --> P12 --> P13

    style P0 fill:#f59e0b,stroke:#d97706,color:#000
    style P4 fill:#ef4444,stroke:#dc2626,color:#fff
    style P8 fill:#ef4444,stroke:#dc2626,color:#fff
    style P11 fill:#10b981,stroke:#059669,color:#fff
    style P12 fill:#10b981,stroke:#059669,color:#fff
    style P13 fill:#10b981,stroke:#059669,color:#fff
```

**What happens in each phase:**

| Phase | Name | What Happens | Why |
|-------|------|--------------|-----|
| 0 | Session Init | Creates a new `BlogSession` with unique ID, sets status to `in_progress` | Every blog run needs a trackable session |
| 1 | Knowledge Retrieval | Pulls the client's brand docs, ICP profiles, and positioning from the knowledge base (ROM) using vector similarity search | Agents need client context to write relevant content |
| 2 | Keyword Selection | `keyword-strategist` + `data-intelligence-agent` debate, `seo-manager` synthesizes | Pick the right keyword cluster to target |
| 3 | SERP & GEO Intel | Scrapes top Google results, analyzes structure (word count, headings, FAQ, schema), extracts GEO signals | Understand what's currently ranking and what AI engines cited |
| 4 | Strategic Roundtable | 6 agents from 4 teams debate the blog's unique angle, differentiation strategy, and approach. Simon locks the decision | This is the creative heart — prevents generic "me too" content |
| 5 | Outline Construction | `structure-architect` proposes outline, 3 managers critique it | Build the skeleton before writing |
| 6 | SEO/GEO Blueprint | Technical SEO details — meta tags, schema markup, links, GEO entity targets | Lock the technical SEO plan |
| 7 | Image Concepts | Visual team proposes image concepts, managers from all teams weigh in | Images need to match the content strategy |
| 8 | Draft Creation | 5 agents collaboratively write — clarity, flow, ICP alignment, conversion, persuasion | The actual content writing phase |
| 9 | Image Generation | Builds prompts with mandatory rules, validates compliance, generates via Gemini API | Exactly 2 images: 1 banner + 1 in-article |
| 10 | Optimization | SERP analyst + editors refine the draft for better ranking signals and readability | Polish before final check |
| 11 | Validation | 4 auditors check: structural rules, SEO/GEO compliance, instruction adherence, visual compliance | Quality gate — blogs that fail get retry |
| 12 | JSON Export | Converts final blog to Webflow CMS JSON format | Ready for publishing |
| 13 | Webflow Publish | Pushes the blog to Webflow CMS (Draft or Live) | The final delivery step |

### 3b. The Structured Debate Engine

This is the core collaboration pattern. Every **debate phase** follows the exact same 4-step loop:

```mermaid
flowchart LR
    subgraph "Structured Debate Round"
        direction LR
        S1["1️⃣ PROPOSE<br/>Sub-agents submit<br/>their recommendations"]
        S2["2️⃣ SYNTHESIZE<br/>Team managers merge<br/>proposals into one plan"]
        S3["3️⃣ CRITIQUE<br/>Cross-team review:<br/>1-3 risks + 1-3 opportunities"]
        S4["4️⃣ RESOLVE<br/>Simon makes the<br/>final decision"]
    end

    S1 --> S2 --> S3 --> S4

    style S1 fill:#818cf8,stroke:#6366f1,color:#fff
    style S2 fill:#f472b6,stroke:#ec4899,color:#fff
    style S3 fill:#fb923c,stroke:#f97316,color:#fff
    style S4 fill:#6366f1,stroke:#4338ca,color:#fff
```

**Why this matters:** No agent can unilaterally decide anything. Every decision is challenged, synthesized, and then locked by Simon. This prevents the kind of inconsistent, hallucinated output you'd get from a single AI prompt.

### 3c. The 8-Phase Content Refresh Pipeline

For existing blogs that are losing ranking:

```mermaid
flowchart LR
    R0["R0 Init"] --> R1["R1 Knowledge"] --> R2["R2 SERP Intel"] --> R3["R3 Strategy<br/><i>debate</i>"]
    R3 --> R4["R4 Revise Draft<br/><i>debate</i>"] --> R5["R5 Optimize<br/><i>debate</i>"] --> R6["R6 Validate"] --> R7["R7 Export"]

    style R3 fill:#ef4444,stroke:#dc2626,color:#fff
    style R4 fill:#ef4444,stroke:#dc2626,color:#fff
```

**When does a refresh trigger?** The `decay-detector` watches for:
- **Position Drop**: Ranking drops >5 positions
- **CTR Collapse**: Click-through rate drops by >30%
- **Impression Loss**: Impressions drop by >40%
- **Stagnation**: No growth for 60+ days
- **Content Age**: Blog is >365 days old without update

---

## 4. WHERE — The Code Architecture

### 4a. Directory Map

```mermaid
graph TD
    subgraph "📁 workforce/ — Root"
        direction TB
        PKG["package.json<br/><i>ai-blog-workforce v0.1.0</i>"]
        IDX["src/index.ts<br/><i>generateBlog() entry point</i>"]

        subgraph "📂 src/ — 12 Modules"
            direction TB

            subgraph "🧠 Core Engine"
                ORCH["orchestration/<br/>7 files — pipeline runner,<br/>phase executor, debate engine,<br/>context extraction"]
                SESS["session/<br/>4 files — blog session state,<br/>phase definitions, session context (RAM)"]
                AGT["agents/<br/>6 files — 26 agent registry,<br/>LLM provider, invoker, retry logic"]
            end

            subgraph "🔌 Intelligence Modules"
                SERP["serp/<br/>8 files — SERP scraping,<br/>structural analysis, LLM synthesis,<br/>caching"]
                KNOW["knowledge/<br/>3 files — document chunker,<br/>vector store, retrieval orchestrator"]
                IMG["image/<br/>5 files — prompt builder,<br/>compliance rules, Gemini client"]
            end

            subgraph "📤 Output & Validation"
                VAL["validation/<br/>2 files — 4 auditors,<br/>validation runner"]
                EXP["export/<br/>5 files — Webflow JSON,<br/>Webflow API clients,<br/>Publish orchestrator"]
                URL["url/<br/>3 files — URL store,<br/>zero-hallucination validator"]
            end

            subgraph "🔄 Lifecycle"
                REF["refresh/<br/>3 files — decay detector,<br/>refresh queue"]
                PRO["prompts/<br/>9 files — templates for<br/>all 26 agents + 7 teams"]
                DB["database/<br/>2 files — repository interface,<br/>in-memory implementation"]
            end
        end

        subgraph "🗄️ Other"
            MIG["migrations/<br/>6 SQL files"]
            TST["tests/<br/>52 test files, 477 tests"]
            DASH["dashboard/<br/>server.ts + public/"]
            V2["v2/system_design/<br/>10 specification docs"]
        end
    end

    style ORCH fill:#6366f1,stroke:#4338ca,color:#fff
    style SESS fill:#8b5cf6,stroke:#7c3aed,color:#fff
    style AGT fill:#a78bfa,stroke:#8b5cf6,color:#fff
    style SERP fill:#06b6d4,stroke:#0891b2,color:#fff
    style KNOW fill:#14b8a6,stroke:#0d9488,color:#fff
    style IMG fill:#f59e0b,stroke:#d97706,color:#000
    style VAL fill:#10b981,stroke:#059669,color:#fff
    style REF fill:#f97316,stroke:#ea580c,color:#fff
```

### 4b. The 26 Agents Across 7 Teams

```mermaid
graph TD
    subgraph "🧠 Orchestration (Tier 1)"
        SIMON["Simon<br/>Strategic Orchestrator<br/><i>The Boss — resolves all conflicts</i>"]
    end

    subgraph "🔍 SEO Team (4 agents)"
        SM["SEO Manager<br/><i>Tier 1 — synthesizes SEO strategy</i>"]
        KS["Keyword Strategist<br/><i>Tier 2 — picks keyword clusters</i>"]
        TSE["Technical SEO Engineer<br/><i>Tier 3 — meta tags, schema, links</i>"]
        SOA["SERP Optimization Analyst<br/><i>Tier 2 — analyzes competitor SERPs</i>"]
    end

    subgraph "✍️ Editorial Team (4 agents)"
        EM["Editorial Manager<br/><i>Tier 1 — owns content quality</i>"]
        SA["Structure Architect<br/><i>Tier 2 — builds outlines</i>"]
        CE["Clarity Engineer<br/><i>Tier 3 — readability & simplicity</i>"]
        FE["Flow Editor<br/><i>Tier 3 — transitions & coherence</i>"]
    end

    subgraph "📣 Marketing Team (6 agents)"
        MM["Marketing Manager<br/><i>Tier 1 — conversion strategy</i>"]
        ICP["ICP Specialist<br/><i>Tier 2 — audience targeting</i>"]
        CS["Conversion Strategist<br/><i>Tier 2 — CTAs & funnels</i>"]
        PP["Persuasion Psychologist<br/><i>Tier 2 — cognitive biases</i>"]
        BA["Bias Architect<br/><i>Tier 2 — framing & anchoring</i>"]
        DS["Differentiation Strategist<br/><i>Tier 2 — unique angles</i>"]
    end

    subgraph "🖼️ Image Team (5 agents)"
        IM["Image Manager<br/><i>Tier 1 — visual strategy</i>"]
        VOA["Visual Opportunity Analyzer<br/><i>Tier 2 — where images help</i>"]
        VCD["Visual Concept Designer<br/><i>Tier 2 — image concepts</i>"]
        GPE["Gemini Prompt Engineer<br/><i>Tier 3 — writes Gemini prompts</i>"]
        AME["Accessibility Engineer<br/><i>Tier 3 — alt text, captions</i>"]
    end

    subgraph "✅ Validation Team (5 agents)"
        VM["Validation Manager<br/><i>Tier 1 — QC gate</i>"]
        SAU["Structural Auditor<br/><i>Tier 3 — format checks</i>"]
        SGCA["SEO/GEO Compliance<br/><i>Tier 3 — ranking signals</i>"]
        ICA["Instruction Compliance<br/><i>Tier 3 — followed the plan?</i>"]
        VCA["Visual Compliance<br/><i>Tier 3 — image rules</i>"]
    end

    subgraph "📊 Data Intelligence (1 agent)"
        DIA["Data Intelligence Agent<br/><i>Tier 2 — GSC data, performance</i>"]
    end

    SIMON --> SM & EM & MM & IM & VM & DIA

    style SIMON fill:#6366f1,stroke:#4338ca,color:#fff
    style SM fill:#3b82f6,stroke:#2563eb,color:#fff
    style EM fill:#ec4899,stroke:#db2777,color:#fff
    style MM fill:#f59e0b,stroke:#d97706,color:#000
    style IM fill:#8b5cf6,stroke:#7c3aed,color:#fff
    style VM fill:#10b981,stroke:#059669,color:#fff
    style DIA fill:#06b6d4,stroke:#0891b2,color:#fff
```

### 4c. The Memory Architecture (ROM/RAM)

```mermaid
graph LR
    subgraph "ROM — Long-Term Memory"
        direction TB
        ROM1["📖 brand.md<br/><i>Company identity, voice, values</i>"]
        ROM2["👥 icps.md<br/><i>Ideal Customer Profiles</i>"]
        ROM3["🎯 positioning.md<br/><i>Market positioning</i>"]
        ROM4["🗄️ pgvector DB<br/><i>1536-dim embeddings</i><br/><i>HNSW index for fast retrieval</i>"]
        ROM1 & ROM2 & ROM3 -->|"chunked &<br/>embedded"| ROM4
    end

    subgraph "RAM — Per-Blog Working Memory"
        direction TB
        RAM1["SessionContext<br/><i>Filled progressively as<br/>phases complete</i>"]
        SLOTS["Slots:<br/>• retrievedKnowledge<br/>• keywordCluster<br/>• serpInsights<br/>• readabilityTarget<br/>• icpStyleBrief<br/>• differentiationAngle<br/>• outline<br/>• seoBlueprint<br/>• draft<br/>• validationResult"]
        RAM1 --- SLOTS
    end

    ROM4 -->|"Phase 1:<br/>semantic search"| RAM1
    RAM1 -->|"snapshot each phase"| DB2["blog_session_phases<br/><i>PostgreSQL audit trail</i>"]

    style ROM4 fill:#6366f1,stroke:#4338ca,color:#fff
    style RAM1 fill:#f59e0b,stroke:#d97706,color:#000
```

**How it works:**
- **ROM** = Persistent knowledge. Client documents are split into chunks, converted to 1536-dimensional vectors, and stored in PostgreSQL with pgvector. When a blog starts, Phase 1 runs a similarity search to pull the most relevant brand/ICP context.
- **RAM** = Temporary working memory for one blog run. The `SessionContext` starts empty and fills up as each phase completes (keywords, SERP data, outline, draft, etc.). It's snapshotted to the database after each phase for auditability.

### 4d. Data Flow — End-to-End

```mermaid
flowchart TD
    subgraph "Inputs"
        IN1["Client ID"]
        IN2["LLM Provider<br/><i>Anthropic Claude</i>"]
    end

    subgraph "Core Engine"
        GEN["generateBlog()"]
        SESS2["createBlogSession()"]
        PIPE["runPipeline()"]
        PHASE["runPhase() × 14"]
        DEBATE["runDebateRound()"]
        EXTRACT["extractContext()"]
    end

    subgraph "External Services"
        LLM["Claude API<br/><i>3 tiers of models</i>"]
        FAPI["Firecrawl API<br/><i>SERP scraping</i>"]
        GAPI["Gemini API<br/><i>Image generation</i>"]
        PG["PostgreSQL<br/><i>+ pgvector</i>"]
    end

    subgraph "Outputs"
        OUT1["BlogSession<br/><i>status: completed/failed</i>"]
        OUT2["PhaseOutput[]<br/><i>14 phase results</i>"]
        OUT3["Webflow Publish<br/><i>CMS Item ID</i>"]
    end

    IN1 & IN2 --> GEN
    GEN --> SESS2 --> PIPE
    PIPE --> PHASE
    PHASE -->|"debate phases"| DEBATE
    PHASE -->|"after each"| EXTRACT
    DEBATE <--> LLM
    PHASE <-->|"Phase 3"| FAPI
    PHASE <-->|"Phase 9"| GAPI
    PHASE <-->|"Phase 1"| PG
    PIPE --> OUT1 & OUT2
    OUT2 -->|"Phase 13"| OUT3

    style GEN fill:#6366f1,stroke:#4338ca,color:#fff
    style LLM fill:#ef4444,stroke:#dc2626,color:#fff
    style PG fill:#3b82f6,stroke:#2563eb,color:#fff
```

### 4e. LLM Tier System

The system uses 3 tiers of LLM models to balance cost vs. capability:

```mermaid
graph TD
    subgraph "Tier 1 — Strategic (Most Powerful)"
        T1["Simon, Team Managers<br/><i>Complex reasoning, conflict resolution</i><br/><i>e.g., Claude Opus</i>"]
    end

    subgraph "Tier 2 — Specialist (Balanced)"
        T2["Domain experts<br/><i>Keyword strategy, SERP analysis, ICP targeting</i><br/><i>e.g., Claude Sonnet</i>"]
    end

    subgraph "Tier 3 — Execution (Fast & Cheap)"
        T3["Rule-based tasks<br/><i>Technical SEO, clarity checks, prompt engineering</i><br/><i>e.g., Claude Haiku</i>"]
    end

    T1 --> T2 --> T3

    style T1 fill:#ef4444,stroke:#dc2626,color:#fff
    style T2 fill:#f59e0b,stroke:#d97706,color:#000
    style T3 fill:#10b981,stroke:#059669,color:#fff
```

---

## 5. WHEN — The Execution Timeline

```mermaid
gantt
    title Blog Generation Timeline (Conceptual)
    dateFormat X
    axisFormat %s

    section Initialization
    Phase 0 - Session Init        :p0, 0, 1
    Phase 1 - Knowledge Retrieval :p1, 1, 2

    section Planning
    Phase 2 - Keyword Selection   :p2, 2, 4
    Phase 3 - SERP Intelligence   :p3, 4, 6
    Phase 4 - Strategic Roundtable:crit, p4, 6, 10

    section Building
    Phase 5 - Outline             :p5, 10, 12
    Phase 6 - SEO Blueprint       :p6, 12, 14
    Phase 7 - Image Concepts      :p7, 14, 16
    Phase 8 - Draft Writing       :crit, p8, 16, 22

    section Finishing
    Phase 9 - Image Generation    :p9, 22, 24
    Phase 10 - Optimization       :p10, 24, 28
    Phase 11 - Validation         :p11, 28, 30
    Phase 12 - JSON Export        :p12, 30, 31
    Phase 13 - Webflow Publish    :p13, 31, 32
```

**Hard limits to prevent runaway loops:**
| Loop | Max Iterations |
|------|---------------|
| Strategic rounds (Phase 4) | 2 |
| Outline revisions (Phase 5) | 2 |
| Draft optimization (Phase 10) | 3 |
| Validation retries (Phase 11) | 1 |

---

## 6. WHAT'S DONE vs. WHAT'S LEFT

### ✅ Completed (45 Sprints, 477 Tests, 63 Source Files)

```mermaid
pie title Build Progress by Layer
    "Session & Phases" : 4
    "Agent Registry & LLM" : 4
    "Orchestration Engine" : 4
    "Prompt Templates" : 2
    "Database (Core & Tables)" : 2
    "Knowledge (ROM)" : 3
    "SERP Intelligence" : 5
    "Image Generation" : 3
    "Content Refresh" : 2
    "URL Governance" : 2
    "Webflow CMS & Publish" : 2
    "Validation Engine" : 1
    "E2E Integration" : 1
    "Anthropic Provider" : 1
    "Dashboard" : 1
```

| Layer | Status | What Was Built |
|-------|--------|----------------|
| Session State Machine | ✅ Done | `createBlogSession()`, status transitions, phase advancement |
| Phase Definitions | ✅ Done | 14 new-blog phases + 8 refresh phases |
| Agent Registry | ✅ Done | 26 agents, 7 teams, 3 tiers, lookup functions |
| LLM Provider | ✅ Done | Abstract interface + fake (testing) + Anthropic (real) + retry with exponential backoff |
| Orchestration Engine | ✅ Done | Pipeline runner, phase executor, debate engine, context extraction |
| Prompt Templates | ✅ Done | Rich prompt templates for all 26 agents with step-specific builders |
| Validation Engine | ✅ Done | 4 auditors (structural, SEO/GEO, instruction, visual compliance) |
| Webflow CMS & Publish | ✅ Done | Types, real + fake client, field mapping, publish orchestrator |
| Knowledge Base (ROM) | ✅ Done | Document chunker, vector store with cosine similarity, retrieval orchestrator |
| SERP Intelligence | ✅ Done | SerpAPI search, Firecrawl scraping, structural analysis, LLM synthesis, DB caching |
| Image Generation | ✅ Done | Types, prompt builder, compliance validator, Gemini client (fake), orchestrator |
| Content Refresh | ✅ Done | Decay detection (5 signal types), priority queue, GSC insight storage |
| URL Governance | ✅ Done | URL store, regex extraction, zero-hallucination validator, DB migration |
| Database Schema | ✅ Done | 6 migrations, 15 tables (Core, SERP, URL, Content, Keyword, Lifecycle) |
| Public API | ✅ Done | `generateBlog()` entry point with E2E test |

### 🔲 Remaining Work

| Layer | What's Missing | Design Reference |
|-------|---------------|-----------------|
| **Real Gemini Client** | Actual Gemini 2.5 Flash API integration (fake exists for testing) | `v2/system_design/06_image_governance_and_gemini_integration_specification.md` |
| **Real Firecrawl Client** | Actual Firecrawl API integration for SERP scraping | `v2/system_design/05_serp_intelligence_specification.md` |
| **Real OpenAI Client** | Actual OpenAI embeddings API integration | `v2/system_design/03_knowledge_retrieval_architecture.md` |
| **GSC API Client** | Google Search Console data sync for performance monitoring | Part of content refresh pipeline |
| **PostgreSQL Adapter** | Real `pg` client to replace in-memory repository | `v2/system_design/08_database_schema_specification.md` |

---

## 7. Technology Stack

```mermaid
graph LR
    subgraph "Runtime"
        NODE["Node.js + TypeScript"]
    end

    subgraph "AI / LLM"
        CLAUDE["Anthropic Claude<br/><i>3-tier model routing</i>"]
        GEMINI["Google Gemini 2.5 Flash<br/><i>Image generation</i>"]
        EMBED["OpenAI text-embedding-3-small<br/><i>1536-dim vectors</i>"]
    end

    subgraph "Data"
        PG2["PostgreSQL<br/><i>+ pgvector extension</i>"]
    end

    subgraph "External APIs"
        SERP2["SerpAPI / Firecrawl<br/><i>SERP scraping</i>"]
        WF["Webflow<br/><i>CMS publishing</i>"]
        GSC2["Google Search Console<br/><i>Performance data</i>"]
    end

    subgraph "Testing"
        VIT["Vitest<br/><i>391 tests</i>"]
    end

    NODE --> CLAUDE & GEMINI & EMBED & PG2 & SERP2 & WF & GSC2
    NODE --> VIT

    style NODE fill:#3178c6,stroke:#235a97,color:#fff
    style CLAUDE fill:#cc785c,stroke:#a85d3e,color:#fff
    style PG2 fill:#336791,stroke:#1d4e79,color:#fff
```

---

## 8. Key Design Rules

These are **hard constraints** baked into the system — not suggestions:

1. **🔗 Zero URL Hallucination**: Every URL in a blog must exist in `client_urls` or `external_authority_urls`. If a URL fails validation, the blog fails.
2. **🔒 Client Isolation**: All pgvector queries filter by `client_id`. Client A's knowledge can never leak into Client B's blog.
3. **🚫 SERP Data Isolation**: Drafting agents never see raw competitor content — only structural insights (word counts, heading patterns, FAQ presence).
4. **🖼️ Image Rules**: Exactly 2 images per blog. No humans, faces, icons, emojis. Max 2 visual elements per image.
5. **📏 Dynamic Readability**: Readability targets come from the ICP profile (not a fixed grade level). Each audience gets the right complexity.
6. **🎯 Content Differentiation**: Simon must lock a unique angle in Phase 4. "Me too" content is architecturally prevented.
7. **🔄 Hard Loop Limits**: No infinite loops. Strategic debates max at 2 rounds, validation retries max at 1.

---

> **Summary:** This is a ~95% complete system. The core engine (orchestration, agents, debates, knowledge, SERP, images, validation, export, publish) is fully built and tested. All database tables are migrated and the repository layer is complete. The dashboard is operational. What remains is swapping the "fake" API clients for real ones (Gemini, Firecrawl, OpenAI, GSC) and adding the PostgreSQL connection adapter.
