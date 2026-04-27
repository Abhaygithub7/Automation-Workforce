import type { WebflowClient } from './webflow-client.js';
import type { WebflowConfig, WebflowFieldDef, WebflowPublishResult, PublishMode } from './webflow-types.js';

const BASE_URL = 'https://api.webflow.com/v2';

export function createWebflowClient(config: WebflowConfig): WebflowClient {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${config.apiToken}`,
    'Content-Type': 'application/json',
    'accept-version': '2.0.0',
  };

  return {
    async testConnection() {
      try {
        const res = await fetch(`${BASE_URL}/sites/${config.siteId}`, { headers });

        if (!res.ok) {
          return { success: false, message: `Connection failed (${res.status})` };
        }

        const data = (await res.json()) as { displayName?: string };
        return { success: true, message: `Connected to ${data.displayName ?? 'site'}` };
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return { success: false, message: `Network error: ${message}` };
      }
    },

    async fetchSchema(collectionId: string): Promise<WebflowFieldDef[]> {
      const res = await fetch(`${BASE_URL}/collections/${collectionId}`, { headers });

      if (!res.ok) {
        throw new Error(`Failed to fetch schema (${res.status})`);
      }

      const data = (await res.json()) as { fields: WebflowFieldDef[] };
      return data.fields;
    },

    async publish(input: {
      collectionId: string;
      fieldData: Record<string, unknown>;
      mode: PublishMode;
    }): Promise<WebflowPublishResult> {
      const endpoint = input.mode === 'live'
        ? `${BASE_URL}/collections/${input.collectionId}/items/live`
        : `${BASE_URL}/collections/${input.collectionId}/items`;

      const body = JSON.stringify({
        isArchived: false,
        isDraft: input.mode === 'draft',
        fieldData: input.fieldData,
      });

      const res = await fetch(endpoint, { method: 'POST', headers, body });

      if (!res.ok) {
        const errorData = (await res.json()) as { message?: string };
        return {
          success: false,
          errors: [errorData.message ?? `HTTP ${res.status}`],
          warnings: [],
          mode: input.mode,
        };
      }

      const data = (await res.json()) as { id: string; slug: string };
      return {
        success: true,
        itemId: data.id,
        slug: data.slug,
        errors: [],
        warnings: [],
        mode: input.mode,
      };
    },
  };
}
