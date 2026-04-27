-- URL Governance tables
-- client_urls: approved internal URLs per client
-- external_authority_urls: curated external authority links

CREATE TABLE IF NOT EXISTS client_urls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id),
  url TEXT NOT NULL,
  title TEXT,
  content_type TEXT NOT NULL CHECK (content_type IN ('blog', 'landing_page', 'case_study', 'resource')),
  summary TEXT,
  keywords TEXT[],
  last_verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (client_id, url)
);

CREATE INDEX idx_client_urls_client_id ON client_urls (client_id);
CREATE INDEX idx_client_urls_keywords ON client_urls USING GIN (keywords);

CREATE TABLE IF NOT EXISTS external_authority_urls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  domain TEXT NOT NULL,
  url TEXT NOT NULL UNIQUE,
  title TEXT,
  summary TEXT,
  category TEXT,
  trust_score INTEGER NOT NULL DEFAULT 0,
  source_type TEXT NOT NULL CHECK (source_type IN ('manual', 'serp')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_external_urls_domain ON external_authority_urls (domain);
CREATE INDEX idx_external_urls_trust_score ON external_authority_urls (trust_score);
