import { describe, it, expect } from 'vitest';
import {
  createSessionContext,
  updateSessionContext,
  type SessionContext,
  type KeywordCluster,
  type ReadabilityTarget,
} from '../../src/session/session-context.js';

describe('SessionContext', () => {
  describe('createSessionContext', () => {
    it('creates an empty context with no populated slots', () => {
      const ctx = createSessionContext();

      expect(ctx.retrievedKnowledge).toBeUndefined();
      expect(ctx.keywordCluster).toBeUndefined();
      expect(ctx.serpInsights).toBeUndefined();
      expect(ctx.readabilityTarget).toBeUndefined();
      expect(ctx.icpStyleBrief).toBeUndefined();
      expect(ctx.differentiationAngle).toBeUndefined();
      expect(ctx.outline).toBeUndefined();
      expect(ctx.seoBlueprint).toBeUndefined();
      expect(ctx.draft).toBeUndefined();
      expect(ctx.validationResult).toBeUndefined();
    });
  });

  describe('updateSessionContext', () => {
    it('merges partial updates into existing context', () => {
      const ctx = createSessionContext();

      const updated = updateSessionContext(ctx, {
        retrievedKnowledge: {
          brand: { name: 'Acme', positioning: 'AI-first solutions' },
          icps: [{ id: 'icp-1', name: 'Technical Decision Makers' }],
        },
      });

      expect(updated.retrievedKnowledge).toBeDefined();
      expect(updated.retrievedKnowledge!.brand.name).toBe('Acme');
      expect(updated.retrievedKnowledge!.icps).toHaveLength(1);
    });

    it('preserves existing data when updating other slots', () => {
      let ctx = createSessionContext();

      ctx = updateSessionContext(ctx, {
        retrievedKnowledge: {
          brand: { name: 'Acme', positioning: 'AI-first' },
          icps: [],
        },
      });

      ctx = updateSessionContext(ctx, {
        keywordCluster: {
          primary: 'ai blog generation',
          secondary: ['blog automation', 'content ai'],
          intent: 'informational',
        },
      });

      expect(ctx.retrievedKnowledge!.brand.name).toBe('Acme');
      expect(ctx.keywordCluster!.primary).toBe('ai blog generation');
    });

    it('overwrites a slot when the same slot is updated again', () => {
      let ctx = createSessionContext();

      ctx = updateSessionContext(ctx, {
        differentiationAngle: 'First draft angle',
      });
      ctx = updateSessionContext(ctx, {
        differentiationAngle: 'Refined angle: proprietary orchestration data',
      });

      expect(ctx.differentiationAngle).toBe('Refined angle: proprietary orchestration data');
    });

    it('sets keyword cluster with intent mapping', () => {
      const ctx = updateSessionContext(createSessionContext(), {
        keywordCluster: {
          primary: 'seo blog tool',
          secondary: ['blog seo automation', 'ai seo writer'],
          intent: 'commercial',
        },
      });

      expect(ctx.keywordCluster!.primary).toBe('seo blog tool');
      expect(ctx.keywordCluster!.intent).toBe('commercial');
      expect(ctx.keywordCluster!.secondary).toHaveLength(2);
    });

    it('sets readability target from ICP profile', () => {
      const target: ReadabilityTarget = {
        gradeLevel: { min: 8, max: 12 },
        toneRegister: 'technical',
        sentenceStructure: 'detailed',
        vocabularyTolerance: 'domain-specific',
      };

      const ctx = updateSessionContext(createSessionContext(), {
        readabilityTarget: target,
      });

      expect(ctx.readabilityTarget!.toneRegister).toBe('technical');
      expect(ctx.readabilityTarget!.gradeLevel.min).toBe(8);
    });

    it('sets outline structure', () => {
      const ctx = updateSessionContext(createSessionContext(), {
        outline: {
          h1: 'How AI Blog Generation Works in 2026',
          sections: [
            { heading: 'What Is AI Blog Generation?', level: 2 },
            { heading: 'The Multi-Agent Approach', level: 2 },
            { heading: 'Why Most AI Content Fails', level: 2 },
          ],
          wordTarget: { min: 1000, max: 1500 },
        },
      });

      expect(ctx.outline!.sections).toHaveLength(3);
      expect(ctx.outline!.h1).toContain('AI Blog Generation');
    });

    it('sets draft content', () => {
      const ctx = updateSessionContext(createSessionContext(), {
        draft: {
          markdown: '# How AI Blog Generation Works\n\nContent here...',
          wordCount: 1200,
        },
      });

      expect(ctx.draft!.markdown).toContain('# How AI Blog Generation');
      expect(ctx.draft!.wordCount).toBe(1200);
    });

    it('sets validation result', () => {
      const ctx = updateSessionContext(createSessionContext(), {
        validationResult: {
          passed: true,
          audits: [
            { auditor: 'structural', passed: true, issues: [] },
            { auditor: 'seo-geo', passed: true, issues: [] },
            { auditor: 'instruction-compliance', passed: true, issues: [] },
            { auditor: 'visual-compliance', passed: true, issues: [] },
          ],
        },
      });

      expect(ctx.validationResult!.passed).toBe(true);
      expect(ctx.validationResult!.audits).toHaveLength(4);
    });

    it('stores generatedImages in context', () => {
      const ctx = createSessionContext();
      const updated = updateSessionContext(ctx, {
        generatedImages: {
          images: [
            { imageUrl: 'https://img.test/1.png', imageType: 'banner', altText: 'Banner', caption: 'Cap', title: 'Title', placementHeading: '', promptUsed: { mainPrompt: 'test', negativePrompt: 'none', layoutGuidance: '', styleGuidance: '', dimensions: { width: 1200, height: 630 } } },
          ],
          compliance: { passed: true, violations: [] },
        },
      });
      expect(updated.generatedImages!.images).toHaveLength(1);
      expect(updated.generatedImages!.compliance.passed).toBe(true);
    });

    it('stores blogJson in context', () => {
      const ctx = createSessionContext();
      const updated = updateSessionContext(ctx, {
        blogJson: { title: 'Test', slug: 'test' } as any,
      });
      expect(updated.blogJson!.title).toBe('Test');
    });

    it('stores publishResult in context', () => {
      const ctx = createSessionContext();
      const updated = updateSessionContext(ctx, {
        publishResult: { success: true, slug: 'test', errors: [], warnings: [], mode: 'draft' as const },
      });
      expect(updated.publishResult!.success).toBe(true);
    });

    it('does not mutate the original context', () => {
      const original = createSessionContext();
      const updated = updateSessionContext(original, {
        differentiationAngle: 'unique angle',
      });

      expect(original.differentiationAngle).toBeUndefined();
      expect(updated.differentiationAngle).toBe('unique angle');
    });
  });
});
