# Webflow CMS Integration Design

**Date**: 2026-02-17
**Layer**: 9 — Webflow CMS Integration
**Status**: Approved
**Reference**: Python implementation at `Webflow_publisher-main/`

## Overview

Bridges the existing `BlogJson` output to Webflow's CMS API v2. Configurable field mapping per client, three publish modes (live, draft, dry-run), fake + real HTTP clients.

## Decisions

- **Client scope**: Both fake (testing) and real HTTP client
- **Field mapping**: Configurable `FieldMap` per client, with sensible defaults
- **API**: Webflow CMS API v2 (`https://api.webflow.com/v2`), Bearer token auth

## Section 1 — Types (`src/export/webflow-types.ts`)

```typescript
interface WebflowConfig {
  apiToken: string;
  siteId: string;
  collectionId: string;
  fieldMap: FieldMap;
  metadataField?: string;
}

interface FieldMap {
  [jsonKey: string]: string | null;  // null = skip
}

interface WebflowImageRef {
  fileId: string;
  url: string;
  alt?: string;
}

interface WebflowFieldDef {
  slug: string;
  displayName: string;
  type: 'PlainText' | 'RichText' | 'ImageRef' | 'Switch' | 'Number' | 'Date';
  isRequired: boolean;
  isEditable: boolean;
}

type PublishMode = 'live' | 'draft' | 'dry-run';

interface WebflowPublishResult {
  success: boolean;
  itemId?: string;
  slug?: string;
  errors: string[];
  warnings: string[];
  mode: PublishMode;
}
```

Default field map: title→name, slug→slug, meta_description→post-summary, content_markdown→post-body, banner_image→main-image, inline_image→thumbnail-image. Other fields stored in metadata or skipped.

## Section 2 — Client Interface + Fake (`src/export/webflow-client.ts`)

```typescript
interface WebflowClient {
  fetchSchema(collectionId: string): Promise<WebflowFieldDef[]>;
  publish(input: { collectionId: string; fieldData: Record<string, unknown>; mode: PublishMode }): Promise<WebflowPublishResult>;
  testConnection(): Promise<{ success: boolean; message: string }>;
}
```

`createFakeWebflowClient()` — canned responses, stores published items in memory.
`createWebflowClient(config)` — real HTTP client (Sprint 38).

## Section 3 — Publish Orchestrator (`src/export/publish-to-webflow.ts`)

- `buildFieldData(blogJson, fieldMap, metadataField?)` — maps BlogJson keys → Webflow slugs, strips outer HTML tags from RichText, dumps unmapped fields into metadata
- `publishToWebflow(blogJson, config, client, mode)` — buildFieldData → validate required fields → client.publish (skipped for dry-run)

## Section 4 — Sprint Breakdown

**Sprint 36**: Webflow Types + Fake Client (10-12 tests)
**Sprint 37**: Publish Orchestrator (8-10 tests)
**Sprint 38**: Real Webflow HTTP Client (6-8 tests)
