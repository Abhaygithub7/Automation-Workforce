import { describe, it, expect } from 'vitest';
import {
  auditStructure,
  auditSeoGeo,
  auditInstructionCompliance,
  auditVisualCompliance,
  type AuditInput,
} from '../../src/validation/auditors.js';

function makeValidInput(): AuditInput {
  return {
    draft: {
      markdown: [
        '# How AI Blog Generation Works',
        '',
        '## The Multi-Agent Approach',
        '',
        'AI blog generation uses multiple specialized agents working together. '
          .repeat(20) + // ~200 words per section
        '',
        '## Why Most AI Content Fails',
        '',
        'Single-model approaches lack the depth needed for quality content. '
          .repeat(20) +
        '',
        '## The Structured Debate Model',
        '',
        'Each agent proposes, managers synthesize, and Simon resolves. '
          .repeat(20) +
        '',
        '## How to Get Started',
        '',
        'Getting started with multi-agent blog generation is straightforward. '
          .repeat(20) +
        '',
        '## Conclusion',
        '',
        'Multi-agent AI represents the future of content creation. '
          .repeat(20),
      ].join('\n'),
      wordCount: 1200,
    },
    keywordCluster: {
      primary: 'ai blog generation',
      secondary: ['blog automation', 'ai content'],
      intent: 'informational',
    },
    seoBlueprint: {
      metaTitle: 'How AI Blog Generation Works | Acme',
      metaDescription: 'Learn how multi-agent AI systems generate better blog content.',
      schemaType: 'Article',
      faqRequired: false,
      internalLinks: ['/blog/content-strategy'],
      externalLinks: ['https://example.com/research'],
      geoRequirements: {
        entityDensityTarget: 0.1,
        keyEntities: ['ai blog generation', 'multi-agent'],
        quotableStatementTargets: 2,
      },
    },
    readabilityTarget: {
      gradeLevel: { min: 8, max: 12 },
      toneRegister: 'technical',
      sentenceStructure: 'detailed',
      vocabularyTolerance: 'domain-specific',
    },
    differentiationAngle: 'Proprietary structured debate model',
    images: [
      { type: 'banner', hasAltText: true, elementCount: 2, hasHumans: false },
      { type: 'inline', hasAltText: true, elementCount: 1, hasHumans: false },
    ],
  };
}

describe('Structural Auditor', () => {
  it('passes when draft meets word count and has proper headings', () => {
    const result = auditStructure(makeValidInput());

    expect(result.auditor).toBe('structural');
    expect(result.passed).toBe(true);
    expect(result.issues).toHaveLength(0);
  });

  it('fails when word count is below 1000', () => {
    const input = makeValidInput();
    input.draft.wordCount = 500;

    const result = auditStructure(input);

    expect(result.passed).toBe(false);
    expect(result.issues).toContain('Word count 500 is below minimum 1000');
  });

  it('fails when word count exceeds 1500', () => {
    const input = makeValidInput();
    input.draft.wordCount = 2000;

    const result = auditStructure(input);

    expect(result.passed).toBe(false);
    expect(result.issues).toContain('Word count 2000 exceeds maximum 1500');
  });

  it('fails when H1 is missing', () => {
    const input = makeValidInput();
    input.draft.markdown = '## Section Without H1\n\nContent here.';

    const result = auditStructure(input);

    expect(result.passed).toBe(false);
    expect(result.issues).toContain('Missing H1 heading');
  });

  it('fails when no H2 sections exist', () => {
    const input = makeValidInput();
    input.draft.markdown = '# Title Only\n\nContent without sections.';

    const result = auditStructure(input);

    expect(result.passed).toBe(false);
    expect(result.issues).toContain('No H2 sections found');
  });
});

