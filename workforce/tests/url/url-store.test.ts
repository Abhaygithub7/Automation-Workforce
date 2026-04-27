import { describe, it, expect } from 'vitest';
import { createInMemoryUrlStore } from '../../src/url/url-store.js';
import type { ClientUrl, ExternalAuthorityUrl } from '../../src/url/types.js';

function makeClientUrl(overrides?: Partial<ClientUrl>): ClientUrl {
  return {
    id: 'cu-1',
    clientId: 'client-1',
    url: 'https://example.com/blog/ai-tools',
    title: 'AI Tools Guide',
    contentType: 'blog',
    summary: 'A guide to AI tools',
    keywords: ['ai', 'tools'],
    lastVerifiedAt: new Date('2026-02-01'),
    createdAt: new Date('2026-01-01'),
    ...overrides,
  };
}

function makeExternalUrl(overrides?: Partial<ExternalAuthorityUrl>): ExternalAuthorityUrl {
  return {
    id: 'eu-1',
    domain: 'authoritative.org',
    url: 'https://authoritative.org/research/study',
    title: 'Research Study',
    summary: 'An authoritative study',
    category: 'research',
    trustScore: 85,
    sourceType: 'manual',
    createdAt: new Date('2026-01-01'),
    ...overrides,
  };
}

describe('createInMemoryUrlStore', () => {
  // --- Client URLs ---

  it('adds and retrieves client URLs by clientId', async () => {
    const store = createInMemoryUrlStore();

    await store.addClientUrl(makeClientUrl());
    await store.addClientUrl(makeClientUrl({ id: 'cu-2', url: 'https://example.com/about', contentType: 'landing_page' }));

    const urls = await store.getClientUrls('client-1');

    expect(urls).toHaveLength(2);
  });

  it('isolates client URLs by clientId', async () => {
    const store = createInMemoryUrlStore();

    await store.addClientUrl(makeClientUrl({ clientId: 'client-1' }));
    await store.addClientUrl(makeClientUrl({ id: 'cu-2', clientId: 'client-2', url: 'https://other.com/page' }));

    const urls = await store.getClientUrls('client-1');

    expect(urls).toHaveLength(1);
    expect(urls[0].clientId).toBe('client-1');
  });

  it('finds a specific client URL by clientId and url', async () => {
    const store = createInMemoryUrlStore();

    await store.addClientUrl(makeClientUrl());

    const found = await store.findClientUrl('client-1', 'https://example.com/blog/ai-tools');

    expect(found).not.toBeNull();
    expect(found!.title).toBe('AI Tools Guide');
  });

  it('returns null when client URL not found', async () => {
    const store = createInMemoryUrlStore();

    const found = await store.findClientUrl('client-1', 'https://nonexistent.com');

    expect(found).toBeNull();
  });

  // --- External authority URLs ---

  it('adds and retrieves external URL by exact url', async () => {
    const store = createInMemoryUrlStore();

    await store.addExternalUrl(makeExternalUrl());

    const found = await store.findExternalUrl('https://authoritative.org/research/study');

    expect(found).not.toBeNull();
    expect(found!.trustScore).toBe(85);
  });

  it('returns null when external URL not found', async () => {
    const store = createInMemoryUrlStore();

    const found = await store.findExternalUrl('https://unknown.com/page');

    expect(found).toBeNull();
  });

  it('retrieves external URLs by domain', async () => {
    const store = createInMemoryUrlStore();

    await store.addExternalUrl(makeExternalUrl());
    await store.addExternalUrl(makeExternalUrl({
      id: 'eu-2',
      url: 'https://authoritative.org/another',
      title: 'Another Page',
    }));
    await store.addExternalUrl(makeExternalUrl({
      id: 'eu-3',
      domain: 'other.com',
      url: 'https://other.com/page',
    }));

    const urls = await store.getExternalUrlsByDomain('authoritative.org');

    expect(urls).toHaveLength(2);
  });

  // --- isApproved (checks both tables) ---

  it('approves a URL found in client URLs', async () => {
    const store = createInMemoryUrlStore();

    await store.addClientUrl(makeClientUrl());

    const approved = await store.isApproved('client-1', 'https://example.com/blog/ai-tools');

    expect(approved).toBe(true);
  });

  it('approves a URL found in external authority URLs', async () => {
    const store = createInMemoryUrlStore();

    await store.addExternalUrl(makeExternalUrl());

    const approved = await store.isApproved('client-1', 'https://authoritative.org/research/study');

    expect(approved).toBe(true);
  });

  it('rejects a URL not found in any approved table', async () => {
    const store = createInMemoryUrlStore();

    const approved = await store.isApproved('client-1', 'https://hallucinated.com/fake-page');

    expect(approved).toBe(false);
  });

  it('does not approve client URL from a different client', async () => {
    const store = createInMemoryUrlStore();

    await store.addClientUrl(makeClientUrl({ clientId: 'client-1' }));

    const approved = await store.isApproved('client-2', 'https://example.com/blog/ai-tools');

    expect(approved).toBe(false);
  });
});
