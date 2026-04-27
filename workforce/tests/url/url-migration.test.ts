import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';

describe('003_url_tables migration', () => {
  const sql = readFileSync(join(__dirname, '../../migrations/003_url_tables.sql'), 'utf-8');

  it('creates client_urls table', () => {
    expect(sql).toContain('CREATE TABLE');
    expect(sql).toContain('client_urls');
  });

  it('creates external_authority_urls table', () => {
    expect(sql).toContain('external_authority_urls');
  });

  it('includes unique constraint on client_urls (client_id, url)', () => {
    expect(sql).toContain('UNIQUE');
    expect(sql).toMatch(/client_id.*url|url.*client_id/);
  });

  it('includes indexes on external_authority_urls', () => {
    expect(sql).toContain('idx_external_urls_domain');
    expect(sql).toContain('idx_external_urls_trust_score');
  });
});
