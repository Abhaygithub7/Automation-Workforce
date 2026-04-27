# Workforce Directory Documentation

## Overview

The `workforce` directory contains the **AI Blog Workforce System**, a powerful multi-agent AI orchestration engine designed to generate SEO-optimized blog posts. It functions as a virtual content team, coordinating 26 specialized AI agents across 7 distinct teams to research, write, edit, and optimize content that ranks well on search engines.

The orchestrator of this system is an AI "boss" named **Simon**, who oversees the entire pipeline from keyword selection to final publishing.

## Core Purpose

The system aims to solve common issues with single-prompt AI generation:
- Prevents generic content by having specialized agents debate strategy.
- Eliminates URL hallucination through a strict URL governance policy.
- Automates content refreshing for degrading posts.
- Dynamically optimizes content for both traditional Google SERP and modern AI search engines (GEO).

## Execution Flow

The system operates via a structured pipeline:
1. **New Blog Pipeline:** A 14-phase process (numbered Phase 0 to Phase 13) that handles session initialization, knowledge retrieval, structured debates around strategy and outline, draft creation by multiple agents, image generation, optimization, validation, and finally Webflow publishing.
2. **Refresh Pipeline:** An 8-phase process triggered when existing content decays in ranking, CTR, or impressions.

A key mechanism is the **Structured Debate Engine**, where agents *Propose* ideas, managers *Synthesize* them, cross-team agents *Critique* the risks, and Simon *Resolves* and locks the decision. This ensures deterministic, high-quality outcomes.

## Directory Structure and Components

The workforce system is organized into several key modules within the `src/` directory and supported by configuration and documentation files.

### Root Files
- **`package.json`**: Defines the project as `ai-blog-workforce`, showing dependencies like `express` and dev dependencies including `tsx`, `typescript`, and `vitest`.
- **`ARCHITECTURE_DIAGRAM.md`**: The primary blueprint of the system, detailing the execution flow, agent taxonomy, and memory architecture.
- **`src/index.ts`**: The main entry point containing `generateBlog()`.

### Core Engine (`src/`)
- **`orchestration/`**: Contains the pipeline runner, phase executor, and the debate engine. It handles context extraction.
- **`session/`**: Manages the blog session state, phase definitions, and session context (the "RAM" or working memory for an active run).
- **`agents/`**: The registry for the 26 agents, LLM provider configurations (Anthropic Claude), invoker logic, and retry mechanisms.

### Intelligence Modules (`src/`)
- **`serp/`**: Handles SERP scraping, structural analysis, LLM synthesis, and caching via integrations (e.g., Firecrawl, SerpAPI).
- **`knowledge/`**: Manages the "ROM" (Long-Term Memory). Includes document chunking, vector store operations (pgvector), and retrieval orchestration to pull client context.
- **`image/`**: Contains the image generation logic, prompt builders, compliance rules, and Gemini API client.

### Output & Validation (`src/`)
- **`validation/`**: Houses 4 distinct auditors (Structural, SEO/GEO Compliance, Instruction Compliance, Visual Compliance) acting as a quality gate.
- **`export/`**: Converts the final output into JSON suitable for Webflow and orchestrates the publish process.
- **`url/`**: Implements the zero-hallucination URL store and validator.

### Lifecycle & Database (`src/`)
- **`refresh/`**: Contains the decay detector logic and refresh queue.
- **`prompts/`**: Stores templates for all 26 agents and 7 teams.
- **`database/`**: Repository interfaces and implementations (currently handling in-memory/PostgreSQL setup).

### Other Folders
- **`migrations/`**: SQL files for the PostgreSQL database structure.
- **`tests/`**: A robust test suite with over 50 test files and nearly 500 tests managed by Vitest.
- **`dashboard/`**: Contains a standard output or monitoring UI server.
- **`v2/`**: Contains sub-directories like `system_design` representing design specifications.

## Technology Stack

- **Runtime:** Node.js + TypeScript
- **AI Models:** 
  - *Anthropic Claude* (3-tier routing: Opus/Strategic mode, Sonnet/Specialist, Haiku/Execution)
  - *Google Gemini 2.5 Flash* (Image generation)
  - *OpenAI (`text-embedding-3-small`)* (Knowledge base vector embeddings)
- **Database:** PostgreSQL with the `pgvector` extension for storing client intel.
- **External Services:** Webflow (CMS), Google Search Console (Performance Data).
