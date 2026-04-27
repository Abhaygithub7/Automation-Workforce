import type { GenerateImagesResult } from '../image/generate-images.js';
import type { BlogJson } from '../export/json-export.js';
import type { WebflowPublishResult } from '../export/webflow-types.js';
import type { ImageConcept } from '../image/types.js';
import type { ImageMetadata } from '../image/generate-images.js';

// --- Domain Types ---

export interface RetrievedKnowledge {
  brand: { name: string; positioning: string };
  icps: Array<{ id: string; name: string }>;
}

export interface KeywordCluster {
  primary: string;
  secondary: string[];
  intent: 'informational' | 'commercial' | 'transactional' | 'navigational';
}

export interface SerpInsights {
  competitors: Array<{
    url: string;
    wordCount: number;
    headingCount: number;
    hasFaq: boolean;
    hasSchema: boolean;
  }>;
  geoSignals: {
    entityDensityAvg: number;
    citationPatterns: string[];
    definitionPatterns: string[];
  };
}

export interface ReadabilityTarget {
  gradeLevel: { min: number; max: number };
  toneRegister: 'formal' | 'conversational' | 'technical' | 'authoritative';
  sentenceStructure: 'short' | 'detailed';
  vocabularyTolerance: 'plain-language' | 'domain-specific';
}

export interface IcpStyleBrief {
  icpId: string;
  icpName: string;
  awarenessLevel: string;
  writingGuidelines: string;
}

export interface OutlineSection {
  heading: string;
  level: 2 | 3;
}

export interface Outline {
  h1: string;
  sections: OutlineSection[];
  wordTarget: { min: number; max: number };
}

export interface SeoBlueprint {
  metaTitle: string;
  metaDescription: string;
  schemaType: string;
  faqRequired: boolean;
  internalLinks: string[];
  externalLinks: string[];
  geoRequirements: {
    entityDensityTarget: number;
    keyEntities: string[];
    quotableStatementTargets: number;
  };
}

export interface Draft {
  markdown: string;
  wordCount: number;
}

export interface AuditResult {
  auditor: string;
  passed: boolean;
  issues: string[];
}

export interface ValidationResult {
  passed: boolean;
  audits: AuditResult[];
}

// --- Session Context ---

export interface SessionContext {
  retrievedKnowledge?: RetrievedKnowledge;
  keywordCluster?: KeywordCluster;
  serpInsights?: SerpInsights;
  readabilityTarget?: ReadabilityTarget;
  icpStyleBrief?: IcpStyleBrief;
  differentiationAngle?: string;
  outline?: Outline;
  seoBlueprint?: SeoBlueprint;
  imageConcepts?: { concepts: ImageConcept[]; metadata: ImageMetadata[] };
  draft?: Draft;
  validationResult?: ValidationResult;
  generatedImages?: GenerateImagesResult;
  blogJson?: BlogJson;
  publishResult?: WebflowPublishResult;
}

export function createSessionContext(): SessionContext {
  return {};
}

export function updateSessionContext(
  ctx: SessionContext,
  updates: Partial<SessionContext>,
): SessionContext {
  return { ...ctx, ...updates };
}
