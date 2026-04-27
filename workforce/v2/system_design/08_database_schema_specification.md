# AI Blog Workforce System
## File 08 — Database Schema Specification

---

# 1. Database Philosophy

The database layer supports:

- Deterministic orchestration logging
- Strict URL governance
- SERP and GEO intelligence storage
- Image governance tracking
- Validation traceability
- Multi-client isolation
- Keyword pipeline management
- Content lifecycle tracking (decay detection, refresh queue)
- Future performance learning integration

Primary database: PostgreSQL

Vector storage: pgvector extension within the same PostgreSQL instance. Used for semantic retrieval of Markdown knowledge base content. No separate vector database required.

All tables are designed for:

- Auditability
- Traceability
- Referential integrity
- Controlled link usage

---

# 2. Core Entity Relationship Overview

Primary entities:

- clients
- blog_sessions
- blog_session_phases
- agent_logs
- client_urls
- external_authority_urls
- published_blogs_index
- serp_sources
- serp_structural_analysis
- blog_images
- keyword_queue
- gsc_keyword_insights
- blog_performance_snapshots
- content_refresh_queue
- knowledge_embeddings (pgvector)

Relationships are primarily anchored to:

- client_id
- session_id

---

# 3. Clients Table

## clients

Purpose:
Stores client-level isolation and configuration.

Fields:

- id (uuid, primary key)
- name (text, not null)
- domain (text, not null)
- created_at (timestamp)
- updated_at (timestamp)

Indexes:

- unique index on domain

---

# 4. Blog Sessions

## blog_sessions

Purpose:
Master record of a single blog generation run.

Fields:

- id (uuid, primary key)
- client_id (uuid, foreign key → clients.id)
- status (enum: running, completed, failed)
- keyword_cluster (text)
- target_icp (text)
- blog_objective_markdown (text)
- readability_target (text)
- icp_style_brief (text)
- differentiation_angle (text)
- execution_mode (enum: new, refresh)
- final_markdown (text)
- final_json (jsonb)
- retry_count (integer, default 0)
- created_at (timestamp)
- updated_at (timestamp)

Indexes:

- index on client_id
- index on status
- index on created_at

---

# 5. Blog Session Phases

## blog_session_phases

Purpose:
Stores full workspace snapshot at each phase.

Fields:

- id (uuid, primary key)
- session_id (uuid, foreign key → blog_sessions.id)
- phase_name (text)
- phase_order (integer)
- workspace_state_markdown (text)
- created_at (timestamp)

Indexes:

- index on session_id
- index on phase_order

---

# 6. Agent Logs

## agent_logs

Purpose:
Detailed observability per agent invocation.

Fields:

- id (uuid, primary key)
- session_id (uuid, foreign key → blog_sessions.id)
- agent_name (text)
- team_name (text)
- phase_name (text)
- input_summary (text)
- output_markdown (text)
- token_usage_prompt (integer)
- token_usage_completion (integer)
- execution_time_ms (integer)
- status (enum: success, failure)
- created_at (timestamp)

Indexes:

- index on session_id
- index on agent_name
- index on phase_name

---

# 7. Client URL Governance

## client_urls

Purpose:
Approved internal URLs for linking.

Fields:

- id (uuid, primary key)
- client_id (uuid, foreign key → clients.id)
- url (text, not null)
- title (text)
- content_type (enum: blog, landing_page, case_study, resource)
- summary (text)
- keywords (text[])
- last_verified_at (timestamp)
- created_at (timestamp)

Constraints:

- unique(client_id, url)

Indexes:

- index on client_id
- GIN index on keywords

---

# 8. External Authority URLs

## external_authority_urls

Purpose:
Curated external links, including approved SERP sources.

Fields:

- id (uuid, primary key)
- domain (text)
- url (text, unique)
- title (text)
- summary (text)
- category (text)
- trust_score (integer)
- source_type (enum: manual, serp)
- created_at (timestamp)

Indexes:

- unique index on url
- index on domain
- index on trust_score

---

# 9. Published Blogs Index

## published_blogs_index

Purpose:
Prevent cannibalization and enable internal linking.

Fields:

- id (uuid, primary key)
- client_id (uuid, foreign key → clients.id)
- url (text)
- primary_keyword (text)
- intent (text)
- summary (text)
- performance_score (numeric)
- internal_links_used (text[])
- created_at (timestamp)

Indexes:

- index on client_id
- index on primary_keyword

---

# 10. SERP Intelligence Tables

## serp_sources

Purpose:
Stores raw scraped competitor content.

Fields:

- id (uuid, primary key)
- session_id (uuid, foreign key → blog_sessions.id)
- keyword_cluster (text)
- url (text)
- title (text)
- meta_description (text)
- domain (text)
- markdown_content (text)
- word_count (integer)
- scraped_at (timestamp)

Indexes:

- index on keyword_cluster
- index on domain

---

## serp_structural_analysis

Purpose:
Stores extracted structural insights.

Fields:

- id (uuid, primary key)
- session_id (uuid, foreign key → blog_sessions.id)
- keyword_cluster (text)
- average_word_count (integer)
- heading_patterns (jsonb)
- faq_presence (boolean)
- schema_types_detected (text[])
- readability_estimate (numeric)
- topical_entities (text[])
- recurring_themes (text[])
- structural_pattern_summary (text)
- content_gaps_detected (text)
- geo_entity_density_avg (numeric)
- geo_citation_patterns (text)
- geo_definition_patterns (text)
- created_at (timestamp)

Indexes:

- index on keyword_cluster
- GIN index on topical_entities

---

# 11. Blog Images

## blog_images

