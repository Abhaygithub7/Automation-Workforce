-- Lifecycle + Knowledge tables

CREATE TABLE IF NOT EXISTS blog_performance_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id),
  blog_url TEXT NOT NULL,
  primary_keyword TEXT,
  impressions INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0,
  ctr NUMERIC NOT NULL DEFAULT 0,
  avg_position NUMERIC NOT NULL DEFAULT 0,
  snapshot_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_perf_snapshots_client_id ON blog_performance_snapshots (client_id);
CREATE INDEX idx_perf_snapshots_blog_url ON blog_performance_snapshots (blog_url);
CREATE INDEX idx_perf_snapshots_date ON blog_performance_snapshots (snapshot_date);

CREATE TABLE IF NOT EXISTS content_refresh_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id),
  blog_url TEXT NOT NULL,
  published_blog_id UUID REFERENCES published_blogs_index(id),
  trigger_type TEXT NOT NULL,
  trigger_severity TEXT NOT NULL CHECK (trigger_severity IN ('hard', 'soft')),
  trigger_details TEXT,
  recommended_action TEXT NOT NULL CHECK (recommended_action IN ('refresh', 'retire', 'consolidate')),
  status TEXT NOT NULL CHECK (status IN ('pending', 'in_progress', 'completed', 'dismissed')),
  assigned_session_id UUID REFERENCES blog_sessions(id),
  flagged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE INDEX idx_refresh_queue_client_id ON content_refresh_queue (client_id);
CREATE INDEX idx_refresh_queue_status ON content_refresh_queue (status);
CREATE INDEX idx_refresh_queue_severity ON content_refresh_queue (trigger_severity);

-- Knowledge embeddings (requires pgvector extension)
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS knowledge_embeddings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID,
  document_type TEXT NOT NULL,
  source_file TEXT,
  section_heading TEXT,
  chunk_text TEXT NOT NULL,
  embedding VECTOR(1536),
  last_updated TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_knowledge_client_id ON knowledge_embeddings (client_id);
CREATE INDEX idx_knowledge_doc_type ON knowledge_embeddings (document_type);
