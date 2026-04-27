# Minimum Evolvable Product (MEP) - Milestone 1

## Overview
The goal of Milestone 1 is to launch a **Minimum Evolvable Product (MEP)** of the AI Blog Workforce System. This milestone focuses exclusively on getting the **New Blog Pipeline** running end-to-end with real API integrations for a single client, proving the core value of the localized, multi-agent AI debate engine. 

By keeping the scope tight, we can validate the fundamental architecture—ensuring the 14-phase pipeline successfully takes a keyword and produces a high-quality, Webflow-ready, SEO-optimized blog post natively.

## 🎯 Milestone 1 Focus: The New Blog Pipeline
The MEP will execute the complete 14-phase new blog generation process (Phase 0 -> Phase 13). We will integrate real external APIs to replace the current "fake" testing clients, allowing the system to properly research, write, and export a blog.

### Key Objectives for MEP:
1. **End-to-End Orchestration**: Seamless execution of all 14 phases without manual intervention.
2. **Real AI Brainpower**: Connect the Anthropic API to power the 26 agents and internal debate engine.
3. **Live Search Context**: Connect the Firecrawl/SerpAPI to scrape real-time keyword intelligence.
4. **Knowledge Retrieval**: Connect OpenAI embeddings and a real PostgreSQL (pgvector) database to give the agents persistent long-term memory (Brand & ICP context).
5. **Output Generation**: Produce a finished, validated JSON payload that can be published to a Webflow CMS.

---

## 📋 Requirements to Achieve Milestone 1

To transition the existing architecture into a runnable MEP, the following implementations are required:

1. **Database Connection Adapter**
   - Replace the `in-memory` repository with a real PostgreSQL connection adapter using the `pg` library.
   - Verify that the existing 6 SQL migrations apply successfully and `pgvector` is functional for similarity searches.

2. **Real API Integrations (Replacing "Fakes")**
   - **OpenAI Client**: Connect to `text-embedding-3-small` to embed client knowledge (ROM) into the PostgreSQL DB.
   - **Firecrawl Client**: Connect the real Firecrawl API for SERP scraping and structural analysis in Phase 3.
   - **Gemini Client**: Connect the Gemini 2.5 Flash API to generate the two required images (Banner + In-Article) in Phase 9.
   - **Anthropic Client**: Ensure the `AnthropicProvider` is fully configured with production API keys for executing the agent debates (Tier 1, 2, 3 routing).

3. **CLI / Execution Entry Point**
   - Provide a simple script (e.g., `npm run generate-blog <clientId> <keyword>`) to kick off the pipeline from the terminal and observe the process via the existing UI dashboard (`dashboard/server.ts`).

---

## 🛠 Tech Stack (Milestone 1)

- **Language**: Node.js + TypeScript
- **Orchestration / LLMs**: 
  - Anthropic Claude (Opus/Sonnet/Haiku) for Agent Debates
  - Google Gemini 2.5 Flash for Image Generation
  - OpenAI (`text-embedding-3-small`) for Knowledge Vectorization
- **Search Intelligence**: Firecrawl / SerpAPI
- **Database**: PostgreSQL with `pgvector` extension
- **Output / CMS**: Webflow CMS API (JSON Export)

---

## 🚀 Future Vision (Beyond Milestone 1)

Once the MEP proves the New Blog Pipeline is robust, future milestones will expand the system's autonomy and capabilities:

1. **Content Refresh Pipeline (Milestone 2)**: 
   - Integrate Google Search Console (GSC) API.
   - Activate the 8-phase refresh pipeline to automatically detect degrading content (position drops, CTR collapse) and rewrite/optimize it without human prompting.

2. **Multi-Client Concurrency**: 
   - Scale the pipeline to handle multiple clients and concurrent generation sessions safely.

3. **Advanced Publishing**: 
   - Automate direct Webflow Asset API uploads (for images) and full lifecycle management of the CMS items.

4. **Self-Improving Agents**: 
   - Introduce feedback loops where validation failures or low SERP rankings automatically adjust agent prompts and debate weights for future runs.
