import { describe, it, expect } from 'vitest';
import {
  chunkDocument,
  type DocumentInput,
  type DocumentChunk,
} from '../../src/knowledge/chunker.js';

describe('chunkDocument', () => {
  function makeInput(overrides?: Partial<DocumentInput>): DocumentInput {
    return {
      clientId: 'client-1',
      documentType: 'brand',
      sourceFile: 'brand.md',
      content: '# Brand\n\nWe are Acme Corp.\n\n## Mission\n\nTo build the best widgets.\n\n## Values\n\nQuality, innovation, trust.',
      ...overrides,
    };
  }

  it('splits markdown by headings into chunks', () => {
    const chunks = chunkDocument(makeInput());
    expect(chunks.length).toBeGreaterThanOrEqual(2);
  });

  it('preserves client id on each chunk', () => {
    const chunks = chunkDocument(makeInput());
    chunks.forEach((c) => expect(c.clientId).toBe('client-1'));
  });

  it('preserves document type on each chunk', () => {
    const chunks = chunkDocument(makeInput());
    chunks.forEach((c) => expect(c.documentType).toBe('brand'));
  });

  it('preserves source file on each chunk', () => {
    const chunks = chunkDocument(makeInput());
    chunks.forEach((c) => expect(c.sourceFile).toBe('brand.md'));
  });

  it('extracts section headings', () => {
    const chunks = chunkDocument(makeInput());
    const headings = chunks.map((c) => c.sectionHeading);
    expect(headings).toContain('Brand');
    expect(headings).toContain('Mission');
    expect(headings).toContain('Values');
  });

  it('each chunk contains the text under its heading', () => {
    const chunks = chunkDocument(makeInput());
    const missionChunk = chunks.find((c) => c.sectionHeading === 'Mission');
    expect(missionChunk).toBeDefined();
    expect(missionChunk!.chunkText).toContain('best widgets');
  });

  it('handles null client id for global knowledge', () => {
    const chunks = chunkDocument(makeInput({ clientId: null }));
    chunks.forEach((c) => expect(c.clientId).toBeNull());
  });

  it('handles document with no headings as a single chunk', () => {
    const chunks = chunkDocument(makeInput({
      content: 'Just plain text with no headings at all.',
    }));
    expect(chunks).toHaveLength(1);
    expect(chunks[0].chunkText).toContain('Just plain text');
    expect(chunks[0].sectionHeading).toBe('');
  });

  it('handles nested headings (H2 under H1)', () => {
    const content = [
      '# Top Level',
      'Intro text.',
      '## Sub Section A',
      'Content A.',
      '## Sub Section B',
      'Content B.',
    ].join('\n');

    const chunks = chunkDocument(makeInput({ content }));
    expect(chunks.length).toBeGreaterThanOrEqual(3);
    const headings = chunks.map((c) => c.sectionHeading);
    expect(headings).toContain('Top Level');
    expect(headings).toContain('Sub Section A');
    expect(headings).toContain('Sub Section B');
  });

  it('trims whitespace from chunk text', () => {
    const chunks = chunkDocument(makeInput({
      content: '# Title\n\n   Padded text.   \n\n## Next\n\nMore text.',
    }));
    chunks.forEach((c) => {
      expect(c.chunkText).toBe(c.chunkText.trim());
    });
  });

  it('skips empty sections', () => {
    const chunks = chunkDocument(makeInput({
      content: '# Title\n\nSome content.\n\n## Empty\n\n## HasContent\n\nReal content here.',
    }));
    const headings = chunks.map((c) => c.sectionHeading);
    expect(headings).not.toContain('Empty');
    expect(headings).toContain('HasContent');
  });
});
