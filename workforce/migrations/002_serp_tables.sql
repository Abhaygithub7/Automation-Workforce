-- SERP Intelligence Caching Tables

CREATE TABLE IF NOT EXISTS serp_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  primary_keyword TEXT NOT NULL,
  url TEXT NOT NULL,
  title TEXT NOT NULL,
  domain TEXT NOT NULL,
  meta_description TEXT,
  markdown_content TEXT,
  word_count INTEGER NOT NULL DEFAULT 0,
  scraped_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_serp_sources_keyword ON serp_sources (primary_keyword);
CREATE INDEX idx_serp_sources_domain ON serp_sources (domain);

CREATE TABLE IF NOT EXISTS serp_structural_analysis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  keyword_cluster_hash TEXT NOT NULL,
  primary_keyword TEXT NOT NULL,
  average_word_count INTEGER NOT NULL DEFAULT 0,
  heading_patterns JSONB,
  faq_presence BOOLEAN NOT NULL DEFAULT FALSE,
  schema_types_detected TEXT[],
  competitors JSONB,
  llm_synthesis JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_serp_analysis_cluster_hash ON serp_structural_analysis (keyword_cluster_hash);
