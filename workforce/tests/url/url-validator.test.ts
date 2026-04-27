import { describe, it, expect } from 'vitest';
import { extractUrls, validateUrls } from '../../src/url/url-validator.js';
import { createInMemoryUrlStore } from '../../src/url/url-store.js';

describe('extractUrls', () => {
  it('extracts markdown link URLs', () => {
    const text = 'Check out [this guide](https://example.com/guide) for details.';

    const urls = extractUrls(text);

    expect(urls).toContain('https://example.com/guide');
  });

  it('extracts href URLs from HTML', () => {
    const text = '<a href="https://example.com/page">Click here</a>';

    const urls = extractUrls(text);

    expect(urls).toContain('https://example.com/page');
  });

  it('extracts bare https URLs', () => {
    const text = 'Visit https://example.com/resource for more info.';

    const urls = extractUrls(text);

    expect(urls).toContain('https://example.com/resource');
  });

  it('deduplicates URLs', () => {
    const text = '[Link 1](https://example.com/page) and [Link 2](https://example.com/page)';

    const urls = extractUrls(text);

    expect(urls).toHaveLength(1);
  });

  it('returns empty array when no URLs found', () => {
    const text = 'No links here, just plain text.';

    const urls = extractUrls(text);

    expect(urls).toEqual([]);
  });

  it('handles multiple different URLs', () => {
    const text = `
      Check [guide](https://example.com/guide) and
      <a href="https://authority.org/study">study</a> plus
      https://bare.com/resource in the text.
    `;

    const urls = extractUrls(text);

    expect(urls).toHaveLength(3);
    expect(urls).toContain('https://example.com/guide');
    expect(urls).toContain('https://authority.org/study');
    expect(urls).toContain('https://bare.com/resource');
  });
});

describe('validateUrls', () => {
  it('passes when all URLs are approved', async () => {
    const store = createInMemoryUrlStore();
    await store.addClientUrl({
      id: 'cu-1', clientId: 'client-1', url: 'https://example.com/blog',
      contentType: 'blog', keywords: [], createdAt: new Date(),
    });
    await store.addExternalUrl({
      id: 'eu-1', domain: 'authority.org', url: 'https://authority.org/study',
      trustScore: 90, sourceType: 'manual', createdAt: new Date(),
    });

    const result = await validateUrls({
      text: 'Read [our blog](https://example.com/blog) and [this study](https://authority.org/study).',
      clientId: 'client-1',
      urlStore: store,
    });

    expect(result.passed).toBe(true);
    expect(result.approvedUrls).toHaveLength(2);
    expect(result.unapprovedUrls).toHaveLength(0);
  });

  it('fails when unapproved URLs are found', async () => {
    const store = createInMemoryUrlStore();

    const result = await validateUrls({
      text: 'Visit [fake](https://hallucinated.com/page) for details.',
      clientId: 'client-1',
      urlStore: store,
    });

    expect(result.passed).toBe(false);
    expect(result.unapprovedUrls).toContain('https://hallucinated.com/page');
  });

  it('separates approved and unapproved URLs', async () => {
    const store = createInMemoryUrlStore();
    await store.addClientUrl({
      id: 'cu-1', clientId: 'client-1', url: 'https://example.com/real',
      contentType: 'blog', keywords: [], createdAt: new Date(),
    });

    const result = await validateUrls({
      text: '[Real](https://example.com/real) and [Fake](https://fake.com/page)',
      clientId: 'client-1',
      urlStore: store,
    });

    expect(result.passed).toBe(false);
    expect(result.approvedUrls).toContain('https://example.com/real');
    expect(result.unapprovedUrls).toContain('https://fake.com/page');
  });

  it('passes when text has no URLs', async () => {
    const store = createInMemoryUrlStore();

    const result = await validateUrls({
      text: 'No links here.',
      clientId: 'client-1',
      urlStore: store,
    });

    expect(result.passed).toBe(true);
    expect(result.approvedUrls).toHaveLength(0);
    expect(result.unapprovedUrls).toHaveLength(0);
  });
});
