// tests/orchestration/procedural-phases.test.ts
import { describe, it, expect } from 'vitest';
import { runProceduralPhase } from '../../src/orchestration/procedural-phases.js';
import { createBlogSession } from '../../src/session/blog-session.js';
import type { PipelineServices } from '../../src/orchestration/pipeline-services.js';
import { createInMemoryKnowledgeStore } from '../../src/knowledge/knowledge-store.js';
import type { EmbeddingService } from '../../src/knowledge/knowledge-store.js';
import { createFakeSerpSearchClient } from '../../src/serp/serp-search-client.js';
import { createFakeFirecrawlClient } from '../../src/serp/firecrawl-client.js';
import { updateSessionContext } from '../../src/session/session-context.js';
import { createFakeGeminiClient } from '../../src/image/gemini-client.js';
import { createInMemoryUrlStore } from '../../src/url/url-store.js';
import { createFakeWebflowClient } from '../../src/export/webflow-client.js';
import { DEFAULT_FIELD_MAP } from '../../src/export/webflow-types.js';

const fakeEmbeddingService: EmbeddingService = {
  dimensions: 1536,
  embed: async () => new Array(1536).fill(0.1),
};

describe('runProceduralPhase', () => {
  it('returns empty context updates for Phase 0 (session init)', async () => {
    const session = createBlogSession({ clientId: 'client-1' });
    const services: PipelineServices = {};

    const updates = await runProceduralPhase(0, 'new_blog', session, services);

    expect(updates).toEqual({});
  });

  it('returns empty context for unregistered procedural phase (no-op)', async () => {
    const session = createBlogSession({ clientId: 'client-1' });
    const services: PipelineServices = {};

    const updates = await runProceduralPhase(99, 'new_blog', session, services);

    expect(updates).toEqual({});
  });
});

describe('Phase 1 — Knowledge Retrieval', () => {
  it('retrieves knowledge and writes to context', async () => {
    const knowledgeStore = createInMemoryKnowledgeStore(fakeEmbeddingService);
    await knowledgeStore.ingest({
      clientId: 'client-1',
      documentType: 'brand',
      sourceFile: 'brand.md',
      sectionHeading: 'Acme Corp',
      chunkText: 'Acme Corp builds enterprise AI tools.',
    });

    const session = createBlogSession({ clientId: 'client-1' });
    const services: PipelineServices = { knowledgeStore, embeddingService: fakeEmbeddingService };

    const updates = await runProceduralPhase(1, 'new_blog', session, services);

    expect(updates.retrievedKnowledge).toBeDefined();
    expect(updates.retrievedKnowledge!.brand.name).toBeTruthy();
  });

  it('throws when knowledgeStore is missing', async () => {
    const session = createBlogSession({ clientId: 'client-1' });
    // Provide a service so the phase doesn't skip, but omit knowledgeStore
    const services: PipelineServices = { serpSearchClient: {} as any };

    await expect(runProceduralPhase(1, 'new_blog', session, services)).rejects.toThrow(
      'Missing required service: knowledgeStore'
    );
  });
});

describe('Phase 3 — SERP Intelligence', () => {
  it('runs SERP intelligence and writes serpInsights to context', async () => {
    const serpSearchClient = createFakeSerpSearchClient([
      { url: 'https://example.com/post', title: 'Post', domain: 'example.com', snippet: 'A post', position: 1 },
    ]);
    const firecrawlClient = createFakeFirecrawlClient({
      'https://example.com/post': {
        url: 'https://example.com/post',
        title: 'Post',
        metaDescription: 'A post about AI tools',
        markdownContent: '# Post\n\nSome content about AI tools for enterprise.',
        scrapedAt: new Date(),
      },
    });

    let session = createBlogSession({ clientId: 'client-1' });
    session = {
      ...session,
      context: updateSessionContext(session.context, {
        keywordCluster: { primary: 'ai tools', secondary: ['enterprise ai'], intent: 'informational' },
      }),
    };
    const services: PipelineServices = { serpSearchClient, firecrawlClient };

    const updates = await runProceduralPhase(3, 'new_blog', session, services);

    expect(updates.serpInsights).toBeDefined();
    expect(updates.serpInsights!.competitors.length).toBeGreaterThan(0);
  });

  it('throws when serpSearchClient is missing', async () => {
    let session = createBlogSession({ clientId: 'client-1' });
    session = {
      ...session,
      context: updateSessionContext(session.context, {
        keywordCluster: { primary: 'ai tools', secondary: [], intent: 'informational' },
      }),
    };
    // Provide a service so the phase doesn't skip, but omit serpSearchClient
    const services: PipelineServices = { knowledgeStore: {} as any };

    await expect(runProceduralPhase(3, 'new_blog', session, services)).rejects.toThrow(
      'Missing required service: serpSearchClient'
    );
  });

  it('throws when session has no keywordCluster', async () => {
    const serpSearchClient = createFakeSerpSearchClient([]);
    const firecrawlClient = createFakeFirecrawlClient({});
    const session = createBlogSession({ clientId: 'client-1' });
    const services: PipelineServices = { serpSearchClient, firecrawlClient };

    await expect(runProceduralPhase(3, 'new_blog', session, services)).rejects.toThrow(
      'Phase 3 requires keywordCluster in session context'
    );
  });
});

