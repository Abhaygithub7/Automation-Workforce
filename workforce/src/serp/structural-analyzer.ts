import type { StructuralAnalysis, HeadingInfo } from './types.js';

export function analyzeStructure(markdown: string): StructuralAnalysis {
  const wordCount = countWords(markdown);
  const headingStructure = parseHeadings(markdown);
  const faqPresence = detectFaq(markdown);
  const tableCount = countTables(markdown);
  const listCount = countLists(markdown);
  const schemaHints = inferSchemaHints(markdown, faqPresence);

  return {
    wordCount,
    headingStructure,
    faqPresence,
    tableCount,
    listCount,
    schemaHints,
  };
}

function stripMarkdownSyntax(text: string): string {
  return text
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*|__/g, '')
    .replace(/\*|_/g, '')
    .replace(/`[^`]*`/g, 'code')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/^\s*>\s+/gm, '')
    .replace(/\|/g, ' ')
    .replace(/---+/g, '');
}

function countWords(markdown: string): number {
  const stripped = stripMarkdownSyntax(markdown);
  const words = stripped.split(/\s+/).filter((w) => w.length > 0);
  return words.length;
}

function parseHeadings(markdown: string): StructuralAnalysis['headingStructure'] {
  const headings: HeadingInfo[] = [];
  const lines = markdown.split('\n');

  for (const line of lines) {
    const match = line.match(/^(#{1,4})\s+(.+)$/);
    if (match) {
      headings.push({
        level: match[1].length,
        text: match[2].trim(),
      });
    }
  }

  return {
    h1: headings.filter((h) => h.level === 1).length,
    h2: headings.filter((h) => h.level === 2).length,
    h3: headings.filter((h) => h.level === 3).length,
    h4: headings.filter((h) => h.level === 4).length,
    headings,
  };
}

function detectFaq(markdown: string): boolean {
  return /^#{1,6}\s+.*(?:FAQ|Frequently\s+Asked\s+Questions)/im.test(markdown);
}

function countTables(markdown: string): number {
  // A table separator line: |---|---|
  const separatorLines = markdown.split('\n').filter(
    (line) => /^\|[\s-:|]+\|$/.test(line.trim()),
  );
  return separatorLines.length;
}

function countLists(markdown: string): number {
  const lines = markdown.split('\n');
  let count = 0;
  let inList = false;

  for (const line of lines) {
    const isListItem = /^\s*[-*+]\s+/.test(line) || /^\s*\d+\.\s+/.test(line);
    if (isListItem && !inList) {
      count++;
      inList = true;
    } else if (!isListItem && line.trim() === '') {
      inList = false;
    } else if (!isListItem && line.trim() !== '') {
      inList = false;
    }
  }

  return count;
}

function inferSchemaHints(markdown: string, faqPresence: boolean): string[] {
  const hints: string[] = [];

  if (faqPresence) {
    hints.push('FAQ');
  }

  // Detect step-by-step / how-to patterns
  const headings = markdown.match(/^#{1,4}\s+.+$/gm) ?? [];
  const stepPattern = /step\s+\d|how\s+to/i;
  const hasSteps = headings.some((h) => stepPattern.test(h));
  if (hasSteps) {
    hints.push('HowTo');
  }

  hints.push('Article');

  return hints;
}
