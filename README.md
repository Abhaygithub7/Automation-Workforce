# 🧠 MergeFlow — AI Blog Workforce Engine

> **10-agent multi-LLM debate engine** that writes SEO-optimized blog posts using structured argumentation, brand intelligence from Supabase ROM, and a real-time dashboard.

![Dashboard](file:///Users/abhaysinghchauhan/.gemini/antigravity/brain/9897f8c0-b3a8-4dfa-9138-ca52faacb6b5/dashboard_layout_verification_1772777605598.png)

---

## ⚡ Quick Start

```bash
# 1. Clone and install
cd workforce && npm install

# 2. Set up environment
cp .env.example .env
# Fill in: OPENROUTER_API_KEY, FIRECRAWL_API_KEY

# 3. Start the dashboard
npx tsx src/mcp-pipeline/server.ts
# → http://localhost:3000

# 4. Or run via CLI
npx tsx src/mcp-pipeline/run.ts "AI video commerce trends" \
  --domain vyrill.com \
  --supabase-mcp "https://mcp.supabase.com/mcp?project_ref=YOUR_PROJECT"
```

---

## 🏗 Architecture

```mermaid
flowchart TD
    P0["Phase 0: Session Init"] --> P1["Phase 1: Knowledge Retrieval"]
    P1 --> P2["Phase 2: Structured Debate"]
    P2 --> P3["Phase 3: Content Creation"]
    P3 --> P4["Phase 4: QA Gate"]
    P4 -->|PASS| P5["Phase 5: Publishing"]
    P4 -->|FAIL, iter < 3| P3
    P5 --> DONE["✅ Approved"]
```

### The 10 Agents

| Agent | Role | LLM Tier |
|-------|------|----------|
| **SIMON** | Strategic Orchestrator + QA Gate | Tier 2 |
| **TORA** | Topic/Topical Research | Tier 2 |
| **KERA** | Keyword Intelligence | Tier 2 |
| **CORA** | Competitive Analysis | Tier 2 |
| **PUBLO** | Cannibalization Check | Tier 2 |
| **REMA** | Research Manager (Synthesis) | Tier 2 |
| **COCR** | Content Coordinator | Tier 2 |
| **DRAFTR** | Draft Writer (600-800w) | Tier 2 |
| **BLOCO** | Content Expander (1500-2000w) | Tier 2 |
| **HUGO** | HTML/SEO Structuring | Tier 3 |

### Phase 2: Structured Debate Engine

```
PROPOSE (parallel)    → TORA, KERA, CORA each research independently
SYNTHESIZE            → REMA merges 3 proposals into coherent strategy
CRITIQUE (parallel)   → TORA, KERA, CORA critique the synthesis
RESOLVE               → SIMON locks the final strategy
```

---

## 🔌 Multi-Tenant Supabase ROM

Each brand connects their own Supabase database via MCP HTTP:

```
Brand provides MCP URL → Pipeline queries blogs table via execute_sql
→ Blog data enriches Brand DNA → Personalized content generation
```

**3 ways to provide MCP URL:**

| Method | How |
|--------|-----|
| Dashboard | Paste URL in "Supabase MCP URL" input |
| CLI | `--supabase-mcp "https://mcp.supabase.com/mcp?project_ref=..."` |
| ENV | `SUPABASE_MCP_URL=...` in `.env` |

---

## 📁 Project Structure

```
workforce/
├── src/mcp-pipeline/
│   ├── simon.ts              # Main orchestrator (6 phases)
│   ├── debate.ts             # 4-step debate engine
│   ├── brand-discovery.ts    # Phase 1: Brand DNA extraction
│   ├── brand-context.ts      # Selective brand injection per agent
│   ├── supabase-client.ts    # MCP HTTP ROM client (JSON-RPC)
│   ├── ahrefs.ts             # Keyword metrics API
│   ├── agents.ts             # Agent registry (10 agents)
│   ├── openrouter.ts         # LLM provider (3 tiers)
│   ├── mcp-clients.ts        # Firecrawl search + scrape
│   ├── hugo.ts               # Markdown → HTML + SEO meta
│   ├── session.ts            # Immutable session state
│   ├── config.ts             # Environment config loader
│   ├── logger.ts             # Structured markdown logger
│   ├── persistence.ts        # PostgreSQL session store
│   ├── server.ts             # Express + SSE server
│   ├── run.ts                # CLI entry point
│   └── dashboard.html        # Real-time dashboard UI
├── tests/mcp-pipeline/       # 143 tests across 18 files
└── prompts/                   # 14 agent prompt definitions
```

---

## 🧪 Testing

```bash
# Run full test suite
npx vitest run tests/mcp-pipeline/

# 143 tests · 18 files · ~2s
```

| Phase | Test Files | Tests |
|-------|-----------|-------|
| Session + Config | session, config | 15 |
| Knowledge Retrieval | brand-discovery, supabase-client, brand-context, ahrefs | 34 |
| Debate Engine | debate, simon | 6 |
| QA Gate | qa-parser | 11 |
| Publishing | hugo | 13 |
| Infrastructure | agents, logger, openrouter, mcp-clients, mcp-server, persistence, adapter, dashboard | 64 |

---

## 🔑 Environment Variables

```env
# Required
OPENROUTER_API_KEY=sk-or-...          # LLM provider
FIRECRAWL_API_KEY=fc-...              # Search + scrape

# Optional
SUPABASE_MCP_URL=https://mcp.supabase.com/mcp?project_ref=...  # ROM
AHREFS_API_KEY=...                    # Keyword metrics
DATABASE_URL=postgresql://...          # Session persistence
```

---

## 📊 Token Optimization

6 optimizations achieving ~31% reduction:

1. **Scrape cap** 8K → 3K chars (homepage-only + `/about` fallback)
2. **Search context** compressed to top-5 title+URL
3. **Blog inventory** via `site:` search (not full scrape)
4. **Tier 3** for Brand DNA extraction
5. **Selective injection** — each agent gets only relevant brand fields
6. **Synthesis cap** — 600 chars in critique prompts

---

## 🛠 Tech Stack

| Component | Technology |
|-----------|-----------|
| Runtime | Node.js + TypeScript (tsx) |
| LLM | OpenRouter (StepFun, Qwen, DeepSeek) |
| Search | Firecrawl API |
| ROM | Supabase MCP (JSON-RPC over HTTP) |
| Keywords | Ahrefs API v3 |
| Server | Express + SSE |
| Testing | Vitest (TDD) |
| Dashboard | Vanilla HTML/CSS/JS |

---

## 📋 License

Private — MergeFlow / Mergeflo
