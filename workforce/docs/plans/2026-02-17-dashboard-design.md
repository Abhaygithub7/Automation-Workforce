# Dashboard Design

**Date**: 2026-02-17
**Status**: Approved

## Overview

Locally hosted web app to visualize the AI Blog Workforce system running end-to-end. Serves as both a developer debugging tool and a clean demo for stakeholders. Plain HTML + Express + Server-Sent Events — no frontend framework.

## Decisions

- **Purpose**: Dev tool + demo-ready
- **LLM mode**: Toggle between fake provider (instant, free) and real Anthropic API
- **Location**: `dashboard/` folder inside the workforce project
- **Scope (V1)**: Pipeline overview — phase list with status, growing session context panel
- **Approach**: Plain HTML + SSE (minimal deps, 2 core files)

## Section 1 — Architecture

```
dashboard/
  server.ts    — Express server, SSE endpoint, runs generateBlog()
  public/
    index.html — Single page with pipeline visualization
```

**Server endpoints:**
- `GET /` — serves static HTML
- `POST /api/run` — starts blog generation, returns `runId`. Query param `?mode=fake` (default) or `?mode=real`
- `GET /api/events/:runId` — SSE stream pushing phase updates in real-time

Uses `onPhaseComplete` callback to emit events. One dependency: `express`.

## Section 2 — SSE Event Protocol

```
event: phase-start
data: {"phase": 0, "name": "Session Initialization", "total": 13}

event: phase-complete
data: {"phase": 0, "name": "Session Initialization", "context": {...}}

event: run-complete
data: {"status": "completed", "session": {...}}

event: run-failed
data: {"status": "failed", "reason": "..."}
```

Frontend uses native `EventSource` API.

## Section 3 — Frontend Layout

Three panels: controls (top), phase pipeline + session context (middle, side by side), status bar (bottom).

- Phase indicators: ○ pending, ◉ in-progress, ✓ complete, ✗ failed
- Context panel: JSON tree that grows as phases populate context slots
- Styling: Dark background, monospace font, terminal aesthetic
- Vanilla DOM manipulation, CSS grid layout

## Section 4 — Sprint Breakdown

**Sprint 35 — Dashboard Server + Frontend**
- `dashboard/server.ts` — Express + SSE + fake/real toggle
- `dashboard/public/index.html` — Single HTML file with embedded CSS and JS
- Add `express` + `@types/express` to devDependencies
- Add `"dashboard": "npx tsx dashboard/server.ts"` script to package.json
- Run with: `npm run dashboard` → `http://localhost:3000`
- No tests — dev tool that visually validates the system
