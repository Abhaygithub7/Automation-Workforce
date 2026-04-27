import { createHash } from 'crypto';
import type { KeywordCluster } from '../session/session-context.js';

export function hashKeywordCluster(cluster: KeywordCluster): string {
  const normalized = {
    primary: cluster.primary,
    secondary: [...cluster.secondary].sort(),
    intent: cluster.intent,
  };
  return createHash('sha256').update(JSON.stringify(normalized)).digest('hex');
}

const DEFAULT_MAX_AGE_DAYS = 14;

export function isSerpCacheFresh(record: { scrapedAt: Date } | { createdAt: Date }, maxAgeDays?: number): boolean {
  const maxAge = maxAgeDays ?? DEFAULT_MAX_AGE_DAYS;
  const timestamp = 'scrapedAt' in record ? record.scrapedAt : record.createdAt;
  const ageMs = Date.now() - timestamp.getTime();
  const maxAgeMs = maxAge * 24 * 60 * 60 * 1000;
  return ageMs <= maxAgeMs;
}
