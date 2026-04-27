import type {
  Draft,
  KeywordCluster,
  SeoBlueprint,
  ReadabilityTarget,
  AuditResult,
} from '../session/session-context.js';

export interface ImageInput {
  type: 'banner' | 'inline';
  hasAltText: boolean;
  elementCount: number;
  hasHumans: boolean;
}

export interface AuditInput {
  draft: Draft;
  keywordCluster: KeywordCluster;
  seoBlueprint: SeoBlueprint;
  readabilityTarget: ReadabilityTarget;
  differentiationAngle: string;
  images: ImageInput[];
}

export function auditStructure(input: AuditInput): AuditResult {
  const issues: string[] = [];

  if (input.draft.wordCount < 1000) {
    issues.push(`Word count ${input.draft.wordCount} is below minimum 1000`);
  }
  if (input.draft.wordCount > 1500) {
    issues.push(`Word count ${input.draft.wordCount} exceeds maximum 1500`);
  }

  const hasH1 = /^# [^#]/m.test(input.draft.markdown);
  if (!hasH1) {
    issues.push('Missing H1 heading');
  }

  const hasH2 = /^## [^#]/m.test(input.draft.markdown);
  if (!hasH2) {
    issues.push('No H2 sections found');
  }

  return { auditor: 'structural', passed: issues.length === 0, issues };
}

export function auditSeoGeo(input: AuditInput): AuditResult {
  const issues: string[] = [];

  const draftLower = input.draft.markdown.toLowerCase();
  if (!draftLower.includes(input.keywordCluster.primary.toLowerCase())) {
    issues.push(`Primary keyword "${input.keywordCluster.primary}" not found in draft`);
  }

  if (!input.seoBlueprint.metaTitle) {
    issues.push('Meta title is empty');
  }

  if (!input.seoBlueprint.metaDescription) {
    issues.push('Meta description is empty');
  }

  return { auditor: 'seo-geo', passed: issues.length === 0, issues };
}

export function auditInstructionCompliance(input: AuditInput): AuditResult {
  const issues: string[] = [];

  if (!input.readabilityTarget) {
    issues.push('Readability target not defined');
  }

  if (input.differentiationAngle) {
    // Check that the differentiation angle's key terms appear in the draft
    // Require at least half of the significant words to be present
    const angleWords = input.differentiationAngle.toLowerCase().split(/\s+/);
    const significantWords = angleWords.filter((w) => w.length > 4);
    const draftLower = input.draft.markdown.toLowerCase();
    const matchCount = significantWords.filter((w) => draftLower.includes(w)).length;
    const threshold = Math.max(1, Math.ceil(significantWords.length / 2));
    if (matchCount < threshold) {
      issues.push(
        `Draft does not reflect the differentiation angle: "${input.differentiationAngle}"`
      );
    }
  }

  return { auditor: 'instruction-compliance', passed: issues.length === 0, issues };
}

export function auditVisualCompliance(input: AuditInput): AuditResult {
  const issues: string[] = [];

  if (input.images.length !== 2) {
    issues.push(`Expected exactly 2 images, found ${input.images.length}`);
  }

  input.images.forEach((img, i) => {
    if (img.elementCount > 2) {
      issues.push(`Image ${i + 1} (${img.type}) exceeds 2 element limit with ${img.elementCount} elements`);
    }
    if (img.hasHumans) {
      issues.push(`Image ${i + 1} (${img.type}) contains human elements which are not allowed`);
    }
    if (!img.hasAltText) {
      issues.push(`Image ${i + 1} (${img.type}) is missing alt text`);
    }
  });

  return { auditor: 'visual-compliance', passed: issues.length === 0, issues };
}
