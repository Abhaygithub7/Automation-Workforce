# AI Blog Workforce System
## File 09 — Knowledge Base & Memory Retrieval Architecture

---

# 1. Memory Philosophy

The system uses a dual-memory architecture inspired by computer systems:

- ROM → Long-term structured knowledge base
- RAM → Session-specific working memory

The objective is to:

- Avoid context overload
- Prevent unnecessary token usage
- Maintain high precision retrieval
- Preserve brand-specific isolation
- Enable future learning integration

Only relevant knowledge is retrieved per blog session.

---

# 2. Memory Layers Overview

## 2.1 ROM — Long-Term Knowledge Base

Persistent knowledge stored as Markdown documents and indexed into a vector database.

Categories:

### A. Client-Specific Knowledge

Located under:

```
/clients/{client_id}/
```

Includes:

- brand.md
- icps.md (must include per-ICP readability targets, tone register, vocabulary tolerance, and sentence structure preferences)
- positioning.md
- tone_guidelines.md
- product_details.md
- seo_history.md
- published_blog_summaries.md

These documents define brand identity and ICP constraints. The icps.md file is the source of truth for dynamic readability calibration — each ICP profile should specify the communication style its audience expects.

---

### B. Global Knowledge

Located under:

```
/global/
```

Includes:

- high_ctr_title_patterns.md
- structural_best_practices.md
- persuasion_playbook.md
- accessibility_guidelines.md
- systemic_seo_patterns.md

Global knowledge captures cross-client behavioral patterns.

Client knowledge overrides global knowledge when conflicts arise.

---

## 2.2 RAM — BlogSessionState

RAM is the in-memory object active during a blog run.

It contains:

- sessionId
- clientId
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
- logs

RAM is ephemeral.
Snapshots are persisted to blog_session_phases.

---

# 3. Vector Retrieval Architecture

All Markdown documents are embedded and indexed using **pgvector** within the existing PostgreSQL instance.

### Why pgvector

- Single database infrastructure — no separate vector database to deploy or maintain
- Native SQL integration for metadata filtering (client_id, document_type)
- HNSW indexing for fast approximate nearest-neighbor search
- Sufficient for the expected scale (hundreds to low thousands of chunks per client)
- Simplifies backup, migration, and operational complexity

### Embedding Model

Use a standard embedding model (e.g., OpenAI text-embedding-3-small at 1536 dimensions or equivalent). The choice should balance cost, speed, and retrieval quality. The embedding dimension is stored in the `knowledge_embeddings` table.

### Chunking Strategy

- Use semantic chunking
- Chunk size optimized for conceptual boundaries, not arbitrary token length
- Store chunk metadata:
  - client_id
  - document_type
  - section_heading
  - last_updated

---

# 4. Retrieval Triggers

Knowledge retrieval occurs during Phase 1.

Triggered by:

- blogObjective
- keywordCluster
- targetICP

Query strategy includes:

- Semantic similarity search
- Metadata filtering by client_id
- Priority weighting for ICP match

Top-k relevant chunks retrieved.

No full-document injection.

---

# 5. Retrieval Constraints

To prevent context flooding:

- Limit total tokens retrieved
- Prioritize most relevant chunks
- Remove redundant overlaps
- Deduplicate semantically similar chunks

If retrieval exceeds token budget:

- Rank by relevance score
- Keep highest scoring chunks

---

# 6. Published Blog Memory

The published_blogs_index table stores structured summaries of existing blogs.

Used for:

- Cannibalization detection
- Internal linking opportunities
- Topic gap analysis

Retrieval process:

- Query by primary keyword similarity
- Query by overlapping intent
- Inject only summary + URL

Full past blog content is not injected.

---

# 7. URL Knowledge Separation

URLs are not stored inside Markdown memory.

They are governed by:

- client_urls
- external_authority_urls

Agents must reference URLs from these tables only.

No raw links embedded in ROM.

---

# 8. SERP Knowledge Integration

SERP structural insights are stored separately from ROM.

SERP intelligence is session-scoped but may use shared cache by keyword_cluster.

Injected into RAM as:

- structural_pattern_summary
- topical_entities
- content_gaps_detected
- average_word_count

Raw competitor content never enters ROM.

---

# 9. Global vs Client-Specific Memory Governance

Rules:

1. Client-specific knowledge always takes priority.
2. Global knowledge informs but does not override brand constraints.
3. ICP alignment strictly sourced from client knowledge.
4. Global persuasion or SEO patterns applied only if compatible.

Simon enforces precedence.

---

# 10. Knowledge Update Mechanism

Phase 2 extension (not active in Phase 1):

When blog performance metrics are available:

- Extract feature signals
- Update global pattern documents
- Update client-specific performance notes

Updates occur offline.

ROM is versioned.

---

# 11. Versioning Strategy

Each knowledge document should support:

- Version number
- Last updated timestamp
- Change log section

This ensures traceability when blog output changes due to knowledge shifts.

---

# 12. Security & Isolation

Client knowledge must be isolated by client_id.

pgvector queries must include a WHERE clause filtering by client_id (or client_id IS NULL for global knowledge). This is enforced at the query layer, not just application logic.

No cross-client leakage allowed.

---

# 13. Performance Considerations

To maintain speed:

- Precompute embeddings on document update (not at query time)
- Cache frequent retrieval queries
- Use hybrid search (SQL metadata filtering + pgvector semantic similarity)
- HNSW index on the embedding column for sub-linear search time
- Limit top-k retrieval to prevent context flooding

RAM object should remain lightweight.

---

# 14. Failure Handling

If retrieval fails:

- Log error
- Continue with minimal baseline brand memory
- Flag degraded knowledge mode in logs

If vector database unavailable:

- Abort session
- Mark failed

---

# 15. Summary

The Knowledge Base & Memory Retrieval Architecture:

- Separates ROM and RAM
- Uses pgvector within PostgreSQL for semantic retrieval
- Enforces client isolation at the query layer
- Prevents URL hallucination
- Protects against content leakage
- Stores ICP readability and tone configuration for dynamic calibration
- Supports future learning extensions
- Maintains deterministic orchestration stability

This memory design ensures scalable, safe, and context-efficient content generation.

---

End of File 09

