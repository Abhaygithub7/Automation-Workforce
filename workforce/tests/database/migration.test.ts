import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { getMigrationSQL } from '../../src/database/migrations.js';

describe('database migrations', () => {
  it('exports the initial migration SQL', () => {
    const sql = getMigrationSQL('001_core_tables');
    expect(typeof sql).toBe('string');
    expect(sql.length).toBeGreaterThan(100);
  });

  it('creates clients table', () => {
    const sql = getMigrationSQL('001_core_tables');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS clients');
    expect(sql).toContain('domain TEXT NOT NULL UNIQUE');
  });

  it('creates blog_sessions table with correct columns', () => {
    const sql = getMigrationSQL('001_core_tables');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS blog_sessions');
    expect(sql).toContain('client_id UUID NOT NULL REFERENCES clients(id)');
    expect(sql).toContain('execution_mode TEXT NOT NULL');
    expect(sql).toContain('final_json JSONB');
  });

  it('creates blog_session_phases table', () => {
    const sql = getMigrationSQL('001_core_tables');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS blog_session_phases');
    expect(sql).toContain('session_id UUID NOT NULL REFERENCES blog_sessions(id)');
    expect(sql).toContain('phase_order INTEGER');
  });

  it('creates agent_logs table with token tracking', () => {
    const sql = getMigrationSQL('001_core_tables');
    expect(sql).toContain('CREATE TABLE IF NOT EXISTS agent_logs');
    expect(sql).toContain('token_usage_prompt INTEGER');
    expect(sql).toContain('token_usage_completion INTEGER');
    expect(sql).toContain('execution_time_ms INTEGER');
  });

  it('creates indexes on foreign keys and status columns', () => {
    const sql = getMigrationSQL('001_core_tables');
    expect(sql).toContain('CREATE INDEX');
    expect(sql).toContain('idx_blog_sessions_client_id');
    expect(sql).toContain('idx_blog_sessions_status');
    expect(sql).toContain('idx_agent_logs_session_id');
  });
});
