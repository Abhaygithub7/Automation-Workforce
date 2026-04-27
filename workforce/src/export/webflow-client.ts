import { randomUUID } from 'crypto';
import type { WebflowFieldDef, WebflowPublishResult, PublishMode } from './webflow-types.js';

export interface WebflowClient {
  fetchSchema(collectionId: string): Promise<WebflowFieldDef[]>;
  publish(input: {
    collectionId: string;
    fieldData: Record<string, unknown>;
    mode: PublishMode;
  }): Promise<WebflowPublishResult>;
  testConnection(): Promise<{ success: boolean; message: string }>;
}

export interface FakeWebflowClient extends WebflowClient {
  getPublishedItems(): Array<{ collectionId: string; fieldData: Record<string, unknown>; mode: PublishMode }>;
}

const FAKE_SCHEMA: WebflowFieldDef[] = [
  { slug: 'name', displayName: 'Name', type: 'PlainText', isRequired: true, isEditable: true },
  { slug: 'slug', displayName: 'Slug', type: 'PlainText', isRequired: true, isEditable: true },
  { slug: 'post-summary', displayName: 'Post Summary', type: 'PlainText', isRequired: false, isEditable: true },
  { slug: 'post-body', displayName: 'Post Body', type: 'RichText', isRequired: false, isEditable: true },
  { slug: 'main-image', displayName: 'Main Image', type: 'ImageRef', isRequired: false, isEditable: true },
  { slug: 'thumbnail-image', displayName: 'Thumbnail Image', type: 'ImageRef', isRequired: false, isEditable: true },
  { slug: 'featured', displayName: 'Featured', type: 'Switch', isRequired: false, isEditable: true },
];

export function createFakeWebflowClient(): FakeWebflowClient {
  const publishedItems: Array<{ collectionId: string; fieldData: Record<string, unknown>; mode: PublishMode }> = [];

  return {
    async fetchSchema() {
      return FAKE_SCHEMA;
    },

    async publish(input) {
      const errors: string[] = [];

      if (!input.fieldData.name) {
        errors.push("Required field 'name' missing");
      }
      if (!input.fieldData.slug) {
        errors.push("Required field 'slug' missing");
      }

      if (errors.length > 0) {
        return {
          success: false,
          errors,
          warnings: [],
          mode: input.mode,
        };
      }

      publishedItems.push({
        collectionId: input.collectionId,
        fieldData: input.fieldData,
        mode: input.mode,
      });

      return {
        success: true,
        itemId: randomUUID(),
        slug: input.fieldData.slug as string,
        errors: [],
        warnings: [],
        mode: input.mode,
      };
    },

    async testConnection() {
      return { success: true, message: 'Connected to fake Webflow site' };
    },

    getPublishedItems() {
      return publishedItems;
    },
  };
}
