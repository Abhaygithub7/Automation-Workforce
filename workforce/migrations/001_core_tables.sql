-- Migration: 001_core_tables
-- Core tables for session persistence, phase snapshots, and agent logging.

-- Clients
CREATE TABLE IF NOT EXISTS clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  domain TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now()
);

-- Blog Sessions
CREATE TABLE IF NOT EXISTS blog_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES clients(id),
  status TEXT NOT NULL DEFAULT 'running',
  keyword_cluster TEXT,
  target_icp TEXT,
  blog_objective_markdown TEXT,
  readability_target TEXT,
  icp_style_brief TEXT,
  differentiation_angle TEXT,
  execution_mode TEXT NOT NULL DEFAULT 'new',
  final_markdown TEXT,
  final_json JSONB,
  retry_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_blog_sessions_client_id ON blog_sessions(client_id);
CREATE INDEX IF NOT EXISTS idx_blog_sessions_status ON blog_sessions(status);
CREATE INDEX IF NOT EXISTS idx_blog_sessions_created_at ON blog_sessions(created_at);

-- Blog Session Phases (workspace snapshots)
CREATE TABLE IF NOT EXISTS blog_session_phases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES blog_sessions(id),
  phase_name TEXT NOT NULL,
  phase_order INTEGER NOT NULL,
  workspace_state_markdown TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_blog_session_phases_session_id ON blog_session_phases(session_id);
CREATE INDEX IF NOT EXISTS idx_blog_session_phases_phase_order ON blog_session_phases(phase_order);

-- Agent Logs (per-invocation observability)
CREATE TABLE IF NOT EXISTS agent_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES blog_sessions(id),
  agent_name TEXT NOT NULL,
  team_name TEXT NOT NULL,
  phase_name TEXT NOT NULL,
  input_summary TEXT,
  output_markdown TEXT,
  token_usage_prompt INTEGER,
  token_usage_completion INTEGER,
  execution_time_ms INTEGER,
  status TEXT NOT NULL DEFAULT 'success',
  created_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_agent_logs_session_id ON agent_logs(session_id);
CREATE INDEX IF NOT EXISTS idx_agent_logs_agent_name ON agent_logs(agent_name);
CREATE INDEX IF NOT EXISTS idx_agent_logs_phase_name ON agent_logs(phase_name);
