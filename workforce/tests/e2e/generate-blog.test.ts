import { describe, it, expect } from 'vitest';
import { generateBlog, type GenerateBlogInput } from '../../src/index.js';
import { createFakeLLMProvider } from '../../src/agents/fake-llm-provider.js';

describe('generateBlog (E2E)', () => {
  // Simon's responses need to return valid JSON for context extraction at key phases.
  // Phase 2 (keyword), Phase 4 (strategic roundtable), Phase 5 (outline),
  // Phase 6 (SEO blueprint), Phase 8 (draft)
  function makeSmartProvider() {
    let callCount = 0;

    const provider = createFakeLLMProvider({ defaultResponse: 'ok' });
    const originalComplete = provider.complete.bind(provider);

    provider.complete = async (req) => {
      callCount++;

      // Simon's resolution responses carry structured context
      if (req.agentId === 'simon') {
        // Detect which phase based on the task in the prompt
        if (req.userPrompt.includes('Keyword Selection')) {
          return {
            content: JSON.stringify({
              keywordCluster: {
                primary: 'multi-agent blog generation',
                secondary: ['ai content creation', 'blog automation'],
                intent: 'informational',
              },
            }),
            tier: req.tier,
          };
        }
        if (req.userPrompt.includes('Strategic Roundtable')) {
          return {
            content: JSON.stringify({
              differentiationAngle: 'proprietary structured debate orchestration',
              readabilityTarget: {
                gradeLevel: { min: 10, max: 14 },
                toneRegister: 'technical',
                sentenceStructure: 'detailed',
                vocabularyTolerance: 'domain-specific',
              },
              icpStyleBrief: {
                icpId: 'icp-1',
                icpName: 'Engineering Leaders',
                awarenessLevel: 'solution-aware',
                writingGuidelines: 'Technical depth with clear structure.',
              },
            }),
            tier: req.tier,
          };
        }
        if (req.userPrompt.includes('Outline Construction')) {
          return {
            content: JSON.stringify({
              outline: {
                h1: 'How Multi-Agent AI Generates Better Blog Content',
                sections: [
                  { heading: 'The Problem with Single-Model Content', level: 2 },
                  { heading: 'How Structured Debate Improves Quality', level: 2 },
                  { heading: 'Getting Started with Multi-Agent Blogging', level: 2 },
                ],
                wordTarget: { min: 1000, max: 1500 },
              },
            }),
            tier: req.tier,
          };
        }
        if (req.userPrompt.includes('SEO & GEO Blueprint')) {
          return {
            content: JSON.stringify({
              seoBlueprint: {
                metaTitle: 'Multi-Agent Blog Generation: A Technical Guide | Acme',
                metaDescription: 'Learn how structured debate between AI agents produces higher quality blog content.',
                schemaType: 'Article',
                faqRequired: false,
                internalLinks: ['/blog/ai-content-strategy'],
                externalLinks: ['https://research.example.com/multi-agent-systems'],
                geoRequirements: {
                  entityDensityTarget: 0.12,
                  keyEntities: ['multi-agent blog generation', 'structured debate', 'AI orchestration'],
                  quotableStatementTargets: 3,
                },
              },
            }),
            tier: req.tier,
          };
        }
        if (req.userPrompt.includes('Draft Creation')) {
          return {
            content: JSON.stringify({
              draft: {
                markdown: [
                  '# How Multi-Agent AI Generates Better Blog Content',
                  '',
                  '## The Problem with Single-Model Content',
                  '',
                  ('Single-model AI content generation lacks the depth and nuance needed for quality multi-agent blog generation. ' +
                   'When one model handles everything from keyword research to final drafting, the result is generic content that fails to differentiate. ').repeat(5),
                  '',
                  '## How Structured Debate Improves Quality',
                  '',
                  ('The proprietary structured debate orchestration model ensures each aspect of content creation receives specialized attention. ' +
                   'Multiple AI agents propose, synthesize, and critique each other, producing content that stands out. ').repeat(5),
                  '',
                  '## Getting Started with Multi-Agent Blogging',
                  '',
                  ('Getting started with multi-agent blog generation requires understanding the orchestration layer. ' +
                   'Each agent has a defined role and tier, from strategic orchestrators to execution specialists. ').repeat(5),
                ].join('\n'),
                wordCount: 1200,
              },
            }),
            tier: req.tier,
          };
        }
      }

      return originalComplete(req);
    };

    return provider;
  }

  it('generates a complete blog from client input to JSON output', async () => {
    const provider = makeSmartProvider();

    const result = await generateBlog({
      clientId: 'client-acme',
      llmProvider: provider,
    });

    expect(result.session.status).toBe('completed');
    expect(result.session.clientId).toBe('client-acme');
    expect(result.phaseOutputs).toHaveLength(14);
  });

  it('populates session context through the pipeline', async () => {
    const provider = makeSmartProvider();

    const result = await generateBlog({
      clientId: 'client-acme',
      llmProvider: provider,
    });

    // Context should be populated by debate phases
    expect(result.session.context.keywordCluster).toBeDefined();
    expect(result.session.context.keywordCluster!.primary).toBe('multi-agent blog generation');
    expect(result.session.context.differentiationAngle).toBe(
      'proprietary structured debate orchestration'
    );
    expect(result.session.context.readabilityTarget).toBeDefined();
    expect(result.session.context.outline).toBeDefined();
    expect(result.session.context.seoBlueprint).toBeDefined();
    expect(result.session.context.draft).toBeDefined();
  });

  it('supports content_refresh execution mode', async () => {
    const provider = createFakeLLMProvider({ defaultResponse: 'ok' });

    const result = await generateBlog({
      clientId: 'client-acme',
      executionMode: 'content_refresh',
      llmProvider: provider,
    });

    expect(result.session.status).toBe('completed');
    expect(result.session.executionMode).toBe('content_refresh');
    expect(result.phaseOutputs).toHaveLength(8);
  });

  it('reports phase progress via callback', async () => {
    const provider = createFakeLLMProvider({ defaultResponse: 'ok' });
    const phases: string[] = [];

    await generateBlog({
      clientId: 'client-acme',
      llmProvider: provider,
      onPhaseComplete: (output) => phases.push(output.phaseName),
    });

    expect(phases[0]).toBe('Session Initialization');
    expect(phases[phases.length - 1]).toBe('Webflow Publish');
    expect(phases).toHaveLength(14);
  });

  it('handles LLM failure gracefully', async () => {
    const provider = createFakeLLMProvider({ defaultResponse: 'ok' });
    let callCount = 0;
    const originalComplete = provider.complete.bind(provider);
    provider.complete = async (req) => {
      callCount++;
      if (callCount > 3) throw new Error('API quota exhausted');
      return originalComplete(req);
    };

    const result = await generateBlog({
      clientId: 'client-acme',
      llmProvider: provider,
    });

    expect(result.session.status).toBe('failed');
    expect(result.session.failureReason).toContain('API quota exhausted');
  });
});