Purpose:
Stores metadata for generated images.

Fields:

- id (uuid, primary key)
- session_id (uuid, foreign key → blog_sessions.id)
- image_type (enum: banner, in_article)
- visual_type (enum: pain, contrast, process, framework, comparison, concept)
- placement_heading (text)
- prompt_used (text)
- negative_prompt (text)
- text_overlay_used (boolean)
- element_count (integer)
- spacing_verified (boolean)
- alt_text (text)
- caption (text)
- title (text)
- image_url (text)
- width (integer)
- height (integer)
- compliance_passed (boolean)
- created_at (timestamp)

Constraints:

- unique(session_id, image_type)

Indexes:

- index on session_id
- index on visual_type

---

# 12. Keyword Pipeline Tables

## keyword_queue

Purpose:
Client-managed master keyword list. The system selects keywords from this queue for blog generation.

Fields:

- id (uuid, primary key)
- client_id (uuid, foreign key → clients.id)
- keyword_cluster (text, not null)
- priority (enum: high, medium, low)
- target_icp (text)
- notes (text)
- status (enum: pending, in_progress, completed, skipped)
- assigned_session_id (uuid, nullable, foreign key → blog_sessions.id)
- created_at (timestamp)
- updated_at (timestamp)

Constraints:

- unique(client_id, keyword_cluster)

Indexes:

- index on client_id
- index on status
- index on priority

---

## gsc_keyword_insights

Purpose:
Stores Google Search Console data synced periodically. Used for keyword opportunity identification and content decay detection.

Fields:

- id (uuid, primary key)
- client_id (uuid, foreign key → clients.id)
- keyword (text)
- page_url (text)
- impressions (integer)
- clicks (integer)
- ctr (numeric)
- avg_position (numeric)
- date_range_start (date)
- date_range_end (date)
- synced_at (timestamp)

Indexes:

- index on client_id
- index on keyword
- index on page_url
- index on avg_position

---

# 13. Content Lifecycle Tables

## blog_performance_snapshots

Purpose:
Periodic snapshots of published blog performance for decay detection. Synced from GSC.

Fields:

- id (uuid, primary key)
- client_id (uuid, foreign key → clients.id)
- blog_url (text, not null)
- primary_keyword (text)
- impressions (integer)
- clicks (integer)
- ctr (numeric)
- avg_position (numeric)
- snapshot_date (date)
- created_at (timestamp)

Indexes:

- index on client_id
- index on blog_url
- index on snapshot_date

---

## content_refresh_queue

Purpose:
Stores blogs flagged for refresh or retirement by the Data Intelligence Agent.

Fields:

- id (uuid, primary key)
- client_id (uuid, foreign key → clients.id)
- blog_url (text, not null)
- published_blog_id (uuid, foreign key → published_blogs_index.id)
- trigger_type (enum: position_drop, ctr_collapse, impression_loss, stagnation, competitor_displacement, content_age)
- trigger_severity (enum: hard, soft)
- trigger_details (text)
- recommended_action (enum: refresh, retire, consolidate)
- status (enum: pending, in_progress, completed, dismissed)
- assigned_session_id (uuid, nullable, foreign key → blog_sessions.id)
- flagged_at (timestamp)
- resolved_at (timestamp)

Indexes:

- index on client_id
- index on status
- index on trigger_severity

---

# 14. Knowledge Embeddings Table (pgvector)

## knowledge_embeddings

Purpose:
Stores vector embeddings for ROM knowledge base documents. Uses pgvector extension.

Fields:

- id (uuid, primary key)
- client_id (uuid, nullable — null for global knowledge)
- document_type (enum: brand, icp, positioning, tone_guidelines, product_details, seo_history, published_blog_summary, global_pattern)
- source_file (text)
- section_heading (text)
- chunk_text (text)
- embedding (vector(1536))
- last_updated (timestamp)
- created_at (timestamp)

Indexes:

- HNSW index on embedding for approximate nearest-neighbor search
- index on client_id
- index on document_type

Queries must filter by client_id (or null for global) to enforce client isolation.

---

# 15. Published Blogs Index Update

The published_blogs_index table gains an additional field:

- status (enum: active, refreshing, retired, redirected) — default: active

This supports the content lifecycle. Retired blogs are excluded from internal linking. Refreshing blogs are locked from new session assignment.

---

# 16. Future Performance Tracking Tables (Phase 2)

## blog_performance_metrics

Purpose:
Store blog-level performance data for reward modeling.

Fields:

- id (uuid, primary key)
- client_id (uuid)
- blog_url (text)
- impressions (integer)
- clicks (integer)
- ctr (numeric)
- avg_position (numeric)
- scroll_depth (numeric)
- conversion_rate (numeric)
- recorded_at (timestamp)

Indexes:

- index on client_id
- index on blog_url

---

# 17. Referential Integrity Rules

- All blog_sessions must reference valid clients
- All blog_images must reference valid sessions
- All serp entries must reference session
- No cascading deletes without audit logging

Soft deletion recommended for auditability.

---

# 18. Indexing Strategy Summary

High-frequency queries indexed on:

- client_id
- session_id
- keyword_cluster
- url
- status

Array fields use GIN indexes for efficient lookup.

---

# 19. Data Integrity Principles

- No external link allowed outside approved tables
- No image without compliance flag
- No session marked completed without final_json
- No status transitions without log entry
- No keyword_queue entry may be assigned to multiple active sessions
- No content_refresh_queue entry processed without Simon approval of action
- Knowledge embeddings must be filtered by client_id to prevent cross-client leakage

Database supports deterministic orchestration, content lifecycle management, and audit traceability.

---

End of File 08

