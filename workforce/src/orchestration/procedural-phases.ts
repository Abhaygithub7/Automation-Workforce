// src/orchestration/procedural-phases.ts
import type { BlogSession, ExecutionMode } from '../session/blog-session.js';
import type { SessionContext } from '../session/session-context.js';
import type { PipelineServices } from './pipeline-services.js';
import { validateRequiredServices } from './pipeline-services.js';
import { retrieveKnowledge } from '../knowledge/retrieve-knowledge.js';
import { runSerpIntelligence } from '../serp/run-serp-intelligence.js';
import { generateImages } from '../image/generate-images.js';
import { runValidation } from '../validation/run-validation.js';
import { validateUrls } from '../url/url-validator.js';
import { generateBlogJson } from '../export/json-export.js';
import { publishToWebflow } from '../export/publish-to-webflow.js';

type ProceduralHandler = (
  session: BlogSession,
  services: PipelineServices,
) => Promise<Partial<SessionContext>>;

function hasAnyServices(services: PipelineServices): boolean {
  return Object.values(services).some(v => v !== undefined);
}

async function handlePhase0(): Promise<Partial<SessionContext>> {
  return {};
}

async function handlePhase1(
  session: BlogSession,
  services: PipelineServices,
): Promise<Partial<SessionContext>> {
  if (!hasAnyServices(services)) return {};
  validateRequiredServices(services, ['knowledgeStore']);

  const result = await retrieveKnowledge({
    clientId: session.clientId,
    blogObjective: 'Generate blog content',
    knowledgeStore: services.knowledgeStore!,
    topK: 10,
  });

  return {
    retrievedKnowledge: {
      brand: result.brand,
      icps: result.icps,
    },
  };
}

async function handlePhase3(
  session: BlogSession,
  services: PipelineServices,
): Promise<Partial<SessionContext>> {
  if (!hasAnyServices(services)) return {};
  validateRequiredServices(services, ['serpSearchClient', 'firecrawlClient']);

  if (!session.context.keywordCluster) {
    throw new Error('Phase 3 requires keywordCluster in session context');
  }

  const result = await runSerpIntelligence({
    keywordCluster: session.context.keywordCluster,
    clientDomain: session.clientId,
    serpSearchClient: services.serpSearchClient!,
    firecrawlClient: services.firecrawlClient!,
    repository: services.repository,
  });

  return {
    serpInsights: {
      competitors: result.analysis.competitors,
      geoSignals: {
        entityDensityAvg: 0,
        citationPatterns: [],
        definitionPatterns: [],
      },
    },
  };
}

async function handlePhase9(
  session: BlogSession,
  services: PipelineServices,
): Promise<Partial<SessionContext>> {
  if (!services.geminiClient) {
    return {};
  }

  if (!session.context.imageConcepts) {
    return {};
  }

  const result = await generateImages({
    concepts: session.context.imageConcepts.concepts,
    metadata: session.context.imageConcepts.metadata,
    geminiClient: services.geminiClient,
  });

  return { generatedImages: result };
}

async function handlePhase11(
  session: BlogSession,
  services: PipelineServices,
): Promise<Partial<SessionContext>> {
  if (!hasAnyServices(services)) return {};
  validateRequiredServices(services, ['urlStore']);

  const ctx = session.context;
  if (!ctx.draft) {
    return {};
  }

  const validationResult = runValidation({
    draft: ctx.draft,
    keywordCluster: ctx.keywordCluster ?? { primary: '', secondary: [], intent: 'informational' },
    seoBlueprint: ctx.seoBlueprint ?? { metaTitle: '', metaDescription: '', schemaType: 'Article', faqRequired: false, internalLinks: [], externalLinks: [], geoRequirements: { entityDensityTarget: 0, keyEntities: [], quotableStatementTargets: 0 } },
    readabilityTarget: ctx.readabilityTarget ?? { gradeLevel: { min: 8, max: 12 }, toneRegister: 'conversational', sentenceStructure: 'short', vocabularyTolerance: 'plain-language' },
    differentiationAngle: ctx.differentiationAngle ?? '',
    images: [],
  });

  const urlResult = await validateUrls({
    text: ctx.draft.markdown,
    clientId: session.clientId,
    urlStore: services.urlStore!,
  });

  const urlAudit = {
    auditor: 'url-governance',
    passed: urlResult.passed,
    issues: urlResult.unapprovedUrls.map((url) => `Unapproved URL: ${url}`),
  };

  return {
    validationResult: {
      passed: validationResult.passed && urlResult.passed,
      audits: [...validationResult.audits, urlAudit],
    },
  };
}

async function handlePhase12(
  session: BlogSession,
  _services: PipelineServices,
): Promise<Partial<SessionContext>> {
  const ctx = session.context;
  if (!ctx.draft) {
    return {};
  }

  const images = ctx.generatedImages?.images ?? [];
  const banner = images.find((i) => i.imageType === 'banner');
  const inline = images.find((i) => i.imageType === 'in-article');

  const placeholderImage = { url: '', alt: '', caption: '', title: '', visualType: 'placeholder' };

  const blogJson = generateBlogJson({
    draft: ctx.draft,
    keywordCluster: ctx.keywordCluster ?? { primary: '', secondary: [], intent: 'informational' },
    seoBlueprint: ctx.seoBlueprint ?? { metaTitle: '', metaDescription: '', schemaType: 'Article', faqRequired: false, internalLinks: [], externalLinks: [], geoRequirements: { entityDensityTarget: 0, keyEntities: [], quotableStatementTargets: 0 } },
    bannerImage: banner
      ? { url: banner.imageUrl, alt: banner.altText, caption: banner.caption, title: banner.title, visualType: 'banner' }
      : placeholderImage,
    inlineImage: inline
      ? { url: inline.imageUrl, alt: inline.altText, caption: inline.caption, title: inline.title, visualType: 'in-article', placementAfterHeading: inline.placementHeading ?? '' }
      : { ...placeholderImage, placementAfterHeading: '' },
    faq: [],
  });

  return { blogJson };
}

async function handlePhase13(
  session: BlogSession,
  services: PipelineServices,
): Promise<Partial<SessionContext>> {
  if (!services.webflowClient || !services.webflowConfig) {
    return {};
  }

  if (!session.context.blogJson) {
    return {};
  }

  const result = await publishToWebflow({
    blogJson: session.context.blogJson,
    collectionId: services.webflowConfig.collectionId,
    fieldMap: services.webflowConfig.fieldMap,
    client: services.webflowClient,
    mode: 'draft',
    metadataField: services.webflowConfig.metadataField,
  });

  return { publishResult: result };
}

const NEW_BLOG_PROCEDURAL: Record<number, ProceduralHandler> = {
  0: handlePhase0,
  1: handlePhase1,
  3: handlePhase3,
  9: handlePhase9,
  11: handlePhase11,
  12: handlePhase12,
  13: handlePhase13,
};

const REFRESH_PROCEDURAL: Record<number, ProceduralHandler> = {
  0: handlePhase0,
  1: handlePhase1,
  2: handlePhase3,
  6: handlePhase11,
  7: handlePhase12,
};

export async function runProceduralPhase(
  phase: number,
  executionMode: ExecutionMode,
  session: BlogSession,
  services: PipelineServices,
): Promise<Partial<SessionContext>> {
  const handlers = executionMode === 'content_refresh' ? REFRESH_PROCEDURAL : NEW_BLOG_PROCEDURAL;
  const handler = handlers[phase];

  if (!handler) {
    // Phases without registered handlers are no-ops (handlers added incrementally)
    return {};
  }

  return handler(session, services);
}