describe('Phase 9 — Image Generation (optional)', () => {
  it('skips gracefully when geminiClient is not provided', async () => {
    const session = createBlogSession({ clientId: 'client-1' });
    const services: PipelineServices = {};

    const updates = await runProceduralPhase(9, 'new_blog', session, services);

    expect(updates).toEqual({});
  });

  it('generates images when geminiClient is provided', async () => {
    const geminiClient = createFakeGeminiClient();

    let session = createBlogSession({ clientId: 'client-1' });
    session = {
      ...session,
      context: updateSessionContext(session.context, {
        imageConcepts: {
          concepts: [
            { imageType: 'banner' as const, description: 'Abstract data visualization', placementHeading: '', visualElements: ['chart', 'nodes'] },
            { imageType: 'in-article' as const, description: 'Workflow diagram', placementHeading: 'How It Works', visualElements: ['arrows', 'boxes'] },
          ],
          metadata: [
            { altText: 'Data visualization banner', caption: 'AI-powered insights', title: 'Banner' },
            { altText: 'Workflow diagram', caption: 'Process overview', title: 'Workflow' },
          ],
        },
      }),
    };
    const services: PipelineServices = { geminiClient };

    const updates = await runProceduralPhase(9, 'new_blog', session, services);

    expect(updates.generatedImages).toBeDefined();
    expect(updates.generatedImages!.images).toHaveLength(2);
  });

  it('returns empty when no imageConcepts in context', async () => {
    const geminiClient = createFakeGeminiClient();
    const session = createBlogSession({ clientId: 'client-1' });
    const services: PipelineServices = { geminiClient };

    const updates = await runProceduralPhase(9, 'new_blog', session, services);

    expect(updates).toEqual({});
  });
});

describe('Phase 11 — Validation', () => {
  function buildSessionWithDraft() {
    let session = createBlogSession({ clientId: 'client-1' });
    session = {
      ...session,
      context: updateSessionContext(session.context, {
        draft: { markdown: '# Test Post\n\nSome content about AI tools.', wordCount: 1500 },
        keywordCluster: { primary: 'ai tools', secondary: ['ml'], intent: 'informational' },
        seoBlueprint: {
          metaTitle: 'AI Tools Guide',
          metaDescription: 'Learn about AI tools',
          schemaType: 'Article',
          faqRequired: false,
          internalLinks: [],
          externalLinks: [],
          geoRequirements: { entityDensityTarget: 0.02, keyEntities: ['AI'], quotableStatementTargets: 3 },
        },
        readabilityTarget: { gradeLevel: { min: 8, max: 12 }, toneRegister: 'conversational', sentenceStructure: 'short', vocabularyTolerance: 'plain-language' },
        differentiationAngle: 'practical-focus',
      }),
    };
    return session;
  }

  it('runs validation and URL check, writes validationResult', async () => {
    const urlStore = createInMemoryUrlStore();
    const session = buildSessionWithDraft();
    const services: PipelineServices = { urlStore };

    const updates = await runProceduralPhase(11, 'new_blog', session, services);

    expect(updates.validationResult).toBeDefined();
    expect(updates.validationResult!.audits.length).toBeGreaterThan(0);
  });

  it('throws when urlStore is missing but other services provided', async () => {
    const session = buildSessionWithDraft();
    const services: PipelineServices = { knowledgeStore: {} as any };

    await expect(runProceduralPhase(11, 'new_blog', session, services)).rejects.toThrow(
      'Missing required service: urlStore'
    );
  });

  it('skips when draft is missing from context', async () => {
    const urlStore = createInMemoryUrlStore();
    const session = createBlogSession({ clientId: 'client-1' });
    const services: PipelineServices = { urlStore };

    const updates = await runProceduralPhase(11, 'new_blog', session, services);
    expect(updates).toEqual({});
  });
});

