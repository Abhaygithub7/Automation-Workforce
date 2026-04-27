import type { Draft, KeywordCluster, SeoBlueprint } from '../session/session-context.js';

export interface ImageBlock {
  url: string;
  alt: string;
  caption: string;
  title: string;
  visual_type: string;
}

export interface InlineImageBlock extends ImageBlock {
  placement_after_heading: string;
}

export interface FaqEntry {
  question: string;
  answer: string;
}

export interface LinkEntry {
  url: string;
  anchor_text: string;
}

export interface BlogJson {
  title: string;
  slug: string;
  meta_title: string;
  meta_description: string;
  banner_image: ImageBlock;
  content_markdown: string;
  inline_image: InlineImageBlock;
  faq: FaqEntry[];
  schema: Record<string, unknown>;
  internal_links: LinkEntry[];
  external_links: LinkEntry[];
}

export interface BlogJsonInput {
  draft: Draft;
  keywordCluster: KeywordCluster;
  seoBlueprint: SeoBlueprint;
  bannerImage: {
    url: string;
    alt: string;
    caption: string;
    title: string;
    visualType: string;
  };
  inlineImage: {
    url: string;
    alt: string;
    caption: string;
    title: string;
    visualType: string;
    placementAfterHeading: string;
  };
  faq: FaqEntry[];
}

function extractH1(markdown: string): string {
  const match = markdown.match(/^# (.+)$/m);
  if (!match) {
    throw new Error('No H1 heading found in draft');
  }
  return match[1].trim();
}

function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function generateBlogJson(input: BlogJsonInput): BlogJson {
  const title = extractH1(input.draft.markdown);
  const slug = generateSlug(input.keywordCluster.primary);

  return {
    title,
    slug,
    meta_title: input.seoBlueprint.metaTitle,
    meta_description: input.seoBlueprint.metaDescription,
    banner_image: {
      url: input.bannerImage.url,
      alt: input.bannerImage.alt,
      caption: input.bannerImage.caption,
      title: input.bannerImage.title,
      visual_type: input.bannerImage.visualType,
    },
    content_markdown: input.draft.markdown,
    inline_image: {
      url: input.inlineImage.url,
      alt: input.inlineImage.alt,
      caption: input.inlineImage.caption,
      title: input.inlineImage.title,
      visual_type: input.inlineImage.visualType,
      placement_after_heading: input.inlineImage.placementAfterHeading,
    },
    faq: input.faq,
    schema: {
      '@context': 'https://schema.org',
      '@type': input.seoBlueprint.schemaType,
      headline: title,
    },
    internal_links: input.seoBlueprint.internalLinks.map((url) => ({
      url,
      anchor_text: '',
    })),
    external_links: input.seoBlueprint.externalLinks.map((url) => ({
      url,
      anchor_text: '',
    })),
  };
}