describe('SEO & GEO Compliance Auditor', () => {
  it('passes when primary keyword appears in draft', () => {
    const result = auditSeoGeo(makeValidInput());

    expect(result.auditor).toBe('seo-geo');
    expect(result.passed).toBe(true);
  });

  it('fails when primary keyword is missing from draft', () => {
    const input = makeValidInput();
    input.draft.markdown = '# Some Title\n\n## Section\n\nContent without the keyword.';
    input.keywordCluster.primary = 'quantum computing';

    const result = auditSeoGeo(input);

    expect(result.passed).toBe(false);
    expect(result.issues).toContain('Primary keyword "quantum computing" not found in draft');
  });

  it('fails when meta title is empty', () => {
    const input = makeValidInput();
    input.seoBlueprint.metaTitle = '';

    const result = auditSeoGeo(input);

    expect(result.passed).toBe(false);
    expect(result.issues).toContain('Meta title is empty');
  });

  it('fails when meta description is empty', () => {
    const input = makeValidInput();
    input.seoBlueprint.metaDescription = '';

    const result = auditSeoGeo(input);

    expect(result.passed).toBe(false);
    expect(result.issues).toContain('Meta description is empty');
  });
});

describe('Instruction Compliance Auditor', () => {
  it('passes when differentiation angle is present in draft', () => {
    const input = makeValidInput();
    input.draft.markdown += '\n\nOur proprietary structured debate model ensures quality.';

    const result = auditInstructionCompliance(input);

    expect(result.auditor).toBe('instruction-compliance');
    expect(result.passed).toBe(true);
  });

  it('fails when differentiation angle is missing from draft', () => {
    const input = makeValidInput();
    input.differentiationAngle = 'quantum entanglement approach';

    const result = auditInstructionCompliance(input);

    expect(result.passed).toBe(false);
    expect(result.issues.some((i) => i.includes('differentiation angle'))).toBe(true);
  });

  it('fails when readability target is not set', () => {
    const input = makeValidInput();
    input.readabilityTarget = undefined as any;

    const result = auditInstructionCompliance(input);

    expect(result.passed).toBe(false);
    expect(result.issues).toContain('Readability target not defined');
  });
});

describe('Visual Compliance Auditor', () => {
  it('passes with exactly 2 compliant images', () => {
    const result = auditVisualCompliance(makeValidInput());

    expect(result.auditor).toBe('visual-compliance');
    expect(result.passed).toBe(true);
  });

  it('fails with fewer than 2 images', () => {
    const input = makeValidInput();
    input.images = [{ type: 'banner', hasAltText: true, elementCount: 1, hasHumans: false }];

    const result = auditVisualCompliance(input);

    expect(result.passed).toBe(false);
    expect(result.issues).toContain('Expected exactly 2 images, found 1');
  });

  it('fails with more than 2 images', () => {
    const input = makeValidInput();
    input.images = [
      { type: 'banner', hasAltText: true, elementCount: 1, hasHumans: false },
      { type: 'inline', hasAltText: true, elementCount: 1, hasHumans: false },
      { type: 'inline', hasAltText: true, elementCount: 1, hasHumans: false },
    ];

    const result = auditVisualCompliance(input);

    expect(result.passed).toBe(false);
    expect(result.issues).toContain('Expected exactly 2 images, found 3');
  });

  it('fails when an image has more than 2 elements', () => {
    const input = makeValidInput();
    input.images[0].elementCount = 4;

    const result = auditVisualCompliance(input);

    expect(result.passed).toBe(false);
    expect(result.issues.some((i) => i.includes('exceeds 2 element limit'))).toBe(true);
  });

  it('fails when an image contains humans', () => {
    const input = makeValidInput();
    input.images[1].hasHumans = true;

    const result = auditVisualCompliance(input);

    expect(result.passed).toBe(false);
    expect(result.issues.some((i) => i.includes('human'))).toBe(true);
  });

  it('fails when an image is missing alt text', () => {
    const input = makeValidInput();
    input.images[0].hasAltText = false;

    const result = auditVisualCompliance(input);

    expect(result.passed).toBe(false);
    expect(result.issues.some((i) => i.includes('alt text'))).toBe(true);
  });
});
