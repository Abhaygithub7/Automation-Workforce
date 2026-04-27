-- Keyword pipeline tables: keyword queue + GSC insights

CREATE TABLE IF NOT EXISTS keyword_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id),
  keyword_cluster TEXT NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('high', 'medium', 'low')),
  target_icp TEXT,
  notes TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'in_progress', 'completed', 'skipped')),
  assigned_session_id UUID REFERENCES blog_sessions(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (client_id, keyword_cluster)
);

CREATE INDEX idx_keyword_queue_client_id ON keyword_queue (client_id);
CREATE INDEX idx_keyword_queue_status ON keyword_queue (status);
CREATE INDEX idx_keyword_queue_priority ON keyword_queue (priority);

CREATE TABLE IF NOT EXISTS gsc_keyword_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id),
  keyword TEXT NOT NULL,
  page_url TEXT,
  impressions INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0,
  ctr NUMERIC NOT NULL DEFAULT 0,
  avg_position NUMERIC NOT NULL DEFAULT 0,
  date_range_start DATE,
  date_range_end DATE,
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_gsc_insights_client_id ON gsc_keyword_insights (client_id);
CREATE INDEX idx_gsc_insights_keyword ON gsc_keyword_insights (keyword);
CREATE INDEX idx_gsc_insights_page_url ON gsc_keyword_insights (page_url);
CREATE INDEX idx_gsc_insights_position ON gsc_keyword_insights (avg_position);
