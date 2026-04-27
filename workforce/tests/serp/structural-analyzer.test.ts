import { describe, it, expect } from 'vitest';
import { analyzeStructure } from '../../src/serp/structural-analyzer.js';

describe('analyzeStructure', () => {
  describe('word count', () => {
    it('counts words in plain text', () => {
      const result = analyzeStructure('Hello world this is a test');

      expect(result.wordCount).toBe(6);
    });

    it('counts words ignoring markdown syntax', () => {
      const result = analyzeStructure('# Heading\n\nSome **bold** text here.');

      expect(result.wordCount).toBe(5);
    });

    it('returns zero for empty string', () => {
      const result = analyzeStructure('');

      expect(result.wordCount).toBe(0);
    });
  });

  describe('heading structure', () => {
    it('counts headings by level', () => {
      const md = '# Title\n\n## Section 1\n\n### Sub A\n\n## Section 2\n\n#### Deep';

      const result = analyzeStructure(md);

      expect(result.headingStructure.h1).toBe(1);
      expect(result.headingStructure.h2).toBe(2);
      expect(result.headingStructure.h3).toBe(1);
      expect(result.headingStructure.h4).toBe(1);
    });

    it('extracts heading text', () => {
      const md = '# Main Title\n\n## First Section\n\nContent here.';

      const result = analyzeStructure(md);

      expect(result.headingStructure.headings).toEqual([
        { level: 1, text: 'Main Title' },
        { level: 2, text: 'First Section' },
      ]);
    });

    it('returns empty headings for no-heading content', () => {
      const result = analyzeStructure('Just plain text with no headings.');

      expect(result.headingStructure.h1).toBe(0);
      expect(result.headingStructure.headings).toEqual([]);
    });
  });

  describe('FAQ detection', () => {
    it('detects FAQ heading', () => {
      const md = '# Guide\n\n## FAQ\n\nQ: What is this?\nA: A tool.';

      const result = analyzeStructure(md);

      expect(result.faqPresence).toBe(true);
    });

    it('detects Frequently Asked Questions heading', () => {
      const md = '## Frequently Asked Questions\n\nContent here.';

      const result = analyzeStructure(md);

      expect(result.faqPresence).toBe(true);
    });

    it('returns false when no FAQ present', () => {
      const md = '# Guide\n\n## Introduction\n\nSome content.';

      const result = analyzeStructure(md);

      expect(result.faqPresence).toBe(false);
    });
  });

  describe('table detection', () => {
    it('counts markdown tables', () => {
      const md = '# Data\n\n| Col A | Col B |\n|-------|-------|\n| 1 | 2 |\n\nText\n\n| X | Y |\n|---|---|\n| a | b |';

      const result = analyzeStructure(md);

      expect(result.tableCount).toBe(2);
    });

    it('returns zero when no tables', () => {
      const result = analyzeStructure('Just text, no tables.');

      expect(result.tableCount).toBe(0);
    });
  });

  describe('list detection', () => {
    it('counts unordered lists', () => {
      const md = '- item 1\n- item 2\n\nSome text\n\n- item 3\n- item 4';

      const result = analyzeStructure(md);

      expect(result.listCount).toBe(2);
    });

    it('counts ordered lists', () => {
      const md = '1. first\n2. second\n\nText\n\n1. another\n2. list';

      const result = analyzeStructure(md);

      expect(result.listCount).toBe(2);
    });

    it('returns zero when no lists', () => {
      const result = analyzeStructure('Plain paragraph text only.');

      expect(result.listCount).toBe(0);
    });
  });

  describe('schema hints', () => {
    it('infers FAQ schema when FAQ detected', () => {
      const md = '## FAQ\n\nQ: Question?\nA: Answer.';

      const result = analyzeStructure(md);

      expect(result.schemaHints).toContain('FAQ');
    });

    it('infers HowTo schema for step-by-step content', () => {
      const md = '# How to Build a Widget\n\n## Step 1: Prepare\n\n## Step 2: Assemble\n\n## Step 3: Test';

      const result = analyzeStructure(md);

      expect(result.schemaHints).toContain('HowTo');
    });

    it('defaults to Article schema', () => {
      const md = '# A Regular Article\n\n## Introduction\n\nSome content.';

      const result = analyzeStructure(md);

      expect(result.schemaHints).toContain('Article');
    });
  });
});
