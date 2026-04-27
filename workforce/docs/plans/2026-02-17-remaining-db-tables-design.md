# Remaining Database Tables Design

**Date**: 2026-02-17
**Layer**: 10 — Remaining Database Tables
**Status**: Approved

## Overview

Complete the database schema with 7 remaining tables across 3 migrations. Each migration includes SQL + repository interface extensions with in-memory implementations and tests.

## Decisions

- **Scope**: All 7 remaining tables (excluding Phase 2 blog_performance_metrics)
- **Depth**: Migration SQL + repository types + in-memory methods
- **Grouping**: 3 logical migrations

## Section 1 — Migration 004: Core (published_blogs_index, blog_images)

`published_blogs_index`: Cannibalization detection, internal linking. Columns: id, client_id, url, primary_keyword, intent, summary, performance_score, internal_links_used, status (active/refreshing/retired/redirected).

`blog_images`: Image metadata with compliance tracking. Columns: id, session_id, image_type (banner/in_article), visual_type, placement_heading, prompt_used, negative_prompt, alt_text, caption, title, image_url, width, height, compliance_passed. UNIQUE(session_id, image_type).

## Section 2 — Migration 005: Keyword Pipeline (keyword_queue, gsc_keyword_insights)

`keyword_queue`: Client-managed keyword list. Columns: id, client_id, keyword_cluster, priority (high/medium/low), target_icp, notes, status (pending/in_progress/completed/skipped), assigned_session_id. UNIQUE(client_id, keyword_cluster).

`gsc_keyword_insights`: GSC data sync. Columns: id, client_id, keyword, page_url, impressions, clicks, ctr, avg_position, date_range_start, date_range_end, synced_at.

## Section 3 — Migration 006: Lifecycle + Knowledge (blog_performance_snapshots, content_refresh_queue, knowledge_embeddings)

`blog_performance_snapshots`: Decay detection data. Columns: id, client_id, blog_url, primary_keyword, impressions, clicks, ctr, avg_position, snapshot_date.

`content_refresh_queue`: Refresh workflow. Columns: id, client_id, blog_url, published_blog_id, trigger_type, trigger_severity (hard/soft), trigger_details, recommended_action (refresh/retire/consolidate), status, assigned_session_id, flagged_at, resolved_at.

`knowledge_embeddings`: pgvector storage. Columns: id, client_id (nullable for global), document_type, source_file, section_heading, chunk_text, embedding VECTOR(1536). HNSW index on embedding.

## Section 4 — Sprint Breakdown

**Sprint 39**: Migration 004 + repository (10-12 tests)
**Sprint 40**: Migration 005 + repository (8-10 tests)
**Sprint 41**: Migration 006 + repository (8-10 tests)
