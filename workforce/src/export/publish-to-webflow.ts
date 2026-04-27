import type { BlogJson } from './json-export.js';
import type { WebflowClient } from './webflow-client.js';
import type { FieldMap, PublishMode, WebflowPublishResult } from './webflow-types.js';

export interface BuildFieldDataResult {
  fieldData: Record<string, unknown>;
  warnings: string[];
}

export function buildFieldData(blogJson: BlogJson, fieldMap: FieldMap, metadataField?: string): BuildFieldDataResult {
  const fieldData: Record<string, unknown> = {};
  const warnings: string[] = [];
  const unmapped: Record<string, unknown> = {};
  const blogRecord = blogJson as unknown as Record<string, unknown>;

  for (const [jsonKey, webflowSlug] of Object.entries(fieldMap)) {
    if (webflowSlug === null) {
      warnings.push(`Skipped: '${jsonKey}' mapped to null`);
      if (metadataField && jsonKey in blogRecord) {
        unmapped[jsonKey] = blogRecord[jsonKey];
      }
      continue;
    }

    if (jsonKey in blogRecord) {
      fieldData[webflowSlug] = blogRecord[jsonKey];
    }
  }

  // Include unmapped BlogJson keys not in fieldMap at all
  for (const key of Object.keys(blogRecord)) {
    if (!(key in fieldMap) && metadataField) {
      unmapped[key] = blogRecord[key];
    }
  }

  if (metadataField && Object.keys(unmapped).length > 0) {
    fieldData[metadataField] = JSON.stringify(unmapped);
  }

  return { fieldData, warnings };
}

export interface PublishToWebflowInput {
  blogJson: BlogJson;
  collectionId: string;
  fieldMap: FieldMap;
  client: WebflowClient;
  mode: PublishMode;
  metadataField?: string;
}

export async function publishToWebflow(input: PublishToWebflowInput): Promise<WebflowPublishResult> {
  const { blogJson, collectionId, fieldMap, client, mode, metadataField } = input;

  const { fieldData, warnings } = buildFieldData(blogJson, fieldMap, metadataField);

  if (mode === 'dry-run') {
    return {
      success: true,
      slug: fieldData.slug as string | undefined,
      errors: [],
      warnings,
      mode,
    };
  }

  const result = await client.publish({ collectionId, fieldData, mode });

  return {
    ...result,
    warnings: [...warnings, ...result.warnings],
  };
}
