# URL Governance Design

**Date**: 2026-02-17
**Layer**: 8 — URL Governance
**Status**: Approved

## Overview

Zero hallucinated URL enforcement. All URLs in blog output must exist in approved tables (`client_urls` or `external_authority_urls`). This module provides the store, validation, and extraction logic.

## Section 1 — Types (`src/url/types.ts`)

```typescript
interface ClientUrl {
  id: string;
  clientId: string;
  url: string;
  title?: string;
  contentType: 'blog' | 'landing_page' | 'case_study' | 'resource';
  summary?: string;
  keywords: string[];
  lastVerifiedAt?: Date;
  createdAt: Date;
}

interface ExternalAuthorityUrl {
  id: string;
  domain: string;
  url: string;
  title?: string;
  summary?: string;
  category?: string;
  trustScore: number;
  sourceType: 'manual' | 'serp';
  createdAt: Date;
}

interface UrlValidationResult {
  passed: boolean;
  approvedUrls: string[];
  unapprovedUrls: string[];
}
```

## Section 2 — URL Store (`src/url/url-store.ts`)

```typescript
interface UrlStore {
  addClientUrl(url: ClientUrl): Promise<void>;
  getClientUrls(clientId: string): Promise<ClientUrl[]>;
  findClientUrl(clientId: string, url: string): Promise<ClientUrl | null>;
  addExternalUrl(url: ExternalAuthorityUrl): Promise<void>;
  findExternalUrl(url: string): Promise<ExternalAuthorityUrl | null>;
  getExternalUrlsByDomain(domain: string): Promise<ExternalAuthorityUrl[]>;
  isApproved(clientId: string, url: string): Promise<boolean>;
}
```

`createInMemoryUrlStore()` — test double using Maps. `isApproved` checks client URLs first (client-specific), then external authority URLs (global).

## Section 3 — URL Validator (`src/url/url-validator.ts`)

- `extractUrls(text: string): string[]` — regex extraction from markdown/HTML (links, hrefs, bare URLs)
- `validateUrls(input): Promise<UrlValidationResult>` — extract → deduplicate → normalize → check each against store
- `passed: true` only when `unapprovedUrls` is empty

## Section 4 — Migration + Sprints

**Migration** (`migrations/003_url_tables.sql`):
- `client_urls` with unique(client_id, url), GIN index on keywords
- `external_authority_urls` with unique url, indexes on domain and trust_score

**Sprint 33**: URL Types + Store (10-12 tests)
**Sprint 34**: URL Validator + Migration (8-10 tests)
