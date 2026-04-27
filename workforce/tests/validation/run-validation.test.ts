import { describe, it, expect } from 'vitest';
import { runValidation } from '../../src/validation/run-validation.js';
import type { AuditInput } from '../../src/validation/auditors.js';

function makeValidInput(): AuditInput {
  return {
    draft: {
      markdown: [
        '# How AI Blog Generation Works',
        '',
        '## The Multi-Agent Approach',
        '',
        'AI blog generation uses multiple specialized agents working together. '.repeat(20),
        '',
        '## Why Most AI Content Fails',
        '',
        'Single-model approaches lack the depth needed. '.repeat(20),
        '',
        '## The Structured Debate Model',
        '',
        'Each agent proposes, managers synthesize, and Simon resolves. '.repeat(20),
      ].join('\n'),
      wordCount: 1200,
    },
    keywordCluster: {
      primary: 'ai blog generation',
      secondary: ['blog automation'],
      intent: 'informational',
    },
    seoBlueprint: {
      metaTitle: 'AI Blog Generation Guide | Acme',
      metaDescription: 'Learn about AI blog generation.',
      schemaType: 'Article',
      faqRequired: false,
      internalLinks: [],
      externalLinks: [],
      geoRequirements: {
        entityDensityTarget: 0.1,
        keyEntities: ['ai blog generation'],
        quotableStatementTargets: 2,
      },
    },
    readabilityTarget: {
      gradeLevel: { min: 8, max: 12 },
      toneRegister: 'technical',
      sentenceStructure: 'detailed',
      vocabularyTolerance: 'domain-specific',
    },
    differentiationAngle: 'structured debate model',
    images: [
      { type: 'banner', hasAltText: true, elementCount: 2, hasHumans: false },
      { type: 'inline', hasAltText: true, elementCount: 1, hasHumans: false },
    ],
  };
}

describe('runValidation', () => {
  it('returns passed=true when all 4 auditors pass', () => {
    const result = runValidation(makeValidInput());

    expect(result.passed).toBe(true);
    expect(result.audits).toHaveLength(4);
    result.audits.forEach((a) => {
      expect(a.passed).toBe(true);
    });
  });

  it('returns passed=false if any single auditor fails', () => {
    const input = makeValidInput();
    input.draft.wordCount = 300; // structural failure

    const result = runValidation(input);

    expect(result.passed).toBe(false);
    const structuralAudit = result.audits.find((a) => a.auditor === 'structural');
    expect(structuralAudit!.passed).toBe(false);
  });

  it('collects issues from all failed auditors', () => {
    const input = makeValidInput();
    input.draft.wordCount = 300; // structural fail
    input.seoBlueprint.metaTitle = ''; // seo-geo fail
    input.images = []; // visual fail

    const result = runValidation(input);

    expect(result.passed).toBe(false);
    const failedAudits = result.audits.filter((a) => !a.passed);
    expect(failedAudits.length).toBeGreaterThanOrEqual(3);
  });

  it('runs all 4 auditors even if early ones fail', () => {
    const input = makeValidInput();
    input.draft.wordCount = 300;

    const result = runValidation(input);

    // All 4 auditors should still run
    expect(result.audits).toHaveLength(4);
    const auditorNames = result.audits.map((a) => a.auditor);
    expect(auditorNames).toContain('structural');
    expect(auditorNames).toContain('seo-geo');
    expect(auditorNames).toContain('instruction-compliance');
    expect(auditorNames).toContain('visual-compliance');
  });
});
