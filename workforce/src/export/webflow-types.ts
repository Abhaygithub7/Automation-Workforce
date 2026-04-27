export interface WebflowConfig {
  apiToken: string;
  siteId: string;
  collectionId: string;
  fieldMap: FieldMap;
  metadataField?: string;
}

export interface FieldMap {
  [jsonKey: string]: string | null;
}

export interface WebflowImageRef {
  fileId: string;
  url: string;
  alt?: string;
}

export interface WebflowFieldDef {
  slug: string;
  displayName: string;
  type: 'PlainText' | 'RichText' | 'ImageRef' | 'Switch' | 'Number' | 'Date';
  isRequired: boolean;
  isEditable: boolean;
}

export type PublishMode = 'live' | 'draft' | 'dry-run';

export interface WebflowPublishResult {
  success: boolean;
  itemId?: string;
  slug?: string;
  errors: string[];
  warnings: string[];
  mode: PublishMode;
}

export const DEFAULT_FIELD_MAP: FieldMap = {
  title: 'name',
  slug: 'slug',
  meta_description: 'post-summary',
  content_markdown: 'post-body',
  banner_image: 'main-image',
  inline_image: 'thumbnail-image',
  meta_title: null,
  faq: null,
  schema: null,
  internal_links: null,
  external_links: null,
};
