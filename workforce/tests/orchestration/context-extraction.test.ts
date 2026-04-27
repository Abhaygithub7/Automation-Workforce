import { describe, it, expect } from 'vitest';
import {
  extractPhaseContext,
  type PhaseContextInput,
} from '../../src/orchestration/context-extraction.js';

describe('extractPhaseContext', () => {
  describe('Phase 2 — Keyword Selection', () => {
    it('extracts keyword cluster from resolution content', () => {
      const input: PhaseContextInput = {
        phase: 2,
        executionMode: 'new_blog',
        resolutionContent: JSON.stringify({
          keywordCluster: {
            primary: 'ai blog generation',
            secondary: ['blog automation', 'ai content writer'],
            intent: 'informational',
          },
        }),
      };

      const updates = extractPhaseContext(input);

      expect(updates.keywordCluster).toBeDefined();
      expect(updates.keywordCluster!.primary).toBe('ai blog generation');
      expect(updates.keywordCluster!.secondary).toHaveLength(2);
      expect(updates.keywordCluster!.intent).toBe('informational');
    });
  });

  describe('Phase 4 — Strategic Roundtable', () => {
    it('extracts differentiation angle and readability target', () => {
      const input: PhaseContextInput = {
        phase: 4,
        executionMode: 'new_blog',
        resolutionContent: JSON.stringify({
          differentiationAngle: 'Only multi-agent orchestration with structured debate',
          readabilityTarget: {
            gradeLevel: { min: 10, max: 14 },
            toneRegister: 'technical',
            sentenceStructure: 'detailed',
            vocabularyTolerance: 'domain-specific',
          },
          icpStyleBrief: {
            icpId: 'icp-1',
            icpName: 'Technical Decision Makers',
            awarenessLevel: 'solution-aware',
            writingGuidelines: 'Use precise technical language. Avoid fluff.',
          },
        }),
      };

      const updates = extractPhaseContext(input);

      expect(updates.differentiationAngle).toBe(
        'Only multi-agent orchestration with structured debate'
      );
      expect(updates.readabilityTarget!.toneRegister).toBe('technical');
      expect(updates.icpStyleBrief!.icpName).toBe('Technical Decision Makers');
    });
  });

  describe('Phase 5 — Outline Construction', () => {
    it('extracts outline structure', () => {
      const input: PhaseContextInput = {
        phase: 5,
        executionMode: 'new_blog',
        resolutionContent: JSON.stringify({
          outline: {
            h1: 'How Multi-Agent AI Generates Better Blog Content',
            sections: [
              { heading: 'The Problem with Single-Model Content', level: 2 },
              { heading: 'How Structured Debate Improves Quality', level: 2 },
            ],
            wordTarget: { min: 1000, max: 1500 },
          },
        }),
      };

      const updates = extractPhaseContext(input);

      expect(updates.outline!.h1).toContain('Multi-Agent');
      expect(updates.outline!.sections).toHaveLength(2);
    });
  });

  describe('Phase 6 — SEO & GEO Blueprint', () => {
    it('extracts SEO blueprint', () => {
      const input: PhaseContextInput = {
        phase: 6,
        executionMode: 'new_blog',
        resolutionContent: JSON.stringify({
          seoBlueprint: {
            metaTitle: 'AI Blog Generation: Multi-Agent Approach | Acme',
            metaDescription: 'Discover how multi-agent AI systems generate better blog content.',
            schemaType: 'Article',
            faqRequired: true,
            internalLinks: ['/blog/ai-content-strategy'],
            externalLinks: ['https://example.com/research'],
            geoRequirements: {
              entityDensityTarget: 0.15,
              keyEntities: ['multi-agent AI', 'blog generation', 'structured debate'],
              quotableStatementTargets: 3,
            },
          },
        }),
      };

      const updates = extractPhaseContext(input);

      expect(updates.seoBlueprint!.metaTitle).toContain('AI Blog Generation');
      expect(updates.seoBlueprint!.faqRequired).toBe(true);
      expect(updates.seoBlueprint!.geoRequirements.keyEntities).toHaveLength(3);
    });
  });

  describe('Phase 8 — Draft Creation', () => {
    it('extracts draft content', () => {
      const input: PhaseContextInput = {
        phase: 8,
        executionMode: 'new_blog',
        resolutionContent: JSON.stringify({
          draft: {
            markdown: '# How Multi-Agent AI Generates Better Blog Content\n\nContent here...',
            wordCount: 1247,
          },
        }),
      };

      const updates = extractPhaseContext(input);

      expect(updates.draft!.markdown).toContain('# How Multi-Agent');
      expect(updates.draft!.wordCount).toBe(1247);
    });
  });

  describe('Phases with no context extraction', () => {
    it('returns empty updates for procedural phases like 0, 1, 9, 12', () => {
      for (const phase of [0, 1, 9, 12]) {
        const updates = extractPhaseContext({
          phase,
          executionMode: 'new_blog',
          resolutionContent: '',
        });
        expect(Object.keys(updates)).toHaveLength(0);
      }
    });
  });

  describe('Malformed resolution content', () => {
    it('returns empty updates if resolution is not valid JSON', () => {
      const updates = extractPhaseContext({
        phase: 2,
        executionMode: 'new_blog',
        resolutionContent: 'This is not JSON, just plain text resolution.',
      });

      expect(Object.keys(updates)).toHaveLength(0);
    });
  });
});
