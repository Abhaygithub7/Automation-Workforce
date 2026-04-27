# Content Refresh Pipeline Design

**Date**: 2026-02-17
**Layer**: 7 — Content Refresh Pipeline (Decay Detection + Queue)

## Context

The 8-phase refresh execution pipeline (R0-R7) already works through existing orchestration (`CONTENT_REFRESH_PHASES` + `runPipeline`). This layer builds the detection and queueing system that decides WHEN a blog needs refreshing.

## Decisions

- **Scope**: Decay detection + refresh queue management. Execution engine already exists.
- **GSC data**: Typed inputs (PerformanceSnapshot). No GSC API client yet.
- **Approach**: Layered services — separate modules for types, decay detector, refresh queue.

## Types (`src/refresh/types.ts`)

**PerformanceSnapshot** — point-in-time performance reading:
- `blogSessionId`, `primaryKeyword`, `averagePosition`, `ctr` (0-1), `impressions`, `clicks`, `recordedAt`

**DecaySignal** — detected decay trigger:
- `type`: `'hard' | 'soft'`
- `trigger`: position-drop, ctr-collapse, impression-loss, stagnation, content-age
- `description`, `severity`: high/medium/low

**RefreshCandidate** — blog flagged for refresh:
- `blogSessionId`, `primaryKeyword`, `signals`, `detectedAt`

**RefreshQueueEntry** — queued refresh job:
- `id`, `candidate`, `status` (pending/in-progress/completed/retired), `priority`, `createdAt`

## Decay Detector (`src/refresh/decay-detector.ts`)

Pure function `detectDecay(current, previous, publishDate)` returning `DecaySignal[]`.

**Hard triggers** (severity high):
- Position drop: average position increased by 5+ over 30 days
- CTR collapse: current CTR < 50% of previous CTR
- Impression loss: impressions declined 40%+ over 30 days

**Soft triggers** (severity medium/low):
- Stagnation: position unchanged (±1) for 60+ days, stable impressions
- Content age: blog older than 12 months

All thresholds as constants. No LLM calls.

## Refresh Queue (`src/refresh/refresh-queue.ts`)

**RefreshQueue interface**:
- `enqueue(candidate)` — adds candidate, computes priority from severity
- `dequeue()` — returns highest priority pending entry, marks in-progress
- `complete(id)` / `retire(id)` — status transitions
- `listPending()` — sorted by priority descending
- `getEntry(id)`

**Priority**: hard signal = 10 pts, medium = 5, low = 2. Sum across all signals.

`createInMemoryRefreshQueue()` for testing.

## Sprint Plan

### Sprint 31 — Refresh Types + Decay Detector (~10 tests)
### Sprint 32 — Refresh Queue (~8 tests)