describe('Phase 12 — JSON Export', () => {
  function buildSessionForExport() {
    let session = createBlogSession({ clientId: 'client-1' });
    session = {
      ...session,
      context: updateSessionContext(session.context, {
        draft: { markdown: '# AI Tools Guide\n\nContent here.', wordCount: 1500 },
        keywordCluster: { primary: 'ai tools', secondary: ['ml'], intent: 'informational' },
        seoBlueprint: {
          metaTitle: 'AI Tools Guide',
          metaDescription: 'Learn about AI tools',
          schemaType: 'Article',
          faqRequired: false,
          internalLinks: [],
          externalLinks: [],
          geoRequirements: { entityDensityTarget: 0.02, keyEntities: ['AI'], quotableStatementTargets: 3 },
        },
      }),
    };
    return session;
  }

  it('generates blogJson from session context', async () => {
    const session = buildSessionForExport();
    const services: PipelineServices = {};

    const updates = await runProceduralPhase(12, 'new_blog', session, services);

    expect(updates.blogJson).toBeDefined();
    expect(updates.blogJson!.title).toBe('AI Tools Guide');
    expect(updates.blogJson!.slug).toBe('ai-tools');
  });

  it('skips when draft is missing', async () => {
    const session = createBlogSession({ clientId: 'client-1' });
    const services: PipelineServices = {};

    const updates = await runProceduralPhase(12, 'new_blog', session, services);
    expect(updates).toEqual({});
  });
});

describe('Phase 13 — Webflow Publish (optional)', () => {
  function buildSessionWithBlogJson() {
    let session = createBlogSession({ clientId: 'client-1' });
    session = {
      ...session,
      context: updateSessionContext(session.context, {
        blogJson: {
          title: 'AI Tools Guide',
          slug: 'ai-tools',
          meta_title: 'AI Tools',
          meta_description: 'Learn about AI',
          banner_image: { url: 'https://img.test/banner.png', alt: 'Banner', caption: '', title: '', visual_type: 'banner' },
          content_markdown: '# AI Tools\n\nContent.',
          inline_image: { url: 'https://img.test/inline.png', alt: 'Inline', caption: '', title: '', visual_type: 'in-article', placement_after_heading: 'How It Works' },
          faq: [],
          schema: {},
          internal_links: [],
          external_links: [],
        },
      }),
    };
    return session;
  }

  it('skips gracefully when webflowClient is not provided', async () => {
    const session = buildSessionWithBlogJson();
    const services: PipelineServices = {};

    const updates = await runProceduralPhase(13, 'new_blog', session, services);

    expect(updates).toEqual({});
  });

  it('publishes to Webflow when client is provided', async () => {
    const webflowClient = createFakeWebflowClient();
    const session = buildSessionWithBlogJson();
    const services: PipelineServices = {
      webflowClient,
      webflowConfig: {
        apiToken: 'test-token',
        siteId: 'site-1',
        collectionId: 'col-1',
        fieldMap: DEFAULT_FIELD_MAP,
      },
    };

    const updates = await runProceduralPhase(13, 'new_blog', session, services);

    expect(updates.publishResult).toBeDefined();
    expect(updates.publishResult!.success).toBe(true);
  });

  it('returns empty when no blogJson in context', async () => {
    const webflowClient = createFakeWebflowClient();
    const session = createBlogSession({ clientId: 'client-1' });
    const services: PipelineServices = {
      webflowClient,
      webflowConfig: {
        apiToken: 'test-token',
        siteId: 'site-1',
        collectionId: 'col-1',
        fieldMap: DEFAULT_FIELD_MAP,
      },
    };

    const updates = await runProceduralPhase(13, 'new_blog', session, services);

    expect(updates).toEqual({});
  });
});
