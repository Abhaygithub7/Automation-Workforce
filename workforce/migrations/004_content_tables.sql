-- Content tables: published blogs index + blog images

CREATE TABLE IF NOT EXISTS published_blogs_index (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id),
  url TEXT,
  primary_keyword TEXT,
  intent TEXT,
  summary TEXT,
  performance_score NUMERIC,
  internal_links_used TEXT[],
  status TEXT NOT NULL CHECK (status IN ('active', 'refreshing', 'retired', 'redirected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_published_blogs_client_id ON published_blogs_index (client_id);
CREATE INDEX idx_published_blogs_keyword ON published_blogs_index (primary_keyword);

CREATE TABLE IF NOT EXISTS blog_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES blog_sessions(id),
  image_type TEXT NOT NULL CHECK (image_type IN ('banner', 'in_article')),
  visual_type TEXT NOT NULL CHECK (visual_type IN ('pain', 'contrast', 'process', 'framework', 'comparison', 'concept')),
  placement_heading TEXT,
  prompt_used TEXT,
  negative_prompt TEXT,
  alt_text TEXT,
  caption TEXT,
  title TEXT,
  image_url TEXT,
  width INTEGER,
  height INTEGER,
  compliance_passed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (session_id, image_type)
);

CREATE INDEX idx_blog_images_session_id ON blog_images (session_id);
CREATE INDEX idx_blog_images_visual_type ON blog_images (visual_type);
